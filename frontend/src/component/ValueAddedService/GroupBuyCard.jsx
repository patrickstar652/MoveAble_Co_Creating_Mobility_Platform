import React from "react";
import { Package, Clock } from "lucide-react";

export default function GroupBuyCard({ item, onBuy }) {
  const now = new Date();
  const endDateStr = item.end_time ? item.end_time.split('T')[0] : null;
  const endDate = item.end_time ? new Date(item.end_time) : null;
  const isExpired = endDate && endDate < now;
  const isReached = item.current_quantity >= item.target_quantity;
  let displayStatus = isReached ? '已成團' : (isExpired ? '流團' : '進行中');

  return (
    <div className="relative bg-white rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/40 hover:shadow-2xl hover:shadow-blue-200/30 transition-all duration-500 overflow-hidden group">
      <div className="p-1">
        <div className="relative aspect-video rounded-[2rem] overflow-hidden">
          <img 
            src={item.product_image_url || "https://via.placeholder.com/150"} 
            className="w-full h-full object-cover group-hover:scale-110 transition duration-700" 
            alt={item.product_name} 
          />
          <div className="absolute top-4 right-4 flex gap-2">
            <span className={`px-4 py-1.5 rounded-full text-[11px] font-black shadow-lg backdrop-blur-md ${
              displayStatus === '已成團' ? 'bg-green-500/90 text-white' : (displayStatus === '進行中' ? 'bg-blue-600/90 text-white' : 'bg-red-500/90 text-white')
            }`}>
              {displayStatus}
            </span>
          </div>
        </div>
      </div>

      <div className="p-7 pt-2 flex flex-col gap-4">
        <div>
          <h4 className="font-black text-2xl text-slate-800 leading-tight mb-2 truncate">{item.product_name}</h4>
          <p className="text-xs text-slate-400 font-bold line-clamp-1">
            {item.product_description || "嚴選優質商品，帶給您生活的驚喜。"}
          </p>
        </div>

        <div className="flex items-end justify-between">
          <div className="flex flex-col">
            <span className="text-xs text-slate-400 font-black mb-1">團購價</span>
            <div className="flex items-baseline gap-1">
              <span className="text-3xl font-black text-blue-600">${Math.round(item.price)}</span>
              <span className="text-sm font-bold text-slate-400">/ {item.unit || '件'}</span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 text-[10px] text-slate-500 font-black bg-slate-50 px-3 py-1.5 rounded-full border border-slate-100">
            <Package size={14} className="text-blue-500" /> 起定：{item.min_purchase_quantity}
          </div>
        </div>

        <div className="bg-slate-50 p-4 rounded-2xl space-y-3">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-1.5 text-xs font-black text-slate-600">
              <Clock size={14} className="text-slate-400" /> 截止日期：{endDateStr || '即將結束'}
            </div>
            <div className="text-xs font-black text-slate-800">
              <span className={isReached ? "text-green-600" : "text-blue-600"}>
                {item.current_quantity} / {item.target_quantity} {item.unit}
              </span>
            </div>
          </div>
          <div className="relative w-full h-2.5 bg-slate-200 rounded-full overflow-hidden shadow-inner">
            <div 
              className={`absolute top-0 left-0 h-full transition-all duration-1000 ease-out rounded-full ${
                displayStatus === '流團' ? 'bg-slate-400' : 'bg-gradient-to-r from-blue-500 to-indigo-600'
              }`} 
              style={{ width: `${Math.min((item.current_quantity / item.target_quantity) * 100, 100)}%` }}
            ></div>
          </div>
        </div>

        <button
          onClick={() => onBuy(item)}
          className={`w-full py-4 rounded-2xl text-base font-black transition-all active:scale-[0.98] shadow-lg ${
            displayStatus === '流團' ? 'bg-slate-200 text-slate-400 cursor-not-allowed' : 'bg-slate-900 text-white hover:bg-blue-600 hover:shadow-blue-200 shadow-slate-200'
          }`}
          disabled={displayStatus === '流團'}
        >
          {displayStatus === '流團' ? '已結束' : '我要加一'}
        </button>
      </div>
    </div>
  );
}