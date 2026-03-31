import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Car, Briefcase, RefreshCcw, ArrowRight, Star, Shield, Clock, MapPin, User, ChevronRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';

export default function PlatformHome() {
    const { isLoggedIn, user } = useAuth();
    const navigate = useNavigate();

    // 判斷角色
    const roleId = user?.role_id || 1;
    const isDriver = roleId === 2 || roleId === 4;

    // 回程狀態
    const [needsReturn, setNeedsReturn] = useState(false);
    const [outboundTrip, setOutboundTrip] = useState(null);

    useEffect(() => {
        const checkReturnTrip = async () => {
            if (!isLoggedIn || !user) return;
            try {
                const userId = user?.user_id || user?.id;
                const response = await axios.get(`/reservations/?user_id=${userId}`);
                const data = response.data;

                // 找最後一筆「已完成」且為「去程」的紀錄
                const completedOutbounds = data.filter(item =>
                    ['completed', '已完成', '去程完成'].includes(item.status) &&
                    (!item.ride_type || item.ride_type === 'go')
                ).sort((a, b) => new Date(b.ride_date || b.datetime) - new Date(a.ride_date || a.datetime));

                if (completedOutbounds.length > 0) {
                    const lastTrip = completedOutbounds[0];
                    const tripDate = new Date(lastTrip.ride_date || lastTrip.datetime);
                    const today = new Date();

                    // 判斷是否為「當天」且 12 小時內
                    const isSameDay =
                        tripDate.getFullYear() === today.getFullYear() &&
                        tripDate.getMonth() === today.getMonth() &&
                        tripDate.getDate() === today.getDate();

                    const diffHours = (today - tripDate) / (1000 * 60 * 60);

                    // 檢查是否已經有回程預約了
                    const hasReturn = data.some(item =>
                        item.ride_type === 'return' &&
                        !['cancelled', 'abandoned'].includes(item.status)
                    );

                    if (isSameDay && diffHours < 12 && !hasReturn) {
                        setNeedsReturn(true);
                        setOutboundTrip(lastTrip);
                    }
                }
            } catch (error) {
                console.error("無法取得行程資料", error);
            }
        };

        checkReturnTrip();
    }, [isLoggedIn, user]);

    const handleCallReturn = () => {
        if (!outboundTrip) return;
        const newBooking = {
            date: outboundTrip.ride_date ? outboundTrip.ride_date.split('T')[0] : new Date().toISOString().split('T')[0],
            time: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
            pickup: outboundTrip.dropoff_address || outboundTrip.dropoff_location,
            dropoff: outboundTrip.pickup_address || outboundTrip.pickup_location,
            is_subsidized: outboundTrip.is_subsidized,
            purpose: outboundTrip.ride_purpose === 'medical' ? '醫療' : '非醫療'
        };
        navigate("/booking/form", { state: newBooking });
    };

    return (
        <div className="min-h-screen bg-slate-50 font-sans text-slate-900 relative selection:bg-blue-100 pb-20 overflow-x-hidden">
            {/* Background Layer */}
            <div className="fixed inset-0 z-0">
                <img
                    src="/platform_home_bg.png"
                    className="w-full h-full object-cover opacity-20 filter blur-[80px]"
                    alt="background"
                />
                <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-blue-400/10 rounded-full blur-[120px] -mr-40 -mt-40 animate-pulse"></div>
                <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-emerald-400/10 rounded-full blur-[120px] -ml-40 -mb-40 animate-pulse" style={{ animationDelay: '2s' }}></div>
            </div>

            <main className="relative z-10 px-6 pt-16 max-w-6xl mx-auto space-y-12">
                {/* Hero Section */}
                <header className="text-center space-y-6 max-w-3xl mx-auto animate-in fade-in slide-in-from-top-8 duration-1000">
                    <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/50 backdrop-blur-md border border-white/50 shadow-sm mb-4">
                        <span className="flex h-2 w-2 rounded-full bg-blue-500 animate-ping"></span>
                        <span className="text-[10px] font-black tracking-widest text-blue-600 uppercase">智慧出行 · 共創價值</span>
                    </div>
                    <h1 className="text-5xl md:text-7xl font-black tracking-tight text-slate-900 leading-[1.1]">
                        無障礙行動服務<br />
                        <span className="bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-indigo-600">共創平台</span>
                    </h1>
                    <p className="text-slate-500 font-medium text-lg md:text-xl max-w-xl mx-auto leading-relaxed">
                        我們致力提供專業、安全且貼心的無障礙乘車體驗，串聯需求者與專業司機，共同打造友善的移動社會。
                    </p>
                </header>

                {/* Return Trip Recommendation - Conditional */}
                {needsReturn && (
                    <div className="max-w-xl mx-auto animate-in zoom-in-95 duration-500">
                        <div className="group relative bg-white/70 backdrop-blur-xl border border-blue-100 rounded-[2rem] p-6 shadow-2xl shadow-blue-100/50 hover:shadow-blue-200/50 transition-all cursor-pointer" onClick={handleCallReturn}>
                            <div className="absolute -top-3 -right-3 w-12 h-12 bg-blue-600 rounded-2xl rotate-12 flex items-center justify-center text-white shadow-lg group-hover:rotate-0 transition-transform">
                                <RefreshCcw size={24} />
                            </div>
                            <div className="flex items-start gap-4">
                                <div className="w-14 h-14 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600 flex-shrink-0">
                                    <Clock size={28} />
                                </div>
                                <div className="space-y-1">
                                    <h3 className="text-lg font-black text-slate-900">該回程了嗎？</h3>
                                    <p className="text-sm text-slate-500 font-medium">系統偵測到您今日有一趟去程紀錄，點擊即可一鍵預約返抵乘車點。</p>
                                    <div className="pt-2 flex items-center gap-2 text-blue-600 text-xs font-bold">
                                        立即叫車 <ArrowRight size={14} />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Main Action Grid */}
                <div className="grid md:grid-cols-2 gap-8 max-w-5xl mx-auto">
                    {/* Passenger Entry */}
                    <div className="animate-in fade-in slide-in-from-left-8 duration-1000 delay-300">
                        <button
                            onClick={() => navigate(isLoggedIn ? '/booking' : '/login')}
                            className="w-full group relative overflow-hidden h-[400px] bg-gradient-to-br from-blue-600 to-indigo-700 p-10 rounded-[3rem] shadow-3xl shadow-blue-200/50 text-left active:scale-[0.98] transition-all hover:-translate-y-2 hover:shadow-blue-300/60"
                        >
                            <div className="absolute top-0 right-0 p-12 opacity-10 group-hover:scale-125 transition-transform duration-700 ease-out">
                                <Car size={240} />
                            </div>

                            <div className="h-full flex flex-col justify-between relative z-10">
                                <div className="flex justify-between items-start">
                                    <div className="bg-white/20 w-16 h-16 rounded-3xl flex items-center justify-center backdrop-blur-lg border border-white/30 shadow-xl group-hover:rotate-12 transition-transform">
                                        <Car size={36} className="text-white" />
                                    </div>

                                </div>

                                <div className="space-y-4">
                                    <h2 className="text-4xl font-black text-white">安心搭車行</h2>
                                    <p className="text-blue-50/80 text-lg font-medium leading-relaxed max-w-[240px]">
                                        為行動不便者提供最舒適專業的乘車體驗。
                                    </p>
                                    <div className="inline-flex items-center gap-2 px-6 py-3 bg-white/10 hover:bg-white/20 border border-white/30 backdrop-blur-md rounded-2xl text-white font-bold transition-colors">
                                        立即預約 <ChevronRight size={18} />
                                    </div>
                                </div>
                            </div>
                        </button>
                    </div>

                    {/* Driver Entry */}
                    <div className="animate-in fade-in slide-in-from-right-8 duration-1000 delay-500">
                        <button
                            onClick={() => navigate('/driver/schedule')}
                            className="w-full group relative overflow-hidden h-[400px] bg-white border border-slate-100 p-10 rounded-[3rem] shadow-2xl shadow-slate-100 text-left active:scale-[0.98] transition-all hover:-translate-y-2 hover:shadow-slate-200/60"
                        >
                            <div className="absolute top-0 right-0 p-12 opacity-5 group-hover:scale-125 transition-transform duration-700 ease-out">
                                <Briefcase size={240} />
                            </div>

                            <div className="h-full flex flex-col justify-between relative z-10">
                                <div className="flex justify-between items-start">
                                    <div className="bg-slate-100 w-16 h-16 rounded-3xl flex items-center justify-center group-hover:-rotate-12 transition-transform shadow-inner">
                                        <Briefcase size={36} className="text-slate-600" />
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <h2 className="text-4xl font-black text-slate-800">司機工作台</h2>
                                    <p className="text-slate-400 text-lg font-medium leading-relaxed max-w-[240px]">
                                        即時查看派單任務，管理您的每日行程。
                                    </p>
                                    <div className="inline-flex items-center gap-2 px-6 py-3 bg-slate-50 hover:bg-slate-100 border border-slate-100 rounded-2xl text-slate-700 font-bold transition-colors">
                                        進入系統 <ChevronRight size={18} />
                                    </div>
                                </div>
                            </div>
                        </button>
                    </div>
                </div>


                {/* Guest Call to Action */}
                {!isLoggedIn && (
                    <div className="max-w-md mx-auto pt-6 animate-in slide-in-from-bottom-8 duration-1000 delay-1000">
                        <div className="bg-gradient-to-r from-emerald-500 to-teal-600 p-[1px] rounded-3xl">
                            <button
                                onClick={() => navigate('/register')}
                                className="w-full bg-slate-50/90 backdrop-blur-md hover:bg-white text-emerald-700 py-6 px-10 rounded-[calc(1.5rem-1px)] font-black text-xl transition-all shadow-lg hover:shadow-emerald-200"
                            >
                                立即加入成為會員
                            </button>
                        </div>
                    </div>
                )}
            </main>

            <footer className="mt-20 text-center text-xs font-bold text-slate-300 uppercase tracking-[0.3em]">
                &copy; 2026 無障礙行動服務共創平台
            </footer>
        </div>
    );
}
