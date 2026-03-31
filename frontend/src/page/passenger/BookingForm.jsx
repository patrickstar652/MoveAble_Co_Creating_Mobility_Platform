import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
    Calendar,
    Clock,
    MapPin,
    Users,
    ChevronLeft,
    Check,
    User,
    ArrowRightLeft,
    Map as MapIcon,
    Phone,
    Heart,
    Shield,
    Plus,
    X,
    FileText,
    Star,
    Accessibility,
    Home,
    Building2,
    MoreHorizontal,
    Send,
    History,
    RefreshCw,
    Search,
    Trash2,
    Edit2,
    ShieldAlert,
    ArrowUpDown,
    Sparkles,
    Navigation
} from "lucide-react";
import axios from "axios";
import dayjs from 'dayjs';
import 'dayjs/locale/zh-tw';
dayjs.locale('zh-tw');

import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { TimePicker } from '@mui/x-date-pickers/TimePicker';
import { renderTimeViewClock } from '@mui/x-date-pickers/timeViewRenderers';

import { useAuth } from "../../context/AuthContext";
import PassengerModal from "../../component/PassengerModal";
import LocationPicker from "../../component/LocationPicker";

// const API_BASE_URL = 'http://127.0.0.1:8000/api'; // 已由 AuthContext 全域設定，改用相對路徑即可

const normalizeCompanion = (comp) => {
    let rel = comp.relationship || '';
    let cName = comp.companion_name || comp.name || '';

    if (!cName && rel.includes('（') && rel.includes('）')) {
        const parts = rel.split('（');
        cName = parts[0];
        rel = parts[1].replace('）', '');
    } else if (!cName && rel) {
        cName = rel;
    }

    return {
        id: comp.companion_id || comp.id,
        user_id: comp.user_id || comp.user || null,
        passenger_id: comp.passenger_id || comp.passenger || null,
        name: cName || '未知',
        relationship: rel,
        phone: comp.companion_phone_number || comp.phone || ''
    };
};

