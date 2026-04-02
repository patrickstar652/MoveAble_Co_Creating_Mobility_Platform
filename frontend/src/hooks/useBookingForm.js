import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import dayjs from "dayjs";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function useBookingForm(registry) {
    const navigate = useNavigate();
    const location = useLocation();
    const { user } = useAuth();
    const prefilledData = location.state || {};

    const [step, setStep] = useState(1);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [timeWarning, setTimeWarning] = useState("");
    const [syncToProfile, setSyncToProfile] = useState(false);

    // 24小時預約限制邏輯
    const getMin24h = () => {
        let minTime = dayjs().add(24, 'hour');
        const remainder = minTime.minute() % 10;
        if (remainder !== 0) minTime = minTime.add(10 - remainder, 'minute');
        return minTime;
    };
    const [min24h] = useState(() => getMin24h());

    // 乘客基本資訊
    const [selectedPassengerId, setSelectedPassengerId] = useState(user?.passenger_id || null);
    const [passengerName, setPassengerName] = useState(user?.passenger_name || user?.name || "");
    const [passengerPhone, setPassengerPhone] = useState(user?.phone_number || "");
    const [initialPassengerData, setInitialPassengerData] = useState(null);

    // 表單主要狀態
    const [form, setForm] = useState({
        pickup_date: prefilledData.date ? dayjs(prefilledData.date) : min24h,
        pickup_time: prefilledData.time ? dayjs(`2000-01-01T${prefilledData.time}`) : min24h,
        purpose: (prefilledData.purpose === 'medical' || prefilledData.purpose === '醫療') ? 'medical' : 'non_medical',
        pickup_location: prefilledData.pickup || "",
        pickup_lat: prefilledData.pickupLat || null,
        pickup_lng: prefilledData.pickupLng || null,
        dropoff_location: prefilledData.dropoff || "",
        dropoff_lat: prefilledData.dropoffLat || null,
        dropoff_lng: prefilledData.dropoffLng || null,
        pickup_category: prefilledData.pickupCategory || "住家",
        dropoff_category: prefilledData.dropoffCategory || "醫院診所",
        pickup_description: "",
        dropoff_description: "",
        special_needs: [],
        special_notes: "",
        companions: [],
        is_subsidized: false,
    });

    // 常用地點追蹤 (為了顯示 "更新至常用地址")
    const [selectedPickupLoc, setSelectedPickupLoc] = useState(null);
    const [selectedDropoffLoc, setSelectedDropoffLoc] = useState(null);
    const [savePickupAsFrequent, setSavePickupAsFrequent] = useState(false);
    const [saveDropoffAsFrequent, setSaveDropoffAsFrequent] = useState(false);

    // --- Side Effects ---

    // 1. 同步 Auth User
    useEffect(() => {
        if (user && !selectedPassengerId) {
            setPassengerName(user.passenger_name || user.name || "");
            setPassengerPhone(user.phone_number || "");
            setSelectedPassengerId(user.passenger_id || null);
        }
    }, [user, selectedPassengerId]);

    // 2. 切換乘客時載入預設值
    useEffect(() => {
        const fetchPassengerDefaults = async () => {
            if (!selectedPassengerId) return;
            try {
                const res = await axios.get(`/passengers/${selectedPassengerId}/`);
                const data = res.data;
                setInitialPassengerData(data);
                setPassengerName(data.passenger_name || "");
                setPassengerPhone(data.phone || data.passenger_phone || "");
                
                setForm(prev => ({
                    ...prev,
                    purpose: data.is_ltc_eligible ? "medical" : "non_medical",
                    special_needs: data.need_stair ? ["需要爬梯機"] : [],
                    special_notes: data.note || data.notes || "",
                    is_subsidized: false,
                    companions: [],
                }));
            } catch (err) { console.error('Failed to fetch passenger defaults:', err); }
        };
        fetchPassengerDefaults();
    }, [selectedPassengerId]);

    // --- Actions ---

    const updateField = useCallback((field, value) => {
        setForm(prev => {
            const next = { ...prev, [field]: value };
            if (field === 'pickup_date') {
                if (value.isSame(min24h, 'day') && next.pickup_time.isBefore(min24h)) {
                    next.pickup_time = min24h;
                    setTimeWarning(`預約需提前 24 小時`);
                    setTimeout(() => setTimeWarning(''), 3500);
                }
            }
            if (field === 'pickup_time' && value) {
                if (next.pickup_date.isSame(min24h, 'day') && value.isBefore(min24h)) {
                    setTimeWarning(`預約需提前 24 小時`);
                    setTimeout(() => setTimeWarning(''), 3500);
                }
            }
            return next;
        });
    }, [min24h]);

    const swapLocations = () => {
        setForm(prev => ({
            ...prev,
            pickup_location: prev.dropoff_location,
            pickup_lat: prev.dropoff_lat,
            pickup_lng: prev.dropoff_lng,
            dropoff_location: prev.pickup_location,
            dropoff_lat: prev.pickup_lat,
            dropoff_lng: prev.pickup_lng,
            pickup_category: prev.dropoff_category,
            dropoff_category: prev.pickup_category,
            pickup_description: prev.dropoff_description,
            dropoff_description: prev.pickup_description,
        }));
    };

    const toggleSpecialNeed = (tag) => {
        setForm(prev => {
            const current = prev.special_needs;
            const updated = current.includes(tag) ? current.filter(t => t !== tag) : [...current, tag];
            return { ...prev, special_needs: updated };
        });
    };

    const saveRide = async () => {
        const dateStr = dayjs(form.pickup_date).format('YYYY-MM-DD');
        const timeStr = dayjs(form.pickup_time).format('HH:mm');
        const companionIds = form.companions.map(c => c.id).filter(Boolean);
        const isLtcEligible = !!initialPassengerData?.is_ltc_eligible;

        const payload = {
            passenger: selectedPassengerId,
            ride_purpose: isLtcEligible ? form.purpose : "non_medical",
            ride_date: `${dateStr}T${timeStr}:00`,
            pickup_address: form.pickup_location,
            pickup_lat: form.pickup_lat,
            pickup_lng: form.pickup_lng,
            dropoff_address: form.dropoff_location,
            dropoff_lat: form.dropoff_lat,
            dropoff_lng: form.dropoff_lng,
            pickup_description: form.pickup_description,
            dropoff_description: form.dropoff_description,
            note: form.special_notes || "",
            need_stair: form.special_needs.includes("需要爬梯機"),
            status: "pending",
            ride_type: "go",
            companion_ids: companionIds, // 後端 perform_create 預期的是陣列
            is_subsidized: isLtcEligible ? form.is_subsidized : false,
        };

        const response = await axios.post(`/rides/`, payload);
        return response.data?.ride_id || response.data?.id || true;
    };

    const hasSpecialNeedsChanged = useCallback(() => {
        if (!initialPassengerData) return false;
        const initialNeedStair = initialPassengerData.need_stair || false;
        const currentNeedStair = form.special_needs.includes("需要爬梯機");
        const initialNotes = initialPassengerData.note || initialPassengerData.notes || "";
        const currentNotes = form.special_notes || "";
        return initialNeedStair !== currentNeedStair || initialNotes !== currentNotes;
    }, [initialPassengerData, form.special_needs, form.special_notes]);

    const handleSubmit = async () => {
        if (isSubmitting) return;
        setIsSubmitting(true);
        try {
            // Validation
            if (!form.pickup_location || !form.dropoff_location) {
                alert("請填寫完整的上下車地點");
                return;
            }

            const combinedTime = dayjs(form.pickup_date).hour(form.pickup_time.hour()).minute(form.pickup_time.minute());
            if (combinedTime.isBefore(dayjs().add(24, 'hour').subtract(1, 'minute'))) {
                alert("預約時間需在 24 小時之後");
                return;
            }

            // Sync Frequent Locations
            if (savePickupAsFrequent && form.pickup_location) {
                const pData = { name: form.pickup_category, address: form.pickup_location, lat: form.pickup_lat, lng: form.pickup_lng, detail: form.pickup_description, passenger: selectedPassengerId };
                if (selectedPickupLoc) await axios.patch(`/frequent-locations/${selectedPickupLoc.id}/`, pData);
                else await axios.post(`/frequent-locations/`, pData);
            }
            if (saveDropoffAsFrequent && form.dropoff_location) {
                const dData = { name: form.dropoff_category, address: form.dropoff_location, lat: form.dropoff_lat, lng: form.dropoff_lng, detail: form.dropoff_description, passenger: selectedPassengerId };
                if (selectedDropoffLoc) await axios.patch(`/frequent-locations/${selectedDropoffLoc.id}/`, dData);
                else await axios.post(`/frequent-locations/`, dData);
            }

            // Sync Special Needs to Profile
            if (syncToProfile && selectedPassengerId) {
                await axios.patch(`/passengers/${selectedPassengerId}/`, {
                    need_stair: form.special_needs.includes("需要爬梯機"),
                    note: form.special_notes
                });
            }

            const rideId = await saveRide();
            if (rideId) {
                // IMPORTANT: 使用 toISOString() 轉為標準 ISO 字串，這在傳遞過程中可以被安全序列化，
                // 且在 PendingRide 頁面重新用 dayjs 讀取時不會報錯。
                const passForm = {
                    ...form,
                    pickup_date: form.pickup_date.toISOString(),
                    pickup_time: form.pickup_time.toISOString(),
                    passenger_name: passengerName
                };
                navigate("/booking/pending", { state: { rideId, form: passForm } });
            }
        } catch (err) {
            console.error('Submission failed:', err);
            const serverMsg = err.response?.data?.error || err.response?.data?.message || "預約失敗，請稍後再試";
            alert(serverMsg);
        } finally {
            setIsSubmitting(false);
        }
    };

    return {
        form, setForm,
        step, setStep,
        selectedPassengerId, setSelectedPassengerId,
        passengerName, setPassengerName,
        passengerPhone, setPassengerPhone,
        initialPassengerData,
        isSubmitting,
        timeWarning,
        syncToProfile,
        setSyncToProfile,
        hasSpecialNeedsChanged,
        min24h,
        actions: {
            updateField,
            swapLocations,
            toggleSpecialNeed,
            handleSubmit,
        },
        frequentAction: {
            savePickupAsFrequent, setSavePickupAsFrequent,
            saveDropoffAsFrequent, setSaveDropoffAsFrequent,
            selectedPickupLoc, setSelectedPickupLoc,
            selectedDropoffLoc, setSelectedDropoffLoc
        }
    };
}
