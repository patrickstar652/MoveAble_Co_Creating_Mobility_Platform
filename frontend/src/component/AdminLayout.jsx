import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
    LayoutDashboard, Users, Truck, MapPin, ClipboardList,
    Settings, BarChart3, Package, ArrowLeft, Bell, Shield
} from 'lucide-react';

/**
 * 後台管理共用佈局 — 三組共用的側邊欄 + 內容區
 * 使用方式：
 *   <AdminLayout title="乘客管理">
 *     <YourContent />
 *   </AdminLayout>
 */
const AdminLayout = ({ children, title = '後台管理' }) => {
    const navigate = useNavigate();
    const location = useLocation();

    const menuSections = [
        {
            label: '總覽',
            items: [
                { label: '管理首頁', path: '/admin', icon: LayoutDashboard },
            ]
        },
        {
            label: '人員管理',
            items: [
                { label: '會員管理', path: '/admin/members', icon: Users },
                { label: '司機管理', path: '/admin/drivers', icon: Truck },
            ]
        },
        {
            label: '小組與區域',
            items: [
                { label: '小組設定', path: '/admin/teams', icon: Users },
                { label: '行政區管理', path: '/admin/districts', icon: MapPin },
            ]
        },
        {
            label: '訂單與服務',
            items: [
                { label: '訂單看板', path: '/admin/orders', icon: ClipboardList },
                { label: '加值服務', path: '/admin/services', icon: Package },
            ]
        },
        {
            label: '系統',
            items: [
                { label: '營運數據', path: '/admin/analytics', icon: BarChart3 },
                { label: '系統參數', path: '/admin/settings', icon: Settings },
                { label: '通知管理', path: '/admin/notifications', icon: Bell },
            ]
        },
    ];

    const isActive = (path) => {
        if (path === '/admin') return location.pathname === '/admin';
        return location.pathname.startsWith(path);
    };

    return (
        <div className="min-h-screen bg-gray-100 flex font-sans">
            {/* 側邊欄 */}
            <nav className="w-64 bg-slate-900 text-white flex flex-col sticky top-0 h-screen shadow-xl overflow-y-auto">
                {/* Logo */}
                <div className="p-5 border-b border-slate-700">
                    <div className="flex items-center gap-2">
                        <Shield size={24} className="text-blue-400" />
                        <h2 className="text-lg font-black text-blue-400 tracking-wide">安心搭車行</h2>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">後台管理系統</p>
                </div>

                {/* 導覽選單 */}
                <div className="flex-1 p-3 space-y-4">
                    {menuSections.map((section) => (
                        <div key={section.label}>
                            <p className="text-xs text-slate-500 font-bold uppercase tracking-widest px-3 mb-2">
                                {section.label}
                            </p>
                            <div className="space-y-1">
                                {section.items.map((item) => {
                                    const Icon = item.icon;
                                    const active = isActive(item.path);
                                    return (
                                        <button
                                            key={item.path}
                                            onClick={() => navigate(item.path)}
                                            className={`w-full text-left px-3 py-2.5 rounded-lg transition-all text-sm flex items-center gap-3 ${active
                                                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20'
                                                    : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                                                }`}
                                        >
                                            <Icon size={18} />
                                            <span className="font-medium">{item.label}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                </div>

                {/* 底部：返回前台 */}
                <div className="p-3 border-t border-slate-700">
                    <button
                        onClick={() => navigate('/')}
                        className="w-full text-left px-3 py-2.5 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-all text-sm flex items-center gap-3"
                    >
                        <ArrowLeft size={18} />
                        <span className="font-medium">返回前台</span>
                    </button>
                </div>
            </nav>

            {/* 內容區 */}
            <main className="flex-1 p-8">
                <header className="mb-6">
                    <h1 className="text-2xl font-black text-slate-800">{title}</h1>
                </header>
                {children}
            </main>
        </div>
    );
};

export default AdminLayout;
