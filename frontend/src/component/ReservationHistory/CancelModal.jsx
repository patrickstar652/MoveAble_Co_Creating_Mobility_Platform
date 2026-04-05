import React from "react";
import { AlertCircle } from "lucide-react";

export default function CancelModal({ isOpen, displayId, onConfirm, onClose, loading }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center px-6">
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={onClose}></div>
      <div className="bg-white rounded-[2rem] w-full max-w-sm p-8 shadow-2xl relative z-10 animate-in zoom-in-95 duration-200">
        <div className="w-16 h-16 bg-red-50 rounded-2xl flex items-center justify-center mx-auto mb-6">
          <AlertCircle size={32} className="text-red-500" />
        </div>
        <h3 className="text-xl font-black text-slate-900 text-center mb-2">確認取消預約？</h3>
        <p className="text-sm text-slate-500 text-center mb-8">
          您確定要取消 <span className="font-bold text-slate-700">{displayId}</span> 嗎？此操作無法復原。
        </p>
        <div className="space-y-3">
          <button
            onClick={onConfirm}
            disabled={loading}
            className="w-full bg-red-500 hover:bg-red-600 text-white font-bold py-3.5 rounded-2xl shadow-lg shadow-red-200 transition-all active:scale-[0.98] disabled:opacity-60"
            aria-label="確認取消預約"
          >
            {loading ? "取消中..." : "確認取消"}
          </button>
          <button
            onClick={onClose}
            className="w-full bg-slate-100 hover:bg-slate-200 text-slate-500 font-bold py-3.5 rounded-2xl transition-all"
            aria-label="返回"
          >
            返回
          </button>
        </div>
      </div>
    </div>
  );
}
