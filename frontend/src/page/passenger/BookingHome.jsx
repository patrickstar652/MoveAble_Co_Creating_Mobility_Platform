import React, { useState, useEffect, useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import dayjs from "dayjs";
import { useAuth } from "../../context/AuthContext";
import { History, Car, MapPin, Calendar, Phone, AlertCircle, ChevronRight, Plus, ArrowRight, Clock, Map, ShoppingBag, RefreshCw, User as UserIcon, Loader2, Star, X, Search, Building2, Home, Map as MapIcon } from "lucide-react";
import LocationPicker from "../../component/LocationPicker";

const API_BASE_URL = 'http://127.0.0.1:8000/api';
const AUTO_REFRESH_MS = 10000; // 每 10 秒自動重整一次行程狀態，方便未來修改或對接 Trigger

export default function BookingHome() {
    const navigate = useNavigate();
    const { user } = useAuth();
    const location = useLocation();
    const [activeTab, setActiveTab] = useState("booking");

    // Get tab from URL query params
    useEffect(() => {
        const params = new URLSearchParams(location.search);
        const tab = params.get('tab');
        if (tab === 'services') {
            setActiveTab('services');
        } else {
            setActiveTab('booking');
        }
    }, [location.search]);

    const [latestReservation, setLatestReservation] = useState(null);
    const [activeTrip, setActiveTrip] = useState(null); // 進行中或即將到來的行程
    const [returnTripTarget, setReturnTripTarget] = useState(null); // 專門用於回程建議的去程紀錄
    const [returnStatus, setReturnStatus] = useState("normal"); // 'normal' | 'return_needed'
    const [products, setProducts] = useState([]);
    const [isProductLoading, setIsProductLoading] = useState(false);

    // Return Trip Modal State
    const [isReturnModalOpen, setIsReturnModalOpen] = useState(false);
    const [returnPickup, setReturnPickup] = useState("");
    const [returnDropoff, setReturnDropoff] = useState("");
    const [returnPickupCoords, setReturnPickupCoords] = useState(null);
    const [returnDropoffCoords, setReturnDropoffCoords] = useState(null);
    const [isSubmittingReturn, setIsSubmittingReturn] = useState(false);
    const [frequentLocations, setFrequentLocations] = useState([]);

    // Map Picker State
    const [isMapPickerOpen, setIsMapPickerOpen] = useState(false);
    const [mapPickerTarget, setMapPickerTarget] = useState('pickup');

    // Frequent Location Modal State
    const [showLocationModal, setShowLocationModal] = useState(false);
    const [locationTarget, setLocationTarget] = useState('pickup'); // 'pickup' | 'dropoff'
    const [locationSearchTerm, setLocationSearchTerm] = useState('');
    const [locationFilterTab, setLocationFilterTab] = useState('全部');
    const [dismissedReturnTripIds, setDismissedReturnTripIds] = useState(() => {
        try {
            const saved = localStorage.getItem("dismissedReturnTrips");
            return saved ? JSON.parse(saved) : [];
        } catch (e) {
            return [];
        }
    }); // 紀錄使用者點擊「不需回程」的行程 ID 清單 (持久化)

    // =========================================================================
    // [核心] 模組化資料抓取函數 - 方便未來外部 Trigger 或是手動重整時呼叫
    // =========================================================================
    const fetchAllData = useCallback(async (silent = false) => {
        const userId = user?.user_id || user?.id;
        if (!userId) return;

        try {
            // 1. 抓取行程與常見地點 (平行執行提升效率)
            const [resResponse, locResponse] = await Promise.all([
                axios.get(`${API_BASE_URL}/reservations/?user_id=${userId}`),
                axios.get(`${API_BASE_URL}/frequent-locations/?user_id=${userId}`).catch(() => ({ data: [] }))
            ]);

            const data = resResponse.data;
            setFrequentLocations(locResponse.data);

            // --- 行程分類處理 ---
            const activeTrips = data.filter(item =>
                ['en_route', 'arrived'].includes(item.status)
            ).sort((a, b) => new Date(a.ride_date || a.datetime) - new Date(b.ride_date || b.datetime));

            const upcomingTrips = data.filter(item =>
                ['scheduled', 'pending'].includes(item.status)
            ).sort((a, b) => new Date(a.ride_date || a.datetime) - new Date(b.ride_date || b.datetime));

            if (activeTrips.length > 0) {
                setActiveTrip({ ...activeTrips[0], type: 'active' });
                setLatestReservation(activeTrips[0]);
            } else if (upcomingTrips.length > 0) {
                setActiveTrip({ ...upcomingTrips[0], type: 'upcoming' });
                setLatestReservation(upcomingTrips[0]);
            } else {
                setActiveTrip(null);
                setLatestReservation(null);
            }

            // --- 回程建議判斷 ---
            const completedOutbound = data.filter(item =>
                item.status === 'completed' && (item.ride_type === 'go' || !item.ride_type)
            ).sort((a, b) => {
                const dateB = dayjs(b.ride_date || b.datetime);
                const dateA = dayjs(a.ride_date || a.datetime);
                return dateB.diff(dateA);
            })[0];

            if (completedOutbound) {
                const now = dayjs();
                const completedTime = dayjs(completedOutbound.completed_at || completedOutbound.ride_date || completedOutbound.datetime);
                const hasActiveReturn = data.some(item =>
                    item.ride_type === 'return' && ['pending', 'scheduled', 'en_route', 'arrived', 'in_progress'].includes(item.status)
                );

                if (completedTime.isValid() && now.diff(completedTime) < 12 * 60 * 60 * 1000 && !hasActiveReturn) {
                    setReturnStatus('return_needed');
                    setReturnTripTarget(completedOutbound);
                } else {
                    setReturnStatus('normal');
                    setReturnTripTarget(null);
                }
            } else {
                setReturnStatus('normal');
                setReturnTripTarget(null);
            }

            // 2. 抓取加值服務產品 (如果是自動重整，可以考慮跳過或降低頻率)
            if (!silent) {
                setIsProductLoading(true);
                try {
                    const prodRes = await axios.get(`${API_BASE_URL}/products/`);
                    setProducts(prodRes.data);
                } catch (e) {
                    console.error("Failed to fetch products", e);
                } finally {
                    setIsProductLoading(false);
                }
            }

        } catch (err) {
            console.error("[BookingHome] Failed to fetch data", err);
        }
    }, [user]);

    // =========================================================================
    // [副作用] 初始化與自動計時器
    // =========================================================================
    useEffect(() => {
        // 初次執行
        fetchAllData();

        // 設定自動重整計時器
        const timer = setInterval(() => {
            console.log("[BookingHome] Auto-refreshing status...");
            fetchAllData(true); // 靜默重整，不顯示 Loading 狀態以優化體驗
        }, AUTO_REFRESH_MS);

        return () => clearInterval(timer);
    }, [fetchAllData]);

    // Format Helpers
    const formatDate = (dateString) => {
        if (!dateString) return "";
        const date = new Date(dateString);
        return date.toLocaleDateString("zh-TW", { month: "long", day: "numeric", weekday: "short" });
    };

    const formatTime = (dateString) => {
        if (!dateString) return "";
        const date = new Date(dateString);
        return date.toLocaleTimeString("zh-TW", { hour: "2-digit", minute: "2-digit", hour12: false });
    };

    const translateStatus = (status) => {
        const map = {
            pending: "尋找司機中",
            scheduled: "預約成功",
            en_route: "司機前往中",
            arrived: "抵達上車地點",
            in_progress: "行程進行中",
            completed: "已完成",
            cancelled: "已取消",
            abandoned: "無車可派",
        };
        return map[status] || status || "未知";
    };

    const handleCallReturn = () => {
        if (!returnTripTarget) return;
        // 回程起點 = 去程終點；回程終點 = 去程起點
        setReturnPickup((returnTripTarget.dropoff_address) || "");
        setReturnDropoff((returnTripTarget.pickup_address) || "");
        
        // 座標也一併對調建議 (使用更嚴格的 != null 判斷)
        if (returnTripTarget.dropoff_lat != null && returnTripTarget.dropoff_lng != null) {
            console.log("繼承去程終點座標為回程起點:", returnTripTarget.dropoff_lat, returnTripTarget.dropoff_lng);
            setReturnPickupCoords({ lat: returnTripTarget.dropoff_lat, lng: returnTripTarget.dropoff_lng });
        } else {
            console.warn("去程紀錄缺少終點座標");
            setReturnPickupCoords(null);
        }

        if (returnTripTarget.pickup_lat != null && returnTripTarget.pickup_lng != null) {
            console.log("繼承去程起點座標為回程終點:", returnTripTarget.pickup_lat, returnTripTarget.pickup_lng);
            setReturnDropoffCoords({ lat: returnTripTarget.pickup_lat, lng: returnTripTarget.pickup_lng });
        } else {
            console.warn("去程紀錄缺少起點座標");
            setReturnDropoffCoords(null);
        }

        setIsReturnModalOpen(true);
    };

    const handleMapLocationSelect = (loc) => {
        if (mapPickerTarget === 'pickup') {
            setReturnPickup(loc.address);
            setReturnPickupCoords({ lat: loc.lat, lng: loc.lng });
        } else {
            setReturnDropoff(loc.address);
            setReturnDropoffCoords({ lat: loc.lat, lng: loc.lng });
        }
        setIsMapPickerOpen(false);
    };

    const confirmReturnRide = async () => {
        if (!returnTripTarget) return;
        setIsSubmittingReturn(true);
        try {
            // 從去程紀錄中拷貝資料
            const passengerId = typeof returnTripTarget.passenger === 'object'
                ? returnTripTarget.passenger.passenger_id
                : (returnTripTarget.passenger || user?.user_id);

            const payload = {
                passenger: passengerId,
                pickup_address: returnPickup,
                dropoff_address: returnDropoff,
                pickup_lat: returnPickupCoords?.lat || null,
                pickup_lng: returnPickupCoords?.lng || null,
                dropoff_lat: returnDropoffCoords?.lat || null,
                dropoff_lng: returnDropoffCoords?.lng || null,
                ride_date: dayjs().toISOString(), // 使用當下時間作為下單時間
                ride_purpose: (returnTripTarget.ride_purpose === 'medical' || returnTripTarget.ride_purpose === '醫療') ? 'medical' : 'non_medical',
                is_subsidized: returnTripTarget.is_subsidized || false,
                companion: returnTripTarget.companion, // 繼承隨行人員 ID
                companions: returnTripTarget.rawData?.companions || returnTripTarget.companions || [], // 繼承隨行列表
                status: 'pending',
                ride_type: 'return',
                driver: null // 確保不帶入去程司機，重新派單
            };

            const res = await axios.post(`${API_BASE_URL}/reservations/`, payload);
            const newRideId = res.data.ride_id;
            
            setIsReturnModalOpen(false);
            navigate('/booking/pending', { 
                state: { 
                    rideId: newRideId, 
                    form: { 
                        ...payload, 
                        passenger_name: returnTripTarget.passenger_name || returnTripTarget.passenger?.passenger_name || user?.passenger_name || user?.name || user?.user_name || "我的行程",
                        pickup_date: payload.ride_date, // 用於日期顯示
                        pickup_time: payload.ride_date, // 用於時間顯示
                        special_needs: (returnTripTarget.need_stair || returnTripTarget.rawData?.need_stair) ? ["需要爬梯機"] : [],
                        need_stair: returnTripTarget.need_stair || returnTripTarget.rawData?.need_stair || false,
                        purpose: payload.ride_purpose
                    } 
                } 
            });        } catch (error) {
            console.error("Failed to call return ride:", error);
            alert("通知司機失敗，請檢查網路連線後再試。");
        } finally {
            setIsSubmittingReturn(false);
        }
    };

    const openLocationModal = (target) => {
        setLocationTarget(target);
        setShowLocationModal(true);
    };

    const selectCommonLocation = (loc) => {
        if (locationTarget === 'pickup') {
            setReturnPickup(loc.address);
            if (loc.lat && loc.lng) {
                setReturnPickupCoords({ lat: loc.lat, lng: loc.lng });
            }
        } else {
            setReturnDropoff(loc.address);
            if (loc.lat && loc.lng) {
                setReturnDropoffCoords({ lat: loc.lat, lng: loc.lng });
            }
        }
        setShowLocationModal(false);
    };

    const openMapPicker = (target) => {
        setMapPickerTarget(target);
        setIsMapPickerOpen(true);
    };

    return (
        <div className="min-h-screen bg-slate-50 font-sans text-slate-900 selection:bg-blue-100 selection:text-blue-900 pb-20">

            <main className="max-w-6xl mx-auto px-6 pt-8">

                <div className="transition-all duration-500">
                    {activeTab === 'booking' ? (
                        <div className="animate-in fade-in slide-in-from-bottom-6 duration-700 ease-out">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">

                                {/* Left Column: Action Cards */}
                                <div className="space-y-6">

                                    {/* 1. Purple Return Trip Card (Premium Gradient) */}
                                    {returnStatus === 'return_needed' && returnTripTarget && !dismissedReturnTripIds.includes(returnTripTarget.ride_id) && (
                                        <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-indigo-600 via-violet-600 to-purple-700 text-white shadow-2xl shadow-indigo-300/40 p-1 transition-transform hover:scale-[1.01] duration-300">
                                            <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 brightness-150 contrast-150 mix-blend-overlay"></div>
                                            <div className="absolute -top-24 -right-24 w-64 h-64 bg-indigo-400 rounded-full blur-[80px] opacity-40"></div>
                                            <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-fuchsia-500 rounded-full blur-[80px] opacity-30"></div>

                                            <div className="relative bg-white/5 backdrop-blur-sm rounded-[1.8rem] p-7 h-full border border-white/10">
                                                <div className="flex items-center gap-2 mb-4">
                                                    <span className="relative flex h-3 w-3">
                                                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                                                        <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-400 border-2 border-indigo-700"></span>
                                                    </span>
                                                    <span className="text-amber-300 text-xs font-bold tracking-widest uppercase text-shadow-sm">
                                                        去程已完成
                                                    </span>
                                                </div>

                                                <h2 className="text-3xl font-bold mb-2 leading-tight drop-shadow-md">
                                                    看診結束了嗎？
                                                </h2>
                                                <p className="text-indigo-100 text-sm mb-6 font-medium opacity-90">
                                                    您的司機就在附近，隨時準備接您回家。
                                                </p>

                                                <div className="bg-black/20 backdrop-blur-md rounded-2xl p-4 mb-6 border border-white/5">
                                                    <div className="flex items-center gap-4">
                                                        <div className="flex-1 min-w-0">
                                                            <div className="text-[10px] text-indigo-300 uppercase tracking-widest mb-1">目前位置</div>
                                                            <div className="font-bold text-white text-lg truncate">
                                                                {(returnTripTarget.dropoff_address || returnTripTarget.dropoff_location) || "目的地"}
                                                            </div>
                                                        </div>
                                                        <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white/80">
                                                            <ArrowRight size={16} />
                                                        </div>
                                                        <div className="flex-1 min-w-0 text-right">
                                                            <div className="text-[10px] text-indigo-300 uppercase tracking-widest mb-1">返回</div>
                                                            <div className="font-bold text-white text-lg truncate">
                                                                {(returnTripTarget.pickup_address || returnTripTarget.pickup_location) || "出發地"}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="flex flex-col gap-3">
                                                    <button
                                                        onClick={handleCallReturn}
                                                        className="w-full bg-white text-indigo-600 font-bold py-4 px-6 rounded-2xl shadow-lg hover:bg-slate-50 hover:shadow-xl hover:-translate-y-0.5 transition-all active:scale-[0.98] active:translate-y-0 flex items-center justify-center gap-3 text-lg"
                                                    >
                                                        <Phone size={20} strokeWidth={2.5} fill="currentColor" className="text-indigo-500" />
                                                        我要回程
                                                    </button>
                                                    <button
                                                        onClick={() => {
                                                            const newIds = [...dismissedReturnTripIds, returnTripTarget.ride_id];
                                                            setDismissedReturnTripIds(newIds);
                                                            localStorage.setItem("dismissedReturnTrips", JSON.stringify(newIds));
                                                        }}
                                                        className="w-full bg-white/10 text-white/80 font-bold py-3 px-6 rounded-2xl hover:bg-white/20 transition-all text-sm flex items-center justify-center gap-2"
                                                    >
                                                        <X size={16} />
                                                        不需回程
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {/* 2. Enhanced Normal Booking Card */}
                                    <button
                                        onClick={() => navigate('/booking/form')}
                                        className="w-full text-left group relative overflow-hidden rounded-[2rem] bg-white p-1 shadow-xl shadow-slate-200/60 transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-blue-200/40"
                                    >
                                        <div className="absolute inset-0 bg-gradient-to-br from-blue-50 to-white opacity-50"></div>
                                        <div className="relative bg-white rounded-[1.8rem] p-8 h-full overflow-hidden border border-slate-100 group-hover:border-blue-100 transition-colors">

                                            {/* Background Decor */}
                                            <div className="absolute -right-8 -top-8 w-48 h-48 bg-blue-50 rounded-full blur-3xl group-hover:bg-blue-100 transition-colors duration-500"></div>

                                            <div className="relative z-10">
                                                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50 text-blue-600 text-[11px] font-bold uppercase tracking-wider mb-5">
                                                    <Plus size={12} strokeWidth={3} />

                                                </div>

                                                <div className="flex justify-between items-end">
                                                    <div>
                                                        <h3 className="text-2xl font-bold text-slate-800 mb-2 group-hover:text-blue-600 transition-colors">
                                                            預約行程
                                                        </h3>
                                                        <p className="text-slate-500 text-sm font-medium leading-relaxed max-w-[200px]">
                                                            查看可用時段<br />安排您的下一次搭乘
                                                        </p>
                                                    </div>
                                                    <div className="w-16 h-16 bg-blue-600 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-blue-200 group-hover:scale-110 group-hover:rotate-3 transition-all duration-300">
                                                        <Calendar size={28} strokeWidth={2} />
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </button>
                                </div>

                                {/* Right Column: Status Cards */}
                                <div className="space-y-6">

                                    {/* Enhanced "Latest Trip" / "No Trips" Card */}
                                    <div className="h-full">
                                        <div className={`rounded-[2rem] shadow-xl border p-8 h-full flex flex-col relative overflow-hidden transition-all duration-500 ${(() => {
                                            const status = latestReservation?.status;
                                            if (status === 'en_route') return 'bg-gradient-to-br from-amber-50 to-orange-100 border-amber-200 shadow-amber-200/50';
                                            if (['arrived', 'in_progress'].includes(status)) return 'bg-gradient-to-br from-emerald-50 to-green-100 border-emerald-200 shadow-emerald-200/50';
                                            if (['pending', 'scheduled'].includes(status)) return 'bg-gradient-to-br from-blue-50 to-white border-blue-100 shadow-blue-200/40';
                                            return 'bg-white border-slate-100 shadow-slate-200/60';
                                        })()}`}>

                                            {/* Header */}
                                            <div className="flex items-center justify-between mb-8 relative z-10">
                                                <h3 className={`text-xs font-bold uppercase tracking-widest flex items-center gap-2 ${['en_route', 'arrived', 'in_progress', 'pending', 'scheduled'].includes(latestReservation?.status) ? 'text-slate-500' : 'text-slate-400'}`}>
                                                    <div className={`w-2 h-2 rounded-full ${(() => {
                                                        const status = latestReservation?.status;
                                                        if (status === 'en_route') return 'bg-amber-500 animate-pulse';
                                                        if (['arrived', 'in_progress'].includes(status)) return 'bg-emerald-500 animate-pulse';
                                                        if (['pending', 'scheduled'].includes(status)) return 'bg-blue-500 animate-pulse';
                                                        return 'bg-slate-300';
                                                    })()} shadow-sm`}></div>
                                                    {['pending', 'scheduled', 'en_route', 'arrived', 'in_progress'].includes(latestReservation?.status) ? '即將到來' : '最近一筆行程'}
                                                </h3>
                                                <div
                                                    className="w-8 h-8 rounded-full bg-white/50 backdrop-blur-sm shadow-sm flex items-center justify-center text-slate-400 cursor-pointer hover:bg-white hover:text-slate-600 transition-colors"
                                                    onClick={() => navigate('/history', { state: { tab: 'upcoming' } })}
                                                >
                                                    <ChevronRight size={18} />
                                                </div>
                                            </div>

                                            {latestReservation ? (
                                                <div
                                                    onClick={() => navigate('/history', { state: { tab: 'upcoming' } })}
                                                    className="flex-1 flex flex-col justify-between cursor-pointer group relative z-10"
                                                >
                                                    {/* Map Placeholder Bg */}
                                                    <div className="absolute right-0 top-10 opacity-5 grayscale group-hover:grayscale-0 group-hover:opacity-10 transition-all duration-500">
                                                        <Map size={120} />
                                                    </div>

                                                    <div>
                                                        <div className="flex items-baseline justify-between mb-4">
                                                            <div className="flex items-baseline gap-1">
                                                                <span className="text-4xl font-black text-slate-800 tracking-tight">
                                                                    {(latestReservation.ride_date || latestReservation.datetime) ? new Date(latestReservation.ride_date || latestReservation.datetime).getDate() : '--'}
                                                                </span>
                                                                <span className="text-sm font-bold text-slate-400 uppercase">
                                                                    {(latestReservation.ride_date || latestReservation.datetime) ? formatDate(latestReservation.ride_date || latestReservation.datetime).split(' ')[0] : ''}
                                                                </span>
                                                            </div>
                                                            <div className={`${(() => {
                                                                const status = latestReservation?.status;
                                                                if (status === 'en_route') return 'bg-amber-500 shadow-amber-200';
                                                                if (['arrived', 'in_progress'].includes(status)) return 'bg-emerald-500 shadow-emerald-200';
                                                                return 'bg-blue-600 shadow-blue-200';
                                                            })()} text-white px-3 py-1.5 rounded-xl flex items-center gap-1.5 shadow-lg animate-in slide-in-from-right-4 duration-500`}>
                                                                <Clock size={14} strokeWidth={3} />
                                                                <span className="text-lg font-black tracking-tight">
                                                                    {formatTime(latestReservation.ride_date || latestReservation.datetime)}
                                                                </span>
                                                            </div>
                                                        </div>

                                                        {/* Passenger Info Badge */}
                                                        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-50/80 border border-slate-100 mb-6 group-hover:bg-white transition-colors">
                                                            <UserIcon size={14} className="text-slate-400 group-hover:text-blue-500" />
                                                            <span className="text-[16px] font-black text-slate-600 group-hover:text-slate-800 transition-colors">
                                                                乘車人：{latestReservation.passenger_name || '我的行程'}
                                                            </span>
                                                        </div>

                                                        <div className="flex items-center gap-3 mb-8">
                                                            <div className={`px-3 py-2 rounded-xl text-sm font-black uppercase tracking-widest ${(() => {
                                                                const status = latestReservation?.status;
                                                                if (status === 'en_route') return 'bg-amber-100 text-amber-700 ring-2 ring-amber-200/50';
                                                                if (['arrived', 'in_progress'].includes(status)) return 'bg-emerald-100 text-emerald-700 ring-2 ring-emerald-200/50';
                                                                if (['pending', 'scheduled'].includes(status)) return 'bg-blue-100 text-blue-700 ring-2 ring-blue-200/50';
                                                                return 'bg-slate-100 text-slate-600';
                                                            })()}`}>
                                                                {translateStatus(latestReservation.status)}
                                                            </div>

                                                            {/* Ride Type Badge */}
                                                            {latestReservation.ride_type === 'return' && (
                                                                <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-100 text-indigo-700 ring-2 ring-indigo-200/50 animate-in slide-in-from-left-2">
                                                                    <RefreshCw size={14} strokeWidth={3} className="animate-spin-slow" />
                                                                    <span className="text-sm font-black uppercase tracking-widest">回程</span>
                                                                </div>
                                                            )}
                                                            {latestReservation.ride_type === 'go' && (
                                                                <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 text-slate-600 ring-2 ring-slate-200/50">
                                                                    <ArrowRight size={14} strokeWidth={3} />
                                                                    <span className="text-sm font-black uppercase tracking-widest">去程</span>
                                                                </div>
                                                            )}
                                                        </div>

                                                        <div className="space-y-4">
                                                            <div className="flex gap-4 relative">
                                                                <div className="flex flex-col items-center">
                                                                    <div className="w-2 h-2 rounded-full bg-slate-300 ring-4 ring-white"></div>
                                                                    <div className="w-0.5 h-full bg-slate-100 my-1"></div>
                                                                    <div className="w-2 h-2 rounded-full bg-slate-800 ring-4 ring-white"></div>
                                                                </div>
                                                                <div className="flex-1 space-y-4 pt-1">
                                                                    <div>
                                                                        <div className="text-xs text-slate-400 font-bold mb-0.5">FROM</div>
                                                                        <div className="text-sm font-bold text-slate-600 line-clamp-1">
                                                                            {(latestReservation.pickup_address || latestReservation.pickup_location) || "出發地"}
                                                                        </div>
                                                                    </div>
                                                                    <div>
                                                                        <div className="text-xs text-blue-500 font-bold mb-0.5">TO</div>
                                                                        <div className="text-base font-bold text-slate-900 leading-tight line-clamp-2 group-hover:text-blue-600 transition-colors">
                                                                            {(latestReservation.dropoff_address || latestReservation.dropoff_location) || "目的地"}
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div className="mt-8 pt-6 border-t border-slate-100 flex items-center justify-between text-slate-400 text-sm font-bold group-hover:text-blue-500 transition-colors">
                                                        查看完整詳情
                                                        <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className="flex-1 flex flex-col items-center justify-center text-center py-10 opacity-60">
                                                    <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                                                        <Clock size={24} className="text-slate-300" />
                                                    </div>
                                                    <p className="font-bold text-slate-900">目前沒有行程</p>
                                                    <p className="text-sm text-slate-400 mt-1">預約您的下一趟旅程</p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ) : activeTab === 'history' ? (
                        <div className="animate-in fade-in slide-in-from-right-8 duration-500">
                            <p className="text-center text-slate-400 py-12">已移至獨立頁面</p>
                        </div>
                    ) : (
                        <div className="animate-in fade-in slide-in-from-right-8 duration-500">
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                                {isProductLoading ? (
                                    <div className="col-span-full flex justify-center py-20">
                                        <Loader2 className="animate-spin text-blue-500" size={32} />
                                    </div>
                                ) : products.length > 0 ? (
                                    products.map(product => (
                                        <div key={product.product_id} className="bg-white rounded-3xl p-5 shadow-xl shadow-slate-200/50 border border-slate-100 group hover:-translate-y-1 transition-all duration-300">
                                            <div className="aspect-square rounded-2xl bg-slate-100 mb-4 overflow-hidden">
                                                {product.product_image_url ? (
                                                    <img src={product.product_image_url} alt={product.product_name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                                                ) : (
                                                    <div className="w-full h-full flex items-center justify-center text-slate-300">
                                                        <ShoppingBag size={48} />
                                                    </div>
                                                )}
                                            </div>
                                            <h4 className="font-bold text-slate-800 mb-1">{product.product_name}</h4>
                                            <p className="text-xs text-slate-500 mb-4 line-clamp-2 h-8">{product.product_description}</p>
                                            <div className="flex items-center justify-between">
                                                <div className="text-blue-600 font-black text-lg">${product.price}</div>
                                                <button className="bg-blue-50 text-blue-600 px-4 py-2 rounded-xl text-xs font-bold hover:bg-blue-600 hover:text-white transition-all">
                                                    立即訂購
                                                </button>
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <div className="col-span-full flex flex-col items-center justify-center py-20 text-slate-400">
                                        <ShoppingBag size={48} className="mb-4 opacity-20" />
                                        <p className="font-bold">目前暫無加值服務內容</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>

                {/* Return Ride Modal */}
                {isReturnModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in">
                        <div className="bg-white rounded-3xl w-full max-w-md p-6 shadow-2xl animate-in zoom-in-95 duration-200">
                            <div className="flex items-center gap-3 mb-6">
                                <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-600">
                                    <Car size={20} />
                                </div>
                                <div>
                                    <h3 className="text-xl font-bold text-slate-800">確認回程資訊</h3>
                                    <p className="text-sm text-slate-500">確認司機將前往的地點</p>
                                </div>
                            </div>

                            <div className="space-y-6 mb-8">
                                <div>
                                    <div className="flex justify-between items-center mb-1">
                                        <label className="block text-sm font-bold text-slate-700">上車地點 (目前位置)</label>
                                        <button
                                            type="button"
                                            onClick={() => openLocationModal('pickup')}
                                            className="text-[10px] font-bold text-blue-600 bg-blue-50 hover:bg-blue-100 transition-colors px-2 py-0.5 rounded flex items-center gap-1"
                                        >
                                            <Star size={10} fill="currentColor" /> 常用地點
                                        </button>
                                    </div>
                                    <input
                                        type="text"
                                        readOnly
                                        value={returnPickup}
                                        onClick={() => openMapPicker('pickup')}
                                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 hover:bg-white transition-all outline-none cursor-pointer group-hover:bg-white"
                                        placeholder="點擊選擇上車地點"
                                    />
                                    {returnPickupCoords && (
                                        <p className="text-[10px] text-slate-400 mt-1 flex items-center gap-1">
                                            <MapPin size={10} /> 已選取座標：{returnPickupCoords.lat.toFixed(4)}, {returnPickupCoords.lng.toFixed(4)}
                                        </p>
                                    )}
                                </div>
                                <div>
                                    <div className="flex justify-between items-center mb-1">
                                        <label className="block text-sm font-bold text-slate-700">下車地點 (目的地)</label>
                                        <button
                                            type="button"
                                            onClick={() => openLocationModal('dropoff')}
                                            className="text-[10px] font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 transition-colors px-2 py-0.5 rounded flex items-center gap-1"
                                        >
                                            <Star size={10} fill="currentColor" /> 常用地點
                                        </button>
                                    </div>
                                    <input
                                        type="text"
                                        readOnly
                                        value={returnDropoff}
                                        onClick={() => openMapPicker('dropoff')}
                                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 hover:bg-white transition-all outline-none cursor-pointer group-hover:bg-white"
                                        placeholder="點擊選擇下車地點"
                                    />
                                    {returnDropoffCoords && (
                                        <p className="text-[10px] text-slate-400 mt-1 flex items-center gap-1">
                                            <MapPin size={10} /> 已選取座標：{returnDropoffCoords.lat.toFixed(4)}, {returnDropoffCoords.lng.toFixed(4)}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="flex gap-3">
                                <button
                                    onClick={() => {
                                        setIsReturnModalOpen(false);
                                        setReturnPickupCoords(null);
                                        setReturnDropoffCoords(null);
                                    }}
                                    className="flex-1 py-3 px-4 bg-slate-100 text-slate-600 font-bold rounded-xl hover:bg-slate-200 transition-colors"
                                >
                                    取消
                                </button>
                                <button
                                    onClick={confirmReturnRide}
                                    disabled={isSubmittingReturn}
                                    className="flex-1 py-3 px-4 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200 flex justify-center items-center"
                                >
                                    {isSubmittingReturn ? <Loader2 className="animate-spin" size={20} /> : "確認並通知司機"}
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
                                    let filtered = frequentLocations.filter(loc => {
                                        // 1. 分類清單篩選
                                        const locType = loc.name === '住家' ? '住家' : (loc.name === '醫院診所' ? '醫院診所' : '其他');
                                        if (locationFilterTab !== '全部' && locType !== locationFilterTab) return false;
                                        // 2. 關鍵字篩選
                                        if (locationSearchTerm) {
                                            const term = locationSearchTerm.toLowerCase();
                                            const nameStr = (loc.name || "").toLowerCase();
                                            const addrStr = (loc.address || "").toLowerCase();
                                            return nameStr.includes(term) || addrStr.includes(term);
                                        }
                                        return true;
                                    });

                                    if (filtered.length === 0) {
                                        return <div className="text-center py-10 text-slate-400 font-medium text-lg">找不到符合的地點</div>;
                                    }

                                    return filtered.map((loc, idx) => {
                                        const locType = loc.name === '住家' ? '住家' : (loc.name === '醫院診所' ? '醫院診所' : '其他');
                                        return (
                                            <div key={loc.location_id || idx} className="relative group border-2 border-slate-100 rounded-2xl p-4 hover:border-blue-200 hover:shadow-md transition-all">
                                                <button
                                                    onClick={() => selectCommonLocation(loc)}
                                                    className="w-full text-left"
                                                >
                                                    <div className="flex items-center gap-3 mb-2">
                                                        <div className={`p-3 rounded-xl ${locType === '住家' ? 'bg-emerald-50 text-emerald-600' : (locType === '醫院診所' ? 'bg-blue-50 text-blue-600' : 'bg-orange-50 text-orange-600')}`}>
                                                            {locType === '住家' ? <Home size={20} /> : <Building2 size={20} />}
                                                        </div>
                                                        <div className="font-black text-lg text-slate-800">{loc.name || "其他"}</div>
                                                    </div>
                                                    <div className="text-sm text-slate-600 font-medium ml-12 mb-1">{loc.address}</div>
                                                    {loc.detail && <div className="text-sm text-slate-400 font-medium ml-12 bg-slate-50 p-2 rounded-lg inline-block break-all">{loc.detail}</div>}
                                                </button>
                                            </div>
                                        );
                                    });
                                })()}
                            </div>

                        </div>
                    </div>
                )}
                {/* 地圖選擇器 */}
                {isMapPickerOpen && (
                    <LocationPicker
                        onSelect={handleMapLocationSelect}
                        onClose={() => setIsMapPickerOpen(false)}
                        initialLocation={mapPickerTarget === 'pickup' ? returnPickupCoords : returnDropoffCoords}
                        initialAddress={mapPickerTarget === 'pickup' ? returnPickup : returnDropoff}
                    />
                )}
            </main>
        </div>
    );
}
