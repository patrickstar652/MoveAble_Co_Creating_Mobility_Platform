
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
    Car,
    History,
    MapPin,
    Calendar,
    Clock,
    Phone,
    AlertCircle,
    ChevronRight,
    Plus
} from "lucide-react";
import ReservationHistory from "./ReservationHistory";
import axios from "axios";

export default function BookingHome() {
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState("booking");
    const [latestReservation, setLatestReservation] = useState(null);
    const [returnStatus, setReturnStatus] = useState("normal"); // 'normal' | 'return_needed'

    // Fetch latest reservation to decide state
    useEffect(() => {
        const fetchLatestData = async () => {
            try {
                // 🔥 乘客 ID = 3
                const response = await axios.get(
                    "http://127.0.0.1:8000/api/reservation/?user_id=3"
                );
                const data = response.data;

                // Sort by datetime desc
                const sorted = data.sort((a, b) => new Date(b.datetime) - new Date(a.datetime));

                // 1. Find upcoming pending trip (State A: Card at bottom)
                const upcoming = sorted.filter(item =>
                    ['pending', 'confirmed', 'heading', 'arrived', 'onboard', '司機前往中', '司機已抵達', '預約成功', '預約中', '行程中'].includes(item.status)
                ).sort((a, b) => new Date(a.datetime) - new Date(b.datetime))[0]; // Earliest upcoming

                if (upcoming) {
                    setLatestReservation(upcoming);
                }

                // 2. State B Logic: Check if we need to call a return vehicle
                // Condition: most recent trip was 'completed' and happened within last 12 hours, 
                // AND there is NO upcoming trip.
                // Assuming 'completed' or '已完成' status.
                const now = new Date();
                const twelveHoursAgo = new Date(now.getTime() - 12 * 60 * 60 * 1000);

                const lastCompleted = sorted.find(item =>
                    ['completed', '已完成'].includes(item.status)
                );

                if (lastCompleted) {
                    const completedTime = new Date(lastCompleted.datetime);
                    // If completed recently (e.g. within 12 hours)
                    if (completedTime > twelveHoursAgo && completedTime < now) {
                        // And NO upcoming trip
                        if (!upcoming) {
                            setReturnStatus('return_needed');
                            // Use this completed trip as context for the return call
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

    // Format Date Pretty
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

    return (
        <div className="min-h-screen bg-slate-50 font-sans text-slate-900 selection:bg-blue-100 selection:text-blue-900">

            {/* Main Content Area */}
            <main className="max-w-5xl mx-auto px-6 pt-8 pb-12">

                {/* Tab Switcher */}
                <div className="max-w-md mx-auto p-1.5 bg-slate-200/50 rounded-xl flex items-center mb-8 border border-slate-200/50 backdrop-blur-sm relative">
                    <button
                        onClick={() => setActiveTab('booking')}
                        className={`z-10 flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-bold transition-all duration-300 ${activeTab === 'booking'
                            ? "bg-white text-blue-600 shadow-md shadow-slate-200/50 scale-[1.02]"
                            : "text-slate-500 hover:text-slate-700 hover:bg-slate-200/50"
                            }`}
                    >
                        <Car size={18} strokeWidth={2.5} />
                        乘車服務
                    </button>
                    <button
                        onClick={() => setActiveTab('history')}
                        className={`z-10 flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-bold transition-all duration-300 ${activeTab === 'history'
                            ? "bg-white text-blue-600 shadow-md shadow-slate-200/50 scale-[1.02]"
                            : "text-slate-500 hover:text-slate-700 hover:bg-slate-200/50"
                            }`}
                    >
                        <History size={18} strokeWidth={2.5} />
                        行程追蹤
                    </button>
                </div>

                {/* Tab Content */}
                <div className="transition-all duration-500 relative">
                    {activeTab === 'booking' ? (
                        <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">

                            {/* Grid Layout for Desktop */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">

                                {/* Left Column: Booking Options */}
                                <div className="space-y-6">
                                    {/* State B: Return Trip Needed */}
                                    {returnStatus === 'return_needed' && latestReservation && (
                                        <div className="relative group overflow-hidden rounded-3xl bg-slate-900 text-white shadow-xl shadow-indigo-500/20 p-6 border border-slate-800">
                                            {/* Decorative Background */}
                                            <div className="absolute top-0 right-0 -mt-10 -mr-10 w-64 h-64 bg-indigo-500 rounded-full blur-[80px] opacity-20"></div>

                                            <div className="relative z-10">
                                                <div className="flex items-center gap-2 text-indigo-300 font-bold text-xs uppercase tracking-widest mb-3">
                                                    <div className="w-2 h-2 rounded-full bg-indigo-400 animate-pulse"></div>
                                                    尚未呼叫回程
                                                </div>

                                                <h2 className="text-2xl font-bold leading-tight mb-4">
                                                    看診結束了嗎？<br />
                                                    <span className="text-indigo-400">王小明</span> 司機隨時待命。
                                                </h2>

                                                <div className="bg-white/5 backdrop-blur-md rounded-xl p-4 mb-6 border border-white/10">
                                                    <div className="flex items-center gap-4">
                                                        <div className="w-10 h-10 rounded-full bg-indigo-500/20 flex items-center justify-center text-indigo-300 shrink-0 border border-indigo-500/30">
                                                            <MapPin size={18} />
                                                        </div>
                                                        <div>
                                                            <div className="text-xs text-indigo-300/80 mb-0.5">去程已抵達</div>
                                                            <div className="font-bold text-white text-lg">{latestReservation.dropoff_location || "目的地"}</div>
                                                        </div>
                                                    </div>
                                                </div>

                                                <button
                                                    onClick={() => {
                                                        const newBooking = {
                                                            date: latestReservation.date || new Date().toISOString().split('T')[0],
                                                            time: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }), // Now
                                                            pickup: latestReservation.dropoff_location,
                                                            dropoff: latestReservation.pickup_location,
                                                        };
                                                        navigate("/form", { state: newBooking });
                                                    }}
                                                    className="w-full bg-white text-indigo-950 font-bold py-4 px-4 rounded-xl shadow-lg hover:bg-indigo-50 transition-all active:scale-[0.98] flex items-center justify-center gap-3"
                                                >
                                                    <Phone size={20} className="text-indigo-600" strokeWidth={2.5} />
                                                    呼叫回程車輛
                                                </button>
                                            </div>
                                        </div>
                                    )}

                                    {/* Normal Booking Card */}
                                    {returnStatus !== 'return_needed' && (
                                        <button
                                            onClick={() => navigate('/form')}
                                            className="w-full text-left group relative overflow-hidden rounded-3xl bg-white p-8 shadow-lg shadow-slate-200/50 border border-slate-100 hover:shadow-xl hover:shadow-blue-500/10 transition-all duration-300 active:scale-[0.98]"
                                        >
                                            <div className="absolute top-0 right-0 -mt-8 -mr-8 w-40 h-40 bg-blue-100/50 rounded-full blur-3xl group-hover:bg-blue-200/50 transition-colors"></div>

                                            <div className="relative z-10 flex flex-col h-full justify-between">
                                                <div>
                                                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-600 text-[11px] font-bold uppercase tracking-wide mb-4">
                                                        <Plus size={10} strokeWidth={4} />
                                                        一般預約
                                                    </div>
                                                    <h3 className="text-2xl font-bold text-slate-900 mb-2">預約車輛</h3>
                                                    <p className="text-slate-500 text-sm font-medium leading-relaxed">
                                                        預約明後天的車 / 單程或來回<br />
                                                        <span className="text-xs text-slate-400 mt-1 block">適合複診、定期檢查</span>
                                                    </p>
                                                </div>
                                                <div className="mt-6 w-full flex justify-end">
                                                    <div className="w-16 h-16 bg-blue-50/80 rounded-2xl flex items-center justify-center text-blue-600 group-hover:scale-110 network-icon transition-all duration-300 border border-blue-100">
                                                        <Calendar size={32} strokeWidth={2} />
                                                    </div>
                                                </div>
                                            </div>
                                        </button>
                                    )}
                                </div>

                                {/* Right Column: SOS or Additional Actions */}
                                <div className="space-y-6">
                                    {/* Immediate SOS Call */}
                                    <button className="w-full text-left group relative overflow-hidden rounded-3xl bg-gradient-to-br from-rose-500 via-rose-500 to-pink-600 p-8 shadow-lg shadow-rose-500/20 hover:shadow-xl hover:shadow-rose-500/30 transition-all duration-300 active:scale-[0.98]">
                                        <div className="absolute top-0 right-0 p-6 opacity-10 rotate-12 group-hover:rotate-0 transition-transform duration-500">
                                            <Phone size={120} />
                                        </div>
                                        <div className="absolute bottom-0 left-0 w-full h-1/2 bg-gradient-to-t from-black/20 to-transparent"></div>

                                        <div className="relative z-10">
                                            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 text-white text-[11px] font-bold uppercase tracking-wide mb-4 backdrop-blur-md border border-white/20">
                                                <AlertCircle size={10} strokeWidth={3} />
                                                SOS 急診 / 即時
                                            </div>
                                            <h3 className="text-2xl font-bold text-white mb-2">返程接送</h3>
                                            <p className="text-rose-100 text-sm font-medium leading-relaxed mb-8 opacity-90">
                                                "我看診結束了，請司機來接我"
                                            </p>

                                            <div className="flex items-center justify-between">
                                                <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-md px-5 py-3 rounded-xl text-white font-bold text-sm border border-white/20 group-hover:bg-white/30 transition-colors">
                                                    <Phone size={18} fill="currentColor" />
                                                    <span>長按呼叫</span>
                                                </div>
                                                <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center text-white backdrop-blur-md group-hover:bg-white/30 transition-colors">
                                                    <ChevronRight size={24} />
                                                </div>
                                            </div>
                                        </div>
                                    </button>

                                    {/* Upcoming Reservation Snippet (Desktop View) */}
                                    <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100">
                                        <div className="flex items-center justify-between mb-4">
                                            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                                                <div className="w-1.5 h-1.5 rounded-full bg-slate-400"></div>
                                                最近一筆預約
                                            </h3>
                                            <button
                                                onClick={() => setActiveTab('history')}
                                                className="text-xs font-bold text-blue-600 hover:text-blue-700 bg-blue-50 px-2 py-1 rounded-md"
                                            >
                                                查看全部
                                            </button>
                                        </div>

                                        {latestReservation ? (
                                            <div
                                                onClick={() => setActiveTab('history')}
                                                className="group cursor-pointer"
                                            >
                                                <div className="flex gap-4 items-center">
                                                    <div className="flex flex-col items-center justify-center w-14 h-14 bg-slate-50 rounded-2xl border border-slate-100 flex-shrink-0 group-hover:border-blue-200 transition-colors">
                                                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-0.5">
                                                            {latestReservation.datetime ? formatDate(latestReservation.datetime).split(' ')[0] : '...'}
                                                        </span>
                                                        <span className="text-xl font-black text-slate-800 leading-none">
                                                            {latestReservation.datetime ? new Date(latestReservation.datetime).getDate() : '--'}
                                                        </span>
                                                    </div>
                                                    <div className="flex-1">
                                                        <h4 className="font-bold text-slate-900 text-sm group-hover:text-blue-700 transition-colors">
                                                            {latestReservation.dropoff_location ? `去 ${latestReservation.dropoff_location}` : "行程詳情"}
                                                        </h4>
                                                        <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
                                                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-600">
                                                                {latestReservation.status}
                                                            </span>
                                                            <span>
                                                                {formatTime(latestReservation.datetime)}
                                                            </span>
                                                        </div>
                                                    </div>
                                                    <ChevronRight size={16} className="text-slate-300 group-hover:text-blue-500 transition-colors" />
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="text-center py-4">
                                                <p className="text-slate-400 text-sm">沒有即將到來的行程</p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="animate-in fade-in slide-in-from-bottom-2 duration-500">
                            {/* History Tab */}
                            <ReservationHistory />
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
}
