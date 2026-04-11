import React, { useRef, useEffect, useState } from "react";
import { 
  Bell, 
  CheckCircle, 
  AlertTriangle, 
  X, 
  Info, 
  BellRing 
} from "lucide-react";

export default function NotificationCenter({ notifications, onQuickBuy }) {
  const [isOpen, setIsOpen] = useState(false);
  const notifyRef = useRef(null);

  // 點擊外部自動關閉選單
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notifyRef.current && !notifyRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="flex items-center gap-3 relative" ref={notifyRef}>
      {/* 鈴鐺按鈕 */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-3.5 bg-white rounded-2xl border border-slate-100 hover:bg-slate-50 transition shadow-sm group"
      >
        <Bell size={24} className="text-slate-600 group-hover:text-blue-600 transition" />
        {notifications.length > 0 && (
          <span className="absolute top-2 right-2 w-3 h-3 bg-red-500 border-2 border-white rounded-full animate-pulse"></span>
        )}
      </button>

      {/* 通知下拉選單內容 */}
      {isOpen && (
        <div className="absolute right-0 top-16 w-80 bg-white rounded-3xl shadow-2xl border border-slate-100 z-[120] overflow-hidden animate-in fade-in slide-in-from-top-2">
          {/* 標題列 */}
          <div className="p-4 border-b bg-slate-50 flex justify-between items-center text-left">
            <span className="font-black text-slate-800">最新通知</span>
            <span className="text-xs bg-blue-100 text-blue-600 px-2 py-0.5 rounded-full font-bold">
              {notifications.length}
            </span>
          </div>

          {/* 通知列表區 */}
          <div className="max-h-96 overflow-y-auto">
            {notifications.length > 0 ? (
              notifications.map((notif) => (
                <div key={notif.id} className="p-4 border-b hover:bg-slate-50 transition text-left">
                  <div className="flex gap-3">
                    {/* 圖示區塊：根據 type 決定背景色與 Icon */}
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 
                      ${notif.type === 'success' ? 'bg-green-100 text-green-600' :
                        notif.type === 'failed' ? 'bg-red-100 text-red-600' :
                        notif.type === 'remind' ? 'bg-orange-100 text-orange-600' : 
                        'bg-blue-100 text-blue-600'}`}>

                      {notif.type === 'success' ? <CheckCircle size={18} /> :
                        notif.type === 'failed' ? <X size={18} /> : 
                        notif.type === 'remind' ? <AlertTriangle size={18} /> : <Info size={18} />}
                    </div>

                    {/* 文字內容區塊 */}
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-black text-slate-800 truncate">
                        {notif.title || notif.product_name || "系統通知"}
                      </div>
                      
                      <div className="text-xs text-slate-500 mt-1 leading-relaxed line-clamp-3">
                        {/* 💡 這裡同時讀取 msg 與 message，確保出貨通知內容能顯示 */}
                        {notif.msg || notif.message || "訂單狀態更新通知"}
                      </div>

                      {/* 只有「補貨提醒 (remind)」類型才顯示操作按鈕 */}
                      {notif.type === "remind" && (
                        <div className="mt-3 flex items-center gap-2">
                          <button
                            onClick={() => {
                              onQuickBuy(notif);
                              setIsOpen(false);
                            }}
                            className="flex-1 bg-blue-600 text-white text-[10px] py-2 rounded-lg font-black hover:bg-blue-700 transition"
                          >
                            一鍵加購
                          </button>
                          <button
                            onClick={() => {
                              onQuickBuy(notif);
                              setIsOpen(false);
                            }}
                            className="px-3 py-2 border border-slate-200 rounded-lg text-[10px] font-bold text-slate-400 hover:bg-slate-50"
                          >
                            修改
                          </button>
                        </div>
                      )}
                      
                      {/* 時間顯示 */}
                      {notif.time && (
                        <div className="text-[9px] text-slate-300 mt-2 font-bold uppercase">
                          {new Date(notif.time).toLocaleString('zh-TW', { hour12: false })}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              /* 無通知時的空白狀態 */
              <div className="p-12 text-center flex flex-col items-center gap-3">
                <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center text-slate-200">
                  <BellRing size={24} />
                </div>
                <div className="text-slate-400 text-sm font-bold italic">目前沒有新通知</div>
              </div>
            )}
          </div>
          
          
        </div>
      )}
    </div>
  );
}
