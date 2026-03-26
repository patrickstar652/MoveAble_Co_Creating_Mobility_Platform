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
    Map,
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
    Edit2
} from "lucide-react";
import axios from "axios";
import { useAuth } from "../../context/AuthContext";
import LocationPicker from "../../component/LocationPicker";

const API_BASE_URL = 'http://127.0.0.1:8000/api';

export default function BookingForm() {
    const navigate = useNavigate();
    const location = useLocation();
    const { user } = useAuth();

    const prefilledData = location.state || {};

    // ===== 乘客基本資料 =====
    const [passengerName, setPassengerName] = useState(user?.passenger_name || user?.name || "");
    const [passengerPhone, setPassengerPhone] = useState(user?.phone_number || "");
    // ===== 歷史搭乘資料 =====

    // 若 AuthContext 載入時間較晚，確保能同步至本地 state
    useEffect(() => {
        if (user) {
            setPassengerName(user.passenger_name || user.name || "");
            setPassengerPhone(user.phone_number || "");
        }
    }, [user]);

    // ===== 此次搭乘資料 (需24小時前預約) =====
    const getMin24h = () => {
        const formatter = new Intl.DateTimeFormat('en-US', {
            timeZone: 'Asia/Taipei',
            year: 'numeric', month: '2-digit', day: '2-digit',
            hour: 'numeric', minute: 'numeric',
            hour12: false
        });

        const now = new Date();
        const target = new Date(now.getTime() + 24 * 60 * 60 * 1000);

        let minutes = target.getMinutes();
        const remainder = minutes % 10;
        if (remainder !== 0) {
            target.setMinutes(minutes + (10 - remainder));
        }

        const parts = formatter.formatToParts(target);
        const findPart = (type) => parts.find(p => p.type === type)?.value;

        const year = findPart('year');
        const month = findPart('month');
        const day = findPart('day');
        let hour = findPart('hour');
        if (hour === '24') hour = '00';
        const minute = findPart('minute');

        return {
            date: `${year}-${month}-${day}`,
            time: `${hour.padStart(2, '0')}:${minute.padStart(2, '0')}`
        };
    };
    const [min24h] = useState(() => getMin24h());

    const [form, setForm] = useState({
        pickup_date: prefilledData.date || min24h.date,
        pickup_time: prefilledData.time || min24h.time,
        purpose: prefilledData.purpose || "醫療", // 醫療 / 非醫療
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
    });

    const [showMapPickup, setShowMapPickup] = useState(false);
    const [showMapDropoff, setShowMapDropoff] = useState(false);

    const [initialPassengerData, setInitialPassengerData] = useState(null);

    const [savePickupAsFrequent, setSavePickupAsFrequent] = useState(false);
    const [saveDropoffAsFrequent, setSaveDropoffAsFrequent] = useState(false);

    // ===== 歷史行程與常用地點獲取 =====
    const [pastTrips, setPastTrips] = useState([]);
    const [commonLocations, setCommonLocations] = useState([]);
    const [locationSearchTerm, setLocationSearchTerm] = useState('');
    const [locationFilterTab, setLocationFilterTab] = useState('全部'); // 全部, 住家, 醫院診所, 其他
    const [editingLocation, setEditingLocation] = useState(null);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const userId = user?.user_id || user?.id;
                if (!userId) return;

                // 0. 獲取完整乘客個人資料
                const passengerId = user?.passenger_id || user?.id; // 優先使用 passenger_id
                console.log('[DEBUG] 當前用戶資訊:', user);
                console.log('[DEBUG] 嘗試使用的 Passenger ID:', passengerId);

                if (passengerId) {
                    try {
                        const resProfile = await axios.get(`${API_BASE_URL}/passengers/${passengerId}/`);
                        console.log('[DEBUG] 獲取到的乘客資料:', resProfile.data);
                        if (resProfile.data) {
                            setInitialPassengerData(resProfile.data);
                            // 僅在表單尚未被使用者修改太多時（初始載入）自動帶入
                            setForm(prev => {
                                // 如果 notes 或 needs 已經有值且不等於初始值，可能使用者已經開始輸入，這時要小心
                                return {
                                    ...prev,
                                    special_needs: resProfile.data.need_stair ? ["需要爬梯機"] : [],
                                    special_notes: resProfile.data.notes || "",
                                };
                            });
                        }
                    } catch (err) {
                        console.error('[ERROR] 獲取乘客資料失敗:', err);
                        // Fallback: 如果直接 ID 不行，試著用 user_id 過濾 (如果後端支援)
                        // 目前後端可能不支援 ListPassengers 過濾 user_id，所以暫時只報錯
                    }
                } else {
                    console.warn('[WARN] 找不到 passenger_id 或 user_id，無法自動帶入個人資料');
                }

                // 1. 獲取歷史已完成行程
                try {
                    const resRides = await axios.get(`${API_BASE_URL}/rides/?user_id=${userId}`);
                    const completed = (resRides.data || []).filter(r => r.status === 'completed');
                    setPastTrips(completed.map(r => ({
                        id: r.ride_id,
                        purpose: r.ride_purpose === 'medical' ? '醫療' : '非醫療',
                        pickup_location: r.pickup_address || '',
                        pickup_description: r.pickup_description || '',
                        dropoff_location: r.dropoff_address || '',
                        dropoff_description: r.dropoff_description || '',
                        special_needs: r.need_stair ? ["需要爬梯機"] : [],
                        note: r.note || '',
                        companions: [],
                        date: r.ride_date ? r.ride_date.split('T')[0] : '',
                    })));
                } catch (err) {
                    console.error('獲取歷史行程失敗:', err);
                }

                // 2. 獲取常用地點
                try {
                    const resLocs = await axios.get(`${API_BASE_URL}/frequent-locations/?user_id=${userId}`);
                    const mappedLocs = (resLocs.data || []).map(loc => ({
                        id: loc.location_id,
                        label: loc.name,
                        address: loc.address,
                        description: loc.detail || '', // Detail maps to the UI "地點描述"
                        type: (loc.name.includes('醫院') || loc.name.includes('診所') || loc.name.includes('中心')) ? '醫院診所' : (loc.name.includes('其他') ? '其他' : '住家'),
                    }));
                    setCommonLocations(mappedLocs);
                } catch (err) {
                    console.error('獲取常用地點失敗:', err);
                }

                // 3. 獲取陪同者
                try {
                    const resComps = await axios.get(`${API_BASE_URL}/companions/?user_id=${userId}`);
                    const mappedComps = (resComps.data || []).map(comp => {
                        let rel = comp.relationship || '';
                        let cName = comp.companion_name || '';

                        // If companion_name is missing, try parsing from relationship (for legacy data)
                        if (!cName && rel.includes('（') && rel.includes('）')) {
                            const parts = rel.split('（');
                            cName = parts[0];
                            rel = parts[1].replace('）', '');
                        } else if (!cName && rel) {
                            cName = rel;
                        }

                        return {
                            id: comp.companion_id,
                            name: cName || '未知',
                            relationship: rel,
                            phone: comp.companion_phone_number || ''
                        };
                    });
                    setProfileCompanions(mappedComps);
                } catch (err) {
                    console.error('獲取陪同者失敗:', err);
                }

            } catch (err) {
                console.error('獲取資料失敗:', err);
            }
        };
        fetchData();
    }, [user]);

    const handleLocationSelectPickup = (loc) => {
        updateField('pickup_location', loc.address);
        updateField('pickup_lat', loc.lat);
        updateField('pickup_lng', loc.lng);
        setShowMapPickup(false);
    };

    const handleLocationSelectDropoff = (loc) => {
        updateField('dropoff_location', loc.address);
        updateField('dropoff_lat', loc.lat);
        updateField('dropoff_lng', loc.lng);
        setShowMapDropoff(false);
    };

    const applyPastTrip = (trip) => {
        setForm(prev => ({
            ...prev,
            purpose: trip.purpose,
            pickup_location: trip.pickup_location,
            pickup_category: trip.pickup_category || (trip.pickup_location.includes('醫院') ? '醫院診所' : '住家'),
            pickup_description: trip.pickup_description,
            dropoff_location: trip.dropoff_location,
            dropoff_category: trip.dropoff_category || (trip.dropoff_location.includes('醫院') ? '醫院診所' : '住家'),
            dropoff_description: trip.dropoff_description,
            special_needs: [...trip.special_needs],
            special_notes: trip.note || "",
            companions: trip.companions.map(c => ({ ...c, fromProfile: false })),
        }));
        // 同時確保基本資料同步
        setPassengerName(user?.passenger_name || user?.name || "");
        setPassengerPhone(user?.phone_number || "");
    };

    const handleDeleteLocation = async (locId) => {
        if (!window.confirm("確定要刪除這個常用地點嗎？")) return;
        try {
            await axios.delete(`${API_BASE_URL}/frequent-locations/${locId}/`);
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
            await axios.put(`${API_BASE_URL}/frequent-locations/${editingLocation.id}/`, {
                name: editingLocation.label,
                address: editingLocation.address,
                detail: editingLocation.description,
                passenger: user?.passenger_id || user?.id // need to provide passenger required by serializer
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
    const [editingCompanionIndex, setEditingCompanionIndex] = useState(null);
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
            dropoff_location: prev.pickup_location,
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

    const addNewCompanion = async () => {
        if (newCompanion.name.trim() && newCompanion.phone.trim()) {
            const toAdd = { ...newCompanion, name: newCompanion.name.trim(), fromProfile: false };

            if (user && user.user_id) {
                try {
                    let relationshipString = newCompanion.relationship || "其他";
                    const response = await axios.post(`${API_BASE_URL}/companions/`, {
                        user_id: user.user_id,
                        companion_name: newCompanion.name.trim(),
                        companion_phone_number: newCompanion.phone.trim(),
                        relationship: relationshipString
                    });

                    if (response.data && response.data.companion_id) {
                        toAdd.id = response.data.companion_id;
                    }

                    if (newCompanion.saveToProfile) {
                        const resComps = await axios.get(`${API_BASE_URL}/companions/?user_id=${user.user_id}`);
                        const mappedComps = (resComps.data || []).map(comp => {
                            let rel = comp.relationship || "";
                            let cName = comp.companion_name || "";

                            if (!cName && rel.includes("（") && rel.includes("）")) {
                                const parts = rel.split("（");
                                cName = parts[0];
                                rel = parts[1].replace("）", "");
                            } else if (!cName && rel) {
                                cName = rel;
                            }
                            return { id: comp.companion_id, name: cName || "未知", relationship: rel, phone: comp.companion_phone_number || "" };
                        });
                        setProfileCompanions(mappedComps);
                    }
                } catch (err) {
                    console.error("無法將陪同者儲存至基本資料", err);
                    alert("新增陪同者失敗，請稍後再試！");
                    return;
                }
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

    // ===== 常用地點彈窗控制 =====
    const [showLocationModal, setShowLocationModal] = useState(false);
    const [locationTarget, setLocationTarget] = useState('pickup'); // 'pickup' | 'dropoff'

    const openLocationModal = (target) => {
        setLocationTarget(target);
        setShowLocationModal(true);
    };

    const selectCommonLocation = (loc) => {
        if (locationTarget === 'pickup') {
            updateField('pickup_location', loc.address);
            updateField('pickup_lat', loc.lat);
            updateField('pickup_lng', loc.lng);
            updateField('pickup_category', loc.type === '住家' ? '住家' : '醫院診所');
            updateField('pickup_description', loc.description);
        } else {
            updateField('dropoff_location', loc.address);
            updateField('dropoff_lat', loc.lat);
            updateField('dropoff_lng', loc.lng);
            updateField('dropoff_category', loc.type === '住家' ? '住家' : '醫院診所');
            updateField('dropoff_description', loc.description);
        }
        setShowLocationModal(false);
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
            const passengerId = user?.passenger_id || user?.id;
            if (!passengerId) {
                alert("找不到乘客資訊，請重新登入");
                return false;
            }

            // 準備資料
            const payload = {
                passenger: passengerId,
                ride_purpose: form.purpose === '醫療' ? 'medical' : 'non_medical',
                ride_date: `${form.pickup_date}T${form.pickup_time}:00`,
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
                companion_ids: form.companions.map(c => c.id).filter(Boolean),
                is_subsidized: false,
            };

            const response = await axios.post(`${API_BASE_URL}/rides/`, payload);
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
                await axios.patch(`${API_BASE_URL}/passengers/${initialPassengerData.passenger_id}/`, {
                    need_stair: form.special_needs.includes("需要爬梯機"),
                    notes: form.special_notes
                });
                console.log("已成功同步特需資訊至基本資料");
            } catch (err) {
                console.error("同步至基本資料失敗:", err);
            }
        }

        // 24小時預約檢查
        const selectedDateTime = new Date(`${form.pickup_date}T${form.pickup_time}`);
        const limitDateTime = new Date(new Date().getTime() + 24 * 60 * 60 * 1000);

        if (selectedDateTime < limitDateTime) {
            alert("預約時間需在 24 小時之後，請重新選擇時間。");
            return;
        }

        // 同步新增至常用地點
        const passengerId = user?.passenger_id || user?.id; // Fallback for passenger_id
        if (passengerId) {
            try {
                if (savePickupAsFrequent && form.pickup_location) {
                    await axios.post(`${API_BASE_URL}/frequent-locations/`, {
                        name: form.pickup_category, // 以前端選擇的類別作為名稱一部份或直接傳類別名稱
                        address: form.pickup_location,
                        lat: form.pickup_lat,
                        lng: form.pickup_lng,
                        detail: form.pickup_description,
                        passenger: passengerId
                    });
                }
                if (saveDropoffAsFrequent && form.dropoff_location) {
                    await axios.post(`${API_BASE_URL}/frequent-locations/`, {
                        name: form.dropoff_category,
                        address: form.dropoff_location,
                        lat: form.dropoff_lat,
                        lng: form.dropoff_lng,
                        detail: form.dropoff_description,
                        passenger: passengerId
                    });
                }
            } catch (err) {
                console.error("儲存常用地點失敗:", err);
                // 不阻擋預約流程，只在 console 報錯
            }
        }

        setShowServiceModal(true);
    };

    const locationTypeOptions = [
        { value: "住家", icon: Home, label: "住家" },
        { value: "醫療診所", icon: Building2, label: "醫療診所" },
        { value: "其他", icon: MoreHorizontal, label: "其他" },
    ];

    return (
        <div className="min-h-screen bg-slate-50 pb-20 font-sans">
            {/* Header */}
            <header className="bg-white/80 backdrop-blur-md border-b border-slate-100 px-5 py-4 sticky top-0 z-50">
                <div className="max-w-2xl mx-auto flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <button onClick={() => navigate(-1)} className="p-2 rounded-xl hover:bg-slate-100 transition text-slate-500">
                            <ChevronLeft size={20} />
                        </button>
                        <h1 className="text-xl font-black text-slate-900 tracking-tight">預約行程</h1>
                    </div>
                    <div className="px-3 py-1 bg-blue-50 text-blue-600 rounded-full text-[10px] font-bold uppercase tracking-widest">
                        Demo Mode
                    </div>
                </div>
            </header>

            <main className="max-w-2xl mx-auto px-5 py-8">
                <form onSubmit={handleSubmit} className="space-y-6">

                    {/* ===================== Section 1: 乘客基本資料 ===================== */}
                    <div className="bg-white rounded-[2rem] shadow-xl shadow-slate-200/40 border border-slate-50 overflow-hidden">
                        <div className="p-7 pb-5">
                            <div className="flex items-center justify-between mb-5">
                                <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                                    <User size={14} className="text-blue-500" /> 乘客基本資料
                                </h3>
                            </div>

                            <div className="space-y-4">
                                {/* 乘客姓名 */}
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center text-white text-lg font-bold shadow-lg shadow-blue-200/50">
                                        {passengerName.charAt(0)}
                                    </div>
                                    <div className="flex-1">
                                        <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">乘客姓名</div>
                                        <div className="font-bold text-slate-800 text-lg">{passengerName}</div>
                                    </div>
                                </div>

                                {/* 乘客電話 */}
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-500">
                                        <Phone size={20} />
                                    </div>
                                    <div className="flex-1">
                                        <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">乘客電話</div>
                                        <div className="font-bold text-slate-800 text-lg">{passengerPhone}</div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* ===================== Section 2: 歷史搭乘資料 ===================== */}
                    <div className="bg-white rounded-[2rem] shadow-xl shadow-slate-200/40 border border-slate-50 p-7">
                        <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2 mb-5">
                            <FileText size={14} className="text-violet-500" /> 歷史搭乘紀錄
                        </h3>

                        {/* 歷史行程快速選取 (已完成行程) */}

                        {/* 歷史行程快速選取 (已完成行程) */}
                        {pastTrips.length > 0 && (
                            <div className="mt-2 text-slate-500">
                                <div className="flex items-center gap-2 mb-4 ml-1">
                                    <History size={16} className="text-blue-500" />
                                    <h2 className="text-[11px] font-black text-slate-800 uppercase tracking-wider">最近已完成行程 (快速套用)</h2>
                                </div>
                                <div className="flex gap-4 overflow-x-auto pb-4 -mx-2 px-2 no-scrollbar scroll-smooth">
                                    {pastTrips.map(trip => (
                                        <button
                                            key={trip.id}
                                            type="button"
                                            onClick={() => applyPastTrip(trip)}
                                            className="flex-shrink-0 w-64 bg-slate-50 border border-slate-100 rounded-2xl p-4 text-left shadow-sm hover:shadow-md hover:border-blue-100 transition-all active:scale-[0.98] group"
                                        >
                                            <div className="flex justify-between items-start mb-3">
                                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${trip.purpose === '醫療' ? 'bg-blue-100 text-blue-700' : 'bg-white text-slate-500 shadow-sm'}`}>
                                                    {trip.purpose}
                                                </span>
                                                <span className="text-[10px] font-medium text-slate-400">{trip.date}</span>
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
                                            <div className="flex items-center justify-between pt-2 border-t border-white/50">
                                                <div className="flex -space-x-1">
                                                    {trip.special_needs.slice(0, 2).map((need, i) => (
                                                        <div key={i} className="w-5 h-5 rounded-full bg-orange-100 border border-white flex items-center justify-center text-[8px] text-orange-600 font-bold">
                                                            {need[0]}
                                                        </div>
                                                    ))}
                                                    {trip.special_needs.length > 2 && (
                                                        <div className="w-5 h-5 rounded-full bg-slate-200 border border-white flex items-center justify-center text-[8px] text-slate-500 font-bold">
                                                            +{trip.special_needs.length - 2}
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="text-[10px] font-bold text-blue-600 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
                                                    套用 <Send size={10} />
                                                </div>
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* ===================== Section 3: 此次搭乘資料 ===================== */}
                    <div className="bg-white rounded-[2.5rem] p-8 shadow-2xl shadow-slate-200/50 border border-white relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-40 h-40 bg-blue-50/50 rounded-full blur-3xl -mr-16 -mt-16"></div>

                        <div className="relative z-10 space-y-8">
                            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                                <Map size={14} className="text-blue-500" /> 此次搭乘資料
                            </h3>

                            {/* 乘車用途 */}
                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">乘車用途</label>
                                <div className="flex gap-2 p-1 bg-slate-100 rounded-xl">
                                    <button
                                        type="button"
                                        onClick={() => updateField('purpose', '醫療')}
                                        className={`flex-1 px-4 py-2.5 rounded-lg text-sm font-bold transition-all ${form.purpose === '醫療' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500'}`}
                                    >🏥 醫療</button>
                                    <button
                                        type="button"
                                        onClick={() => updateField('purpose', '非醫療')}
                                        className={`flex-1 px-4 py-2.5 rounded-lg text-sm font-bold transition-all ${form.purpose === '非醫療' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500'}`}
                                    >🚗 非醫療</button>
                                </div>
                            </div>

                            {/* 日期 & 時間 */}
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between ml-1">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">乘車日期</label>
                                        <span className="text-[9px] font-bold text-blue-500 bg-blue-50 px-1.5 py-0.5 rounded">需24小時前預約</span>
                                    </div>
                                    <div className="relative group">
                                        <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
                                            <Calendar size={18} className="text-slate-300 group-focus-within:text-blue-500 transition-colors" />
                                        </div>
                                        <input
                                            type="date"
                                            value={form.pickup_date}
                                            min={min24h.date}
                                            onChange={(e) => updateField('pickup_date', e.target.value)}
                                            className="w-full bg-slate-50 border-2 border-transparent focus:border-blue-100 focus:bg-white rounded-2xl py-4 pl-12 pr-4 font-bold text-slate-800 transition-all outline-none"
                                        />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">乘車時間</label>
                                    <div className="relative group">
                                        <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
                                            <Clock size={18} className="text-slate-300 group-focus-within:text-blue-500 transition-colors" />
                                        </div>
                                        <input
                                            type="time"
                                            value={form.pickup_time}
                                            step="600"
                                            min={form.pickup_date === min24h.date ? min24h.time : undefined}
                                            onChange={(e) => updateField('pickup_time', e.target.value)}
                                            className="w-full bg-slate-50 border-2 border-transparent focus:border-blue-100 focus:bg-white rounded-2xl py-4 pl-12 pr-4 font-bold text-slate-800 transition-all outline-none"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* 24小時限制提示 */}
                            {timeWarning && (
                                <div className="flex items-center gap-2 px-4 py-3 bg-amber-50 border border-amber-200 rounded-2xl animate-in fade-in slide-in-from-top-2 duration-300">
                                    <span className="text-lg">⚠️</span>
                                    <span className="text-xs font-bold text-amber-700">{timeWarning}</span>
                                </div>
                            )}

                            {/* 上車地點 + 地點描述 */}
                            <div className="relative space-y-4">
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between ml-1">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">上車地點</label>
                                        <div className="flex gap-2">
                                            <button
                                                type="button"
                                                onClick={() => openLocationModal('pickup')}
                                                className="text-[10px] font-bold text-blue-600 bg-blue-50 hover:bg-blue-100 transition-colors px-2 py-0.5 rounded flex items-center gap-1"
                                            >
                                                <Star size={10} fill="currentColor" /> 常用地點
                                            </button>

                                        </div>
                                    </div>

                                    {/* 地點類別 (上車) */}
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">地點類別 (必填)</label>
                                        <div className="flex gap-2 p-1 bg-slate-100 rounded-xl">
                                            {['住家', '醫院診所'].map(cat => (
                                                <button
                                                    key={cat}
                                                    type="button"
                                                    onClick={() => updateField('pickup_category', cat)}
                                                    className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${form.pickup_category === cat ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-400'}`}
                                                >
                                                    {cat === '住家' ? '🏠 ' : '🏥 '}{cat}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="relative group">
                                        <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
                                            <div className="w-2 h-2 rounded-full bg-emerald-500 ring-4 ring-emerald-50"></div>
                                        </div>
                                        <input
                                            type="text"
                                            readOnly
                                            value={form.pickup_location}
                                            onClick={() => setShowMapPickup(true)}
                                            placeholder="從哪裡出發？(點擊選擇地址)"
                                            className="w-full bg-slate-50 border-2 border-transparent focus:border-blue-100 focus:bg-white rounded-2xl py-5 pl-12 pr-4 font-bold text-slate-800 transition-all outline-none placeholder:text-slate-300 cursor-pointer"
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest ml-1">地點描述 (如：大門口、巷口)</label>
                                        <input
                                            type="text"
                                            value={form.pickup_description}
                                            onChange={(e) => updateField('pickup_description', e.target.value)}
                                            placeholder="請輸入具體位置描述"
                                            className="w-full bg-slate-50/50 border border-slate-100 rounded-xl py-3 px-4 text-xs font-medium text-slate-600 outline-none"
                                        />
                                    </div>
                                    <label className="flex items-center gap-2 mt-2 ml-1 cursor-pointer w-max group">
                                        <div className="relative flex items-center justify-center w-4 h-4 rounded border-2 border-slate-300 group-hover:border-blue-500 transition-colors">
                                            <input
                                                type="checkbox"
                                                checked={savePickupAsFrequent}
                                                onChange={(e) => setSavePickupAsFrequent(e.target.checked)}
                                                className="absolute opacity-0 w-full h-full cursor-pointer peer"
                                            />
                                            <div className="w-2 h-2 rounded-sm bg-blue-600 scale-0 peer-checked:scale-100 transition-transform"></div>
                                        </div>
                                        <span className="text-xs font-semibold text-slate-500 select-none group-hover:text-slate-700 transition">將此地點加入常用清單</span>
                                    </label>
                                </div>

                                {/* Swap Button */}
                                <div className="flex justify-center">
                                    <button
                                        type="button"
                                        onClick={swapLocations}
                                        className="w-10 h-10 bg-white border border-slate-100 shadow-lg rounded-full flex items-center justify-center text-slate-400 hover:text-blue-600 hover:border-blue-100 transition-all active:scale-90"
                                    >
                                        <ArrowRightLeft size={18} className="rotate-90" />
                                    </button>
                                </div>

                                {/* 下車地點 + 地點描述 */}
                                <div className="space-y-3">
                                    <div className="flex items-center justify-between ml-1">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">下車地點</label>
                                        <div className="flex gap-2">
                                            <button
                                                type="button"
                                                onClick={() => openLocationModal('dropoff')}
                                                className="text-[10px] font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 transition-colors px-2 py-0.5 rounded flex items-center gap-1"
                                            >
                                                <Star size={10} fill="currentColor" /> 常用地點
                                            </button>

                                        </div>
                                    </div>

                                    {/* 地點類別 (下車) */}
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">地點類別 (必填)</label>
                                        <div className="flex gap-2 p-1 bg-slate-100 rounded-xl">
                                            {['住家', '醫院診所'].map(cat => (
                                                <button
                                                    key={cat}
                                                    type="button"
                                                    onClick={() => updateField('dropoff_category', cat)}
                                                    className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${form.dropoff_category === cat ? 'bg-white text-rose-600 shadow-sm' : 'text-slate-400'}`}
                                                >
                                                    {cat === '住家' ? '🏠 ' : '🏥 '}{cat}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="relative group">
                                        <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
                                            <div className="w-2 h-2 rounded-full bg-rose-500 ring-4 ring-rose-50"></div>
                                        </div>
                                        <input
                                            type="text"
                                            readOnly
                                            value={form.dropoff_location}
                                            onClick={() => setShowMapDropoff(true)}
                                            placeholder="要去哪裡？(點擊選擇地址)"
                                            className="w-full bg-slate-50 border-2 border-transparent focus:border-blue-100 focus:bg-white rounded-2xl py-5 pl-12 pr-4 font-bold text-slate-800 transition-all outline-none placeholder:text-slate-300 cursor-pointer"
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest ml-1">目的描述 (如：急診入口、後棟三樓)</label>
                                        <input
                                            type="text"
                                            value={form.dropoff_description}
                                            onChange={(e) => updateField('dropoff_description', e.target.value)}
                                            placeholder="請輸入具體目的描述"
                                            className="w-full bg-slate-50/50 border border-slate-100 rounded-xl py-3 px-4 text-xs font-medium text-slate-600 outline-none"
                                        />
                                    </div>
                                    <label className="flex items-center gap-2 mt-2 ml-1 cursor-pointer w-max group">
                                        <div className="relative flex items-center justify-center w-4 h-4 rounded border-2 border-slate-300 group-hover:border-blue-500 transition-colors">
                                            <input
                                                type="checkbox"
                                                checked={saveDropoffAsFrequent}
                                                onChange={(e) => setSaveDropoffAsFrequent(e.target.checked)}
                                                className="absolute opacity-0 w-full h-full cursor-pointer peer"
                                            />
                                            <div className="w-2 h-2 rounded-sm bg-blue-600 scale-0 peer-checked:scale-100 transition-transform"></div>
                                        </div>
                                        <span className="text-xs font-semibold text-slate-500 select-none group-hover:text-slate-700 transition">將此地點加入常用清單</span>
                                    </label>
                                </div>
                            </div>

                            {/* 特特需資訊 (標籤化) */}
                            <div className="space-y-3">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">特需資訊 / 身體狀況</label>
                                <div className="flex flex-wrap gap-2">
                                    {SPECIAL_NEEDS_OPTIONS.map(tag => (
                                        <button
                                            key={tag}
                                            type="button"
                                            onClick={() => toggleSpecialNeed(tag)}
                                            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${form.special_needs.includes(tag)
                                                ? 'bg-orange-100 text-orange-700 border-2 border-orange-200 shadow-sm'
                                                : 'bg-slate-50 text-slate-400 border-2 border-transparent hover:bg-slate-100'
                                                }`}
                                        >
                                            {tag}
                                        </button>
                                    ))}
                                </div>

                                {/* 備注 */}
                                <textarea
                                    value={form.special_notes}
                                    onChange={(e) => updateField('special_notes', e.target.value)}
                                    placeholder="如有其他特殊需求，請在此備注說明..."
                                    rows={3}
                                    className="w-full bg-slate-50 border-2 border-transparent focus:border-blue-100 focus:bg-white rounded-2xl py-3 px-4 font-medium text-slate-800 transition-all outline-none placeholder:text-slate-300 text-sm resize-none"
                                />

                                {/* 同步至基本資料勾選框 (僅在變動時顯示) */}
                                {hasSpecialNeedsChanged() && (
                                    <div className="flex items-center gap-2 mt-2 ml-1 animate-in slide-in-from-top-2 duration-300">
                                        <label className="relative flex items-center cursor-pointer group">
                                            <input
                                                type="checkbox"
                                                checked={syncToProfile}
                                                onChange={(e) => setSyncToProfile(e.target.checked)}
                                                className="peer sr-only"
                                            />
                                            <div className="w-5 h-5 bg-white border-2 border-slate-200 rounded-md peer-checked:bg-blue-600 peer-checked:border-blue-600 transition-all group-hover:border-blue-400"></div>
                                            <Check size={14} className="absolute left-[3px] text-white opacity-0 peer-checked:opacity-100 transition-opacity" />
                                            <span className="ml-3 text-sm font-bold text-slate-500 group-hover:text-blue-600 transition-colors">同步更新至基本資料</span>
                                        </label>
                                    </div>
                                )}
                            </div>

                            {/* 陪同者 */}
                            <div className="space-y-3">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">陪同者</label>

                                {/* 已加入的陪同者列表 */}
                                {form.companions.length > 0 && (
                                    <div className="space-y-2">
                                        {form.companions.map((c, i) => (
                                            <div key={i} className="bg-blue-50 rounded-xl px-4 py-3">
                                                <div className="flex items-center justify-between">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-9 h-9 bg-blue-200 rounded-lg flex items-center justify-center text-blue-600 text-sm font-bold">
                                                            {c.name.charAt(0)}
                                                        </div>
                                                        <div>
                                                            <div className="font-bold text-slate-700 text-sm">{c.name}</div>
                                                            <div className="text-[10px] text-slate-400">
                                                                {c.relationship && <span>{c.relationship}</span>}
                                                                {c.relationship && c.phone && <span> · </span>}
                                                                {c.phone && <span>{c.phone}</span>}
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        <button
                                                            type="button"
                                                            onClick={() => setEditingCompanionIndex(editingCompanionIndex === i ? null : i)}
                                                            className={`text-[10px] px-2 py-0.5 rounded-md font-bold transition-all ${editingCompanionIndex === i
                                                                ? 'bg-blue-600 text-white'
                                                                : 'bg-blue-100 text-blue-600 hover:bg-blue-200'
                                                                }`}
                                                        >
                                                            {editingCompanionIndex === i ? '完成' : '修改'}
                                                        </button>
                                                        <button type="button" onClick={() => removeCompanion(i)} className="text-slate-400 hover:text-red-500 transition">
                                                            <X size={16} />
                                                        </button>
                                                    </div>
                                                </div>
                                                {editingCompanionIndex === i && (
                                                    <div className="mt-3 pt-3 border-t border-blue-100 space-y-3">
                                                        <div className="space-y-1">
                                                            <label className="text-[10px] font-bold text-slate-500 ml-1">稱呼</label>
                                                            <input
                                                                type="text"
                                                                value={c.name}
                                                                onChange={(e) => updateCompanion(i, 'name', e.target.value)}
                                                                placeholder="姓名"
                                                                className="w-full bg-white border-2 border-blue-100 rounded-xl py-2 px-3 font-bold text-slate-800 outline-none focus:border-blue-300 transition text-sm"
                                                            />
                                                        </div>
                                                        <div className="grid grid-cols-2 gap-2">
                                                            <div className="space-y-1">
                                                                <label className="text-[10px] font-bold text-slate-500 ml-1">關係</label>
                                                                <select
                                                                    value={c.relationship || ''}
                                                                    onChange={(e) => updateCompanion(i, 'relationship', e.target.value)}
                                                                    className="w-full bg-white border-2 border-blue-100 rounded-xl py-2 px-3 font-bold text-slate-800 outline-none focus:border-blue-300 transition text-sm bg-white"
                                                                >
                                                                    <option value="">請選擇</option>
                                                                    {RELATIONSHIPS.slice(1).map(rel => <option key={rel} value={rel}>{rel}</option>)}
                                                                </select>
                                                            </div>
                                                            <div className="space-y-1">
                                                                <label className="text-[10px] font-bold text-slate-500 ml-1">電話</label>
                                                                <input
                                                                    type="tel"
                                                                    value={c.phone || ''}
                                                                    onChange={(e) => updateCompanion(i, 'phone', e.target.value)}
                                                                    placeholder="0912-345-678"
                                                                    className="w-full bg-white border-2 border-blue-100 rounded-xl py-2 px-3 font-bold text-slate-800 outline-none focus:border-blue-300 transition text-sm"
                                                                />
                                                            </div>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {/* 從基本資料帶入 */}
                                {profileCompanions.length > 0 && (
                                    <div className="space-y-2">
                                        <div className="text-[10px] font-bold text-slate-400 ml-1">從基本資料帶入</div>
                                        <div className="flex flex-wrap gap-2">
                                            {profileCompanions.map((pc, i) => {
                                                const isAdded = form.companions.some(c => c.name === pc.name && c.phone === pc.phone);
                                                return (
                                                    <button
                                                        key={pc.id || i}
                                                        type="button"
                                                        onClick={() => !isAdded && addProfileCompanion(pc)}
                                                        disabled={isAdded}
                                                        className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 text-sm font-bold transition-all ${isAdded
                                                            ? 'border-blue-300 bg-blue-50 text-blue-400 cursor-default'
                                                            : 'border-dashed border-blue-200 bg-blue-50/30 hover:bg-blue-100/50 text-blue-600'
                                                            }`}
                                                    >
                                                        {isAdded ? <Check size={14} /> : <User size={14} />}
                                                        {pc.name}{pc.relationship && `（${pc.relationship}）`}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}

                                {/* 新增陪同者按鈕 / 表單 */}
                                {!showAddForm ? (
                                    <button
                                        type="button"
                                        onClick={() => setShowAddForm(true)}
                                        className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl border-2 border-dashed border-slate-200 bg-white hover:bg-slate-50 transition text-slate-500 text-sm font-bold"
                                    >
                                        <Plus size={16} />
                                        新增陪同者
                                    </button>
                                ) : (
                                    <div className="bg-slate-50 rounded-2xl p-4 space-y-3 border border-slate-100">
                                        <div className="flex items-center justify-between">
                                            <div className="text-xs font-bold text-slate-500">新增陪同者</div>
                                            <button type="button" onClick={() => { setShowAddForm(false); setNewCompanion({ name: '', relationship: '', phone: '' }); }} className="text-slate-400 hover:text-slate-600 transition">
                                                <X size={16} />
                                            </button>
                                        </div>
                                        <input
                                            type="text"
                                            value={newCompanion.name}
                                            onChange={(e) => setNewCompanion(prev => ({ ...prev, name: e.target.value }))}
                                            placeholder="姓名"
                                            className="w-full bg-white border-2 border-transparent focus:border-blue-100 rounded-xl py-2.5 px-3 font-bold text-slate-800 transition-all outline-none placeholder:text-slate-300 text-sm"
                                        />
                                        <div className="grid grid-cols-2 gap-2">
                                            <select
                                                value={newCompanion.relationship}
                                                onChange={(e) => setNewCompanion(prev => ({ ...prev, relationship: e.target.value }))}
                                                className="w-full bg-white border-2 border-transparent focus:border-blue-100 rounded-xl py-2.5 px-3 font-bold text-slate-800 transition-all outline-none text-sm bg-white"
                                            >
                                                <option value="">關係 (如:兒子)</option>
                                                {RELATIONSHIPS.slice(1).map(rel => <option key={rel} value={rel}>{rel}</option>)}
                                            </select>
                                            <input
                                                type="tel"
                                                value={newCompanion.phone}
                                                onChange={(e) => setNewCompanion(prev => ({ ...prev, phone: e.target.value }))}
                                                placeholder="電話"
                                                className="w-full bg-white border-2 border-transparent focus:border-blue-100 rounded-xl py-2.5 px-3 font-bold text-slate-800 transition-all outline-none placeholder:text-slate-300 text-sm"
                                            />
                                        </div>
                                        <div className="flex items-center gap-2 px-1">
                                            <input
                                                type="checkbox"
                                                id="saveToProfile"
                                                checked={newCompanion.saveToProfile}
                                                onChange={(e) => setNewCompanion(prev => ({ ...prev, saveToProfile: e.target.checked }))}
                                                className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                            />
                                            <label htmlFor="saveToProfile" className="text-xs font-bold text-slate-500 cursor-pointer">
                                                加入常用陪同者
                                            </label>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={addNewCompanion}
                                            className="w-full py-2.5 bg-blue-600 text-white rounded-xl font-bold text-sm hover:bg-blue-700 transition shadow-lg shadow-blue-200 flex items-center justify-center gap-1"
                                        >
                                            <Plus size={14} />
                                            確認新增
                                        </button>
                                    </div>
                                )}
                                <p className="text-[10px] text-slate-400 font-medium ml-1">最多可加 3 位陪同者</p>
                            </div>


                        </div>
                    </div>

                    {/* ===================== Submit ===================== */}
                    <div className="pt-4">
                        <button
                            type="submit"
                            className="w-full group relative overflow-hidden bg-gradient-to-r from-blue-600 to-indigo-700 text-white py-6 rounded-[2rem] font-black text-2xl shadow-2xl shadow-blue-300 hover:scale-[1.02] active:scale-[0.98] transition-all"
                        >
                            <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                            <span className="relative z-10 flex items-center justify-center gap-4">
                                確認送出預約
                                <Send className="w-6 h-6" />
                            </span>
                        </button>
                        <p className="text-center mt-6 text-slate-400 text-xs font-medium">
                            點擊送出即代表您同意本平台之 <span className="underline decoration-slate-300">服務條款</span> 與 <span className="underline decoration-slate-300">隱私權政策</span>
                        </p>
                    </div>
                </form>
            </main>

            {/* 加值服務彈跳視窗 */}
            {showServiceModal && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm">
                    <div className="mx-5 max-w-sm w-full bg-white rounded-3xl shadow-2xl p-8 text-center space-y-6 animate-in fade-in zoom-in-95">
                        <div className="w-16 h-16 bg-blue-100 rounded-2xl flex items-center justify-center mx-auto">
                            <span className="text-3xl">🎁</span>
                        </div>
                        <div>
                            <h3 className="text-xl font-black text-slate-900 mb-2">加值服務</h3>
                            <p className="text-sm text-slate-500 font-medium leading-relaxed">
                                您是否需要額外的加值服務？<br />
                                例如：陪同就醫、代購藥品等
                            </p>
                        </div>
                        <div className="flex gap-3">
                            <button
                                onClick={async () => {
                                    const rideId = await saveRide();
                                    if (rideId) {
                                        setShowServiceModal(false);
                                        navigate("/booking/pending", { state: { rideId, form } });
                                    }
                                }}
                                className="flex-1 py-3.5 border-2 border-slate-200 text-slate-600 rounded-2xl font-bold hover:bg-slate-50 transition-all"
                            >
                                否，直接完成
                            </button>
                            <button
                                onClick={async () => {
                                    const rideId = await saveRide();
                                    if (rideId) {
                                        setShowServiceModal(false);
                                        alert("加值服務功能開發中，敬請期待！");
                                        navigate("/booking/pending", { state: { rideId, form } });
                                    }
                                }}
                                className="flex-1 py-3.5 bg-gradient-to-r from-blue-600 to-indigo-700 text-white rounded-2xl font-bold shadow-lg shadow-blue-200 hover:scale-[1.02] transition-all"
                            >
                                是，我需要
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* 常用地點快選彈窗 */}
            {showLocationModal && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center px-6">
                    <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setShowLocationModal(false)}></div>
                    <div className="bg-white rounded-[2rem] w-full max-w-md p-6 shadow-2xl relative z-10 animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
                        <div className="flex flex-col gap-4 mb-4 flex-shrink-0">
                            <div className="flex items-center justify-between">
                                <h3 className="text-xl font-black text-slate-900 flex items-center gap-2">
                                    <Star size={24} className="text-yellow-400" fill="currentColor" /> 選擇常用地點
                                </h3>
                                <button onClick={() => setShowLocationModal(false)} className="p-2 bg-slate-50 rounded-full text-slate-400 hover:text-slate-600 transition">
                                    <X size={24} />
                                </button>
                            </div>

                            {/* 搜尋框 */}
                            <div className="flex items-center bg-slate-50 rounded-xl px-4 py-3">
                                <Search size={18} className="text-slate-400 mr-2" />
                                <input
                                    type="text"
                                    placeholder="搜尋地址或名稱..."
                                    value={locationSearchTerm}
                                    onChange={(e) => setLocationSearchTerm(e.target.value)}
                                    className="bg-transparent border-none outline-none w-full text-base font-medium placeholder-slate-400"
                                />
                            </div>

                            {/* 分類標籤 */}
                            <div className="flex gap-2 overflow-x-auto pb-1 custom-scrollbar">
                                {['全部', '住家', '醫院診所', '其他'].map(tab => (
                                    <button
                                        key={tab}
                                        onClick={() => setLocationFilterTab(tab)}
                                        className={`px-4 py-2 rounded-full whitespace-nowrap font-bold text-sm transition ${locationFilterTab === tab
                                            ? 'bg-blue-600 text-white shadow-md'
                                            : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                                            }`}
                                    >
                                        {tab}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="space-y-4 overflow-y-auto pr-2 custom-scrollbar flex-grow">
                            {(() => {
                                let filtered = commonLocations.filter(loc => {
                                    // 1. 如果用途是醫療，隱藏「其他」類型的地點
                                    if (form.purpose === '醫療' && loc.type === '其他') return false;
                                    // 2. 分類清單篩選
                                    if (locationFilterTab !== '全部' && loc.type !== locationFilterTab) return false;
                                    // 3. 關鍵字篩選
                                    if (locationSearchTerm) {
                                        const term = locationSearchTerm.toLowerCase();
                                        return loc.label.toLowerCase().includes(term) || loc.address.toLowerCase().includes(term);
                                    }
                                    return true;
                                });

                                if (filtered.length === 0) {
                                    return <div className="text-center py-10 text-slate-400 font-medium text-lg">找不到符合的地點</div>;
                                }

                                return filtered.map((loc, idx) => (
                                    <div key={loc.id || idx} className="relative group border-2 border-slate-100 rounded-2xl p-4 hover:border-blue-200 hover:shadow-md transition-all">
                                        <button
                                            onClick={() => selectCommonLocation(loc)}
                                            className="w-full text-left"
                                        >
                                            <div className="flex items-center gap-3 mb-2">
                                                <div className={`p-3 rounded-xl ${loc.type === '住家' ? 'bg-emerald-50 text-emerald-600' : (loc.type === '醫院診所' ? 'bg-blue-50 text-blue-600' : 'bg-orange-50 text-orange-600')}`}>
                                                    {loc.type === '住家' ? <Home size={20} /> : <Building2 size={20} />}
                                                </div>
                                                <div className="font-black text-lg text-slate-800">{loc.label}</div>
                                            </div>
                                            <div className="text-sm text-slate-600 font-medium ml-12 mb-1">{loc.address}</div>
                                            {loc.description && <div className="text-sm text-slate-400 font-medium ml-12 bg-slate-50 p-2 rounded-lg inline-block break-all">{loc.description}</div>}
                                        </button>

                                        {/* 編輯與刪除按鈕 */}
                                        <div className="absolute top-4 right-4 flex gap-2 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                                            <button
                                                onClick={(e) => { e.stopPropagation(); handleEditLocation(loc); }}
                                                className="p-2 bg-white text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-full shadow-sm border border-slate-100 transition"
                                                title="編輯"
                                            >
                                                <Edit2 size={16} />
                                            </button>
                                            <button
                                                onClick={(e) => { e.stopPropagation(); handleDeleteLocation(loc.id); }}
                                                className="p-2 bg-white text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-full shadow-sm border border-slate-100 transition"
                                                title="刪除"
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    </div>
                                ));
                            })()}
                        </div>

                        <button
                            onClick={() => setShowLocationModal(false)}
                            className="w-full mt-4 bg-slate-100 hover:bg-slate-200 text-slate-600 font-black py-4 rounded-2xl transition-all text-lg flex-shrink-0"
                        >
                            關閉視窗
                        </button>
                    </div>
                </div>
            )}

            {/* 編輯常用地點彈窗 */}
            {editingLocation && (
                <div className="fixed inset-0 z-[110] flex items-center justify-center px-6">
                    <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setEditingLocation(null)}></div>
                    <div className="bg-white rounded-[2rem] w-full max-w-sm p-8 shadow-2xl relative z-10 animate-in zoom-in-95 duration-200">
                        <div className="flex items-center justify-between mb-6">
                            <h3 className="text-xl font-black text-slate-900 flex items-center gap-2">
                                <Edit2 size={24} className="text-blue-600" /> 編輯常用地點
                            </h3>
                            <button onClick={() => setEditingLocation(null)} className="p-2 bg-slate-50 rounded-full text-slate-400 hover:text-slate-600 transition">
                                <X size={24} />
                            </button>
                        </div>

                        <form onSubmit={handleUpdateLocation} className="space-y-4">
                            <div>
                                <label className="block text-sm font-semibold text-slate-700 mb-1">地點類別</label>
                                <select
                                    required
                                    value={editingLocation.label}
                                    onChange={(e) => setEditingLocation(prev => ({ ...prev, label: e.target.value }))}
                                    className="w-full border-2 border-slate-100 p-3 rounded-xl focus:border-blue-500 outline-none bg-white font-medium text-slate-700"
                                >
                                    <option value="" disabled>請選擇地點類別</option>
                                    <option value="住家">住家</option>
                                    <option value="醫院診所">醫院診所</option>
                                    <option value="其他">其他</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-semibold text-slate-700 mb-1">詳細地址</label>
                                <input
                                    type="text"
                                    required
                                    value={editingLocation.address}
                                    onChange={(e) => setEditingLocation(prev => ({ ...prev, address: e.target.value }))}
                                    className="w-full border-2 border-slate-100 p-3 rounded-xl focus:border-blue-500 outline-none"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-semibold text-slate-700 mb-1">地點描述</label>
                                <input
                                    type="text"
                                    value={editingLocation.description}
                                    onChange={(e) => setEditingLocation(prev => ({ ...prev, description: e.target.value }))}
                                    className="w-full border-2 border-slate-100 p-3 rounded-xl focus:border-blue-500 outline-none"
                                />
                            </div>
                            <div className="flex gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setEditingLocation(null)}
                                    className="flex-1 py-3.5 bg-slate-100 text-slate-600 font-bold rounded-xl hover:bg-slate-200 transition"
                                >
                                    取消
                                </button>
                                <button
                                    type="submit"
                                    className="flex-1 py-3.5 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 shadow-md transition"
                                >
                                    儲存
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
            {/* 地圖選擇器 */}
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
    );
}
