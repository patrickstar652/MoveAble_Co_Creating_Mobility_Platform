import React from 'react';
import { useNavigate, useLocation, Navigate } from 'react-router-dom';
import dayjs from 'dayjs';
import { Search, MapPin, Navigation, Calendar, Clock, Edit3, HeartPulse, User, X } from 'lucide-react';
import { useRideStatus } from '../../hooks/useRideStatus';
import { parseLocationStr } from '../../utils/reservationUtils';

export default function PendingRide() {
    const navigate = useNavigate();
    const location = useLocation();
    const { rideId, form } = location.state || {};

    // 使用提取出的 Hook 處理輪詢、計時與跳轉邏輯
    const { secondsElapsed, isAbandoned } = useRideStatus(rideId, form);

    // 回滾檢查：若沒有資料直接導回首頁或表單
    if (!rideId || !form) {
        return <Navigate to="/booking/form" replace />;
    }

    return (
        <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
            <div className="flex-1 flex flex-col items-center justify-center p-6 mt-10">
                {isAbandoned ? (
                    <div className="w-full max-w-md animate-in fade-in zoom-in-95 duration-500">
                        <div className="bg-white rounded-[2.5rem] shadow-2xl shadow-rose-100 border border-rose-50 p-10 text-center space-y-8">
                            <div className="w-24 h-24 bg-rose-50 rounded-full flex items-center justify-center mx-auto text-rose-500 mb-2">
                                <X size={48} strokeWidth={3} />
                            </div>

                            <div className="space-y-3">
                                <h2 className="text-3xl font-black text-slate-800">媒合失敗</h2>
                                <p className="text-slate-500 font-bold leading-relaxed">
                                    十分抱歉，目前周邊尚無適合的空閒司機，建議您可以稍後再試或調整預約時間。
                                </p>
                            </div>

                            <div className="pt-4 space-y-3">
                                <button
                                    onClick={() => navigate('/booking/form', { replace: true })}
                                    className="w-full py-5 rounded-2xl bg-slate-900 text-white font-black text-lg shadow-xl hover:bg-slate-800 transition-all active:scale-[0.98]"
                                >
                                    重新預約行程
                                </button>
                                <button
                                    onClick={() => navigate('/', { replace: true })}
                                    className="w-full py-5 rounded-2xl bg-white border-2 border-slate-100 text-slate-400 font-black text-lg hover:bg-slate-50 transition-all"
                                >
                                    返回首頁
                                </button>
                            </div>
                        </div>
                    </div>
                ) : (
                    <>
                        {/* 狀態動畫與標語 */}
                        <div className="relative mb-8 flex flex-col items-center">
                            <div className="w-24 h-24 bg-blue-100 rounded-full flex items-center justify-center mb-6 animate-pulse relative">
                                <Search size={40} className="text-blue-600 animate-bounce" />

                                {/* 旋轉外圈 */}
                                <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-blue-500 animate-spin opacity-50"></div>
                                <div className="absolute inset-2 rounded-full border-4 border-transparent border-b-blue-400 animate-[spin_2s_linear_infinite] opacity-30"></div>
                            </div>

                            <h2 className="text-2xl font-black text-slate-800 tracking-tight text-center">
                                正在為您指派專屬司機
                            </h2>
                            <p className="text-slate-500 font-bold mt-2 text-center max-w-xs leading-relaxed">
                                系統正在為您媒合最適合的車輛與司機，請稍候片刻...
                            </p>
                        </div>

                        {/* 預約詳情卡片 */}
                        <div className="w-full max-w-md bg-white rounded-[2rem] shadow-xl shadow-slate-200/50 p-6 sm:p-8 space-y-6 animate-in slide-in-from-bottom-6 duration-500">
                            {/* 乘車人 (移動至頂部) */}
                            <div className="bg-blue-50/50 p-4 rounded-2xl border border-blue-100 flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="p-2.5 bg-blue-100 text-blue-600 rounded-xl shadow-sm">
                                        <User size={18} />
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">個案姓名</p>
                                        <p className="text-lg font-black text-slate-800 leading-none">
                                            {form.passenger_name || "我的行程"}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* 地點資訊 */}
                            <div className="relative pl-6 space-y-6">
                                {/* 連接線 */}
                                <div className="absolute left-1.5 top-3 bottom-3 w-0.5 bg-slate-100 rounded-full"></div>

                                {/* 上車 */}
                                <div className="relative">
                                    <div className="absolute -left-6 top-1 w-3 h-3 rounded-full bg-emerald-500 ring-4 ring-emerald-50"></div>
                                    <p className="text-xs font-bold text-slate-400 mb-1">上車地點</p>
                                    <div className="flex flex-col gap-0.5">
                                        <p className="font-black text-slate-800 text-lg leading-tight">{parseLocationStr(form.pickup_location || form.pickup_address).name}</p>
                                        {parseLocationStr(form.pickup_location || form.pickup_address).address && (
                                            <p className="text-sm font-bold text-slate-500 leading-snug">{parseLocationStr(form.pickup_location || form.pickup_address).address}</p>
                                        )}
                                    </div>
                                    {form.pickup_description && (
                                        <p className="text-xs text-slate-500 mt-2 bg-slate-50 inline-block px-2 py-1 rounded-md">
                                            備註：{form.pickup_description}
                                        </p>
                                    )}
                                </div>

                                {/* 下車 */}
                                <div className="relative">
                                    <div className="absolute -left-6 top-1 w-3 h-3 rounded-full bg-rose-500 ring-4 ring-rose-50"></div>
                                    <p className="text-xs font-bold text-slate-400 mb-1">下車地點</p>
                                    <div className="flex flex-col gap-0.5">
                                        <p className="font-black text-slate-800 text-lg leading-tight">{parseLocationStr(form.dropoff_location || form.dropoff_address).name}</p>
                                        {parseLocationStr(form.dropoff_location || form.dropoff_address).address && (
                                            <p className="text-sm font-bold text-slate-500 leading-snug">{parseLocationStr(form.dropoff_location || form.dropoff_address).address}</p>
                                        )}
                                    </div>
                                    {form.dropoff_description && (
                                        <p className="text-xs text-slate-500 mt-2 bg-slate-50 inline-block px-2 py-1 rounded-md">
                                            備註：{form.dropoff_description}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <hr className="border-slate-100" />

                            {/* 其他資訊網格 */}
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1 bg-slate-50/50 p-4 rounded-2xl border border-slate-100/50">
                                    <div className="flex items-center gap-1.5 text-slate-400 mb-1">
                                        <Calendar size={14} />
                                        <span className="text-xs font-bold">乘車時間</span>
                                    </div>
                                    <p className="text-sm font-black text-slate-700">
                                        {form.pickup_date && dayjs(form.pickup_date).isValid() ? dayjs(form.pickup_date).format('YYYY/MM/DD') : (form.pickup_date || '未定')}
                                    </p>
                                    <p className="text-lg font-black text-blue-600 leading-none mt-1">
                                        {form.pickup_time && dayjs(form.pickup_time).isValid() ? dayjs(form.pickup_time).format('HH:mm') : (form.pickup_time || '未定')}
                                    </p>
                                </div>

                                <div className="space-y-1 bg-slate-50/50 p-4 rounded-2xl border border-slate-100/50 flex flex-col justify-center">
                                    <div className="flex items-center gap-1.5 text-slate-400 mb-1">
                                        <HeartPulse size={14} />
                                        <span className="text-xs font-bold">預約用途</span>
                                    </div>
                                    <p className="text-base font-black text-slate-700">
                                        {form.purpose === 'medical' ? '長照' : '自費'}
                                    </p>
                                </div>
                            </div>

                            {/* 陪同者與備註 */}
                            <div className="bg-slate-50/80 rounded-[1.5rem] p-5 space-y-4 border border-slate-100">
                                <div className="flex flex-col gap-1">
                                    <div className="flex items-center gap-1.5 text-slate-400">
                                        <User size={14} />
                                        <span className="text-[10px] font-black uppercase tracking-wider">陪同者資訊</span>
                                    </div>
                                    <p className="text-sm font-bold text-slate-800">
                                        {form.companions && form.companions.length > 0
                                            ? form.companions.map(c => `${c.name} (${c.relationship || '陪同'})`).join('、')
                                            : "無同行者"}
                                    </p>
                                </div>

                                <div className="flex flex-col gap-1 pt-3 border-t border-slate-200/50">
                                    <div className="flex items-center gap-1.5 text-slate-400">
                                        <HeartPulse size={14} />
                                        <span className="text-[10px] font-black uppercase tracking-wider">特殊需求</span>
                                    </div>
                                    <div className="text-sm font-bold text-slate-800 flex items-center gap-2">
                                        <span>需要爬梯機:</span>
                                        {form.special_needs?.includes("需要爬梯機") || form.need_stair 
                                            ? <span className="text-amber-600 font-black">是</span>
                                            : <span className="text-slate-400">否</span>
                                        }
                                    </div>
                                </div>

                                <div className="flex flex-col gap-1 pt-3 border-t border-slate-200/50">
                                    <div className="flex items-center gap-1.5 text-slate-400">
                                        <Edit3 size={14} />
                                        <span className="text-[10px] font-black uppercase tracking-wider">乘客備註</span>
                                    </div>
                                    {(() => {
                                        const noteStr = form.special_notes || "";
                                        const tags = [];
                                        const regex = /\[([^\]]+)\]/g;
                                        let match;
                                        while ((match = regex.exec(noteStr)) !== null) {
                                            tags.push(match[1]);
                                        }
                                        const cleanText = noteStr.replace(regex, "").trim();

                                        if (tags.length === 0 && !cleanText) {
                                            return <p className="text-sm font-bold text-slate-400 italic">無</p>;
                                        }

                                        return (
                                            <div className="space-y-2 mt-1">
                                                {tags.length > 0 && (
                                                    <div className={`flex flex-wrap gap-1.5 ${cleanText ? "pb-2 border-b border-slate-200/60" : ""}`}>
                                                        {tags.map((tag, idx) => (
                                                            <span key={idx} className="inline-flex items-center px-2 py-0.5 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-black border border-indigo-100 animate-in zoom-in duration-200">
                                                                {tag}
                                                            </span>
                                                        ))}
                                                    </div>
                                                )}
                                                {cleanText && (
                                                    <p className="text-sm font-bold text-slate-600 leading-relaxed italic">
                                                        {cleanText}
                                                    </p>
                                                )}
                                            </div>
                                        );
                                    })()}
                                </div>
                            </div>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
