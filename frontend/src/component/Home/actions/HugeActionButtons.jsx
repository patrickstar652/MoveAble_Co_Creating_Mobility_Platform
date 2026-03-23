import React from 'react';
import { useNavigate } from 'react-router-dom';
import { LogIn, UserPlus, Car, History, ShoppingBag, Briefcase } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';

const HugeActionButtons = () => {
    const navigate = useNavigate();
    const { isLoggedIn, user } = useAuth();

    // 判斷角色
    const roleId = user?.role_id || 1;
    const isDriver = roleId === 2 || roleId === 4;

    // ===== 未登入：顯示【登入系統】+【我要加入】 =====
    if (!isLoggedIn) {
        return (
            <div className="grid grid-cols-2 gap-4 animate-fade-in-up transition-all duration-300">
                {/* 登入系統 */}
                <button
                    onClick={() => navigate('/login')}
                    className="col-span-1 bg-blue-600 text-white p-5 rounded-3xl shadow-xl shadow-blue-200 active:scale-95 transition-all flex flex-col justify-between h-64 relative overflow-hidden group"
                >
                    <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:scale-110 transition-transform">
                        <LogIn size={120} />
                    </div>
                    <div className="bg-white/20 w-14 h-14 rounded-2xl flex items-center justify-center backdrop-blur-md">
                        <LogIn size={32} />
                    </div>
                    <div className="text-left z-10 space-y-2">
                        <div className="font-bold text-2xl leading-tight">登入<br />系統</div>
                        <div className="text-blue-100 text-sm opacity-90">Sign In</div>
                    </div>
                </button>

                {/* 我要加入 */}
                <button
                    onClick={() => navigate('/register')}
                    className="col-span-1 bg-emerald-500 text-white p-5 rounded-3xl shadow-xl shadow-emerald-200 active:scale-95 transition-all flex flex-col justify-between h-64 relative overflow-hidden group"
                >
                    <div className="absolute -bottom-6 -right-6 opacity-10 group-hover:scale-110 transition-transform">
                        <UserPlus size={140} />
                    </div>
                    <div className="bg-white/20 w-14 h-14 rounded-2xl flex items-center justify-center backdrop-blur-md">
                        <UserPlus size={32} />
                    </div>
                    <div className="text-left z-10 space-y-2">
                        <div className="font-bold text-2xl leading-tight">我要<br />加入</div>
                        <div className="text-emerald-50 text-sm opacity-90">Join Now</div>
                    </div>
                </button>
            </div>
        );
    }

    // ===== 已登入 — 司機/組長：顯示【司機工作台】入口 =====
    if (isDriver) {
        return (
            <div className="grid grid-cols-1 gap-4 animate-fade-in-up transition-all duration-300">
                <button
                    onClick={() => navigate('/driver/schedule')}
                    className="bg-gradient-to-br from-slate-700 to-slate-900 text-white p-6 rounded-3xl shadow-xl shadow-slate-300 active:scale-95 transition-all flex items-center gap-6 relative overflow-hidden group"
                >
                    <div className="absolute -right-10 -bottom-10 opacity-5 group-hover:scale-110 transition-transform">
                        <Briefcase size={160} />
                    </div>
                    <div className="bg-white/10 w-16 h-16 rounded-2xl flex items-center justify-center backdrop-blur-md shrink-0">
                        <Briefcase size={36} />
                    </div>
                    <div className="text-left z-10 space-y-1">
                        <div className="font-bold text-2xl">司機工作台</div>
                        <div className="text-slate-300 text-sm opacity-90">查看行程表與接單</div>
                    </div>
                </button>
            </div>
        );
    }

    // ===== 已登入 — 乘客：顯示【安心搭車行】大按鈕 + 行程記錄 + 加值服務 =====
    return (
        <div className="grid grid-cols-2 gap-4 animate-fade-in-up transition-all duration-300">
            {/* 預約搭車 (安心搭車行) */}
            <button
                onClick={() => navigate('/booking')}
                className="col-span-1 bg-yellow-500 text-white p-5 rounded-3xl shadow-xl shadow-yellow-200 active:scale-95 transition-all flex flex-col justify-between h-64 relative overflow-hidden group"
            >
                <div className="absolute -bottom-6 -right-6 opacity-10 group-hover:scale-110 transition-transform">
                    <Car size={140} />
                </div>
                <div className="bg-white/20 w-14 h-14 rounded-2xl flex items-center justify-center backdrop-blur-md">
                    <Car size={32} />
                </div>
                <div className="text-left z-10 space-y-2">
                    <div className="font-bold text-2xl leading-tight">預約<br />搭車</div>
                    <div className="text-yellow-50 text-sm opacity-90">Get a Ride</div>
                </div>
            </button>

            {/* 行程記錄 */}
            <button
                onClick={() => navigate('/history')}
                className="col-span-1 bg-indigo-500 text-white p-5 rounded-3xl shadow-xl shadow-indigo-200 active:scale-95 transition-all flex flex-col justify-between h-64 relative overflow-hidden group"
            >
                <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:scale-110 transition-transform">
                    <History size={120} />
                </div>
                <div className="bg-white/20 w-14 h-14 rounded-2xl flex items-center justify-center backdrop-blur-md">
                    <History size={32} />
                </div>
                <div className="text-left z-10 space-y-2">
                    <div className="font-bold text-2xl leading-tight">行程<br />管理</div>
                    <div className="text-indigo-100 text-sm opacity-90">Trip Management</div>
                </div>
            </button>

            {/* 加值服務（暫時跳轉到首頁，之後接上） */}
            <button
                className="col-span-2 bg-white border-2 border-dashed border-gray-300 text-gray-500 p-4 rounded-2xl flex items-center justify-center gap-2 hover:bg-gray-50 transition-colors"
            >
                <ShoppingBag size={20} />
                <span className="font-bold">加值服務（即將推出）</span>
            </button>
        </div>
    );
};

export default HugeActionButtons;
