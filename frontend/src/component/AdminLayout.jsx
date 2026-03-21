import React from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  Truck,
  MapPin,
  ClipboardList,
  Settings,
  BarChart3,
  Package,
  ArrowLeft,
  Bell,
  Shield,
  GitBranch,
} from "lucide-react";

const AdminLayout = ({ children, title = "後台管理" }) => {
  const navigate = useNavigate();
  const location = useLocation();

  const menuSections = [
    {
      label: "總覽",
      items: [{ label: "管理首頁", path: "/admin", icon: LayoutDashboard }],
    },
    {
      label: "乘客管理",
      items: [
        { label: "會員管理", path: "/admin/members", icon: Users },
        { label: "訂單看板", path: "/admin/orders", icon: ClipboardList },
        { label: "加值服務", path: "/admin/services", icon: Package },
      ],
    },
    {
      label: "司機管理",
      items: [
        { label: "司機管理", path: "/admin/drivers", icon: Truck },
        { label: "小組設定", path: "/admin/teams", icon: Users },
        { label: "拆組審核", path: "/admin/team-split", icon: GitBranch },
        { label: "行政區管理", path: "/admin/districts", icon: MapPin },
      ],
    },
    {
      label: "數據分析",
      items: [
        { label: "營運數據", path: "/admin/analytics", icon: BarChart3 },
        { label: "系統參數", path: "/admin/settings", icon: Settings },
        { label: "通知管理", path: "/admin/notifications", icon: Bell },
      ],
    },
  ];

  const isActive = (path) => {
    if (path === "/admin") return location.pathname === "/admin";
    return location.pathname.startsWith(path);
  };

  return (
    <div className="flex min-h-screen bg-gray-100 font-sans">
      <nav className="sticky top-0 flex h-screen w-64 flex-col overflow-y-auto bg-slate-900 text-white shadow-xl">
        <div className="border-b border-slate-700 p-5">
          <div className="flex items-center gap-2">
            <Shield size={24} className="text-blue-400" />
            <h2 className="text-lg font-black tracking-wide text-blue-400">
              安心搭車行
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-500">後台管理系統</p>
        </div>

        <div className="flex-1 space-y-4 p-3">
          {menuSections.map((section) => (
            <div key={section.label}>
              <p className="mb-2 px-3 text-xs font-bold uppercase tracking-widest text-slate-500">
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
                      className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-all ${
                        active
                          ? "bg-blue-600 text-white shadow-lg shadow-blue-600/20"
                          : "text-slate-400 hover:bg-slate-800 hover:text-white"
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

        <div className="border-t border-slate-700 p-3">
          <button
            onClick={() => navigate("/")}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-slate-400 transition-all hover:bg-slate-800 hover:text-white"
          >
            <ArrowLeft size={18} />
            <span className="font-medium">返回前台</span>
          </button>
        </div>
      </nav>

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
