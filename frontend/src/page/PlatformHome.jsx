import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Car, Briefcase, RefreshCcw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';

export default function PlatformHome() {
    // 使用 AuthContext 取得登入狀態
    const { isLoggedIn, user, token } = useAuth();

    // 判斷角色
    const roleId = user?.role_id || 1;
    const isDriver = roleId === 2 || roleId === 4;

    const navigate = useNavigate();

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

                    // 判斷是否為「當天」
                    const isSameDay =
                        tripDate.getFullYear() === today.getFullYear() &&
                        tripDate.getMonth() === today.getMonth() &&
                        tripDate.getDate() === today.getDate();

                    if (isSameDay) {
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
        };
        navigate("/booking/form", { state: newBooking });
    };

    return (
        <div className="min-h-screen bg-white font-sans text-gray-900 relative selection:bg-blue-100 pb-20 overflow-hidden">
            {/* Background Aesthetic Decor */}
            <div className="absolute top-0 right-0 w-96 h-96 bg-blue-50 rounded-full blur-3xl -mr-20 -mt-20 opacity-60"></div>
            <div className="absolute bottom-0 left-0 w-96 h-96 bg-emerald-50 rounded-full blur-3xl -ml-20 -mb-20 opacity-60"></div>

            <main className="px-6 pt-12 max-w-lg md:max-w-5xl mx-auto relative z-10">
                <header className="mb-12 md:text-center">
                    <h1 className="text-4xl md:text-5xl font-black tracking-tight text-gray-900 mb-2">
                        無障礙行動服務共創平台
                    </h1>
                    <p className="text-gray-500 font-medium md:text-xl">
                        專業、安全、貼心的乘車服務
                    </p>
                </header>

                <div className="space-y-6 md:space-y-0 md:grid md:grid-cols-2 md:gap-8">
                    {/* Entry A: 安心搭車行 (Passenger) */}
                    <button
                        onClick={() => navigate(isLoggedIn ? '/booking' : '/login')}
                        className="w-full group relative overflow-hidden bg-gradient-to-br from-blue-600 to-blue-700 p-8 md:p-12 rounded-[2.5rem] shadow-2xl shadow-blue-200 active:scale-[0.98] transition-all text-left"
                    >
                        <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:scale-110 transition-transform duration-500">
                            <Car size={160} />
                        </div>
                        <div className="flex flex-col h-full justify-between">
                            <div className="bg-white/20 w-14 h-14 md:w-16 md:h-16 rounded-2xl flex items-center justify-center backdrop-blur-md mb-8">
                                <Car size={32} className="text-white md:size-40" />
                            </div>
                            <div>
                                <h2 className="text-3xl md:text-4xl font-bold text-white mb-2">安心搭車行</h2>
                                <p className="text-blue-100 text-sm md:text-base font-medium opacity-80">預約我的下一趟旅程</p>
                            </div>
                        </div>
                    </button>

                    {/* Entry B: 司機工作台 (Driver) */}
                    <button
                        onClick={() => navigate('/driver/schedule')}
                        className="w-full group relative overflow-hidden bg-white border-2 border-slate-100 p-8 md:p-12 rounded-[2.5rem] shadow-xl shadow-slate-100 active:scale-[0.98] transition-all text-left hover:border-slate-200"
                    >
                        <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:scale-110 transition-transform duration-500">
                            <Briefcase size={160} />
                        </div>
                        <div className="flex flex-col h-full justify-between">
                            <div className="bg-slate-100 w-14 h-14 md:w-16 md:h-16 rounded-2xl flex items-center justify-center mb-8">
                                <Briefcase size={32} className="text-slate-600 md:size-40" />
                            </div>
                            <div>
                                <h2 className="text-3xl md:text-4xl font-bold text-slate-800 mb-2">司機工作台</h2>
                                <p className="text-slate-400 text-sm md:text-base font-medium">查看行程、接單管理</p>
                            </div>
                        </div>
                    </button>

                    {!isLoggedIn && (
                        <div className="mt-8 pt-4 md:max-w-md md:mx-auto md:w-full">
                            <button
                                onClick={() => navigate('/register')}
                                className="w-full bg-emerald-50 text-emerald-700 py-4 px-6 rounded-2xl font-bold text-center hover:bg-emerald-100 transition border border-emerald-100 shadow-sm"
                            >
                                我要加入
                            </button>
                        </div>
                    )}
                </div>

                <footer className="mt-20 text-center">
                    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gray-50 text-gray-400 text-xs font-bold uppercase tracking-widest leading-none">
                        Powered by Antigravity
                    </div>
                </footer>
            </main>
        </div>
    );
}
