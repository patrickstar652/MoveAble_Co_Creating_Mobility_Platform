import React from "react";
import {
    FileText,
    Accessibility,
    Check,
    Sparkles,
    Users,
    Calendar,
    Shield,
    Home,
    Send,
    RefreshCw,
} from "lucide-react";
import dayjs from "dayjs";

const SPECIAL_NEEDS_OPTIONS = ["需要爬梯機"];

const SummaryStep = ({
    form,
    actions,
    passengerName,
    isSubmitting,
    syncToProfile,
    setSyncToProfile,
    hasSpecialNeedsChanged,
    setStep,
}) => {
    const { updateField, toggleSpecialNeed, handleSubmit } = actions;

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
            <section className="bg-white rounded-[2rem] border border-blue-100 shadow-xl shadow-blue-50/50 overflow-hidden relative group">
                <div className="absolute -top-10 -right-10 w-32 h-32 bg-blue-50 rounded-full blur-2xl transition-colors" />
                <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-emerald-50 rounded-full blur-2xl" />

                <div className="relative p-8">
                    <h3 className="text-xs font-black text-blue-500 uppercase tracking-[0.2em] mb-6 flex items-center gap-2">
                        <Sparkles size={14} fill="currentColor" />
                        行程摘要
                    </h3>

                    <div className="space-y-6">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-400">
                                <Users size={20} />
                            </div>
                            <div>
                                <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">
                                    乘車人員
                                </div>
                                <div className="font-black text-slate-800 flex items-center gap-2">
                                    {passengerName}
                                    {form.companions.length > 0 && (
                                        <span className="text-[10px] bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full">
                                            +{form.companions.length} 位陪同者
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600">
                                    <Calendar size={20} />
                                </div>
                                <div>
                                    <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">
                                        乘車時間
                                    </div>
                                    <div className="font-black text-slate-800 text-sm">
                                        {dayjs(form.pickup_date).format("MM/DD")} · {dayjs(form.pickup_time).format("HH:mm")}
                                    </div>
                                </div>
                            </div>
                            <div className="flex items-center gap-4">
                                <div
                                    className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                                        form.purpose === "medical"
                                            ? "bg-indigo-50 text-indigo-600"
                                            : "bg-slate-50 text-slate-500"
                                    }`}
                                >
                                    {form.purpose === "medical" ? <Shield size={20} /> : <Home size={20} />}
                                </div>
                                <div>
                                    <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">
                                        乘車用途
                                    </div>
                                    <div
                                        className={`font-black text-sm ${
                                            form.purpose === "medical" ? "text-indigo-600" : "text-slate-800"
                                        }`}
                                    >
                                        {form.purpose === "medical" ? "就醫" : "非就醫"}
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="p-4 bg-slate-50 rounded-2xl space-y-3 border border-slate-100 font-bold">
                            <div className="flex items-center gap-3">
                                <div className="w-2 h-2 rounded-full bg-emerald-500" />
                                <div className="flex-1 text-xs text-slate-600 truncate">{form.pickup_location}</div>
                            </div>
                            <div className="ml-[3px] border-l-2 border-dashed border-slate-200 h-3" />
                            <div className="flex items-center gap-3">
                                <div className="w-2 h-2 rounded-full bg-rose-500" />
                                <div className="flex-1 text-xs text-slate-600 truncate">{form.dropoff_location}</div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <section className="bg-white rounded-[2rem] shadow-xl shadow-slate-200/40 border border-slate-50 p-8 space-y-8">
                <h3 className="text-base font-black text-slate-800 flex items-center gap-2">
                    <FileText size={18} className="text-orange-500" />
                    特殊需求與備註
                </h3>

                <div className="space-y-4">
                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest">
                        特殊需求
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {SPECIAL_NEEDS_OPTIONS.map((tag) => (
                            <button
                                key={tag}
                                type="button"
                                onClick={() => toggleSpecialNeed(tag)}
                                className={`flex items-center gap-3 p-4 rounded-2xl border-2 transition-all ${
                                    form.special_needs.includes(tag)
                                        ? "bg-orange-50/50 border-orange-200 text-orange-600"
                                        : "bg-white border-slate-100 text-slate-400"
                                }`}
                            >
                                <div
                                    className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                                        form.special_needs.includes(tag)
                                            ? "bg-orange-600 text-white"
                                            : "bg-slate-50 text-slate-400"
                                    }`}
                                >
                                    <Accessibility size={16} />
                                </div>
                                <span className="font-black text-sm">{tag}</span>
                                {form.special_needs.includes(tag) && <Check size={14} className="ml-auto" />}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                        <label className="text-xs font-black text-slate-400 uppercase tracking-widest">
                            備註
                        </label>
                        <span className="text-[10px] font-bold text-slate-300">選填</span>
                    </div>
                    <textarea
                        value={form.special_notes}
                        onChange={(e) => updateField("special_notes", e.target.value)}
                        placeholder="如有特殊狀況或補充需求，請在這裡說明"
                        rows={4}
                        className="w-full bg-slate-50 border-none rounded-[1.5rem] p-5 font-bold text-slate-600 text-sm resize-none focus:bg-white focus:ring-4 focus:ring-blue-100/50 transition-all shadow-inner"
                    />

                    {hasSpecialNeedsChanged() && (
                        <label className="flex items-center gap-3 p-4 bg-blue-50 rounded-2xl border border-blue-100 cursor-pointer group animate-in slide-in-from-top-2">
                            <input
                                type="checkbox"
                                checked={syncToProfile}
                                onChange={(e) => setSyncToProfile(e.target.checked)}
                                className="w-5 h-5 rounded-md text-blue-600"
                            />
                            <div className="flex flex-col">
                                <span className="text-xs font-black text-blue-600">同步更新乘客資料</span>
                                <span className="text-[10px] text-blue-400 font-bold">
                                    這次修改的特殊需求與備註也會寫回乘客基本資料
                                </span>
                            </div>
                        </label>
                    )}
                </div>
            </section>

            <div className="space-y-4 pt-4">
                <div className="flex gap-4">
                    <button
                        type="button"
                        onClick={() => setStep(2)}
                        className="flex-1 py-5 rounded-[2rem] bg-white border-2 border-slate-100 text-slate-500 font-black text-lg"
                    >
                        返回上一步
                    </button>
                    <button
                        type="submit"
                        disabled={isSubmitting}
                        onClick={handleSubmit}
                        className="flex-[2] py-5 rounded-[2rem] bg-gradient-to-r from-blue-600 to-indigo-700 text-white font-black text-xl shadow-2xl flex items-center justify-center gap-3"
                    >
                        {isSubmitting ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
                        {isSubmitting ? "送出中..." : "確認建立行程"}
                    </button>
                </div>
                <p className="text-center text-slate-400 text-[10px] font-bold uppercase tracking-widest">
                    送出後系統會建立新行程，後續可在待派車與歷史紀錄查看
                </p>
            </div>
        </div>
    );
};

export default SummaryStep;
