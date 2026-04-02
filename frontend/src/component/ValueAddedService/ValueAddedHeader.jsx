import React from "react";
import { Search, Gift } from "lucide-react";
import NotificationCenter from "./NotificationCenter";

export default function ValueAddedHeader({ 
  searchQuery, 
  onSearchChange, 
  placeholder, 
  notifications, 
  onQuickBuy 
}) {
  return (
    <div className="flex justify-between items-center mb-10">
      <div className="flex-1">
        <div className="lg:hidden mb-6">
          <h1 className="text-2xl font-black text-slate-800 flex items-center gap-2">
            <Gift className="text-blue-600" /> 加值服務
          </h1>
        </div>
        <h2 className="text-3xl font-black text-slate-800 tracking-tight">
          歡迎來到 <span className="text-blue-600">加值生活館</span>
        </h2>
        <p className="text-slate-400 font-bold mt-1">探索專屬於您的生活便利與驚喜</p>
        
        {/* 搜尋框在 Header 中間或下方 */}
        <div className="mt-8 relative group max-w-2xl">
          <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-600 transition-colors" size={20} />
          <input
            type="text"
            placeholder={placeholder}
            className="w-full pl-14 pr-6 py-4 border-none rounded-[2rem] bg-white text-slate-800 font-bold outline-none ring-4 ring-slate-100 focus:ring-blue-100 transition shadow-sm text-lg"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>
      </div>

      <NotificationCenter notifications={notifications} onQuickBuy={onQuickBuy} />
    </div>
  );
}
