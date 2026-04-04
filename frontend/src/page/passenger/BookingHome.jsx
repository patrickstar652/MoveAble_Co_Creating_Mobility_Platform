import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
    Car,
    History,
    MapPin,
    Calendar,
    Phone,
    AlertCircle,
    ChevronRight,
    Plus,
    ArrowRight,
    Clock,
    Map
} from "lucide-react";
import ReservationHistory from "./ReservationHistory";
import axios from "axios";

export default function BookingHome() {
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState("booking");
    const [latestReservation, setLatestReservation] = useState(null);
    const [returnStatus, setReturnStatus] = useState("normal"); // 'normal' | 'return_needed'

    // 🔥 展示用假資料開關
    const USE_MOCK_DATA = true;

    // Fetch latest reservation to decide state
    useEffect(() => {
        const fetchLatestData = async () => {
            if (USE_MOCK_DATA) {
                // 模擬資料：有一筆去程已完成的訂單
                setLatestReservation({
                    id: 1,
                    status: '去程已完成',
                    pickup_location: '台北市信義區松仁路100號',
                    dropoff_location: '台大醫院',
                    datetime: '2024-12-25T09:30:00',
                });
                setReturnStatus('return_needed');
                return;
            }

            try {
                const response = await axios.get(
                    "http://127.0.0.1:8000/api/reservations/?user_id=3"
                );
                const data = response.data;
                const sorted = data.sort((a, b) => new Date(b.datetime) - new Date(a.datetime));

                // 1. Find upcoming pending trip
                const upcoming = sorted.filter(item =>
                    ['pending', 'scheduled', 'en_route', 'arrived', 'in_progress', 'confirmed', 'heading', 'onboard', '司機前往中', '司機已抵達', '預約成功', '預約中', '行程中'].includes(item.status)
                ).sort((a, b) => new Date(a.datetime) - new Date(b.datetime))[0];

                if (upcoming) {
                    setLatestReservation(upcoming);
                }

                // 2. Return Trip Logic
                const lastCompleted = sorted.find(item =>
                    ['completed', '已完成', '去程已完成', 'outbound_completed'].includes(item.status)
                );

                if (lastCompleted) {
                    const now = new Date();
                    const completedTime = new Date(lastCompleted.datetime);
                    const twelveHoursAgo = new Date(now.getTime() - 12 * 60 * 60 * 1000);

                    if ((completedTime > twelveHoursAgo && completedTime < now) || ['去程已完成', 'outbound_completed'].includes(lastCompleted.status)) {
                        if (!upcoming) {
                            setReturnStatus('return_needed');
                            setLatestReservation(lastCompleted);
                        }
                    }
                }

            } catch (err) {
                console.error("Failed to fetch data", err);
            }
        };
        fetchLatestData();
    }, []);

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

    const handleCallReturn = () => {
        if (!latestReservation) return;
        const newBooking = {
            date: latestReservation.date || new Date().toISOString().split('T')[0],
            time: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
            pickup: latestReservation.dropoff_location,
            dropoff: latestReservation.pickup_location,
        };
        navigate("/form", { state: newBooking });
    };

    return (
        <div className="min-h-screen bg-slate-50 font-sans text-slate-900 selection:bg-blue-100 selection:text-blue-900 pb-20">

            <main className="max-w-6xl mx-auto px-6 pt-8">

                {/* Aesthetic Tab Switcher */}
                <div className="flex justify-center mb-8">
                    <div className="bg-slate-200/60 p-1.5 rounded-2xl flex items-center shadow-inner backdrop-blur-sm max-w-sm w-full">
                        <button
                            onClick={() => setActiveTab('booking')}
                            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold transition-all duration-300 ${activeTab === 'booking'
                                ? "bg-white text-blue-600 shadow-md scale-100"
                                : "text-slate-500 hover:text-slate-700 active:scale-95"
                                }`}
                        >
                            <Car size={18} strokeWidth={2.5} />
                            乘車服務
                        </button>
                        <button
                            onClick={() => setActiveTab('history')}
                            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold transition-all duration-300 ${activeTab === 'history'
                                ? "bg-white text-blue-600 shadow-md scale-100"
                                : "text-slate-500 hover:text-slate-700 active:scale-95"
                                }`}
                        >
                            <History size={18} strokeWidth={2.5} />
                            行程追蹤
                        </button>
                    </div>
                </div>

                <div className="transition-all duration-500">
                    {activeTab === 'booking' ? (
                        <div className="animate-in fade-in slide-in-from-bottom-6 duration-700 ease-out">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">

                                {/* Left Column: Action Cards */}
                                <div className="space-y-6">

                                    {/* 1. Purple Return Trip Card (Premium Gradient) */}
                                    {returnStatus === 'return_needed' && latestReservation && (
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
                                                                {latestReservation.dropoff_location || "目的地"}
                                                            </div>
                                                        </div>
                                                        <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white/80">
                                                            <ArrowRight size={16} />
                                                        </div>
                                                        <div className="flex-1 min-w-0 text-right">
                                                            <div className="text-[10px] text-indigo-300 uppercase tracking-widest mb-1">返回</div>
                                                            <div className="font-bold text-white text-lg truncate">
                                                                {latestReservation.pickup_location || "出發地"}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>

                                                <button
                                                    onClick={handleCallReturn}
                                                    className="w-full bg-white text-indigo-600 font-bold py-4 px-6 rounded-2xl shadow-lg hover:bg-slate-50 hover:shadow-xl hover:-translate-y-0.5 transition-all active:scale-[0.98] active:translate-y-0 flex items-center justify-center gap-3 text-lg"
                                                >
                                                    <Phone size={20} strokeWidth={2.5} fill="currentColor" className="text-indigo-500" />
                                                    呼叫返程車輛
                                                </button>
                                            </div>
                                        </div>
                                    )}

                                    {/* 2. Enhanced Normal Booking Card */}
                                    <button
                                        onClick={() => navigate('/form')}
                                        className="w-full text-left group relative overflow-hidden rounded-[2rem] bg-white p-1 shadow-xl shadow-slate-200/60 transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-blue-200/40"
                                    >
                                        <div className="absolute inset-0 bg-gradient-to-br from-blue-50 to-white opacity-50"></div>
                                        <div className="relative bg-white rounded-[1.8rem] p-8 h-full overflow-hidden border border-slate-100 group-hover:border-blue-100 transition-colors">

                                            {/* Background Decor */}
                                            <div className="absolute -right-8 -top-8 w-48 h-48 bg-blue-50 rounded-full blur-3xl group-hover:bg-blue-100 transition-colors duration-500"></div>

                                            <div className="relative z-10">
                                                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50 text-blue-600 text-[11px] font-bold uppercase tracking-wider mb-5">
                                                    <Plus size={12} strokeWidth={3} />
                                                    預約用車
                                                </div>

                                                <div className="flex justify-between items-end">
                                                    <div>
                                                        <h3 className="text-2xl font-bold text-slate-800 mb-2 group-hover:text-blue-600 transition-colors">
                                                            預約車輛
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
                                        <div className="bg-white rounded-[2rem] shadow-xl shadow-slate-200/60 border border-slate-100 p-8 h-full flex flex-col relative overflow-hidden">

                                            {/* Header */}
                                            <div className="flex items-center justify-between mb-8 relative z-10">
                                                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                                                    <div className="w-2 h-2 rounded-full bg-emerald-400 shadow-sm"></div>
                                                    最近一筆預約
                                                </h3>
                                                <div
                                                    className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center text-slate-400 cursor-pointer hover:bg-slate-100 hover:text-slate-600 transition-colors"
                                                    onClick={() => setActiveTab('history')}
                                                >
                                                    <ChevronRight size={18} />
                                                </div>
                                            </div>

                                            {latestReservation ? (
                                                <div
                                                    onClick={() => setActiveTab('history')}
                                                    className="flex-1 flex flex-col justify-between cursor-pointer group relative z-10"
                                                >
                                                    {/* Map Placeholder Bg */}
                                                    <div className="absolute right-0 top-10 opacity-5 grayscale group-hover:grayscale-0 group-hover:opacity-10 transition-all duration-500">
                                                        <Map size={120} />
                                                    </div>

                                                    <div>
                                                        <div className="flex items-baseline gap-1 mb-2">
                                                            <span className="text-4xl font-black text-slate-800 tracking-tight">
                                                                {latestReservation.datetime ? new Date(latestReservation.datetime).getDate() : '--'}
                                                            </span>
                                                            <span className="text-sm font-bold text-slate-400 uppercase">
                                                                {latestReservation.datetime ? formatDate(latestReservation.datetime).split(' ')[0] : ''}
                                                            </span>
                                                        </div>
                                                        <div className="inline-block px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-600 text-xs font-bold mb-6">
                                                            {latestReservation.status}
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
                                                                            {latestReservation.pickup_location || "出發地"}
                                                                        </div>
                                                                    </div>
                                                                    <div>
                                                                        <div className="text-xs text-blue-500 font-bold mb-0.5">TO</div>
                                                                        <div className="text-base font-bold text-slate-900 leading-tight line-clamp-2 group-hover:text-blue-600 transition-colors">
                                                                            {latestReservation.dropoff_location || "目的地"}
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
                    ) : (
                        <div className="animate-in fade-in slide-in-from-right-8 duration-500">
                            <ReservationHistory />
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
}
