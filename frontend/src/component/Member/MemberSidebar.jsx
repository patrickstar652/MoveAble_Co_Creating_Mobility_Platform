import React from "react";
import { User, Users, Navigation, MapPin, History, LogOut } from "lucide-react";

export default function MemberSidebar({ activeTab, onTabChange, onLogout }) {
  const tabs = [
    { id: "memberData", label: "個人資料", icon: User, color: "text-blue-500", bg: "bg-blue-50" },
    { id: "passengerData", label: "乘客管理", icon: Users, color: "text-emerald-500", bg: "bg-emerald-50" },
    { id: "routes", label: "常用行程", icon: Navigation, color: "text-amber-500", bg: "bg-amber-50" },
    { id: "locations", label: "常用地點", icon: MapPin, color: "text-indigo-500", bg: "bg-indigo-50" },
    { id: "orders", label: "購買紀錄", icon: History, color: "text-purple-500", bg: "bg-purple-50" },
  ];

  return (
    <aside className="w-full lg:w-72 flex-shrink-0">
      <div className="bg-white rounded-[2.5rem] p-6 shadow-sm border border-slate-100 sticky top-10">
        <div className="px-4 mb-8">
          <h2 className="text-xl font-black text-slate-800">帳號管理</h2>
        </div>

        <nav className="space-y-2">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className={`w-full flex items-center gap-4 px-5 py-4 rounded-2xl transition-all duration-300 group ${isActive
                  ? `${tab.bg} ${tab.color} shadow-sm shadow-slate-100`
                  : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
                  }`}
              >
                <div className={`p-2 rounded-xl transition-colors ${isActive ? "bg-white shadow-sm" : "bg-slate-50 group-hover:bg-white"}`}>
                  <Icon size={20} />
                </div>
                <span className="font-black text-sm">{tab.label}</span>
              </button>
            );
          })}
        </nav>


      </div>
    </aside>
  );
}
