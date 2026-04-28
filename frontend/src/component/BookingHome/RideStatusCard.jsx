import React, { useState, useEffect } from "react";
import { Clock, User as UserIcon, ArrowRight, Map, RefreshCw, ChevronRight, ShieldCheck } from "lucide-react";
import { parseLocationStr } from "../../utils/reservationUtils";
import PassengerTrackingMap from "../PassengerTrackingMap";

/**
 * 格式化日期與時間的輔助函式
 */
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
        en_route: "進行中",
        arrived: "抵達上車地點",
        in_progress: "行程進行中",
        completed: "已完成",
        cancelled: "已取消",
        abandoned: "無車可派",
    };
    return map[status] || status || "未知";
};

const RideStatusCard = ({ latestReservation, navigate }) => {
    const [driverAddress, setDriverAddress] = useState("");

    // 若有司機經緯度，解析為地址以顯示司機目前位置
    useEffect(() => {
        if (latestReservation?.status === 'en_route' && latestReservation?.driver_location_lat && latestReservation?.driver_location_lng) {
            const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
            if (!apiKey) return;
            fetch(`https://maps.googleapis.com/maps/api/geocode/json?latlng=${latestReservation.driver_location_lat},${latestReservation.driver_location_lng}&language=zh-TW&key=${apiKey}`)
                .then(res => res.json())
                .then(data => {
                    if (data.status === "OK" && data.results[0]) {
                        let addr = data.results[0].formatted_address;
                        addr = addr.replace("台灣", "").replace(/^\d{3,5}\s*/, "").trim();
                        setDriverAddress(addr || data.results[0].formatted_address);
                    }
                })
                .catch(err => console.log('Geocoding error:', err));
        } else {
            setDriverAddress("");
        }
    }, [latestReservation?.driver_location_lat, latestReservation?.driver_location_lng, latestReservation?.status]);
    if (!latestReservation) {
        return (
            <div className={`rounded-[2rem] shadow-xl border p-8 h-full flex flex-col relative overflow-hidden transition-all duration-500 bg-white border-slate-100 shadow-slate-200/60`}>
                <div className="flex items-center justify-between mb-8 relative z-10">
                    <h3 className="text-xs font-bold uppercase tracking-widest flex items-center gap-2 text-slate-400">
                        <div className="w-2 h-2 rounded-full bg-slate-300 shadow-sm"></div>
                        最近一筆行程
                    </h3>
                </div>
                <div className="flex-1 flex flex-col items-center justify-center text-center py-10 opacity-60">
                    <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                        <Clock size={24} className="text-slate-300" />
                    </div>
                    <p className="font-bold text-slate-900">目前沒有行程</p>
                    <p className="text-sm text-slate-400 mt-1">預約您的下一趟旅程</p>
                </div>
            </div>
        );
    }

    const status = latestReservation.status;
    
    // 根據狀態決定卡片背景配色
    const getCardStyle = () => {
        if (status === 'en_route') return 'bg-gradient-to-br from-amber-50 to-orange-100 border-amber-200 shadow-amber-200/50';
        if (['arrived', 'in_progress'].includes(status)) return 'bg-gradient-to-br from-emerald-50 to-green-100 border-emerald-200 shadow-emerald-200/50';
        if (['pending', 'scheduled'].includes(status)) return 'bg-gradient-to-br from-blue-50 to-white border-blue-100 shadow-blue-200/40';
        return 'bg-white border-slate-100 shadow-slate-200/60';
    };

    const getIndicatorColor = () => {
        if (status === 'en_route') return 'bg-amber-500 animate-pulse';
        if (['arrived', 'in_progress'].includes(status)) return 'bg-emerald-500 animate-pulse';
        if (['pending', 'scheduled'].includes(status)) return 'bg-blue-500 animate-pulse';
        return 'bg-slate-300';
    };

    const getStatusBadgeStyle = () => {
        if (status === 'en_route') return 'bg-amber-100 text-amber-700 ring-2 ring-amber-200/50';
        if (['arrived', 'in_progress'].includes(status)) return 'bg-emerald-100 text-emerald-700 ring-2 ring-emerald-200/50';
        if (['pending', 'scheduled'].includes(status)) return 'bg-blue-100 text-blue-700 ring-2 ring-blue-200/50';
        return 'bg-slate-100 text-slate-600';
    };

    const getTimeBadgeColor = () => {
        if (status === 'en_route') return 'bg-amber-500 shadow-amber-200';
        if (['arrived', 'in_progress'].includes(status)) return 'bg-emerald-500 shadow-emerald-200';
        return 'bg-blue-600 shadow-blue-200';
    };

    return (
        <div className={`rounded-[2rem] shadow-xl border p-8 h-full flex flex-col relative overflow-hidden transition-all duration-500 ${getCardStyle()}`}>
            {/* Header */}
            <div className="flex items-center justify-between mb-8 relative z-10">
                <h3 className={`text-xs font-bold uppercase tracking-widest flex items-center gap-2 ${['en_route', 'arrived', 'in_progress', 'pending', 'scheduled'].includes(status) ? 'text-slate-500' : 'text-slate-400'}`}>
                    <div className={`w-2 h-2 rounded-full ${getIndicatorColor()} shadow-sm`}></div>
                    {['pending', 'scheduled', 'en_route', 'arrived', 'in_progress'].includes(status) ? '即將到來' : '最近一筆行程'}
                </h3>
                <div
                    className="w-8 h-8 rounded-full bg-white/50 backdrop-blur-sm shadow-sm flex items-center justify-center text-slate-400 cursor-pointer hover:bg-white hover:text-slate-600 transition-colors"
                    onClick={() => navigate('/history', { state: { tab: 'upcoming' } })}
                >
                    <ChevronRight size={18} />
                </div>
            </div>

            <div
                onClick={() => navigate('/history', { state: { tab: 'upcoming' } })}
                className="flex-1 flex flex-col justify-between cursor-pointer group relative z-10"
            >
                {/* Map Placeholder Bg */}
                {status !== 'en_route' && (
                    <div className="absolute right-0 top-10 opacity-5 grayscale group-hover:grayscale-0 group-hover:opacity-10 transition-all duration-500">
                        <Map size={120} />
                    </div>
                )}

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
                        <div className={`${getTimeBadgeColor()} text-white px-3 py-1.5 rounded-xl flex items-center gap-1.5 shadow-lg animate-in slide-in-from-right-4 duration-500`}>
                            <Clock size={14} strokeWidth={3} />
                            <span className="text-lg font-black tracking-tight">
                                {formatTime(latestReservation.ride_date || latestReservation.datetime)}
                            </span>
                        </div>
                    </div>

                    {/* Passenger Info & Status Badge Row */}
                    <div className="flex items-center justify-between mb-6">
                        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-50/80 border border-slate-100 group-hover:bg-white transition-colors">
                            <UserIcon size={14} className="text-slate-400 group-hover:text-blue-500" />
                            <span className="text-[14px] font-black text-slate-600 group-hover:text-slate-800 transition-colors">
                                乘車人：{latestReservation.passenger_name || '我的行程'}
                            </span>
                        </div>

                        <div className="flex items-center gap-2">
                            <div className={`px-2.5 py-1.5 rounded-xl text-[11px] font-black uppercase tracking-widest ${getStatusBadgeStyle()}`}>
                                {translateStatus(status)}
                            </div>

                            {/* Ride Type Badge */}
                            {latestReservation.ride_type === 'return' && (
                                <div className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-indigo-100 text-indigo-700 ring-2 ring-indigo-200/50">
                                    <RefreshCw size={12} strokeWidth={3} className="animate-spin-slow" />
                                    <span className="text-[11px] font-black uppercase tracking-widest">回程</span>
                                </div>
                            )}
                            {latestReservation.ride_type === 'go' && (
                                <div className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 text-slate-600 ring-2 ring-slate-200/50">
                                    <ArrowRight size={12} strokeWidth={3} />
                                    <span className="text-[11px] font-black uppercase tracking-widest">去程</span>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Authentication Section (NEW) */}
                    {['scheduled', 'en_route', 'arrived'].includes(status) && (
                        <div className="mb-6 space-y-3 animate-in fade-in slide-in-from-top-4 duration-700">
                            <div className="flex items-center gap-3">
                                <div className="flex-1 bg-white/60 backdrop-blur-md rounded-2xl p-4 border border-blue-100 shadow-sm flex items-center justify-between group-hover:bg-white transition-all">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-lg shadow-blue-200">
                                            <ShieldCheck size={20} />
                                        </div>
                                        <div>
                                            <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-0.5">行程認證碼 (報告司機)</div>
                                            <div className="text-2xl font-black text-blue-600 tracking-[0.2em] leading-none animate-pulse">
                                                {latestReservation.verification_code || '----'}
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {latestReservation.driver_plate && (
                                    <div className="bg-slate-900 rounded-2xl p-4 border border-slate-800 shadow-xl flex flex-col justify-center min-w-[120px]">
                                        <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1 text-center">指派車牌</div>
                                        <div className="text-lg font-black text-white tracking-widest text-center leading-none">
                                            {latestReservation.driver_plate}
                                        </div>
                                    </div>
                                )}
                            </div>
                            
                            {latestReservation.driver_name && (
                                <p className="px-2 text-[11px] font-bold text-slate-500 flex items-center gap-1.5">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0"></span>
                                    <span className="truncate">司機：{latestReservation.driver_name} {latestReservation.driver_phone && `(${latestReservation.driver_phone})`}</span>
                                </p>
                            )}

                            {status === 'en_route' && (
                                <div className="mt-4 pt-4 border-t border-blue-100/50">
                                    <div className="flex items-center justify-between mb-3 gap-2">
                                        {latestReservation.estimated_arrival_at && (
                                            <div className="text-right shrink-0 bg-amber-100 px-2 py-1 rounded-lg">
                                                <div className="text-[9px] font-black text-amber-600 mb-0.5 whitespace-nowrap">預計抵達時間</div>
                                                <div className="text-sm font-black text-amber-900 leading-none">
                                                    {formatTime(latestReservation.estimated_arrival_at)}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                    
                                    {/* 即時地圖追蹤 */}
                                    <div onClick={(e) => e.stopPropagation()}>
                                        <PassengerTrackingMap 
                                            driverLocation={{ 
                                                lat: parseFloat(latestReservation.driver_location_lat), 
                                                lng: parseFloat(latestReservation.driver_location_lng) 
                                            }}
                                            pickupLocation={latestReservation.pickup_address || latestReservation.pickup_location}
                                            status={latestReservation.status}
                                            height="180px"
                                        />
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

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
                                    <div className="flex flex-col gap-0.5">
                                        <div className="text-sm font-black text-slate-700 line-clamp-1">
                                            {parseLocationStr(latestReservation.pickup_address || latestReservation.pickup_location).name || "出發地"}
                                        </div>
                                        {parseLocationStr(latestReservation.pickup_address || latestReservation.pickup_location).address && (
                                            <div className="text-[11px] font-bold text-slate-400 truncate">
                                                {parseLocationStr(latestReservation.pickup_address || latestReservation.pickup_location).address}
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-xs text-blue-500 font-bold mb-0.5">TO</div>
                                    <div className="flex flex-col gap-0.5">
                                        <div className="text-base font-black text-slate-900 leading-tight line-clamp-2 group-hover:text-blue-600 transition-colors">
                                            {parseLocationStr(latestReservation.dropoff_address || latestReservation.dropoff_location).name || "目的地"}
                                        </div>
                                        {parseLocationStr(latestReservation.dropoff_address || latestReservation.dropoff_location).address && (
                                            <div className="text-[12px] font-bold text-slate-500 truncate group-hover:text-blue-500 transition-colors">
                                                {parseLocationStr(latestReservation.dropoff_address || latestReservation.dropoff_location).address}
                                            </div>
                                        )}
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
        </div>
    );
};

export default RideStatusCard;
