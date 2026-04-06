import React from "react";
import { useLocation, useNavigate } from "react-router-dom";

const items = [
  { label: "小組設定", path: "/admin/teams" },
  { label: "行政區管理", path: "/admin/districts" },
];

const TeamAreaEntryNav = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const gridCols = items.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-3";

  return (
    <div className="mb-6 rounded-xl border border-slate-200 bg-white p-2 shadow-sm">
      <div className={`grid grid-cols-1 gap-2 ${gridCols}`}>
        {items.map((item) => {
          const active = location.pathname === item.path;
          return (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
                active
                  ? "bg-blue-600 text-white"
                  : "bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default TeamAreaEntryNav;
