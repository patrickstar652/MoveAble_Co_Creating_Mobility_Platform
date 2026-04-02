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
} from "lucide-react";

const AdminLayout = ({ children, title = "管理後台" }) => {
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
        { label: "加值服務", path: "/admin/services", icon: Package },
      ],
    },
    {
      label: "司機管理",
      items: [
        { label: "司機資料管理", path: "/admin/drivers", icon: Truck },
        { label: "小組與區域管理", path: "/admin/teams", icon: MapPin },
        { label: "乘車訂單管理", path: "/admin/orders", icon: ClipboardList },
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
    if (path === "/admin/teams") {
      return (
        location.pathname === "/admin/teams" ||
        location.pathname === "/admin/team-split" ||
        location.pathname === "/admin/districts"
      );
    }
    return location.pathname.startsWith(path);
  };

  return (
    <div className="flex min-h-screen bg-slate-100 font-sans">
      <nav className="sticky top-0 flex h-screen w-60 flex-col overflow-y-auto border-r border-blue-100/25 bg-gradient-to-b from-[#07152f] via-[#091833] to-[#081633] text-white shadow-[0_18px_40px_rgba(2,6,23,0.45)]">
        <div className="border-b border-blue-100/15 px-5 py-6">
          <div className="flex items-center gap-2.5">
            <Shield size={24} className="text-blue-400" />
            <div>
              <h2 className="text-2xl font-black tracking-wide text-blue-300">安心搭車行</h2>
              <p className="mt-0.5 text-xs text-slate-400">後台管理系統</p>
            </div>
          </div>
        </div>

        <div className="flex-1 space-y-5 px-3 py-4">
          {menuSections.map((section) => (
            <div key={section.label}>
              <p className="mb-2 px-3 text-xs font-bold tracking-wide text-slate-500">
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
                      className={`flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-left text-base transition-all ${
                        active
                          ? "bg-blue-600 text-white shadow-[0_10px_35px_rgba(37,99,235,0.45)]"
                          : "text-slate-400 hover:bg-white/5 hover:text-slate-100"
                      }`}
                    >
                      <Icon size={18} />
                      <span className="font-semibold">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="border-t border-blue-100/15 p-3">
          <button
            onClick={() => navigate("/")}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-left text-base text-slate-400 transition-all hover:bg-white/5 hover:text-slate-100"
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
