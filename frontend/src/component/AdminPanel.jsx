import React from 'react';
import { useNavigate } from 'react-router-dom';
import AdminLayout from './AdminLayout';
import { Users, Truck, MapPin, ClipboardList, Package, BarChart3, Settings, Bell, AlertTriangle } from 'lucide-react';

/**
 * 後台管理 Dashboard — 六大模組卡片入口
 */
const AdminPanel = () => {
    const navigate = useNavigate();

    const modules = [
        {
            title: '會員管理',
            desc: '乘客/司機資料 CRUD、長照資格、帳號狀態',
            icon: Users,
            color: 'from-blue-500 to-blue-600',
            badges: ['§5.1 乘客', '§5.2 司機'],
            path: '/admin/members',
        },
        {
            title: '小組與區域管理',
            desc: '小組設定、拆組審核、行政區對應',
            icon: MapPin,
            color: 'from-emerald-500 to-emerald-600',
            badges: ['§6.1 小組', '§6.2 拆組', '§6.3 行政區'],
            path: '/admin/teams',
        },
        {
            title: '乘車訂單管理',
            desc: '訂單看板、棄單處理、回程管理、補助單',
            icon: ClipboardList,
            color: 'from-amber-500 to-amber-600',
            badges: ['§8.1 看板', '§8.2 棄單', '§8.3 回程', '§8.4 補助'],
            path: '/admin/orders',
        },
        {
            title: '加值服務管理',
            desc: '團購上架、訂單出貨、流團處理',
            icon: Package,
            color: 'from-purple-500 to-purple-600',
            badges: ['§7.1 團購', '§7.2 訂單'],
            path: '/admin/services',
        },
        {
            title: '營運數據',
            desc: '行程統計、KPI 排行、趨勢分析',
            icon: BarChart3,
            color: 'from-rose-500 to-rose-600',
            badges: ['新功能'],
            path: '/admin/analytics',
        },
        {
            title: '系統參數設定',
            desc: '乘車參數、小組參數、通知模板',
            icon: Settings,
            color: 'from-slate-500 to-slate-600',
            badges: ['§9.1 乘車', '§9.2 小組', '§9.3 通知'],
            path: '/admin/settings',
        },
        {
            title: '系統錯誤日誌',
            desc: '查看系統運行中的例外錯誤與中文描述',
            icon: AlertTriangle,
            color: 'from-orange-500 to-orange-600',
            badges: ['開發工具'],
            path: '/admin/error-logs',
        },
    ];

    return (
        <AdminLayout title="管理首頁">
            {/* 統計概覽 */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
                {[
                    { label: '總乘客數', value: '--', sub: '待接 API', color: 'text-blue-600' },
                    { label: '總司機數', value: '--', sub: '待接 API', color: 'text-emerald-600' },
                    { label: '本月行程', value: '--', sub: '待接 API', color: 'text-amber-600' },
                    { label: '本月完成率', value: '--%', sub: '待接 API', color: 'text-purple-600' },
                ].map((stat) => (
                    <div key={stat.label} className="bg-white rounded-xl shadow-sm border p-5">
                        <p className="text-xs text-gray-400 font-bold uppercase">{stat.label}</p>
                        <p className={`text-3xl font-black mt-1 ${stat.color}`}>{stat.value}</p>
                        <p className="text-xs text-gray-400 mt-1">{stat.sub}</p>
                    </div>
                ))}
            </div>

            {/* 模組卡片 */}
            <h2 className="text-lg font-bold text-slate-700 mb-4">功能模組</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {modules.map((mod) => {
                    const Icon = mod.icon;
                    return (
                        <button
                            key={mod.title}
                            onClick={() => navigate(mod.path)}
                            className="bg-white rounded-xl shadow-sm border p-6 text-left hover:shadow-lg hover:-translate-y-0.5 transition-all group"
                        >
                            <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${mod.color} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                                <Icon size={24} className="text-white" />
                            </div>
                            <h3 className="text-lg font-bold text-slate-800 mb-1">{mod.title}</h3>
                            <p className="text-sm text-gray-500 mb-3">{mod.desc}</p>
                            <div className="flex flex-wrap gap-1.5">
                                {mod.badges.map((badge) => (
                                    <span
                                        key={badge}
                                        className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full"
                                    >
                                        {badge}
                                    </span>
                                ))}
                            </div>
                        </button>
                    );
                })}
            </div>
        </AdminLayout>
    );
};

export default AdminPanel;