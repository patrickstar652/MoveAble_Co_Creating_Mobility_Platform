import React from "react";
import { Gift, Flame, Star, User } from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function ValueAddedSidebar({ activeTab, onTabChange }) {
  const navigate = useNavigate();

  return (
    <aside className="w-64 bg-white hidden lg:flex flex-col sticky top-0 h-screen p-6 shadow-2xl shadow-slate-200/60 z-50">
      <div className="mb-10">
        <h1 className="text-2xl font-black flex items-center gap-2 text-slate-800">
          <Gift className="text-blue-500" /> 加值服務
        </h1>
        <p className="text-xs text-slate-400 font-bold mt-1 ml-8">VALUE ADDED SERVICE</p>
      </div>

      <nav className="space-y-6 flex-1 text-left">
        <div className="space-y-2">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-4 mb-2">服務內容</p>
          <button
            onClick={() => onTabChange("groupbuy")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-bold transition ${
              activeTab === "groupbuy" ? "bg-blue-600 text-white shadow-lg shadow-blue-100" : "text-slate-500 hover:bg-slate-50"
            }`}
          >
            <Flame size={20} /> 熱門團購商品
          </button>
          <button
            onClick={() => onTabChange("wishlist")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-bold transition ${
              activeTab === "wishlist" ? "bg-blue-600 text-white shadow-lg shadow-blue-100" : "text-slate-500 hover:bg-slate-50"
            }`}
          >
            <Star size={20} /> 許願池
          </button>
        </div>
      </nav>

      <div className="mt-auto pt-6 border-t border-slate-50">
        <button
          onClick={() => navigate("/member")}
          className="flex items-center gap-3 w-full px-4 py-3 text-slate-600 font-bold hover:bg-slate-50 rounded-2xl transition"
        >
          <User size={20} /> 個人中心
        </button>
      </div>
    </aside>
  );
}
