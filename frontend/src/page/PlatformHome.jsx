import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
    Car, Briefcase, RefreshCcw, ArrowRight, Star, Shield, 
    Clock, User, ChevronRight, Users, BarChart3, Settings
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useBookingData } from '../hooks/useBookingData';
import axios from 'axios';
import { getHomePathFromUser } from '../utils/auth';

export default function PlatformHome() {
    const { isLoggedIn, user } = useAuth();
    const navigate = useNavigate();

    const handleDriverClick = () => {
        if (isLoggedIn && ['driver', 'leader'].includes(user?.user_role)) {
            navigate(getHomePathFromUser(user));
        } else {
            navigate('/login', { state: { entry: 'driver' } });
        }
    };

    const {
        returnTripTarget,
        returnStatus,
        dismissedReturnTripIds
    } = useBookingData();

    const needsReturn = returnStatus === 'return_needed' && !dismissedReturnTripIds.includes(returnTripTarget?.ride_id);
    const outboundTrip = returnTripTarget;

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
        <div className="min-h-screen bg-slate-50 font-sans text-slate-900 relative selection:bg-blue-100 overflow-x-hidden flex flex-col justify-center pb-8">
            {/* Background Layer */}
            <div className="fixed inset-0 z-0 pointer-events-none">
                <img
                    src="/platform_home_bg.png"
                    className="w-full h-full object-cover opacity-20 filter blur-[80px]"
                    alt="background"
                />
                <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-blue-400/10 rounded-full blur-[100px] -mr-40 -mt-20 animate-pulse"></div>
                <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-emerald-400/10 rounded-full blur-[100px] -ml-40 -mb-20 animate-pulse" style={{ animationDelay: '2s' }}></div>
            </div>

            <main className="relative z-10 px-6 py-8 max-w-7xl mx-auto w-full flex flex-col gap-6">
                
                {/* 1. Hero Section */}
                <header className="text-center space-y-4 max-w-3xl mx-auto animate-in fade-in slide-in-from-top-4 duration-700 mt-2 mb-2">
                    <h1 className="text-4xl md:text-6xl font-black tracking-tight text-slate-900 leading-tight">
                        無障礙行動服務
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600 md:ml-3 block md:inline mt-2 md:mt-0">共創平台</span>
                    </h1>
                    <p className="text-slate-500 font-medium text-sm md:text-base max-w-2xl mx-auto">
                        我們致力提供專業、安全且貼心的無障礙乘車體驗。請點擊下方對應的功能板塊進入專屬服務。
                    </p>
                </header>

                {/* Return Trip Alert */}
                {needsReturn && (
                    <div className="bg-white/70 backdrop-blur-xl border border-blue-200 rounded-2xl p-4 shadow-lg shadow-blue-100/50 hover:shadow-blue-200/50 transition-all cursor-pointer flex items-center justify-between group animate-in zoom-in-95 max-w-4xl w-full" onClick={handleCallReturn}>
                        <div className="flex items-center gap-4">
                            <div className="bg-blue-600 p-2.5 rounded-xl text-white shadow-md group-hover:rotate-12 transition-transform">
                                <RefreshCcw size={24} />
                            </div>
                            <div>
                                <h3 className="font-bold text-slate-800 text-base">該回程了嗎？系統偵測到您今日有一趟去程紀錄</h3>
                                <p className="text-sm text-slate-500">點擊即可一鍵預約返抵乘車點。</p>
                            </div>
                        </div>
                        <div className="text-blue-600 font-bold text-base flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                            立即叫車 <ArrowRight size={18} />
                        </div>
                    </div>
                )}

                {/* 2. Main Content Split View (Side by Side) */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch h-full">
                    
                    {/* 左側：前台服務 (Frontend Zone) */}
                    <div className="lg:col-span-8 bg-white/40 backdrop-blur-sm rounded-[2.5rem] p-6 lg:p-8 border border-white shadow-sm flex flex-col justify-center animate-in slide-in-from-left-8 duration-700 delay-150 relative">
                        <div className="flex items-center gap-4 mb-6">
                            <h2 className="text-2xl font-black text-slate-800">前台服務</h2>
                            <div className="flex-1 h-px bg-gradient-to-r from-blue-200 to-transparent"></div>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            {/* Module 1: 安心搭車行 */}
                            <button onClick={() => navigate(isLoggedIn ? '/booking' : '/login')} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm hover:shadow-xl hover:border-blue-300 transition-all text-center group flex flex-col items-center hover:-translate-y-1">
                                <div className="bg-gradient-to-br from-blue-50 to-blue-100 text-blue-600 p-4 rounded-xl group-hover:scale-110 transition-transform mb-4 shadow-sm">
                                    <Car size={32} />
                                </div>
                                <h3 className="text-xl font-black text-slate-900 group-hover:text-blue-700 transition-colors">安心搭車行</h3>
                                <p className="text-slate-500 text-xs font-bold mt-2 leading-relaxed">
                                    預約搭車 / 行程紀錄
                                </p>
                            </button>

                            {/* Module 2: 司機工作台 */}
                            <button onClick={handleDriverClick} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm hover:shadow-xl hover:border-emerald-300 transition-all text-center group flex flex-col items-center hover:-translate-y-1">
                                <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 text-emerald-600 p-4 rounded-xl group-hover:scale-110 transition-transform mb-4 shadow-sm">
                                    <Briefcase size={32} />
                                </div>
                                <h3 className="text-xl font-black text-slate-900 group-hover:text-emerald-700 transition-colors">司機工作台</h3>
                                <p className="text-slate-500 text-xs font-bold mt-2 leading-relaxed">
                                    接單管理 / 行程管理<br/>司機小組
                                </p>
                            </button>

                            {/* Module 3: 加值服務 */}
                            <button onClick={() => navigate(isLoggedIn ? '/value-added' : '/login')} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm hover:shadow-xl hover:border-amber-300 transition-all text-center group flex flex-col items-center hover:-translate-y-1">
                                <div className="bg-gradient-to-br from-amber-50 to-amber-100 text-amber-600 p-4 rounded-xl group-hover:scale-110 transition-transform mb-4 shadow-sm">
                                    <Star size={32} />
                                </div>
                                <h3 className="text-xl font-black text-slate-900 group-hover:text-amber-700 transition-colors">加值服務</h3>
                                <p className="text-slate-500 text-xs font-bold mt-2 leading-relaxed">
                                    我要加一 / 購買紀錄<br/>我要許願 / 我要加購
                                </p>
                            </button>

                            {/* Module 4: 帳號管理 */}
                            <button onClick={() => navigate('/member')} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm hover:shadow-xl hover:border-indigo-300 transition-all text-center group flex flex-col items-center hover:-translate-y-1">
                                <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 text-indigo-600 p-4 rounded-xl group-hover:scale-110 transition-transform mb-4 shadow-sm">
                                    <User size={32} />
                                </div>
                                <h3 className="text-xl font-black text-slate-900 group-hover:text-indigo-700 transition-colors">帳號管理</h3>
                                <p className="text-slate-500 text-xs font-bold mt-2 leading-relaxed">
                                    帳號維護
                                </p>
                            </button>
                        </div>
                    </div>

                    {/* 右側：後台管理系統 (Backend Zone) */}
                    <div className="lg:col-span-4 bg-slate-900 rounded-[2.5rem] p-6 lg:p-8 shadow-2xl relative overflow-hidden flex flex-col animate-in slide-in-from-right-8 duration-700 delay-300">
                        <div className="absolute top-0 right-0 w-48 h-48 bg-slate-800 rounded-full blur-[60px] -mr-10 -mt-10 pointer-events-none"></div>
                        
                        <div className="relative z-10 flex flex-col h-full">
                            <div className="flex items-center justify-between mb-6 border-b border-slate-700/50 pb-4">
                                <h2 className="text-2xl font-black text-white">後台管理系統</h2>
                            </div>

                            <div className="flex flex-col gap-4 flex-1 justify-center">
                                {/* Backend Module 1 */}
                                <button onClick={() => navigate('/admin')} className="bg-slate-800/80 backdrop-blur-sm border border-slate-700 p-5 rounded-3xl hover:bg-slate-700 hover:border-slate-500 transition-all text-left flex items-center gap-4 group hover:-translate-x-1">
                                    <div className="text-slate-400 group-hover:text-blue-400 transition-colors bg-slate-700/50 p-4 rounded-2xl group-hover:bg-blue-500/10">
                                        <Users size={26} />
                                    </div>
                                    <div className="flex-1">
                                        <h3 className="text-lg font-bold text-slate-100">乘客管理</h3>
                                        <p className="text-slate-400 text-xs mt-1 leading-relaxed">
                                            乘客資料管理<br/>加值服務管理
                                        </p>
                                    </div>
                                    <ChevronRight size={18} className="text-slate-500 group-hover:text-white transition-colors"/>
                                </button>

                                {/* Backend Module 2 */}
                                <button onClick={() => navigate('/admin')} className="bg-slate-800/80 backdrop-blur-sm border border-slate-700 p-5 rounded-3xl hover:bg-slate-700 hover:border-slate-500 transition-all text-left flex items-center gap-4 group hover:-translate-x-1">
                                    <div className="text-slate-400 group-hover:text-emerald-400 transition-colors bg-slate-700/50 p-4 rounded-2xl group-hover:bg-emerald-500/10">
                                        <Shield size={26} />
                                    </div>
                                    <div className="flex-1">
                                        <h3 className="text-lg font-bold text-slate-100">司機管理</h3>
                                        <p className="text-slate-400 text-xs mt-1 leading-relaxed">
                                            司機資料管理<br/>小組與區域管理<br/>乘車訂單管理
                                        </p>
                                    </div>
                                    <ChevronRight size={18} className="text-slate-500 group-hover:text-white transition-colors"/>
                                </button>

                                {/* Backend Module 3 */}
                                <button onClick={() => navigate('/admin')} className="bg-slate-800/80 backdrop-blur-sm border border-slate-700 p-5 rounded-3xl hover:bg-slate-700 hover:border-slate-500 transition-all text-left flex items-center gap-4 group hover:-translate-x-1">
                                    <div className="text-slate-400 group-hover:text-amber-400 transition-colors bg-slate-700/50 p-4 rounded-2xl group-hover:bg-amber-500/10">
                                        <BarChart3 size={26} />
                                    </div>
                                    <div className="flex-1">
                                        <h3 className="text-lg font-bold text-slate-100">營運數據管理</h3>
                                        <p className="text-slate-400 text-xs mt-1 leading-relaxed">
                                            目的地 / 區域分析<br/>客群 / 趟次分析
                                        </p>
                                    </div>
                                    <ChevronRight size={18} className="text-slate-500 group-hover:text-white transition-colors"/>
                                </button>
                            </div>

                            <button onClick={() => navigate('/admin')} className="w-full mt-6 py-4 bg-white/10 hover:bg-white text-white hover:text-slate-900 font-black text-sm rounded-2xl transition-all flex items-center justify-center gap-2 border border-white/20">
                                登入系統後台 <ArrowRight size={18} />
                            </button>
                        </div>
                    </div>
                </div>

                {!isLoggedIn && (
                    <div className="text-center pt-2">
                        <button onClick={() => navigate('/register')} className="text-slate-500 text-sm font-bold hover:text-slate-800 transition-colors">
                            初次使用？點我快速加入
                        </button>
                    </div>
                )}
            </main>
        </div>
    );
}
