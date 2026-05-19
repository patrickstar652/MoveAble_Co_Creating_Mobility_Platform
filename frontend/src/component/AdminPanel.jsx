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
  PieChart,
  Activity,
  Box,
} from "lucide-react";

const moduleGroups = [
  {
    title: "乘客管理",
    description: "會員資料與加值服務集中管理",
    modules: [
      {
        title: "乘客資料管理",
        desc: "管理乘客帳號、基本資料與身分狀態。",
        icon: Users,
        color: "from-blue-500 to-blue-600",
        badges: ["會員資料", "權限管理"],
        path: "/admin/passengers",
      },
      {
        title: "加值服務管理",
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
    description: "司機資料、區域編組與乘車訂單統一管理",
    modules: [
      {
        title: "司機資料管理",
        desc: "查詢、新增、編輯司機資料，換組與帳號狀態管理。",
        icon: Truck,
        color: "from-cyan-500 to-cyan-600",
        badges: ["查詢司機", "新增/編輯", "帳號狀態"],
        path: "/admin/drivers",
      },
      {
        title: "小組與區域管理",
        desc: "整合小組設定與行政區管理。",
        icon: MapPin,
        color: "from-emerald-500 to-emerald-600",
        badges: ["小組設定", "行政區管理"],
        path: "/admin/teams",
      },
      {
        title: "乘車訂單管理",
        desc: "查詢、新增、修改與指派乘車訂單，管理棄單與回程派遣。",
        icon: ClipboardList,
        color: "from-amber-500 to-amber-600",
        badges: ["查詢訂單", "新增訂單", "修改訂單", "指派訂單"],
        path: "/admin/orders",
      },
    ],
  },
  {
    title: "營運數據管理",
    description: "多維度的營運數據洞察，協助決策與資源配置",
    modules: [
      {
        title: "目的地分析",
        desc: "分析乘客常去的地點與熱門乘車路線分佈。",
        icon: MapPin,
        color: "from-rose-500 to-rose-600",
        badges: ["熱區地圖", "地點統計"],
        path: "/admin/analytics/destinations",
      },
      {
        title: "小組訂單分析",
        desc: "查看各行政區的訂單數量變化與營收趨勢。",
        icon: BarChart3,
        color: "from-slate-500 to-slate-600",
        badges: ["訂單報表", "時段分析"],
        path: "/admin/analytics/regions",
      },
      {
        title: "乘客客群分析",
        desc: "以長照身份、年齡層與乘車活動度分析客群結構。",
        icon: PieChart,
        color: "from-indigo-500 to-indigo-600",
        badges: ["客群結構", "留存率分析"],
        path: "/admin/analytics/passengers",
      },
      {
        title: "司機趟次分析",
        desc: "透過圖卡查看司機營運表現、趟次分佈與趨勢。",
        icon: Activity,
        color: "from-orange-500 to-orange-600",
        badges: ["載客時效", "趟次統計"],
        path: "/admin/analytics/drivers",
      },
      {
        title: "加值服務分析",
        desc: "分析輔具租借、商品銷售與許願池數據趨勢。",
        icon: Box,
        color: "from-emerald-500 to-emerald-600",
        badges: ["銷售分析", "許願趨勢"],
        path: "/admin/analytics/value",
      },
    ],
  },

];

const AdminPanel = () => {
  const navigate = useNavigate();

  return (
    <AdminLayout title="管理首頁">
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
