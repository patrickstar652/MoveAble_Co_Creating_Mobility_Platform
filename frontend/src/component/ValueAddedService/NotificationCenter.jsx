import React, { useRef, useEffect, useState } from "react";
import { Bell, CheckCircle, AlertTriangle, X } from "lucide-react";

export default function NotificationCenter({ notifications, onQuickBuy }) {
  const [isOpen, setIsOpen] = useState(false);
  const notifyRef = useRef(null);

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
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-3.5 bg-white rounded-2xl border border-slate-100 hover:bg-slate-50 transition shadow-sm group"
      >
        <Bell size={24} className="text-slate-600 group-hover:text-blue-600 transition" />
        {notifications.length > 0 && (
          <span className="absolute top-2 right-2 w-3 h-3 bg-red-500 border-2 border-white rounded-full"></span>
        )}
      </button>

      {/* 通知下拉選單 */}
      {isOpen && (
        <div className="absolute right-0 top-16 w-80 bg-white rounded-3xl shadow-2xl border z-[120] overflow-hidden animate-in fade-in slide-in-from-top-2">
          <div className="p-4 border-b bg-slate-50 flex justify-between items-center text-left">
            <span className="font-black text-slate-800">最新通知</span>
            <span className="text-xs bg-blue-100 text-blue-600 px-2 py-0.5 rounded-full font-bold">
              {notifications.length}
            </span>
          </div>
          <div className="max-h-96 overflow-y-auto">
            {notifications.length > 0 ? (
              notifications.map((notif) => (
                <div key={notif.id} className="p-4 border-b hover:bg-slate-50 transition text-left">
                  <div className="flex gap-3">
                    {/* 圖示區塊 */}
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 
                      ${notif.type === 'success' ? 'bg-green-100 text-green-600' :
                        notif.type === 'failed' ? 'bg-red-100 text-red-600' :
                          'bg-orange-100 text-orange-600'}`}>

                      {notif.type === 'success' ? <CheckCircle size={18} /> :
                        notif.type === 'failed' ? <X size={18} /> : <AlertTriangle size={18} />}
                    </div>

                    {/* 文字區塊 */}
                    <div className="flex-1">
                      <div className="text-sm font-black text-slate-800">
                        {notif.title || notif.product_name}
                      </div>
                      <div className="text-xs text-slate-500 mt-1 leading-relaxed">{notif.msg}</div>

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
                            className="px-3 py-2 border rounded-lg text-[10px] font-bold text-slate-400"
                          >
                            修改
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-10 text-center text-slate-400 text-sm font-bold">目前沒有新通知</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}