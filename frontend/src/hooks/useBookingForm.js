import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import dayjs from "dayjs";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const STAIR_NEED_LABEL = "需要爬梯機";
const DEFAULT_PICKUP_CATEGORY = "住家";
const DEFAULT_DROPOFF_CATEGORY = "醫院診所";

const buildRidePayload = ({ form, selectedPassengerId, initialPassengerData }) => {
    const dateStr = dayjs(form.pickup_date).format("YYYY-MM-DD");
    const timeStr = dayjs(form.pickup_time).format("HH:mm");
    const companionIds = form.companions.map((companion) => companion.id).filter(Boolean);
    const isLtcEligible = !!initialPassengerData?.is_ltc_eligible;

    return {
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
        need_stair: form.special_needs.includes(STAIR_NEED_LABEL),
        status: "pending",
        ride_type: "go",
        companion_ids: companionIds,
        is_subsidized: isLtcEligible ? form.is_subsidized : false,
    };
};

export function useBookingForm(registry, options = {}) {
    const navigate = useNavigate();
    const location = useLocation();
    const { user: authUser } = useAuth();
    const {
        currentUser = authUser,
        prefilledData = location.state || {},
        prefillFromUser = true,
        initialSelectedPassengerId = prefillFromUser
            ? currentUser?.passenger_id || null
            : null,
        selectedPassengerIdState = null,
        onSaveRide = null,
        onSuccess = null,
    } = options;

    const [step, setStep] = useState(1);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [timeWarning, setTimeWarning] = useState("");
    const [syncToProfile, setSyncToProfile] = useState(false);

    const getMin24h = () => {
        let minTime = dayjs().add(24, "hour");
        const remainder = minTime.minute() % 10;
        if (remainder !== 0) minTime = minTime.add(10 - remainder, "minute");
        return minTime;
    };
    const [min24h] = useState(() => getMin24h());

    const [selectedPassengerIdInternal, setSelectedPassengerIdInternal] = useState(
        initialSelectedPassengerId,
    );
    const selectedPassengerId = selectedPassengerIdState?.value ?? selectedPassengerIdInternal;
    const setSelectedPassengerId = selectedPassengerIdState?.set ?? setSelectedPassengerIdInternal;

    const [passengerName, setPassengerName] = useState(
        prefillFromUser ? currentUser?.passenger_name || currentUser?.name || "" : "",
    );
    const [passengerPhone, setPassengerPhone] = useState(
        prefillFromUser ? currentUser?.phone_number || "" : "",
    );
    const [initialPassengerData, setInitialPassengerData] = useState(null);

    const initialPickupDate = prefilledData.date ? dayjs(prefilledData.date) : min24h;
    const initialPickupTime = prefilledData.time ? dayjs(`2000-01-01T${prefilledData.time}`) : min24h;

    const [form, setForm] = useState({
        pickup_date: initialPickupDate,
        pickup_time: initialPickupTime,
        purpose: prefilledData.purpose === "medical" || prefilledData.purpose === "就醫"
            ? "medical"
            : "non_medical",
        pickup_location: prefilledData.pickup || "",
        pickup_lat: prefilledData.pickupLat || null,
        pickup_lng: prefilledData.pickupLng || null,
        dropoff_location: prefilledData.dropoff || "",
        dropoff_lat: prefilledData.dropoffLat || null,
        dropoff_lng: prefilledData.dropoffLng || null,
        pickup_category: prefilledData.pickupCategory || DEFAULT_PICKUP_CATEGORY,
        dropoff_category: prefilledData.dropoffCategory || DEFAULT_DROPOFF_CATEGORY,
        pickup_description: "",
        dropoff_description: "",
        special_needs: [],
        special_notes: "",
        companions: [],
        is_subsidized: false,
        has_return_ride: false,
        special_note_tags: [],
    });

    const [selectedPickupLoc, setSelectedPickupLoc] = useState(null);
    const [selectedDropoffLoc, setSelectedDropoffLoc] = useState(null);
    const [savePickupAsFrequent, setSavePickupAsFrequent] = useState(false);
    const [saveDropoffAsFrequent, setSaveDropoffAsFrequent] = useState(false);

    useEffect(() => {
        if (!selectedPassengerId && registry.availablePassengers.length > 0) {
            setSelectedPassengerId(registry.availablePassengers[0].passenger_id);
        }
    }, [registry.availablePassengers, selectedPassengerId, setSelectedPassengerId]);

    useEffect(() => {
        if (currentUser && !selectedPassengerId && prefillFromUser) {
            setPassengerName(currentUser.passenger_name || currentUser.name || "");
            setPassengerPhone(currentUser.phone_number || "");
            setSelectedPassengerId(currentUser.passenger_id || null);
        }
    }, [currentUser, prefillFromUser, selectedPassengerId, setSelectedPassengerId]);

    useEffect(() => {
        const matchedPassenger = registry.availablePassengers.find(
            (passenger) => Number(passenger.passenger_id) === Number(selectedPassengerId),
        );
        if (!matchedPassenger) return;
        setPassengerName(matchedPassenger.passenger_name || "");
        setPassengerPhone(matchedPassenger.phone || matchedPassenger.passenger_phone || "");
    }, [registry.availablePassengers, selectedPassengerId]);

    useEffect(() => {
        const fetchPassengerDefaults = async () => {
            if (!selectedPassengerId) {
                setInitialPassengerData(null);
                return;
            }
            try {
                const res = await axios.get(`/passengers/${selectedPassengerId}/`);
                const data = res.data;
                setInitialPassengerData(data);
                setPassengerName(data.passenger_name || "");
                setPassengerPhone(data.phone || data.passenger_phone || "");

                setForm((prev) => ({
                    ...prev,
                    purpose: data.is_ltc_eligible ? "medical" : "non_medical",
                    special_needs: data.need_stair ? [STAIR_NEED_LABEL] : [],
                    special_notes: data.note || data.notes || "",
                    is_subsidized: data.is_ltc_eligible, // 醫療目的則補助為真
                    companions: [],
                }));
            } catch (err) {
                console.error("Failed to fetch passenger defaults:", err);
            }
        };
        fetchPassengerDefaults();
    }, [selectedPassengerId]);

    const updateField = useCallback((field, value) => {
        setForm((prev) => {
            const next = { ...prev, [field]: value };
            
            // 強制業務邏輯：勾選長照補助 = medical；不勾 = non_medical
            if (field === "is_subsidized") {
                next.purpose = value ? "medical" : "non_medical";
            }

            if (field === "pickup_date") {
                if (value.isSame(min24h, "day") && next.pickup_time.isBefore(min24h)) {
                    next.pickup_time = min24h;
                    setTimeWarning("乘車時間需至少於 24 小時後");
                    setTimeout(() => setTimeWarning(""), 3500);
                }
            }
            if (field === "pickup_time" && value) {
                if (next.pickup_date.isSame(min24h, "day") && value.isBefore(min24h)) {
                    setTimeWarning("乘車時間需至少於 24 小時後");
                    setTimeout(() => setTimeWarning(""), 3500);
                }
            }

            return next;
        });
    }, [min24h]);

    const swapLocations = () => {
        setForm((prev) => {
            const nextPickupLoc = prev.dropoff_location;
            const nextPickupLat = prev.dropoff_lat;
            const nextPickupLng = prev.dropoff_lng;
            const nextPickupCategory = prev.dropoff_category;
            const nextPickupDesc = prev.dropoff_description;

            const nextDropoffLoc = prev.pickup_location;
            const nextDropoffLat = prev.pickup_lat;
            const nextDropoffLng = prev.pickup_lng;
            const nextDropoffCategory = prev.pickup_category;
            const nextDropoffDesc = prev.pickup_description;

            const updateObj = {
                pickup_location: nextPickupLoc,
                pickup_lat: nextPickupLat,
                pickup_lng: nextPickupLng,
                dropoff_location: nextDropoffLoc,
                dropoff_lat: nextDropoffLat,
                dropoff_lng: nextDropoffLng,
                pickup_category: nextPickupCategory,
                dropoff_category: nextDropoffCategory,
                pickup_description: nextPickupDesc,
                dropoff_description: nextDropoffDesc,
            };

            return {
                ...prev,
                ...updateObj
            };
        });
    };

    const toggleSpecialNeed = (tag) => {
        setForm((prev) => {
            const current = prev.special_needs;
            const updated = current.includes(tag)
                ? current.filter((item) => item !== tag)
                : [...current, tag];
            return { ...prev, special_needs: updated };
        });
    };

    const saveRide = async () => {
        const tagsStr = form.special_note_tags?.map((t) => `[${t}]`).join(" ") || "";
        const combinedNotes = tagsStr
            ? `${tagsStr} ${form.special_notes || ""}`.trim()
            : (form.special_notes || "");

        const payload = buildRidePayload({ 
            form: { ...form, special_notes: combinedNotes }, 
            selectedPassengerId, 
            initialPassengerData 
        });

        if (onSaveRide) {
            return onSaveRide({
                payload,
                form: { ...form, special_notes: combinedNotes },
                selectedPassengerId,
                passengerName,
                initialPassengerData,
                registry,
            });
        }

        const response = await axios.post("/rides/", payload);
        return response.data?.ride_id || response.data?.id || true;
    };

    const saveAsFrequentRoute = async () => {
        if (!selectedPassengerId) {
            alert("請先選擇乘客");
            return;
        }
        if (!form.pickup_location || !form.dropoff_location) {
            alert("請先填寫起點與終點位置！");
            return;
        }

        try {
            const routeData = {
                passenger: selectedPassengerId,
                pickup_name: form.pickup_category || "住家",
                pickup_address: form.pickup_location,
                pickup_lat: form.pickup_lat,
                pickup_lng: form.pickup_lng,
                pickup_description: form.pickup_description || "",
                dropoff_name: form.dropoff_category || "醫院診所",
                dropoff_address: form.dropoff_location,
                dropoff_lat: form.dropoff_lat,
                dropoff_lng: form.dropoff_lng,
                dropoff_description: form.dropoff_description || "",
            };

            await axios.post("/frequent-routes/", routeData);
            alert("已成功加入常用行程！");
            
            if (registry && typeof registry.refreshRegistry === "function") {
                registry.refreshRegistry();
            }
        } catch (err) {
            console.error("Failed to save frequent route:", err);
            const serverMsg = err.response?.data?.error
                || err.response?.data?.message
                || "加入常用行程失敗，請稍後再試";
            alert(serverMsg);
        }
    };

    const saveAsFrequentLocation = async (type) => {
        if (!selectedPassengerId) {
            alert("請先選擇乘客");
            return;
        }

        const isPickup = type === 'pickup';
        const location = isPickup ? form.pickup_location : form.dropoff_location;
        const category = isPickup ? form.pickup_category : form.dropoff_category;
        const lat = isPickup ? form.pickup_lat : form.dropoff_lat;
        const lng = isPickup ? form.pickup_lng : form.dropoff_lng;
        const description = isPickup ? form.pickup_description : form.dropoff_description;

        if (!location) {
            alert(`請先選擇${isPickup ? '上車起點' : '下車終點'}位置！`);
            return;
        }

        try {
            const locationData = {
                passenger: selectedPassengerId,
                name: category || "其他",
                address: location,
                lat: lat,
                lng: lng,
                detail: description || "",
            };

            await axios.post("/frequent-locations/", locationData);
            alert("已成功加入常用地點！");

            if (registry && typeof registry.refreshRegistry === "function") {
                registry.refreshRegistry();
            }
        } catch (err) {
            console.error("Failed to save frequent location:", err);
            const serverMsg = err.response?.data?.error
                || err.response?.data?.message
                || "加入常用地點失敗，請稍後再試";
            alert(serverMsg);
        }
    };

    const hasSpecialNeedsChanged = useCallback(() => {
        if (!initialPassengerData) return false;
        const initialNeedStair = initialPassengerData.need_stair || false;
        const currentNeedStair = form.special_needs.includes(STAIR_NEED_LABEL);
        const initialNotes = initialPassengerData.note || initialPassengerData.notes || "";
        
        // 組合已選模板標籤與輸入的備註內容
        const tagsStr = form.special_note_tags?.map((t) => `[${t}]`).join(" ") || "";
        const currentNotes = tagsStr
            ? `${tagsStr} ${form.special_notes || ""}`.trim()
            : (form.special_notes || "");

        return initialNeedStair !== currentNeedStair || initialNotes !== currentNotes;
    }, [initialPassengerData, form.special_needs, form.special_notes, form.special_note_tags]);

    const handleSubmit = async () => {
        if (isSubmitting) return;
        setIsSubmitting(true);
        try {
            if (!selectedPassengerId) {
                alert("請先選擇乘客");
                return;
            }
            if (!form.pickup_location || !form.dropoff_location) {
                alert("請先填寫上車地點與下車地點");
                return;
            }

            const combinedTime = dayjs(form.pickup_date)
                .hour(form.pickup_time.hour())
                .minute(form.pickup_time.minute());
            if (combinedTime.isBefore(dayjs().add(24, "hour").subtract(1, "minute"))) {
                alert("乘車時間需至少於 24 小時後");
                return;
            }



            if (savePickupAsFrequent && form.pickup_location) {
                const pickupData = {
                    name: form.pickup_category,
                    address: form.pickup_location,
                    lat: form.pickup_lat,
                    lng: form.pickup_lng,
                    detail: form.pickup_description,
                    passenger: selectedPassengerId,
                };
                if (selectedPickupLoc) {
                    await axios.patch(`/frequent-locations/${selectedPickupLoc.id}/`, pickupData);
                } else {
                    await axios.post("/frequent-locations/", pickupData);
                }
            }

            if (saveDropoffAsFrequent && form.dropoff_location) {
                const dropoffData = {
                    name: form.dropoff_category,
                    address: form.dropoff_location,
                    lat: form.dropoff_lat,
                    lng: form.dropoff_lng,
                    detail: form.dropoff_description,
                    passenger: selectedPassengerId,
                };
                if (selectedDropoffLoc) {
                    await axios.patch(`/frequent-locations/${selectedDropoffLoc.id}/`, dropoffData);
                } else {
                    await axios.post("/frequent-locations/", dropoffData);
                }
            }

            const tagsStr = form.special_note_tags?.map((t) => `[${t}]`).join(" ") || "";
            const combinedNotes = tagsStr
                ? `${tagsStr} ${form.special_notes || ""}`.trim()
                : (form.special_notes || "");

            if (syncToProfile && selectedPassengerId) {
                await axios.patch(`/passengers/${selectedPassengerId}/`, {
                    need_stair: form.special_needs.includes(STAIR_NEED_LABEL),
                    note: combinedNotes,
                });
            }

            const rideId = await saveRide();
            if (rideId) {

                const passForm = {
                    ...form,
                    pickup_date: form.pickup_date.toISOString(),
                    pickup_time: form.pickup_time.toISOString(),
                    passenger_name: passengerName,
                    special_notes: combinedNotes,
                };

                if (onSuccess) {
                    onSuccess({ rideId, form: passForm });
                    return;
                }

                navigate("/booking/pending", { state: { rideId, form: passForm } });
            }
        } catch (err) {
            console.error("Submission failed:", err);
            const serverMsg = err.response?.data?.error
                || err.response?.data?.message
                || "建立行程失敗，請稍後再試";
            alert(serverMsg);
        } finally {
            setIsSubmitting(false);
        }
    };

    return {
        form,
        setForm,
        step,
        setStep,
        selectedPassengerId,
        setSelectedPassengerId,
        passengerName,
        setPassengerName,
        passengerPhone,
        setPassengerPhone,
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
            saveAsFrequentRoute,
            saveAsFrequentLocation,
        },
        frequentAction: {
            savePickupAsFrequent,
            setSavePickupAsFrequent,
            saveDropoffAsFrequent,
            setSaveDropoffAsFrequent,
            selectedPickupLoc,
            setSelectedPickupLoc,
            selectedDropoffLoc,
            setSelectedDropoffLoc,
        },
    };
}
