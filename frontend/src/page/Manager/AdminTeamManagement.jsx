import React, { useState } from "react";
import AdminLayout from "../../component/AdminLayout";
import { Users, GitBranch, MapPin } from "lucide-react";

import TeamSettings from "../leader/TeamStatus";
import AdminTeamSplit from "./AdminTeamSplit";
import AdminDistricts from "./AdminDistricts";

export default function AdminTeamManagement() {
  const [activeTab, setActiveTab] = useState("teams");

  const tabs = [
    { key: "teams", label: "小組設定", icon: Users },
    { key: "split", label: "拆組審核", icon: GitBranch },
    { key: "districts", label: "行政區管理", icon: MapPin },
  ];

  return (
    <AdminLayout title="小組與區域管理">
      {/* Tabs */}
      <div className="mb-6">
        <div className="inline-flex bg-slate-100 p-1.5 rounded-xl gap-1 overflow-x-auto w-full sm:w-auto">
          {tabs.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.key}
                onClick={() => setActiveTab(t.key)}
                className={`flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold transition-all whitespace-nowrap min-w-[120px] ${
                  activeTab === t.key
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                <Icon size={18} />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Content */}
      <div className="mt-4">
        {activeTab === "teams" && <TeamSettings isEmbedded={true} />}
        {activeTab === "split" && <AdminTeamSplit isEmbedded={true} />}
        {activeTab === "districts" && <AdminDistricts isEmbedded={true} />}
      </div>
    </AdminLayout>
  );
}
