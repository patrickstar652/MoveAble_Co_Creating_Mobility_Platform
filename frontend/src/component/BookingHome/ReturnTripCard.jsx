import React from "react";
import { Phone, ArrowRight, X } from "lucide-react";

/**
 * 紫色背景的回程建議卡片
 */
const ReturnTripCard = ({ returnTripTarget, onCallReturn, onDismiss }) => {
    if (!returnTripTarget) return null;

    return (
        <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-indigo-600 via-violet-600 to-purple-700 text-white shadow-2xl shadow-indigo-300/40 p-1 transition-transform hover:scale-[1.01] duration-300">
            <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 brightness-150 contrast-150 mix-blend-overlay"></div>
            <div className="absolute -top-24 -right-24 w-64 h-64 bg-indigo-400 rounded-full blur-[80px] opacity-40"></div>
            <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-fuchsia-500 rounded-full blur-[80px] opacity-30"></div>

            <div className="relative bg-white/5 backdrop-blur-sm rounded-[1.8rem] p-7 h-full border border-white/10">
                <div className="flex items-center gap-2 mb-4">
                    <span className="relative flex h-3 w-3">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-400 border-2 border-indigo-700"></span>
                    </span>
                    <span className="text-amber-300 text-xs font-bold tracking-widest uppercase text-shadow-sm">
                        去程已完成
                    </span>
                </div>

                <h2 className="text-3xl font-bold mb-2 leading-tight drop-shadow-md">
                    看診結束了嗎？
                </h2>
                <p className="text-indigo-100 text-sm mb-6 font-medium opacity-90">
                    您的司機就在附近，隨時準備接您回家。
                </p>

                <div className="bg-black/20 backdrop-blur-md rounded-2xl p-4 mb-6 border border-white/5">
                    <div className="flex items-center gap-4">
                        <div className="flex-1 min-w-0">
                            <div className="text-[10px] text-indigo-300 uppercase tracking-widest mb-1">目前位置</div>
                            <div className="font-bold text-white text-lg truncate">
                                {(returnTripTarget.dropoff_address || returnTripTarget.dropoff_location) || "目的地"}
                            </div>
                        </div>
                        <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white/80">
                            <ArrowRight size={16} />
                        </div>
                        <div className="flex-1 min-w-0 text-right">
                            <div className="text-[10px] text-indigo-300 uppercase tracking-widest mb-1">返回</div>
                            <div className="font-bold text-white text-lg truncate">
                                {(returnTripTarget.pickup_address || returnTripTarget.pickup_location) || "出發地"}
                            </div>
                        </div>
                    </div>
                </div>

                <div className="flex flex-col gap-3">
                    <button
                        onClick={onCallReturn}
                        className="w-full bg-white text-indigo-600 font-bold py-4 px-6 rounded-2xl shadow-lg hover:bg-slate-50 hover:shadow-xl hover:-translate-y-0.5 transition-all active:scale-[0.98] active:translate-y-0 flex items-center justify-center gap-3 text-lg"
                    >
                        <Phone size={20} strokeWidth={2.5} fill="currentColor" className="text-indigo-500" />
                        我要回程
                    </button>
                    <button
                        onClick={() => onDismiss(returnTripTarget.ride_id)}
                        className="w-full bg-white/10 text-white/80 font-bold py-3 px-6 rounded-2xl hover:bg-white/20 transition-all text-sm flex items-center justify-center gap-2"
                    >
                        <X size={16} />
                        不需回程
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ReturnTripCard;
