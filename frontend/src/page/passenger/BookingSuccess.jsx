import React from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle, Calendar, MapPin, ArrowRight, Home } from "lucide-react";

export default function BookingSuccess() {
    const navigate = useNavigate();

    return (
        <div className="min-h-screen bg-gradient-to-b from-emerald-50 to-white flex items-center justify-center px-5">
            <div className="max-w-md w-full text-center space-y-8 py-12">
                {/* 成功圖示 */}
                <div className="relative mx-auto w-28 h-28">
                    <div className="absolute inset-0 bg-emerald-200 rounded-full animate-ping opacity-20"></div>
                    <div className="relative w-28 h-28 bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-full flex items-center justify-center shadow-2xl shadow-emerald-200">
                        <CheckCircle size={56} className="text-white" strokeWidth={2.5} />
                    </div>
                </div>

                {/* 標題 */}
                <div>
                    <h1 className="text-3xl font-black text-slate-900 mb-2">預約成功！</h1>
                    <p className="text-slate-500 font-medium">系統正在為您安排司機，請留意通知</p>
                </div>

                {/* 預約摘要卡片 */}
                <div className="bg-white rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100 p-6 text-left space-y-4">
                    <div className="text-xs font-bold text-slate-400 uppercase tracking-widest">預約摘要</div>

                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center text-blue-500">
                            <Calendar size={18} />
                        </div>
                        <div>
                            <div className="text-[10px] text-slate-400 font-bold">預約時間</div>
                            <div className="font-bold text-slate-800">待系統確認</div>
                        </div>
                    </div>

                    <div className="flex items-start gap-3">
                        <div className="w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-500 mt-1">
                            <MapPin size={18} />
                        </div>
                        <div className="flex-1">
                            <div className="text-[10px] text-slate-400 font-bold">行程路線</div>
                            <div className="font-bold text-slate-800">依照您填寫的上下車地點安排</div>
                        </div>
                    </div>

                    <div className="bg-blue-50 rounded-xl p-3 text-center">
                        <div className="text-xs text-blue-600 font-bold">📋 訂單編號將於確認後以通知發送</div>
                    </div>
                </div>

                {/* 操作按鈕 */}
                <div className="space-y-3">
                    <button
                        onClick={() => navigate("/history")}
                        className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-700 text-white py-4 rounded-2xl font-bold text-lg shadow-xl shadow-blue-200 hover:scale-[1.02] active:scale-[0.98] transition-all"
                    >
                        查看行程管理
                        <ArrowRight size={20} />
                    </button>
                    <button
                        onClick={() => navigate("/booking")}
                        className="w-full flex items-center justify-center gap-2 bg-white border-2 border-slate-200 text-slate-600 py-3.5 rounded-2xl font-bold hover:bg-slate-50 transition-all"
                    >
                        <Home size={18} />
                        回到首頁
                    </button>
                </div>
            </div>
        </div>
    );
}
