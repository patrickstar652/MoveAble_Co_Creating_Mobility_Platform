import React from "react";
import { Image as ImageIcon, ThumbsUp } from "lucide-react";

export default function WishCard({ wish, index, onSupport }) {
  return (
    <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 flex flex-col items-center text-center shadow-xl shadow-slate-200/30 hover:shadow-2xl hover:shadow-blue-200/20 transition-all duration-500 group relative overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-blue-400 to-indigo-500 opacity-0 group-hover:opacity-100 transition-opacity"></div>
      
      <div className="w-36 h-36 bg-slate-50 rounded-[2rem] mb-6 overflow-hidden border border-slate-50 flex items-center justify-center group-hover:scale-105 transition-transform duration-500 shadow-inner">
        {wish.wish_item_image_url ? (
          <img src={wish.wish_item_image_url} alt={wish.wish_title} className="w-full h-full object-cover" />
        ) : (
          <ImageIcon size={48} className="text-slate-200" />
        )}
      </div>

      <div className="w-12 h-12 bg-slate-900 text-white rounded-2xl flex items-center justify-center font-black mb-4 text-sm shadow-xl shadow-slate-300 transform -rotate-3 group-hover:rotate-0 transition-transform">
        #{index + 1}
      </div>

      <div className="font-black text-2xl text-slate-800 mb-2 truncate w-full px-2 tracking-tight">
        {wish.wish_title}
      </div>

      <div className="text-blue-600 font-black bg-blue-50 px-5 py-2 rounded-full text-xs mb-8 flex items-center gap-2 border border-blue-100">
        <ThumbsUp size={14} /> 已有 {wish.wish_count} 人想要
      </div>

      <button
        onClick={() => onSupport(wish)}
        className="w-full flex items-center justify-center gap-2 bg-slate-900 text-white py-4.5 rounded-2xl font-black text-sm hover:bg-blue-600 transition-all active:scale-95 shadow-lg shadow-slate-200 hover:shadow-blue-200"
      >
        我也想要
      </button>
    </div>
  );
}
