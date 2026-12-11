import React, { useState, useEffect } from "react";
import { useNavigate, useLocation, Navigate } from "react-router-dom";
import dayjs from 'dayjs';
import {
    CheckCircle,
    Calendar,
    MapPin,
    ArrowRight,
    Home,
    User,
    Car,
    Phone,
    ChevronDown,
    ChevronUp,
    HeartPulse,
    Clock,
    Users,
    Edit3,
    Package,
    ShieldCheck,
    Navigation,
    AlertCircle
} from "lucide-react";
import PassengerTrackingMap from "../../component/PassengerTrackingMap";

export default function BookingSuccess() {
    const navigate = useNavigate();
    const location = useLocation();
    const { ride, form } = location.state || {};

    // 控制折疊面板
    const [isDetailsExpanded, setIsDetailsExpanded] = useState(false);
    
    // 司機出發地地址
    const [driverAddress, setDriverAddress] = useState("");

    // 若有司機經緯度，反向解析為地址
    useEffect(() => {
        if (ride?.driver_location_lat && ride?.driver_location_lng) {
            const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
            if (!apiKey) return;
            fetch(`https://maps.googleapis.com/maps/api/geocode/json?latlng=${ride.driver_location_lat},${ride.driver_location_lng}&language=zh-TW&key=${apiKey}`)
                .then(res => res.json())
                .then(data => {
                    if (data.status === "OK" && data.results[0]) {
                        let addr = data.results[0].formatted_address;
                        // 稍微清理台灣郵遞區號
                        addr = addr.replace("台灣", "").replace(/^\d{3,5}\s*/, "").trim();
                        setDriverAddress(addr || data.results[0].formatted_address);
                    }
                })
                .catch(err => console.log('Geocoding error:', err));
        }
    }, [ride?.driver_location_lat, ride?.driver_location_lng]);

    // 回滾保護
    if (!ride) {
        return <Navigate to="/booking/form" replace />;
    }

    const isEnRoute = ride.status === 'en_route';

    return (
        <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white flex items-center justify-center p-5 pb-20">
            <div className="max-w-md w-full text-center space-y-6 pt-10">
                {/* 成功/前往中 圖示 */}
                <div className="relative mx-auto w-24 h-24 mb-2">
                    <div className={`absolute inset-0 rounded-full animate-ping opacity-20 ${isEnRoute ? 'bg-indigo-300' : 'bg-emerald-200'}`}></div>
                    <div className={`relative w-24 h-24 rounded-full flex items-center justify-center shadow-2xl ${isEnRoute ? 'bg-gradient-to-br from-indigo-400 to-indigo-600 shadow-indigo-200' : 'bg-gradient-to-br from-emerald-400 to-emerald-600 shadow-emerald-200'}`}>
                        {isEnRoute ? (
                            <Navigation size={40} className="text-white animate-bounce" />
                        ) : (
                            <CheckCircle size={50} className="text-white" strokeWidth={2.5} />
                        )}
                    </div>
                </div>

                {/* 標題 */}
                <div>
                    <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                        {isEnRoute ? "司機已出發前往上車地點！" : "司機已確認派車！"}
                    </h1>
                    <p className="text-slate-500 font-bold mt-1">
                        訂單編號: {`RES-${String(ride.ride_id || ride.id).padStart(6, "0")}`}
                    </p>
                </div>

                {isEnRoute && (ride.departure_at || ride.estimated_arrival_at) && (
                    <div className="bg-gradient-to-r from-indigo-50 to-indigo-100/50 rounded-3xl p-5 border-2 border-indigo-100 text-left relative overflow-hidden flex flex-col gap-4 shadow-sm">
                        <div className="absolute top-0 right-0 p-4 opacity-10">
                            <Navigation size={64} />
                        </div>
                        
                        <div className="flex justify-between items-end">
                            {ride.departure_at && (
                                <div>
                                    <div className="text-[10px] font-black uppercase text-indigo-400 tracking-widest mb-0.5 flex items-center gap-1.5"><Clock size={12}/> 司機出發時間</div>
                                    <div className="text-lg font-black text-indigo-900">
                                        {new Date(ride.departure_at).toLocaleTimeString("zh-TW", { hour: "2-digit", minute: "2-digit" })}
                                    </div>
                                </div>
                            )}
                            {ride.estimated_arrival_at && (
                                <div className="text-right">
                                    <div className="text-[10px] font-black uppercase text-indigo-400 tracking-widest mb-0.5 justify-end flex items-center gap-1.5"><MapPin size={12}/> 預計到達時間</div>
                                    <div className="text-lg font-black text-indigo-900">
                                        {new Date(ride.estimated_arrival_at).toLocaleTimeString("zh-TW", { hour: "2-digit", minute: "2-digit" })}
                                    </div>
                                </div>
                            )}
                        </div>

                        {driverAddress && (
                            <div className="pt-3 border-t border-indigo-200/50">
                                <div className="text-[10px] font-black uppercase text-indigo-400 tracking-widest mb-1 flex items-center gap-1.5"><Car size={12}/> 目前位置</div>
                                <div className="text-sm font-bold text-indigo-800 line-clamp-2 mb-4">
                                    {driverAddress}
                                </div>
                                
                                {/* 插入即時地圖追蹤 */}
                                <PassengerTrackingMap 
                                    driverLocation={{ 
                                        lat: parseFloat(ride.driver_location_lat), 
                                        lng: parseFloat(ride.driver_location_lng) 
                                    }}
                                    pickupLocation={ride.pickup_address || form?.pickup_location}
                                    status={ride.status}
                                    height="280px"
                                />
                            </div>
                        )}
                    </div>
                )}

                {/* 司機資訊卡片 (重點突出) */}
                <div className="bg-white rounded-3xl shadow-xl shadow-blue-100/50 border border-blue-50 overflow-hidden text-left relative">
                    <div className="bg-blue-600 text-white px-5 py-2.5 text-xs font-black uppercase tracking-widest flex items-center gap-2">
                        <Car size={14} /> 為您派發的司機
                    </div>
                    <div className="p-6 pb-5 space-y-5">
                        <div className="flex items-center gap-4">
                            <div className="w-14 h-14 bg-slate-100 rounded-2xl flex items-center justify-center flex-shrink-0 text-slate-400">
                                <User size={28} />
                            </div>
                            <div className="flex-1">
                                <h2 className="text-xl font-black text-slate-800">{ride.driver_name || "未知司機"}</h2>
                                <p className="text-sm font-bold text-slate-500 mt-0.5">{ride.driver_plate || "車牌尚未提供"}</p>
                                {ride.verification_code && (
                                    <div className="mt-2 inline-flex items-center gap-2 bg-red-50 text-red-700 px-3 py-1 rounded-xl border border-red-100 animate-pulse">
                                        <ShieldCheck size={14} className="text-red-500" />
                                        <span className="text-xs font-black tracking-widest">認證碼：{ride.verification_code}</span>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* 聯絡司機按鈕 */}
                        {ride.driver_phone && (
                            <div className="space-y-3">
                                <a
                                    href={`tel:${ride.driver_phone}`}
                                    className="w-full bg-blue-50 hover:bg-blue-100 text-blue-700 font-black py-4 rounded-2xl flex items-center justify-center gap-2 transition-all active:scale-95"
                                >
                                    <Phone size={18} />
                                    司機聯絡電話：{ride.driver_phone}
                                </a>

                            </div>
                        )}
                    </div>
                </div>

                {/* 折疊式預訂詳情 */}
                <div className="bg-white rounded-3xl shadow-lg shadow-slate-200/40 border border-slate-100 overflow-hidden text-left transition-all">
                    <button
                        onClick={() => setIsDetailsExpanded(!isDetailsExpanded)}
                        className="w-full flex items-center justify-between p-5 focus:outline-none bg-slate-50/50 hover:bg-slate-50 transition-colors"
                    >
                        <span className="font-black text-slate-700 flex items-center gap-2 text-sm">
                            <Calendar size={16} className="text-slate-400" /> 檢視個人預約摘要
                        </span>
                        {isDetailsExpanded ? <ChevronUp size={20} className="text-slate-400" /> : <ChevronDown size={20} className="text-slate-400" />}
                    </button>

                    {/* 折疊內容區塊 */}
                    <div className={`transition-all duration-300 ease-in-out ${isDetailsExpanded ? "max-h-[1000px] opacity-100" : "max-h-0 opacity-0 overflow-hidden"}`}>
                        <div className="p-6 border-t border-slate-100 space-y-6 text-sm">
                            {/* 地點資訊 */}
                            <div className="relative pl-6 space-y-6">
                                {/* 連接線 */}
                                <div className="absolute left-1.5 top-3 bottom-3 w-0.5 bg-slate-100 rounded-full"></div>

                                {/* 上車 */}
                                <div className="relative">
                                    <div className="absolute -left-6 top-1 w-3 h-3 rounded-full bg-emerald-500 ring-4 ring-emerald-50"></div>
                                    <p className="text-[10px] font-black uppercase text-slate-400 mb-0.5">上車地點</p>
                                    <p className="font-bold text-slate-800">{form?.pickup_location || ride.pickup_address}</p>
                                </div>

                                {/* 下車 */}
                                <div className="relative">
                                    <div className="absolute -left-6 top-1 w-3 h-3 rounded-full bg-rose-500 ring-4 ring-rose-50"></div>
                                    <p className="text-[10px] font-black uppercase text-slate-400 mb-0.5">下車地點</p>
                                    <p className="font-bold text-slate-800">{form?.dropoff_location || ride.dropoff_address}</p>
                                </div>
                            </div>

                            {/* 乘車詳情 */}
                            <div className="grid grid-cols-2 gap-4 pt-2 border-t border-slate-50">
                                <div>
                                    <p className="text-[10px] font-black uppercase text-slate-400 mb-1 flex items-center gap-1.5">
                                        <User size={12} /> 搭車人
                                    </p>
                                    <p className="font-bold text-slate-800">{ride.passenger_name || ride.passenger?.passenger_name || "未知"}</p>
                                </div>
                                <div>
                                    <p className="text-[10px] font-black uppercase text-slate-400 mb-1 flex items-center gap-1.5">
                                        <Package size={12} /> 爬梯機需求
                                    </p>
                                    <p className={`font-bold ${ride.need_stair ? "text-blue-600" : "text-slate-800"}`}>
                                        {ride.need_stair ? '需要' : '不需要'}
                                    </p>
                                </div>
                            </div>

                            {/* 日期與用途 */}
                            <div className="grid grid-cols-2 gap-4 pt-2 border-t border-slate-50">
                                <div>
                                    <p className="text-[10px] font-black uppercase text-slate-400 mb-1 flex items-center gap-1.5">
                                        <Clock size={12} /> 乘車時間
                                    </p>
                                    {form ? (
                                        <p className="font-bold text-slate-800">{dayjs(form.pickup_date).format('YYYY/MM/DD')} <span className="text-blue-600">{dayjs(form.pickup_time).format('HH:mm')}</span></p>
                                    ) : (
                                        <p className="font-bold text-slate-800">{new Date(ride.ride_date).toLocaleString('zh-TW', { hour12: false }).slice(0, 16).replace(/-/g, '/')}</p>
                                    )}
                                </div>
                                <div>
                                    <p className="text-[10px] font-black uppercase text-slate-400 mb-1 flex items-center gap-1.5">
                                        <HeartPulse size={12} /> 乘車用途
                                    </p>
                                    <p className="font-bold text-slate-800">
                                        {ride.ride_purpose === 'medical' ? '長照' : '自費'}
                                    </p>
                                </div>
                            </div>

                            {/* 陪同者與備註 */}
                            <div className="pt-2 border-t border-slate-50 space-y-4">
                                {ride.companions && ride.companions.length > 0 && (
                                    <div>
                                        <p className="text-[10px] font-black uppercase text-slate-400 mb-1 flex items-center gap-1.5">
                                            <Users size={12} /> 陪同者
                                        </p>
                                        <div className="flex flex-wrap gap-2">
                                            {ride.companions.map((comp, idx) => (
                                                <span key={idx} className="bg-slate-50 px-2.5 py-1 rounded-lg text-xs font-bold text-slate-600">
                                                    {comp.name} ({comp.relationship || '未註明'})
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {ride.note && (
                                    <div>
                                        <p className="text-[10px] font-black uppercase text-slate-400 mb-1 flex items-center gap-1.5">
                                            <Edit3 size={12} /> 備註事項
                                        </p>
                                        <p className="text-sm font-bold text-slate-700 bg-amber-50/50 p-3 rounded-xl border border-amber-100/50">
                                            {ride.note}
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* 操作按鈕 */}
                <div className="space-y-3 pt-2">
                    <button
                        onClick={() => navigate("/history", { replace: true })}
                        className="w-full flex items-center justify-center gap-2 bg-slate-900 text-white py-4 rounded-2xl font-bold text-lg shadow-xl shadow-slate-200 hover:scale-[1.02] active:scale-[0.98] transition-all"
                    >
                        查看行程管理
                        <ArrowRight size={20} />
                    </button>
                    <button
                        onClick={() => navigate("/booking", { replace: true })}
                        className="w-full flex items-center justify-center gap-2 bg-transparent text-slate-500 py-3.5 rounded-2xl font-bold hover:bg-slate-100 transition-all"
                    >
                        <Home size={18} />
                        回到預約首頁
                    </button>
                </div>
            </div>
        </div>
    );
}