export default function BookingForm() {
    const navigate = useNavigate();
    const location = useLocation();
    const { user } = useAuth();
    const currentUserId = user?.user_id || user?.id || null;

    const prefilledData = location.state || {};

    // ===== 乘客基本資料 =====
    const [passengerName, setPassengerName] = useState(user?.passenger_name || user?.name || "");
    const [passengerPhone, setPassengerPhone] = useState(user?.phone_number || "");
    const [availablePassengers, setAvailablePassengers] = useState([]);
    const [selectedPassengerId, setSelectedPassengerId] = useState(user?.passenger_id || null);
    const [showPassengerEditor, setShowPassengerEditor] = useState(false);
    const [passengerDraft, setPassengerDraft] = useState({ name: "", phone: "", notes: "", needStair: false });
    const [isSavingPassenger, setIsSavingPassenger] = useState(false);
    const [editingCompanionIndex, setEditingCompanionIndex] = useState(null);
    const [companionDraft, setCompanionDraft] = useState({ name: "", relationship: "", phone: "" });
    const [isSavingCompanion, setIsSavingCompanion] = useState(false);
    // ===== 歷史搭乘資料 =====

    // 若 AuthContext 載入時間較晚，確保能同步至本地 state
    useEffect(() => {
        if (user) {
            setPassengerName(user.passenger_name || user.name || "");
            setPassengerPhone(user.phone_number || "");
            setSelectedPassengerId(prev => prev || user.passenger_id || null);
        }
    }, [user]);

    // ===== 此次搭乘資料 (需24小時前預約) =====
    const getMin24h = () => {
        let minTime = dayjs().add(24, 'hour');
        // 四捨五入到最近的 10 分鐘
        const remainder = minTime.minute() % 10;
        if (remainder !== 0) {
            minTime = minTime.add(10 - remainder, 'minute');
        }
        return minTime;
    };
    const [min24h] = useState(() => getMin24h());

    const [form, setForm] = useState({
        pickup_date: prefilledData.date ? dayjs(prefilledData.date) : min24h,
        pickup_time: prefilledData.time ? dayjs(`2000-01-01T${prefilledData.time}`) : min24h,
        purpose: (prefilledData.purpose === 'medical' || prefilledData.purpose === '醫療') ? 'medical' : 'non_medical', // 修正為英文列舉值 (medical / non_medical)
        pickup_location: prefilledData.pickup || "",
        pickup_lat: null,
        pickup_lng: null,
        dropoff_location: prefilledData.dropoff || "",
        dropoff_lat: null,
        dropoff_lng: null,
        pickup_category: "住家", // 住家 / 醫院診所 (必填)
        dropoff_category: "醫院診所",
        pickup_description: "", // 地點詳述 (選填)
        dropoff_description: "",
        special_needs: [],
        special_notes: "",
        companions: [],
        is_subsidized: false, // 是否使用長照補助
    });

    const [step, setStep] = useState(1); // Wizard step state: 1: Who, 2: Route, 3: Details

    const [showMapPickup, setShowMapPickup] = useState(false);
    const [showMapDropoff, setShowMapDropoff] = useState(false);

    const [initialPassengerData, setInitialPassengerData] = useState(null);

    const [savePickupAsFrequent, setSavePickupAsFrequent] = useState(false);
    const [saveDropoffAsFrequent, setSaveDropoffAsFrequent] = useState(false);
    const [selectedPickupLoc, setSelectedPickupLoc] = useState(null); // 紀錄選取的常用地點物件
    const [selectedDropoffLoc, setSelectedDropoffLoc] = useState(null);

    // ===== 歷史行程與常用地點獲取 =====
    const [pastTrips, setPastTrips] = useState([]);
    const [commonLocations, setCommonLocations] = useState([]);
    const [locationSearchTerm, setLocationSearchTerm] = useState('');
    const [locationFilterTab, setLocationFilterTab] = useState('全部'); // 全部, 住家, 醫院診所, 其他
    const [editingLocation, setEditingLocation] = useState(null);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const userId = currentUserId;
                if (!userId) return;

                // 0. 取得同一登入帳號底下的所有乘客
                try {
                    const resPassengers = await axios.get(`/passengers/?user_id=${userId}`);
                    const apiPassengers = Array.isArray(resPassengers.data) ? resPassengers.data : [];
                    const fallbackPassenger = user?.passenger_id ? [{
                        passenger_id: user.passenger_id,
                        passenger_name: user.passenger_name || user.user_name || user.name || '本人',
                        phone: user.phone_number || '',
                        user_id: userId,
                    }] : [];
                    const passengers = apiPassengers.length > 0 ? apiPassengers : fallbackPassenger;
                    setAvailablePassengers(passengers);

                    if (passengers.length > 0) {
                        setSelectedPassengerId(prev => {
                            const hasPrev = passengers.some(p => p.passenger_id === prev);
                            if (hasPrev) return prev;

                            const hasUserDefault = passengers.some(p => p.passenger_id === user?.passenger_id);
                            if (hasUserDefault) return user?.passenger_id;

                            return passengers[0].passenger_id;
                        });
                    }
                } catch (err) {
                    console.error('[ERROR] 獲取乘客清單失敗:', err);
                    setAvailablePassengers([]);
                }

                // 1. 獲取此登入帳號的陪同者
                try {
                    const [resCompsByUser, resCompsByPassenger] = await Promise.all([
                        axios.get(`/companions/?user_id=${userId}`).catch(() => ({ data: [] })),
                        user?.passenger_id
                            ? axios.get(`/companions/?passenger_id=${user.passenger_id}`).catch(() => ({ data: [] }))
                            : Promise.resolve({ data: [] })
                    ]);

                    const mergedCompanions = [...(resCompsByUser.data || []), ...(resCompsByPassenger.data || [])];
                    const uniqueCompanions = Array.from(
                        new Map(
                            mergedCompanions
                                .filter(Boolean)
                                .map((comp) => [String(comp.companion_id || comp.id), comp])
                        ).values()
                    );
                    setProfileCompanions(uniqueCompanions.map(normalizeCompanion));
                } catch (err) {
                    console.error('獲取陪同者失敗:', err);
                    setProfileCompanions([]);
                }

                // 2. 獲取歷史已完成行程
                try {
                    const resRides = await axios.get(`/rides/?user_id=${userId}`);
                    const completed = (resRides.data || []).filter(r => r.status === 'completed');
                    setPastTrips(completed.map(r => ({
                        id: r.ride_id,
                        purpose: r.ride_purpose === 'medical' ? 'medical' : 'non_medical',
                        pickup_location: r.pickup_address || '',
                        pickup_description: r.pickup_description || '',
                        pickup_lat: r.pickup_lat,
                        pickup_lng: r.pickup_lng,
                        dropoff_location: r.dropoff_address || '',
                        dropoff_description: r.dropoff_description || '',
                        dropoff_lat: r.dropoff_lat,
                        dropoff_lng: r.dropoff_lng,
                        special_needs: r.need_stair ? ["需要爬梯機"] : [],
                        note: r.note || '',
                        companions: [],
                        date: r.ride_date ? r.ride_date.split('T')[0] : '',
                    })));
                } catch (err) {
                    console.error('獲取歷史行程失敗:', err);
                }

                // 3. 獲取常用地點
                try {
                    const resLocs = await axios.get(`/frequent-locations/?user_id=${userId}`);
                    const mappedLocs = (resLocs.data || []).map(loc => ({
                        id: loc.location_id,
                        label: loc.name,
                        address: loc.address,
                        lat: loc.lat,
                        lng: loc.lng,
                        description: loc.detail || '', // Detail maps to the UI "地點描述"
                        type: (loc.name.includes('醫院') || loc.name.includes('診所') || loc.name.includes('中心')) ? '醫院診所' : (loc.name.includes('其他') ? '其他' : '住家'),
                    }));
                    setCommonLocations(mappedLocs);
                } catch (err) {
                    console.error('獲取常用地點失敗:', err);
                }
            } catch (err) {
                console.error('獲取資料失敗:', err);
            }
        };
        fetchData();
    }, [currentUserId, user]);

    useEffect(() => {
        const fetchSelectedPassengerData = async () => {
            if (!selectedPassengerId) return;

            try {
                const profileRes = await axios.get(`/passengers/${selectedPassengerId}/`);
                const passengerData = profileRes.data;
                setInitialPassengerData(passengerData);
                setPassengerName(passengerData.passenger_name || "");
                setPassengerPhone(passengerData.phone || passengerData.passenger_phone || "");
                setPassengerDraft({
                    name: passengerData.passenger_name || "",
                    phone: passengerData.phone || passengerData.passenger_phone || "",
                    notes: passengerData.note || passengerData.notes || "",
                    needStair: Boolean(passengerData.need_stair),
                });

                setForm(prev => ({
                    ...prev,
                    purpose: passengerData.is_ltc_eligible ? "medical" : "non_medical",
                    is_subsidized: false, // 每次切換乘客預設不補助，由使用者自行勾選
                    special_needs: passengerData.need_stair ? ["需要爬梯機"] : [],
                    special_notes: passengerData.note || passengerData.notes || "",
                    companions: [],
                }));
                setShowPassengerEditor(false);
                setEditingCompanionIndex(null);
                setShowAddForm(false);
            } catch (err) {
                console.error('獲取選定乘客資料失敗:', err);
            }
        };

        fetchSelectedPassengerData();
    }, [selectedPassengerId]);

    const handleLocationSelectPickup = (loc) => {
        updateField('pickup_location', loc.address);
        updateField('pickup_lat', loc.lat);
        updateField('pickup_lng', loc.lng);
        setSelectedPickupLoc(null); // 從地圖選取，清空常用地點關聯
        setShowMapPickup(false);
    };

    const handleLocationSelectDropoff = (loc) => {
        updateField('dropoff_location', loc.address);
        updateField('dropoff_lat', loc.lat);
        updateField('dropoff_lng', loc.lng);
        setSelectedDropoffLoc(null); // 從地圖選取，清空常用地點關聯
        setShowMapDropoff(false);
    };

    const applyPastTrip = (trip) => {
        const canUseMedical = initialPassengerData?.is_ltc_eligible;
        setForm(prev => ({
            ...prev,
            purpose: canUseMedical ? trip.purpose : "non_medical",
            is_subsidized: false, // 安全起見，重新套用紀錄時由使用者自行決定是否補助
            pickup_location: trip.pickup_location,
            pickup_lat: trip.pickup_lat,
            pickup_lng: trip.pickup_lng,
            pickup_category: trip.pickup_category || (trip.pickup_location.includes('醫院') ? '醫院診所' : '住家'),
            pickup_description: trip.pickup_description,
            dropoff_location: trip.dropoff_location,
            dropoff_lat: trip.dropoff_lat,
            dropoff_lng: trip.dropoff_lng,
            dropoff_category: trip.dropoff_category || (trip.dropoff_location.includes('醫院') ? '醫院診所' : '住家'),
            dropoff_description: trip.dropoff_description,
            special_needs: [...trip.special_needs],
            special_notes: trip.note || "",
            companions: trip.companions.map(c => ({ ...c, fromProfile: false })),
        }));
    };

    const handleDeleteLocation = async (locId) => {
        if (!window.confirm("確定要刪除這個常用地點嗎？")) return;
        try {
            await axios.delete(`/frequent-locations/${locId}/`);
            setCommonLocations(prev => prev.filter(l => l.id !== locId));
            alert("已刪除常用地點");
        } catch (err) {
            console.error("刪除失敗", err);
            alert("刪除失敗，請稍後再試");
        }
    };

    const handleEditLocation = (loc) => {
        setEditingLocation({
            id: loc.id,
            label: loc.label,
            address: loc.address,
            description: loc.description
        });
    };

    const handleUpdateLocation = async (e) => {
        e.preventDefault();
        try {
            await axios.put(`/frequent-locations/${editingLocation.id}/`, {
                name: editingLocation.label,
                address: editingLocation.address,
                detail: editingLocation.description,
                passenger: selectedPassengerId // need to provide passenger required by serializer
            });
            // Update local state
            setCommonLocations(prev => prev.map(l => {
                if (l.id === editingLocation.id) {
                    return {
                        ...l,
                        label: editingLocation.label,
                        address: editingLocation.address,
                        description: editingLocation.description,
                        type: (editingLocation.label.includes('醫院') || editingLocation.label.includes('診所') || editingLocation.label.includes('中心')) ? '醫院診所' : (editingLocation.label.includes('其他') ? '其他' : '住家')
                    };
                }
                return l;
            }));
            setEditingLocation(null);
            alert("更新成功");
        } catch (err) {
            console.error("更新失敗", err);
            alert("更新失敗，請檢查輸入或稍後再試");
        }
    }

    const RELATIONSHIPS = ['本人', '子女', '配偶', '父母', '兄弟姊妹', '朋友', '看護', '其他'];
    const SPECIAL_NEEDS_OPTIONS = ['需要爬梯機'];

    // ===== 陪同者管理 =====
    const [profileCompanions, setProfileCompanions] = useState([]);
    const [showAddForm, setShowAddForm] = useState(false);
    const [newCompanion, setNewCompanion] = useState({ name: "", relationship: "", phone: "", saveToProfile: true });
    const [timeWarning, setTimeWarning] = useState('');

    const updateField = (field, value) => {
        setForm(prev => {
            const next = { ...prev, [field]: value };

            // 日期變動：如果低於 24h 的 min 時間，給予提示
            if (field === 'pickup_date') {
                if (value === min24h.date && next.pickup_time && next.pickup_time < min24h.time) {
                    next.pickup_time = min24h.time;
                    setTimeWarning(`最早可預約時間已自動調整為 ${min24h.time}，預約需提前 24 小時`);
                    setTimeout(() => setTimeWarning(''), 3500);
                }
            }
            // 時間變動：只顯示警告，不強制覆寫 value 以免打斷原生時間選取器的滾輪操作
            if (field === 'pickup_time' && value) {
                if (next.pickup_date === min24h.date && value < min24h.time) {
                    setTimeWarning(`該時段在 24 小時內無法預約，請選擇 ${min24h.time} 之後的時間`);
                    setTimeout(() => setTimeWarning(''), 3500);
                }
            }
            return next;
        });
    };

    const toggleSpecialNeed = (tag) => {
        setForm(prev => {
            const current = prev.special_needs;
            const updated = current.includes(tag)
                ? current.filter(t => t !== tag)
                : [...current, tag];
            return { ...prev, special_needs: updated };
        });
    };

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

    const addProfileCompanion = (companion) => {
        const exists = form.companions.some(c => c.name === companion.name && c.phone === companion.phone);
        if (!exists) {
            setForm(prev => ({
                ...prev,
                companions: [...prev.companions, { ...companion, fromProfile: true }],
            }));
        }
    };

    const openPassengerEditor = () => {
        setPassengerDraft({
            name: passengerName || "",
            phone: passengerPhone || "",
            notes: form.special_notes || initialPassengerData?.note || initialPassengerData?.notes || "",
            needStair: form.special_needs.includes("需要爬梯機"),
        });
        setShowPassengerEditor(true);
    };

    const savePassengerProfile = async () => {
        if (!selectedPassengerId) return;

        try {
            setIsSavingPassenger(true);
            await axios.patch(`/passengers/${selectedPassengerId}/`, {
                passenger_name: passengerDraft.name,
                phone: passengerDraft.phone,
                note: passengerDraft.notes,
                need_stair: passengerDraft.needStair,
            });

            setPassengerName(passengerDraft.name);
            setPassengerPhone(passengerDraft.phone);
            setInitialPassengerData((prev) => ({
                ...(prev || {}),
                passenger_name: passengerDraft.name,
                phone: passengerDraft.phone,
                passenger_phone: passengerDraft.phone,
                note: passengerDraft.notes,
                notes: passengerDraft.notes,
                need_stair: passengerDraft.needStair,
            }));
            setAvailablePassengers((prev) => prev.map((passenger) => (
                passenger.passenger_id === selectedPassengerId
                    ? { ...passenger, passenger_name: passengerDraft.name, phone: passengerDraft.phone }
                    : passenger
            )));
            setForm((prev) => ({
                ...prev,
                special_notes: passengerDraft.notes,
                special_needs: passengerDraft.needStair ? ["需要爬梯機"] : [],
            }));
            setShowPassengerEditor(false);
        } catch (err) {
            console.error("更新乘客資料失敗:", err);
            alert("更新乘客資料失敗，請稍後再試");
        } finally {
            setIsSavingPassenger(false);
        }
    };

    const openCompanionEditor = (index) => {
        const companion = form.companions[index];
        if (!companion) return;
        setCompanionDraft({
            name: companion.name || "",
            relationship: companion.relationship || "",
            phone: companion.phone || "",
        });
        setEditingCompanionIndex(index);
    };

    const saveCompanionProfile = async () => {
        if (editingCompanionIndex === null) return;

        const targetCompanion = form.companions[editingCompanionIndex];
        if (!targetCompanion) return;

        try {
            setIsSavingCompanion(true);

            if (targetCompanion.id) {
                await axios.patch(`/companions/${targetCompanion.id}/`, {
                    user: currentUserId,
                    passenger: selectedPassengerId,
                    companion_name: companionDraft.name,
                    companion_phone_number: companionDraft.phone,
                    relationship: companionDraft.relationship,
                });
            }

            setForm((prev) => ({
                ...prev,
                companions: prev.companions.map((companion, index) => (
                    index === editingCompanionIndex
                        ? {
                            ...companion,
                            name: companionDraft.name,
                            relationship: companionDraft.relationship,
                            phone: companionDraft.phone,
                        }
                        : companion
                )),
            }));
            setProfileCompanions((prev) => prev.map((companion) => (
                companion.id === targetCompanion.id
                    ? {
                        ...companion,
                        name: companionDraft.name,
                        relationship: companionDraft.relationship,
                        phone: companionDraft.phone,
                    }
                    : companion
            )));
            setEditingCompanionIndex(null);
        } catch (err) {
            console.error("更新陪同者資料失敗:", err);
            alert("更新陪同者資料失敗，請稍後再試");
        } finally {
            setIsSavingCompanion(false);
        }
    };

    const addNewCompanion = async () => {
        if (newCompanion.name.trim() && newCompanion.phone.trim()) {
            const toAdd = { ...newCompanion, name: newCompanion.name.trim(), fromProfile: false };

            // 為了確保後台 RideCompanions 能正確建立，我們必須先將陪同者存入資料庫取得 ID
            try {
                const relationshipString = newCompanion.relationship || "其他";
                const response = await axios.post(`/companions/`, {
                    user_id: currentUserId,
                    passenger_id: selectedPassengerId,
                    companion_name: newCompanion.name.trim(),
                    companion_phone_number: newCompanion.phone.trim(),
                    relationship: relationshipString
                });

                if (response.data && response.data.companion_id) {
                    toAdd.id = response.data.companion_id;
                }

                // 重新獲取陪同者清單以更新 UI
                const resComps = await axios.get(`/companions/?user_id=${currentUserId}`);
                setProfileCompanions((resComps.data || []).map(normalizeCompanion));
            } catch (err) {
                console.error("無法建立陪同者紀錄:", err);
                alert("新增陪同者失敗，請稍後再試！");
                return;
            }

            setForm(prev => ({
                ...prev,
                companions: [...prev.companions, toAdd],
            }));
            setNewCompanion({ name: "", relationship: "", phone: "", saveToProfile: true });
            setShowAddForm(false);
        }
    };

    const removeCompanion = (index) => {
        setForm(prev => ({
            ...prev,
            companions: prev.companions.filter((_, i) => i !== index)
        }));
        if (editingCompanionIndex === index) setEditingCompanionIndex(null);
    };

    const updateCompanion = (index, field, value) => {
        setForm(prev => ({
            ...prev,
            companions: prev.companions.map((c, i) => i === index ? { ...c, [field]: value } : c)
        }));
    };

    const [showServiceModal, setShowServiceModal] = useState(false);
    const [syncToProfile, setSyncToProfile] = useState(false);
    const accountCompanions = profileCompanions.filter((companion) => {
        if (!currentUserId) return true;
        const matchesUser = companion.user_id && String(companion.user_id) === String(currentUserId);
        const matchesManagedPassenger = companion.passenger_id && availablePassengers.some(
            (passenger) => String(passenger.passenger_id) === String(companion.passenger_id)
        );
        return matchesUser || matchesManagedPassenger;
    });

    // ===== 常用地點彈窗控制 =====
    const [showLocationModal, setShowLocationModal] = useState(false);
    const [locationTarget, setLocationTarget] = useState('pickup'); // 'pickup' | 'dropoff'

    const openLocationModal = (target) => {
        setLocationTarget(target);
        setShowLocationModal(true);
    };

    const selectCommonLocation = (loc) => {
        if (locationTarget === 'pickup') {
            setForm(prev => ({
                ...prev,
                pickup_location: loc.address,
                pickup_lat: loc.lat,
                pickup_lng: loc.lng,
                pickup_category: loc.type,
                pickup_description: loc.description
            }));
            setSelectedPickupLoc(loc);
        } else {
            setForm(prev => ({
                ...prev,
                dropoff_location: loc.address,
                dropoff_lat: loc.lat,
                dropoff_lng: loc.lng,
                dropoff_category: loc.type,
                dropoff_description: loc.description
            }));
            setSelectedDropoffLoc(loc);
        }
        setShowLocationModal(false);
    };

    // 檢查上車點是否有修改 (相對於選取的常用地點)
    const hasPickupLocationChanged = () => {
        if (!selectedPickupLoc) return false;
        const currentCategory = form.pickup_category;
        const currentDescription = form.pickup_description || "";
        return currentCategory !== selectedPickupLoc.type || currentDescription !== selectedPickupLoc.description;
    };

    // 檢查下車點是否有修改 (相對於選取的常用地點)
    const hasDropoffLocationChanged = () => {
        if (!selectedDropoffLoc) return false;
        const currentCategory = form.dropoff_category;
        const currentDescription = form.dropoff_description || "";
        return currentCategory !== selectedDropoffLoc.type || currentDescription !== selectedDropoffLoc.description;
    };

    // 檢查是否有修改過特需資訊
    const hasSpecialNeedsChanged = () => {
        if (!initialPassengerData) return false;

        const initialNeedStair = initialPassengerData.need_stair || false;
        const currentNeedStair = form.special_needs.includes("需要爬梯機");

        const initialNotes = initialPassengerData.notes || "";
        const currentNotes = form.special_notes || "";

        return initialNeedStair !== currentNeedStair || initialNotes !== currentNotes;
    };

    // 儲存預約行程至資料庫
    const saveRide = async () => {
        try {
            const passengerId = selectedPassengerId;
            if (!passengerId) {
                alert("找不到乘客資訊，請重新登入");
                return false;
            }

            // 準備資料
            const dateStr = dayjs(form.pickup_date).format('YYYY-MM-DD');
            const timeStr = dayjs(form.pickup_time).format('HH:mm');
            const companionIds = form.companions.map(c => c.id).filter(Boolean);

            // 座標校驗 (安全起見)
            if (!form.pickup_lat || !form.pickup_lng || !form.dropoff_lat || !form.dropoff_lng) {
                console.warn("座標缺失，嘗試使用地點名稱:", { pickup: form.pickup_lat, dropoff: form.dropoff_lat });
            }

            // 終極防呆：若乘客無長照認證，強制為非醫療用途且無補助
            const isLtcEligible = !!initialPassengerData?.is_ltc_eligible;

            const payload = {
                passenger: passengerId,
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
                companion: companionIds.length > 0 ? companionIds[0] : null, // 主要陪同者
                companion_ids: companionIds, // 所有陪同者 (M2M)
                is_subsidized: isLtcEligible ? form.is_subsidized : false,
            };

            const response = await axios.post(`/rides/`, payload);
            return response.data?.ride_id || response.data?.id || true;
        } catch (err) {
            console.error("儲存預約失敗:", err);
            const errorData = err.response?.data;
            let errorMsg = "預約儲存失敗，請檢查資料或稍後再試";

            if (errorData) {
                if (typeof errorData === 'object') {
                    errorMsg = Object.entries(errorData)
                        .map(([field, msgs]) => `${field}: ${Array.isArray(msgs) ? msgs.join(', ') : msgs}`)
                        .join('\n');
                } else if (typeof errorData === 'string') {
                    errorMsg = errorData;
                }
            }

            alert(`❌ 預約失敗\n\n${errorMsg}`);
            return false;
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!form.pickup_category || !form.dropoff_category) {
            alert("請選擇上/下車地點類別");
            return;
        }

        if (syncToProfile && initialPassengerData) {
            try {
                await axios.patch(`/passengers/${initialPassengerData.passenger_id}/`, {
                    need_stair: form.special_needs.includes("需要爬梯機"),
                    notes: form.special_notes
                });
                console.log("已成功同步特需資訊至基本資料");
            } catch (err) {
                console.error("同步至基本資料失敗:", err);
            }
        }

        // 24小時預約檢查
        const combined = dayjs(form.pickup_date)
            .hour(dayjs(form.pickup_time).hour())
            .minute(dayjs(form.pickup_time).minute());
        const limitDateTime = dayjs().add(24, 'hour').subtract(1, 'minute'); // 寬限 1 分鐘避免邊界問題

        if (combined.isBefore(limitDateTime)) {
            alert("預約時間需在 24 小時之後，請重新選擇時間。");
            return;
        }

        // 同步新增至常用地點
        const passengerId = selectedPassengerId;
        if (passengerId) {
            try {
                if (savePickupAsFrequent && form.pickup_location) {
                    const pickupData = {
                        name: form.pickup_category,
                        address: form.pickup_location,
                        lat: form.pickup_lat,
                        lng: form.pickup_lng,
                        detail: form.pickup_description,
                        passenger: passengerId
                    };
                    if (selectedPickupLoc) {
                        await axios.patch(`/frequent-locations/${selectedPickupLoc.id}/`, pickupData);
                    } else {
                        await axios.post(`/frequent-locations/`, pickupData);
                    }
                }
                if (saveDropoffAsFrequent && form.dropoff_location) {
                    const dropoffData = {
                        name: form.dropoff_category,
                        address: form.dropoff_location,
                        lat: form.dropoff_lat,
                        lng: form.dropoff_lng,
                        detail: form.dropoff_description,
                        passenger: passengerId
                    };
                    if (selectedDropoffLoc) {
                        await axios.patch(`/frequent-locations/${selectedDropoffLoc.id}/`, dropoffData);
                    } else {
                        await axios.post(`/frequent-locations/`, dropoffData);
                    }
                }
            } catch (err) {
                console.error("儲存常用地點失敗:", err);
            }
        }

        setShowServiceModal(true);
    };

    const locationTypeOptions = [
        { value: "住家", icon: Home, label: "住家" },
        { value: "醫療診所", icon: Building2, label: "醫療診所" },
        { value: "其他", icon: MoreHorizontal, label: "其他" },
    ];

    // =========================================================================
    //  Helper Render Functions
    // =========================================================================

    const renderHeader = () => (
        <header className="bg-white/80 backdrop-blur-md border-b border-slate-100 px-5 py-4 sticky top-0 z-50">
            <div className="max-w-2xl mx-auto flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <button
                        onClick={() => step > 1 ? setStep(step - 1) : navigate(-1)}
                        className="p-2 rounded-xl border border-slate-100/50 hover:bg-slate-50 transition text-slate-500 bg-white/50 shadow-sm group"
                    >
                        <ChevronLeft size={20} className="group-hover:-translate-x-0.5 transition-transform" />
                    </button>
                    <div>
                        <h1 className="text-xl font-black text-slate-900 tracking-tight leading-none">
                            {step === 1 ? '選擇乘客' : step === 2 ? '要去哪裡？' : '行程細節'}
                        </h1>
                    </div>
                </div>

                {/* Progress Mini Dots (Mobile) */}
                <div className="flex gap-1.5 md:hidden">
                    {[1, 2, 3].map(s => (
                        <div key={s} className={`h-1.5 rounded-full transition-all duration-300 ${step === s ? 'w-6 bg-blue-600' : 'w-1.5 bg-slate-200'}`} />
                    ))}
                </div>
            </div>
        </header>
    );

    const renderStepIndicator = () => (
        <div className="hidden md:block max-w-2xl mx-auto mb-8">
            <div className="flex items-center justify-between px-2">
                {[
                    { s: 1, label: '乘車人員', icon: Users },
                    { s: 2, label: '時間地點', icon: MapPin },
                    { s: 3, label: '需求確認', icon: FileText }
                ].map((item, i) => (
                    <React.Fragment key={item.s}>
                        <div className="flex flex-col items-center gap-2 relative group">
                            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-500 ${step >= item.s
                                ? 'bg-blue-600 text-white shadow-lg shadow-blue-200 scale-110'
                                : 'bg-slate-100 text-slate-400'
                                }`}>
                                <item.icon size={22} strokeWidth={step === item.s ? 2.5 : 2} />
                            </div>
                            <span className={`text-[10px] font-black uppercase tracking-widest transition-colors ${step >= item.s ? 'text-blue-600' : 'text-slate-400'
                                }`}>
                                {item.label}
                            </span>
                            {step > item.s && (
                                <div className="absolute top-0 -right-1 w-5 h-5 bg-emerald-500 rounded-full border-2 border-white flex items-center justify-center text-white scale-90 animate-in zoom-in">
                                    <Check size={12} strokeWidth={4} />
                                </div>
                            )}
                        </div>
                        {i < 2 && (
                            <div className="flex-1 h-0.5 mx-4 bg-slate-100 relative overflow-hidden">
                                <div className={`absolute inset-0 bg-blue-600 transition-transform duration-700 ease-in-out origin-left ${step > item.s ? 'scale-x-100' : 'scale-x-0'
                                    }`} />
                            </div>
                        )}
                    </React.Fragment>
                ))}
            </div>
        </div>
    );

    const renderPassengerSection = () => (
        <section className="bg-white rounded-[2rem] shadow-xl shadow-slate-200/40 border border-slate-50 overflow-hidden">
            <div className="p-7">
                <div className="flex items-center justify-between mb-6">
                    <h3 className="text-base font-black text-slate-800 flex items-center gap-2">
                        <Users size={18} className="text-blue-500" /> 乘車人員
                    </h3>
                </div>

                <div className="space-y-6">
                    {/* 乘客選擇 */}
                    <div className="space-y-2">
                        <label className="text-xs font-black text-slate-500 uppercase tracking-wider ml-1">選擇預約乘客</label>
                        <select
                            value={selectedPassengerId || ""}
                            onChange={(e) => setSelectedPassengerId(Number(e.target.value))}
                            className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3.5 px-4 font-bold text-slate-800 outline-none focus:border-blue-300 focus:bg-white transition"
                        >
                            {availablePassengers.map((passenger) => (
                                <option key={passenger.passenger_id} value={passenger.passenger_id}>
                                    {passenger.passenger_name}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* 乘客卡片 */}
                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex items-center gap-4">
                        <div className="flex-1">
                            <div className="text-[11px] font-black text-slate-400 uppercase tracking-wider leading-none mb-1.5 flex items-center justify-between">
                                乘客姓名
                                {initialPassengerData?.is_ltc_eligible && (
                                    <div className="flex items-center gap-1 px-2 py-0.5 bg-emerald-50 border border-emerald-100 rounded-full text-[9px] font-black text-emerald-600 animate-in fade-in slide-in-from-right-2">
                                        <Shield size={10} fill="currentColor" className="opacity-20" /> 長照驗證
                                    </div>
                                )}
                            </div>
                            <div className="font-bold text-slate-800 text-lg">{passengerName}</div>
                            <div className="text-xs font-medium text-slate-400 flex items-center gap-1 mt-0.5">
                                <Phone size={10} /> {passengerPhone}
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={openPassengerEditor}
                            className="p-2.5 rounded-xl bg-white border border-slate-200 text-blue-600 shadow-sm hover:bg-blue-50 transition"
                        >
                            <Edit2 size={18} />
                        </button>
                    </div>

                    {showPassengerEditor && (
                        <div className="bg-blue-50/70 border border-blue-100 rounded-2xl p-4 space-y-4 animate-in zoom-in-95 duration-200">
                            <div className="flex items-center justify-between">
                                <div className="text-sm font-black text-slate-800">修改基本資料</div>
                                <X size={18} className="text-slate-400 cursor-pointer" onClick={() => setShowPassengerEditor(false)} />
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-slate-500 ml-1">姓名</label>
                                    <input
                                        type="text"
                                        value={passengerDraft.name}
                                        onChange={(e) => setPassengerDraft((prev) => ({ ...prev, name: e.target.value }))}
                                        className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-3 font-bold text-slate-800 text-sm"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-slate-500 ml-1">電話</label>
                                    <input
                                        type="tel"
                                        value={passengerDraft.phone}
                                        onChange={(e) => setPassengerDraft((prev) => ({ ...prev, phone: e.target.value }))}
                                        className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-3 font-bold text-slate-800 text-sm"
                                    />
                                </div>
                            </div>
                            <div className="space-y-1">
                                <label className="text-[10px] font-bold text-slate-500 ml-1">備註/身體狀況</label>
                                <textarea
                                    rows={3}
                                    value={passengerDraft.notes}
                                    onChange={(e) => setPassengerDraft((prev) => ({ ...prev, notes: e.target.value }))}
                                    className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-3 font-medium text-slate-800 text-sm resize-none"
                                />
                            </div>
                            <div className="flex items-center justify-between pt-1">
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={passengerDraft.needStair}
                                        onChange={(e) => setPassengerDraft((prev) => ({ ...prev, needStair: e.target.checked }))}
                                        className="rounded border-slate-300 text-blue-600"
                                    />
                                    <span className="text-xs font-bold text-slate-500">需要爬梯機</span>
                                </label>
                                <div className="flex gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setShowPassengerEditor(false)}
                                        className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-500 text-xs font-bold"
                                    >
                                        取消
                                    </button>
                                    <button
                                        type="button"
                                        onClick={savePassengerProfile}
                                        className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold shadow-md"
                                    >
                                        儲存
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Divider and Companion Section */}
                    {renderCompanionSection()}
                </div>
            </div>
        </section>
    );

    const renderHistorySection = () => (
        <section className="bg-white rounded-[2rem] shadow-xl shadow-slate-200/40 border border-slate-50 p-7">
            <h3 className="text-base font-black text-slate-800 flex items-center gap-2 mb-6">
                <History size={18} className="text-violet-500" /> 最近行程
            </h3>

            {pastTrips.length > 0 ? (
                <div className="flex gap-4 overflow-x-auto pb-2 -mx-2 px-2 no-scrollbar scroll-smooth">
                    {pastTrips.map(trip => (
                        <button
                            key={trip.id}
                            type="button"
                            onClick={() => applyPastTrip(trip)}
                            className="flex-shrink-0 w-64 bg-slate-50 border border-slate-100 rounded-2xl p-4 text-left shadow-sm hover:shadow-md hover:border-blue-100 transition-all group"
                        >
                            <div className="flex justify-between items-center mb-3">
                                <span className={`px-2.5 py-1 rounded-lg text-[10px] font-black ${trip.purpose === 'medical' ? 'bg-blue-100 text-blue-700' : 'bg-white text-slate-500'}`}>
                                    {trip.purpose === 'medical' ? '就醫' : '一般'}
                                </span>
                                <span className="text-[10px] font-bold text-slate-400">{trip.date}</span>
                            </div>
                            <div className="space-y-1.5 mb-3">
                                <div className="flex items-center gap-2">
                                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-400"></div>
                                    <div className="text-[11px] font-bold text-slate-600 truncate">{trip.pickup_location}</div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <div className="w-1.5 h-1.5 rounded-full bg-rose-400"></div>
                                    <div className="text-[11px] font-bold text-slate-600 truncate">{trip.dropoff_location}</div>
                                </div>
                            </div>
                            <div className="flex items-center justify-between pt-2 border-t border-slate-200/50">
                                <div className="flex -space-x-1">
                                    {trip.special_needs.slice(0, 3).map((need, i) => (
                                        <div key={i} className="w-5 h-5 rounded-full bg-orange-100 border border-white flex items-center justify-center text-[7px] text-orange-600 font-black">
                                            {need[0]}
                                        </div>
                                    ))}
                                </div>
                                <span className="text-[10px] font-bold text-blue-600 opacity-0 group-hover:opacity-100 transition-opacity">快速帶入</span>
                            </div>
                        </button>
                    ))}
                </div>
            ) : (
                <div className="text-center py-4 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                    <p className="text-xs font-bold text-slate-400">尚無成行程紀錄</p>
                </div>
            )}
        </section>
    );

    const renderJourneySection = () => (
        <section className="bg-white rounded-[2.5rem] p-8 shadow-2xl shadow-slate-200/50 border border-white relative overflow-hidden">
            <div className="absolute top-0 right-0 w-40 h-40 bg-blue-50/50 rounded-full blur-3xl -mr-16 -mt-16"></div>

            <div className="relative z-10 space-y-10">
                <div className="flex items-center justify-between">
                    <h3 className="text-lg font-black text-slate-800 flex items-center gap-2">
                        <MapPin size={20} className="text-blue-500" /> 行程路線
                    </h3>
                </div>

                {/* 乘車用途 (Move to top for clarity) */}
                {initialPassengerData?.is_ltc_eligible && (
                    <div className="p-1.5 bg-slate-100 rounded-2xl flex gap-1">
                        {[
                            { value: 'medical', label: '醫療', icon: '🏥' },
                            { value: 'non_medical', label: '非醫療', icon: '🚗' }
                        ].map(type => (
                            <button
                                key={type.value}
                                type="button"
                                onClick={() => {
                                    updateField('purpose', type.value);
                                    updateField('is_subsidized', type.value === 'medical');
                                }}
                                className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-black transition-all ${form.purpose === type.value
                                    ? 'bg-white text-blue-600 shadow-md scale-[1.02]'
                                    : 'text-slate-500 hover:text-slate-600'
                                    }`}
                            >
                                <span className="text-lg">{type.icon}</span>
                                {type.label}
                            </button>
                        ))}
                    </div>
                )}

                {/* Vertical Timeline Wrapper */}
                <div className="relative pl-10 space-y-10">
                    {/* The Connecting Line */}
                    <div className="absolute left-[15px] top-4 bottom-4 w-0.5 border-l-2 border-dashed border-slate-200"></div>

                    {/* 1. Date & Time */}
                    <div className="relative">
                        <div className="absolute -left-[35px] top-1 w-8 h-8 bg-blue-50 border-2 border-blue-500 rounded-full flex items-center justify-center text-blue-600 z-10 shadow-sm">
                            <Clock size={16} strokeWidth={3} />
                        </div>

                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <label className="text-xs font-black text-slate-400 uppercase tracking-widest">預約時間</label>
                                <span className="text-[10px] font-bold text-blue-500 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-100">需 24 小時前預約</span>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <DatePicker
                                    value={form.pickup_date}
                                    onChange={(val) => updateField('pickup_date', val)}
                                    minDate={min24h}
                                    format="YYYY / MM / DD"
                                    slotProps={{
                                        textField: {
                                            fullWidth: true,
                                            variant: 'outlined',
                                            sx: {
                                                '& .MuiOutlinedInput-root': {
                                                    backgroundColor: '#f8fafc',
                                                    borderRadius: '1rem',
                                                    height: '52px',
                                                    '& fieldset': { border: 'none' },
                                                    '&:hover': { backgroundColor: '#f1f5f9' },
                                                },
                                                '& .MuiOutlinedInput-input': { fontWeight: '800', color: '#1e293b', fontSize: '0.9rem' }
                                            }
                                        }
                                    }}
                                />
                                <TimePicker
                                    value={form.pickup_time}
                                    onChange={(val) => updateField('pickup_time', val)}
                                    minutesStep={10}
                                    viewRenderers={{ hours: renderTimeViewClock, minutes: renderTimeViewClock }}
                                    slotProps={{
                                        textField: {
                                            fullWidth: true,
                                            variant: 'outlined',
                                            sx: {
                                                '& .MuiOutlinedInput-root': {
                                                    backgroundColor: '#f8fafc',
                                                    borderRadius: '1rem',
                                                    height: '52px',
                                                    '& fieldset': { border: 'none' },
                                                    '&:hover': { backgroundColor: '#f1f5f9' },
                                                },
                                                '& .MuiOutlinedInput-input': { fontWeight: '800', color: '#1e293b', fontSize: '0.9rem' }
                                            }
                                        }
                                    }}
                                />
                            </div>
                            {timeWarning && (
                                <div className="flex items-center gap-2 py-2 px-3 bg-amber-50 rounded-xl border border-amber-100 animate-shake">
                                    <ShieldAlert size={14} className="text-amber-500" />
                                    <span className="text-[10px] font-black text-amber-700">{timeWarning}</span>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* 2. Pickup Location */}
                    <div className="relative">
                        <div className="absolute -left-[35px] top-1 w-8 h-8 bg-emerald-50 border-2 border-emerald-500 rounded-full flex items-center justify-center text-emerald-600 z-10 shadow-sm">
                            <Navigation size={16} strokeWidth={3} />
                        </div>

                        <div className="space-y-3">
                            <div className="flex items-center justify-between">
                                <label className="text-xs font-black text-slate-400 uppercase tracking-widest">起點 (上車)</label>
                                <button
                                    type="button"
                                    onClick={() => openLocationModal('pickup')}
                                    className="text-[11px] font-black text-blue-600 flex items-center gap-1 hover:underline"
                                >
                                    <Star size={12} fill="currentColor" /> 常用地點
                                </button>
                            </div>

                            <div className="flex gap-2">
                                <select
                                    value={form.pickup_category}
                                    onChange={(e) => updateField('pickup_category', e.target.value)}
                                    className="w-32 bg-slate-50 border-none rounded-xl py-2.5 px-3 text-xs font-black text-slate-700 focus:bg-white focus:ring-2 focus:ring-emerald-100 transition-all cursor-pointer"
                                >
                                    <option value="住家">🏠 住家</option>
                                    <option value="醫院診所">🏥 醫院</option>
                                    <option value="其他">📍 其他</option>
                                </select>
                                <div className="flex-1 relative group">
                                    <input
                                        type="text"
                                        readOnly
                                        value={form.pickup_location}
                                        onClick={() => setShowMapPickup(true)}
                                        placeholder="請選擇上車地點..."
                                        className="w-full bg-slate-50 border-none rounded-xl py-3 px-4 font-bold text-sm text-slate-800 transition-all cursor-pointer hover:bg-slate-100 focus:bg-white focus:ring-2 focus:ring-blue-100"
                                    />
                                </div>
                            </div>
                            <input
                                type="text"
                                value={form.pickup_description}
                                onChange={(e) => updateField('pickup_description', e.target.value)}
                                placeholder="補充說明 (如：A棟大門入口)"
                                className="w-full bg-slate-50/50 border border-slate-100 rounded-lg py-2 px-3 text-[11px] font-bold text-slate-500 outline-none focus:border-blue-200"
                            />

                            {/* Sync to Frequent Locations Checkbox (Pickup) */}
                            {((!selectedPickupLoc && form.pickup_location) || hasPickupLocationChanged()) && (
                                <label className="flex items-center gap-2 px-1 cursor-pointer group animate-in slide-in-from-top-1">
                                    <input
                                        type="checkbox"
                                        checked={savePickupAsFrequent}
                                        onChange={(e) => setSavePickupAsFrequent(e.target.checked)}
                                        className="w-3.5 h-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                                    />
                                    <span className="text-[10px] font-black text-blue-600 uppercase tracking-wider">
                                        {selectedPickupLoc ? "更新至常用地址" : "加入常用地點"}
                                    </span>
                                </label>
                            )}
                        </div>

                        {/* Swap Button (Absolute between Pickup and Dropoff) */}
                        <button
                            type="button"
                            onClick={swapLocations}
                            className="absolute -right-2 top-[100%] mt-5 z-20 w-10 h-10 bg-white border border-slate-100 shadow-lg rounded-full flex items-center justify-center text-blue-600 hover:scale-110 active:scale-95 transition-all group"
                        >
                            <ArrowUpDown size={18} className="group-hover:rotate-180 transition-transform duration-500" />
                        </button>
                    </div>

                    {/* 3. Dropoff Location */}
                    <div className="relative pt-2">
                        <div className="absolute -left-[35px] top-3 w-8 h-8 bg-rose-50 border-2 border-rose-500 rounded-full flex items-center justify-center text-rose-600 z-10 shadow-sm">
                            <MapPin size={16} strokeWidth={3} />
                        </div>

                        <div className="space-y-3">
                            <div className="flex items-center justify-between">
                                <label className="text-xs font-black text-slate-400 uppercase tracking-widest">終點 (下車)</label>
                                <button
                                    type="button"
                                    onClick={() => openLocationModal('dropoff')}
                                    className="text-[11px] font-black text-rose-600 flex items-center gap-1 hover:underline"
                                >
                                    <Star size={12} fill="currentColor" /> 常用地點
                                </button>
                            </div>

                            <div className="flex gap-2">
                                <select
                                    value={form.dropoff_category}
                                    onChange={(e) => updateField('dropoff_category', e.target.value)}
                                    className="w-32 bg-slate-50 border-none rounded-xl py-2.5 px-3 text-xs font-black text-slate-700 focus:bg-white focus:ring-2 focus:ring-rose-100 transition-all cursor-pointer"
                                >
                                    <option value="住家">🏠 住家</option>
                                    <option value="醫院診所">🏥 醫院</option>
                                    <option value="其他">📍 其他</option>
                                </select>
                                <div className="flex-1 relative group">
                                    <input
                                        type="text"
                                        readOnly
                                        value={form.dropoff_location}
                                        onClick={() => setShowMapDropoff(true)}
                                        placeholder="要去哪裡？"
                                        className="w-full bg-slate-50 border-none rounded-xl py-3 px-4 font-bold text-sm text-slate-800 transition-all cursor-pointer hover:bg-slate-100 focus:bg-white focus:ring-2 focus:ring-blue-100"
                                    />
                                </div>
                            </div>
                            <input
                                type="text"
                                value={form.dropoff_description}
                                onChange={(e) => updateField('dropoff_description', e.target.value)}
                                placeholder="補充說明 (如：診間、診所二樓)"
                                className="w-full bg-slate-50/50 border border-slate-100 rounded-lg py-2 px-3 text-[11px] font-bold text-slate-500 outline-none focus:border-blue-200"
                            />

                            {/* Sync to Frequent Locations Checkbox (Dropoff) */}
                            {((!selectedDropoffLoc && form.dropoff_location) || hasDropoffLocationChanged()) && (
                                <label className="flex items-center gap-2 px-1 cursor-pointer group animate-in slide-in-from-top-1">
                                    <input
                                        type="checkbox"
                                        checked={saveDropoffAsFrequent}
                                        onChange={(e) => setSaveDropoffAsFrequent(e.target.checked)}
                                        className="w-3.5 h-3.5 rounded border-slate-300 text-rose-600 focus:ring-rose-500 cursor-pointer"
                                    />
                                    <span className="text-[10px] font-black text-rose-600 uppercase tracking-wider">
                                        {selectedDropoffLoc ? "更新至常用地址" : "加入常用地點"}
                                    </span>
                                </label>
                            )}
                        </div>
                    </div>
                </div>

                {/* Subsidized Informative Box */}
                {form.purpose === 'medical' && (
                    <div className="flex items-center gap-4 p-4 bg-indigo-50 border border-indigo-100 rounded-2xl animate-in slide-in-from-top-2">
                        <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-indigo-500 shadow-sm border border-indigo-100">
                            <Shield size={20} />
                        </div>
                        <div>
                            <div className="text-sm font-black text-slate-800 leading-none mb-1">已套用長照交通補助</div>
                            <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">醫療用途行程符合補助資格</div>
                        </div>
                    </div>
                )}
            </div>
        </section>
    );

    const renderCompanionSection = () => (
        <div className="space-y-4 pt-4 border-t border-slate-100">
            <label className="text-xs font-black text-slate-500 uppercase tracking-wider ml-1">陪同者資訊</label>

            {form.companions.length > 0 && (
                <div className="space-y-2">
                    {form.companions.map((c, i) => (
                        <div key={i} className="bg-blue-50/50 rounded-2xl px-4 py-3 flex items-center justify-between border border-blue-100/50">
                            <div className="flex items-center gap-3">
                                <div>
                                    <div className="font-bold text-slate-700 text-sm">{c.name}</div>
                                    <div className="text-[10px] text-slate-400 font-bold">
                                        {c.relationship} {c.phone && `· ${c.phone}`}
                                    </div>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <button type="button" onClick={() => openCompanionEditor(i)} className="p-2 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors">
                                    <Edit2 size={14} />
                                </button>
                                <button type="button" onClick={() => removeCompanion(i)} className="p-2 text-slate-400 hover:text-red-500 rounded-lg transition-colors">
                                    <X size={16} />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {accountCompanions.length > 0 && (
                <div className="flex flex-wrap gap-2">
                    {accountCompanions.map((pc, i) => {
                        const isAdded = form.companions.some(c => c.name === pc.name && c.phone === pc.phone);
                        return (
                            <button
                                key={pc.id || i}
                                type="button"
                                onClick={() => !isAdded && addProfileCompanion(pc)}
                                disabled={isAdded}
                                className={`flex items-center gap-2 px-3 py-2 rounded-xl border-2 text-[11px] font-black transition-all ${isAdded
                                    ? 'border-blue-100 bg-blue-50 text-blue-300'
                                    : 'border-dashed border-blue-200 bg-white hover:bg-blue-50 text-blue-600'
                                    }`}
                            >
                                {isAdded ? <Check size={12} /> : <User size={12} />}
                                {pc.name}
                            </button>
                        );
                    })}
                </div>
            )}

            {editingCompanionIndex !== null && (
                <div className="bg-white border-2 border-blue-100 rounded-[2rem] p-6 space-y-4 shadow-xl animate-in fade-in zoom-in-95">
                    <div className="flex items-center justify-between">
                        <div className="text-sm font-black text-slate-800">修改陪同者</div>
                        <X size={18} className="text-slate-400 cursor-pointer" onClick={() => setEditingCompanionIndex(null)} />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <input
                            type="text"
                            value={companionDraft.name}
                            onChange={(e) => setCompanionDraft(prev => ({ ...prev, name: e.target.value }))}
                            placeholder="姓名"
                            className="w-full bg-slate-50 border-none rounded-xl py-2.5 px-3 font-bold text-sm"
                        />
                        <select
                            value={companionDraft.relationship}
                            onChange={(e) => setCompanionDraft(prev => ({ ...prev, relationship: e.target.value }))}
                            className="w-full bg-slate-50 border-none rounded-xl py-2.5 px-3 font-bold text-sm"
                        >
                            <option value="">關係</option>
                            {RELATIONSHIPS.slice(1).map(rel => <option key={rel} value={rel}>{rel}</option>)}
                        </select>
                    </div>
                    <input
                        type="tel"
                        value={companionDraft.phone}
                        onChange={(e) => setCompanionDraft(prev => ({ ...prev, phone: e.target.value }))}
                        placeholder="電話"
                        className="w-full bg-slate-50 border-none rounded-xl py-2.5 px-3 font-bold text-sm"
                    />
                    <div className="flex gap-2">
                        <button type="button" onClick={() => setEditingCompanionIndex(null)} className="flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-500 font-bold text-xs">取消</button>
                        <button type="button" onClick={saveCompanionProfile} className="flex-1 py-2.5 rounded-xl bg-blue-600 text-white font-bold text-xs shadow-md">儲存修改</button>
                    </div>
                </div>
            )}

            {!showAddForm ? (
                <button
                    type="button"
                    onClick={() => setShowAddForm(true)}
                    className="w-full flex items-center justify-center gap-2 px-4 py-3.5 rounded-2xl border-2 border-dashed border-slate-200 bg-white hover:bg-slate-50 transition text-slate-400 text-xs font-black"
                >
                    <Plus size={16} /> 新增陪同者
                </button>
            ) : (
                <div className="bg-slate-50 rounded-[2rem] p-6 space-y-4 border border-slate-100 animate-in slide-in-from-top-4">
                    <div className="flex items-center justify-between">
                        <div className="text-xs font-black text-slate-500">新增陪同者</div>
                        <X size={18} className="text-slate-400 cursor-pointer" onClick={() => setShowAddForm(false)} />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <input
                            type="text"
                            value={newCompanion.name}
                            onChange={(e) => setNewCompanion(prev => ({ ...prev, name: e.target.value }))}
                            placeholder="姓名"
                            className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-3 font-bold text-sm"
                        />
                        <select
                            value={newCompanion.relationship}
                            onChange={(e) => setNewCompanion(prev => ({ ...prev, relationship: e.target.value }))}
                            className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-3 font-bold text-sm"
                        >
                            <option value="">關係</option>
                            {RELATIONSHIPS.slice(1).map(rel => <option key={rel} value={rel}>{rel}</option>)}
                        </select>
                    </div>
                    <input
                        type="tel"
                        value={newCompanion.phone}
                        onChange={(e) => setNewCompanion(prev => ({ ...prev, phone: e.target.value }))}
                        placeholder="電話"
                        className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-3 font-bold text-sm"
                    />
                    <label className="flex items-center gap-2 px-1 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={newCompanion.saveToProfile}
                            onChange={(e) => setNewCompanion(prev => ({ ...prev, saveToProfile: e.target.checked }))}
                            className="rounded border-slate-300 text-blue-600"
                        />
                        <span className="text-[10px] font-bold text-slate-400">儲存至常用名單</span>
                    </label>
                    <button
                        type="button"
                        onClick={addNewCompanion}
                        className="w-full bg-blue-600 text-white rounded-xl py-3 text-xs font-black shadow-lg hover:translate-y-[-2px] transition-all"
                    >
                        確認新增
                    </button>
                </div>
            )}
        </div>
    );

    const renderDetailsSection = () => (
        <div className="space-y-8">
            {/* Summary Ticket */}
            <section className="bg-white rounded-[2rem] border border-blue-100 shadow-xl shadow-blue-50/50 overflow-hidden relative group">
                {/* Decorative Elements */}
                <div className="absolute -top-10 -right-10 w-32 h-32 bg-blue-50 rounded-full blur-2xl group-hover:bg-blue-100 transition-colors"></div>
                <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-emerald-50 rounded-full blur-2xl"></div>

                <div className="relative p-8">
                    <h3 className="text-xs font-black text-blue-500 uppercase tracking-[0.2em] mb-6 flex items-center gap-2">
                        <Sparkles size={14} fill="currentColor" /> 行程摘要
                    </h3>

                    <div className="space-y-6">
                        {/* Summary: People */}
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-400">
                                <Users size={20} />
                            </div>
                            <div>
                                <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1.5">乘車人員</div>
                                <div className="font-black text-slate-800 flex items-center gap-2">
                                    {passengerName}
                                    {form.companions.length > 0 && (
                                        <span className="text-[10px] bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full">
                                            +{form.companions.length} 位陪同者
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Summary: Time & Purpose */}
                        <div className="grid grid-cols-2 gap-4">
                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600">
                                    <Calendar size={20} />
                                </div>
                                <div>
                                    <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1.5">預約時間</div>
                                    <div className="font-black text-slate-800 text-sm">
                                        {dayjs(form.pickup_date).format('MM/DD')} · {dayjs(form.pickup_time).format('HH:mm')}
                                    </div>
                                </div>
                            </div>
                            <div className="flex items-center gap-4">
                                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${form.purpose === 'medical' ? 'bg-indigo-50 text-indigo-600' : 'bg-slate-50 text-slate-500'}`}>
                                    {form.purpose === 'medical' ? <Shield size={20} /> : <Home size={20} />}
                                </div>
                                <div>
                                    <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1.5">行程用途</div>
                                    <div className={`font-black text-sm ${form.purpose === 'medical' ? 'text-indigo-600' : 'text-slate-800'}`}>
                                        {form.purpose === 'medical' ? '醫療' : '非醫療'}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Summary: Route */}
                        <div className="p-4 bg-slate-50 rounded-2xl space-y-3 border border-slate-100">
                            <div className="flex items-center gap-3">
                                <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                                <div className="flex-1 text-xs font-bold text-slate-600 truncate">{form.pickup_location}</div>
                            </div>
                            <div className="ml-[3px] border-l-2 border-dashed border-slate-200 h-3"></div>
                            <div className="flex items-center gap-3">
                                <div className="w-2 h-2 rounded-full bg-rose-500"></div>
                                <div className="flex-1 text-xs font-bold text-slate-600 truncate">{form.dropoff_location}</div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Details Input Section */}
            <section className="bg-white rounded-[2rem] shadow-xl shadow-slate-200/40 border border-slate-50 p-8 space-y-8">
                <h3 className="text-base font-black text-slate-800 flex items-center gap-2">
                    <FileText size={18} className="text-orange-500" /> 特別備註
                </h3>

                {/* Special Needs Cards */}
                <div className="space-y-4">
                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">特殊需求 / 輔具</label>
                    <div className="grid grid-cols-2 gap-3">
                        {SPECIAL_NEEDS_OPTIONS.map(tag => (
                            <button
                                key={tag}
                                type="button"
                                onClick={() => toggleSpecialNeed(tag)}
                                className={`flex items-center gap-3 p-4 rounded-2xl border-2 transition-all group ${form.special_needs.includes(tag)
                                    ? 'bg-orange-50/50 border-orange-200 text-orange-600 scale-[1.02] shadow-sm'
                                    : 'bg-white border-slate-100 text-slate-400 hover:border-slate-200'
                                    }`}
                            >
                                <div className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors ${form.special_needs.includes(tag) ? 'bg-orange-600 text-white' : 'bg-slate-50 text-slate-400 group-hover:bg-slate-100'
                                    }`}>
                                    <Accessibility size={16} />
                                </div>
                                <span className="font-black text-sm">{tag}</span>
                                {form.special_needs.includes(tag) && <Check size={14} className="ml-auto" strokeWidth={3} />}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Notes Textarea */}
                <div className="space-y-4">
                    <div className="flex items-center justify-between ml-1">
                        <label className="text-xs font-black text-slate-400 uppercase tracking-widest">其他交代事項</label>
                        <span className="text-[10px] font-bold text-slate-300">選填</span>
                    </div>
                    <div className="relative group">
                        <textarea
                            value={form.special_notes}
                            onChange={(e) => updateField('special_notes', e.target.value)}
                            placeholder="例如：氣味敏感..."
                            rows={4}
                            className="w-full bg-slate-50 border-none rounded-[1.5rem] p-5 font-bold text-slate-600 text-sm resize-none focus:bg-white focus:ring-4 focus:ring-blue-100/50 transition-all placeholder:text-slate-300"
                        />
                        <div className="absolute right-4 bottom-4 text-[10px] font-black text-slate-300">
                            {form.special_notes.length} / 200
                        </div>
                    </div>

                    {hasSpecialNeedsChanged() && (
                        <label className="flex items-center gap-3 p-4 bg-blue-50 rounded-2xl border border-blue-100 cursor-pointer group animate-in slide-in-from-top-2">
                            <input
                                type="checkbox"
                                checked={syncToProfile}
                                onChange={(e) => setSyncToProfile(e.target.checked)}
                                className="w-5 h-5 rounded-md border-blue-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                            />
                            <div className="flex flex-col">
                                <span className="text-xs font-black text-blue-600">同步更新至乘客基本資料</span>
                                <span className="text-[10px] text-blue-400 font-bold uppercase tracking-wider">下次預約將自動填寫此需求</span>
                            </div>
                        </label>
                    )}
                </div>
            </section>
        </div>
    );

    const renderModals = () => {
        return (
            <>
                {/* 服務確認服務選單 */}
                {showServiceModal && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center px-6">
                        <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-md" onClick={() => setShowServiceModal(false)}></div>
                        <div className="bg-white rounded-[2.5rem] w-full max-w-sm p-8 shadow-2xl relative z-10 animate-in zoom-in-95 duration-300">
                            <div className="text-center space-y-4">
                                <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center mx-auto text-blue-600 mb-6">
                                    <Sparkles size={40} />
                                </div>
                                <h3 className="text-2xl font-black text-slate-900">需要加值服務嗎？</h3>
                                <p className="text-slate-500 font-bold leading-relaxed">
                                    我們提供專業的<span className="text-blue-600">陪同就醫</span>與<span className="text-blue-600">環境清潔</span>服務，讓您的行程更輕鬆舒心。
                                </p>
                            </div>
                            <div className="flex gap-3 mt-8">
                                <button
                                    onClick={async () => {
                                        const rideId = await saveRide();
                                        if (rideId) {
                                            setShowServiceModal(false);
                                            navigate("/booking/pending", { state: { rideId, form } });
                                        }
                                    }}
                                    className="flex-1 py-4 rounded-2xl bg-white border-2 border-slate-100 text-slate-400 font-black hover:bg-slate-50 transition"
                                >
                                    暫時不需要
                                </button>
                                <button
                                    onClick={async () => {
                                        const rideId = await saveRide();
                                        if (rideId) {
                                            setShowServiceModal(false);
                                            alert("加值服務預約中...");
                                            navigate("/booking/pending", { state: { rideId, form } });
                                        }
                                    }}
                                    className="flex-1 py-4 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-700 text-white font-black shadow-lg shadow-blue-200 hover:scale-[1.02] transition-transform"
                                >
                                    是的，我需要
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* 常用地點快選 */}
                {showLocationModal && (
                    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center">
                        <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setShowLocationModal(false)}></div>
                        <div className="bg-white rounded-t-[2.5rem] sm:rounded-[2.5rem] w-full max-w-md p-6 shadow-2xl relative z-10 animate-in slide-in-from-bottom-10 sm:zoom-in-95 duration-300 flex flex-col max-h-[85vh]">
                            <div className="flex items-center justify-between mb-6">
                                <h3 className="text-xl font-black text-slate-900 flex items-center gap-2">
                                    <Star size={24} className="text-yellow-400" fill="currentColor" /> 常用地點
                                </h3>
                                <button onClick={() => setShowLocationModal(false)} className="p-2 bg-slate-50 rounded-full text-slate-400">
                                    <X size={24} />
                                </button>
                            </div>
                            <div className="space-y-4 overflow-y-auto pr-2 custom-scrollbar flex-grow">
                                {commonLocations
                                    .filter(loc => form.purpose !== 'medical' || loc.type !== '其他')
                                    .map((loc, idx) => (
                                        <div key={loc.id || idx} className="relative group border-2 border-slate-50 rounded-2xl p-4 hover:border-blue-100 hover:bg-blue-50/30 transition-all cursor-pointer">
                                            <div className="flex items-center gap-3 mb-2" onClick={() => selectCommonLocation(loc)}>
                                                <div className={`p-2.5 rounded-xl ${loc.type === '住家' ? 'bg-emerald-50 text-emerald-600' : (loc.type === '醫院診所' ? 'bg-blue-50 text-blue-600' : 'bg-orange-50 text-orange-600')}`}>
                                                    {loc.type === '住家' ? <Home size={18} /> : <Building2 size={18} />}
                                                </div>
                                                <div className="font-black text-slate-800">{loc.label}</div>
                                            </div>
                                            <div className="text-xs text-slate-500 font-bold ml-11 line-clamp-2" onClick={() => selectCommonLocation(loc)}>{loc.address}</div>
                                            <div className="absolute top-4 right-4 flex gap-2">
                                                <button onClick={(e) => { e.stopPropagation(); handleEditLocation(loc); }} className="p-1.5 bg-white text-slate-400 hover:text-blue-600 rounded-lg shadow-sm border border-slate-100"><Edit2 size={14} /></button>
                                                <button onClick={(e) => { e.stopPropagation(); handleDeleteLocation(loc.id); }} className="p-1.5 bg-white text-slate-400 hover:text-red-500 rounded-lg shadow-sm border border-slate-100"><Trash2 size={14} /></button>
                                            </div>
                                        </div>
                                    ))}
                            </div>
                        </div>
                    </div>
                )}

                {/* 編輯常用地點 */}
                {editingLocation && (
                    <div className="fixed inset-0 z-[110] flex items-center justify-center px-6">
                        <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setEditingLocation(null)}></div>
                        <div className="bg-white rounded-[2.5rem] w-full max-w-sm p-8 shadow-2xl relative z-10 animate-in zoom-in-95 duration-200">
                            <h3 className="text-xl font-black text-slate-900 mb-6 flex items-center gap-2">
                                <Edit2 size={24} className="text-blue-600" /> 編輯地點
                            </h3>
                            <form onSubmit={handleUpdateLocation} className="space-y-4">
                                <div className="space-y-1">
                                    <label className="text-[10px] font-black text-slate-400 ml-1">類別</label>
                                    <select required value={editingLocation.label} onChange={(e) => setEditingLocation(prev => ({ ...prev, label: e.target.value }))} className="w-full bg-slate-50 rounded-xl py-3 px-4 font-bold text-sm">
                                        <option value="住家">住家</option>
                                        <option value="醫院診所">醫院診所</option>
                                        <option value="其他">其他</option>
                                    </select>
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-black text-slate-400 ml-1">詳細地址</label>
                                    <input type="text" required value={editingLocation.address} onChange={(e) => setEditingLocation(prev => ({ ...prev, address: e.target.value }))} className="w-full bg-slate-50 rounded-xl py-3 px-4 font-bold text-sm" />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-black text-slate-400 ml-1">描述 (選填)</label>
                                    <input type="text" value={editingLocation.description} onChange={(e) => setEditingLocation(prev => ({ ...prev, description: e.target.value }))} className="w-full bg-slate-50 rounded-xl py-3 px-4 font-bold text-sm" />
                                </div>
                                <div className="flex gap-3 pt-4">
                                    <button type="button" onClick={() => setEditingLocation(null)} className="flex-1 py-3.5 bg-slate-100 text-slate-500 font-black rounded-2xl text-sm">取消</button>
                                    <button type="submit" className="flex-1 py-3.5 bg-blue-600 text-white font-black rounded-2xl text-sm shadow-lg">儲存</button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
            </>
        );
    };

    return (
        <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="zh-tw">
            <div className="min-h-screen bg-[#fdfdff] font-sans text-slate-900 selection:bg-blue-100 selection:text-blue-900 overflow-x-hidden">
                {renderHeader()}

                <main className="max-w-2xl mx-auto px-5 py-8 pb-32">
                    {renderStepIndicator()}

                    <form onSubmit={handleSubmit} className="space-y-10">
                        {/* Step 1: Who */}
                        {step === 1 && (
                            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                                {renderPassengerSection()}

                                <div className="pt-4">
                                    <button
                                        type="button"
                                        onClick={() => setStep(2)}
                                        className="w-full py-6 rounded-[2rem] bg-slate-900 text-white font-black text-xl shadow-xl hover:bg-slate-800 transition-all flex items-center justify-center gap-3 group"
                                    >
                                        下一步：設定行程
                                        <ArrowRightLeft className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* Step 2: Route */}
                        {step === 2 && (
                            <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
                                {renderHistorySection()}
                                {renderJourneySection()}

                                <div className="flex gap-4 pt-4">
                                    <button
                                        type="button"
                                        onClick={() => setStep(1)}
                                        className="flex-1 py-5 rounded-[2rem] bg-white border-2 border-slate-100 text-slate-500 font-black text-lg hover:bg-slate-50 transition-all"
                                    >
                                        回上一步
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            if (!form.pickup_location || !form.dropoff_location) {
                                                alert("請填寫上、下車地點");
                                                return;
                                            }
                                            setStep(3);
                                        }}
                                        className="flex-[2] py-5 rounded-[2rem] bg-blue-600 text-white font-black text-lg shadow-lg shadow-blue-100 hover:bg-blue-700 transition-all flex items-center justify-center gap-3 group"
                                    >
                                        下一步：需求細節
                                        <ArrowRightLeft className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* Step 3: Details */}
                        {step === 3 && (
                            <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
                                {renderDetailsSection()}

                                <div className="space-y-4 pt-4">
                                    <div className="flex gap-4">
                                        <button
                                            type="button"
                                            onClick={() => setStep(2)}
                                            className="flex-1 py-5 rounded-[2rem] bg-white border-2 border-slate-100 text-slate-500 font-black text-lg hover:bg-slate-50 transition-all"
                                        >
                                            修改行程
                                        </button>
                                        <button
                                            type="submit"
                                            className="flex-[2] py-5 rounded-[2rem] bg-gradient-to-r from-blue-600 to-indigo-700 text-white font-black text-xl shadow-2xl shadow-blue-200 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-3 group"
                                        >
                                            確認送出預約
                                            <Send className="w-5 h-5 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                                        </button>
                                    </div>
                                    <p className="text-center text-slate-400 text-[10px] font-bold uppercase tracking-widest">
                                        點擊送出即代表您同意本平台之 <span className="text-slate-600 underline">服務條款</span> 與 <span className="text-slate-600 underline">隱私權政策</span>
                                    </p>
                                </div>
                            </div>
                        )}
                    </form>
                </main>

                {renderModals()}

                {/* Map Pickers */}
                {showMapPickup && (
                    <LocationPicker
                        onClose={() => setShowMapPickup(false)}
                        onLocationSelect={handleLocationSelectPickup}
                        initialAddress={form.pickup_location}
                        initialLocation={form.pickup_lat ? { lat: form.pickup_lat, lng: form.pickup_lng } : null}
                    />
                )}
                {showMapDropoff && (
                    <LocationPicker
                        onClose={() => setShowMapDropoff(false)}
                        onLocationSelect={handleLocationSelectDropoff}
                        initialAddress={form.dropoff_location}
                        initialLocation={form.dropoff_lat ? { lat: form.dropoff_lat, lng: form.dropoff_lng } : null}
                    />
                )}
            </div>
        </LocalizationProvider>
    );
};
