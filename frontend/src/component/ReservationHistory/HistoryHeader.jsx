import React from "react";
import { ChevronLeft } from "lucide-react";

export default function HistoryHeader({ onBack, title = "行程管理", subtitle = "查看與管理您的所有行程紀錄" }) {
  return (
    <div className="mb-8">
      <div className="flex items-center gap-3 mb-2">
        <button 
          onClick={onBack} 
          className="p-2 rounded-xl hover:bg-slate-100 transition text-slate-400" 
          aria-label="返回上一頁"
        >
          <ChevronLeft size={20} />
        </button>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">{title}</h1>
      </div>
      <p className="text-sm text-slate-400 font-medium ml-12">{subtitle}</p>
    </div>
  );
}
