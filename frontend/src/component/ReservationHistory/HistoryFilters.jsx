import React from "react";
import { Search, X, ChevronDown, FileText, RefreshCw } from "lucide-react";

export default function HistoryFilters({ 
  tabs, activeTab, onTabChange, 
  searchQuery, onSearchChange, 
  statusFilter, onStatusFilterChange, 
  passengerFilter, onPassengerFilterChange,
  statusOptions, passengerOptions,
  loading, totalCount 
}) {
  return (
    <>
      <div className="flex gap-2 p-1 bg-slate-100 rounded-2xl mb-6">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all ${activeTab === tab.id
              ? "bg-white text-slate-900 shadow-sm"
              : "text-slate-500 hover:text-slate-700"
              }`}
            aria-label={`篩選 ${tab.label}`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="flex flex-col md:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
          <input
            type="text"
            placeholder="搜尋訂單編號或地點..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full bg-white border border-slate-100 rounded-2xl py-3.5 pl-12 pr-10 text-sm font-medium text-slate-800 outline-none focus:border-blue-200 focus:ring-2 focus:ring-blue-50 transition-all placeholder:text-slate-300 shadow-sm"
            aria-label="搜尋訂單"
          />
          {searchQuery && (
            <button
              onClick={() => onSearchChange("")}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 hover:text-slate-500 transition"
              aria-label="清除搜尋"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <div className="flex flex-row gap-3">
          <div className="relative flex-1 min-w-[140px]">
            <select
              value={passengerFilter}
              onChange={(e) => onPassengerFilterChange(e.target.value)}
              className="w-full bg-white border border-slate-100 rounded-2xl py-3.5 px-4 pr-10 text-sm font-bold text-slate-700 outline-none focus:border-blue-200 focus:ring-2 focus:ring-blue-50 shadow-sm appearance-none cursor-pointer hover:bg-slate-50 transition-colors"
            >
              <option value="">所有個案</option>
              {passengerOptions.map(p => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
            <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
              <ChevronDown size={16} />
            </div>
          </div>

          {activeTab !== 'upcoming' && (
            <div className="relative flex-1 min-w-[140px]">
              <select
                value={statusFilter}
                onChange={(e) => onStatusFilterChange(e.target.value)}
                className="w-full bg-white border border-slate-100 rounded-2xl py-3.5 px-4 pr-10 text-sm font-bold text-slate-700 outline-none focus:border-blue-200 focus:ring-2 focus:ring-blue-50 shadow-sm appearance-none cursor-pointer hover:bg-slate-50 transition-colors"
              >
                <option value="">所有狀態</option>
                {statusOptions.map(opt => (
                  <option key={opt.id} value={opt.id}>{opt.label}</option>
                ))}
              </select>
              <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                <ChevronDown size={16} />
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between mb-4 px-1">
        <span className="text-xs font-bold text-slate-400">
          共 {totalCount} 筆行程
        </span>
      </div>

      {loading && (
        <div className="flex flex-col items-center py-16 gap-3">
          <RefreshCw size={28} className="text-blue-400 animate-spin" />
          <span className="text-sm font-medium text-slate-400">載入中...</span>
        </div>
      )}

      {!loading && totalCount === 0 && (
        <div className="flex flex-col items-center py-16 gap-4">
          <div className="w-20 h-20 bg-slate-100 rounded-3xl flex items-center justify-center">
            <FileText size={32} className="text-slate-300" />
          </div>
          <div className="text-center">
            <p className="text-slate-500 font-bold mb-1">目前尚無行程</p>
            <p className="text-xs text-slate-400 text-center">
              尚無任何行程紀錄
            </p>
          </div>
        </div>
      )}
    </>
  );
}
