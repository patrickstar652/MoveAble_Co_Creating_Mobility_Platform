import React from "react";
import { useNavigate } from "react-router-dom";
import AdminLayout from "./AdminLayout";
import {
  Users,
  Truck,
  MapPin,
  ClipboardList,
  Package,
  BarChart3,
  Settings,
  Bell,
} from "lucide-react";

const moduleGroups = [
  {
    title: "乘客管理",
    description: "會員資料、訂單流轉與加值服務集中管理",
    modules: [
      {
        title: "會員管理",
        desc: "管理乘客帳號、基本資料與身分狀態。",
        icon: Users,
        color: "from-blue-500 to-blue-600",
        badges: ["會員資料", "權限管理"],
        path: "/admin/members",
      },
      {
        title: "訂單看板",
        desc: "檢視訂單狀態、服務安排與派車進度。",
        icon: ClipboardList,
        color: "from-amber-500 to-amber-600",
        badges: ["訂單管理", "服務追蹤"],
        path: "/admin/orders",
      },
      {
        title: "加值服務",
        desc: "管理附加服務內容與對應的預約設定。",
        icon: Package,
        color: "from-purple-500 to-purple-600",
        badges: ["服務方案", "費用設定"],
        path: "/admin/services",
      },
    ],
  },
  {
    title: "司機管理",
    description: "司機資料與區域編組設定統一整理",
    modules: [
      {
        title: "司機管理",
        desc: "維護司機資料、可服務狀態與派車資訊。",
        icon: Truck,
        color: "from-cyan-500 to-cyan-600",
        badges: ["司機名單", "出勤狀態"],
        path: "/admin/drivers",
      },
      {
        title: "小組與區域",
        desc: "整合小組設定、拆組審核與行政區管理。",
        icon: MapPin,
        color: "from-emerald-500 to-emerald-600",
        badges: ["小組設定", "拆組審核", "行政區管理"],
        path: "/admin/teams",
      },
    ],
  },
  {
    title: "數據分析",
    description: "營運洞察、系統設定與通知都集中在這裡",
    modules: [
      {
        title: "營運數據",
        desc: "查看營運趨勢、KPI 與整體服務表現。",
        icon: BarChart3,
        color: "from-rose-500 to-rose-600",
        badges: ["KPI", "統計報表"],
        path: "/admin/analytics",
      },
      {
        title: "系統參數",
        desc: "調整後台系統規則、服務參數與平台設定。",
        icon: Settings,
        color: "from-slate-500 to-slate-600",
        badges: ["系統設定", "參數維護"],
        path: "/admin/settings",
      },
      {
        title: "通知管理",
        desc: "管理通知訊息、提醒機制與發送內容。",
        icon: Bell,
        color: "from-indigo-500 to-indigo-600",
        badges: ["通知設定", "訊息管理"],
        path: "/admin/notifications",
      },
    ],
  },
];

const stats = [
  { label: "今日訂單", value: "--", sub: "等待串接 API", color: "text-blue-600" },
  { label: "本月乘客", value: "--", sub: "等待串接 API", color: "text-emerald-600" },
  { label: "可派司機", value: "--", sub: "等待串接 API", color: "text-amber-600" },
  { label: "完成率", value: "--%", sub: "等待串接 API", color: "text-purple-600" },
];

const AdminPanel = () => {
  const navigate = useNavigate();

  return (
    <AdminLayout title="管理首頁">
      <div className="mb-8 grid grid-cols-1 gap-4 md:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-xs font-bold uppercase text-gray-400">
              {stat.label}
            </p>
            <p className={`mt-1 text-3xl font-black ${stat.color}`}>{stat.value}</p>
            <p className="mt-1 text-xs text-gray-400">{stat.sub}</p>
          </div>
        ))}
      </div>

      <div className="space-y-8">
        {moduleGroups.map((group) => (
          <section key={group.title}>
            <div className="mb-4">
              <h2 className="text-lg font-bold text-slate-700">{group.title}</h2>
              <p className="mt-1 text-sm text-slate-500">{group.description}</p>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {group.modules.map((mod) => {
                const Icon = mod.icon;

                return (
                  <button
                    key={mod.title}
                    onClick={() => navigate(mod.path)}
                    className="group rounded-xl border bg-white p-6 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-lg"
                  >
                    <div
                      className={`mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${mod.color} transition-transform group-hover:scale-110`}
                    >
                      <Icon size={24} className="text-white" />
                    </div>
                    <h3 className="mb-1 text-lg font-bold text-slate-800">
                      {mod.title}
                    </h3>
                    <p className="mb-3 text-sm text-gray-500">{mod.desc}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {mod.badges.map((badge) => (
                        <span
                          key={badge}
                          className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-500"
                        >
                          {badge}
                        </span>
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </AdminLayout>
  );
};

export default AdminPanel;
