import React from "react";
import { ChevronLeft, Check, Users, MapPin, FileText } from "lucide-react";
import { useNavigate } from "react-router-dom";

const FormHeader = ({ step, setStep, onBack }) => {
    const navigate = useNavigate();

    const steps = [
        { s: 1, label: "乘車人員", icon: Users },
        { s: 2, label: "時間地點", icon: MapPin },
        { s: 3, label: "需求確認", icon: FileText },
    ];

    const title = step === 1
        ? "選擇乘客"
        : step === 2
            ? "時間地點"
            : "確認需求";

    return (
        <>
            <header className="bg-white/80 backdrop-blur-md border-b border-slate-100 px-5 py-4 sticky top-0 z-50">
                <div className="max-w-2xl mx-auto flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => {
                                if (step > 1) {
                                    setStep(step - 1);
                                    return;
                                }
                                if (onBack) {
                                    onBack();
                                    return;
                                }
                                navigate(-1);
                            }}
                            className="p-2 rounded-xl border border-slate-100/50 hover:bg-slate-50 transition text-slate-500 bg-white/50 shadow-sm group"
                            aria-label="返回"
                        >
                            <ChevronLeft size={20} className="group-hover:-translate-x-0.5 transition-transform" />
                        </button>
                        <div>
                            <h1 className="text-xl font-black text-slate-900 tracking-tight leading-none">
                                {title}
                            </h1>
                        </div>
                    </div>

                    <div className="flex gap-1.5 md:hidden">
                        {[1, 2, 3].map((item) => (
                            <div
                                key={item}
                                className={`h-1.5 rounded-full transition-all duration-300 ${
                                    step === item ? "w-6 bg-blue-600" : "w-1.5 bg-slate-200"
                                }`}
                            />
                        ))}
                    </div>
                </div>
            </header>

            <div className="hidden md:block max-w-2xl mx-auto mb-8 mt-8">
                <div className="flex items-center justify-between px-2">
                    {steps.map((item, index) => (
                        <React.Fragment key={item.s}>
                            <div className="flex flex-col items-center gap-2 relative group">
                                <div
                                    className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-500 ${
                                        step >= item.s
                                            ? "bg-blue-600 text-white shadow-lg shadow-blue-200 scale-110"
                                            : "bg-slate-100 text-slate-400"
                                    }`}
                                >
                                    <item.icon size={22} strokeWidth={step === item.s ? 2.5 : 2} />
                                </div>
                                <span
                                    className={`text-[10px] font-black uppercase tracking-widest transition-colors ${
                                        step >= item.s ? "text-blue-600" : "text-slate-400"
                                    }`}
                                >
                                    {item.label}
                                </span>
                                {step > item.s && (
                                    <div className="absolute top-0 -right-1 w-5 h-5 bg-emerald-500 rounded-full border-2 border-white flex items-center justify-center text-white scale-90 animate-in zoom-in">
                                        <Check size={12} strokeWidth={4} />
                                    </div>
                                )}
                            </div>
                            {index < 2 && (
                                <div className="flex-1 h-0.5 mx-4 bg-slate-100 relative overflow-hidden">
                                    <div
                                        className={`absolute inset-0 bg-blue-600 transition-transform duration-700 ease-in-out origin-left ${
                                            step > item.s ? "scale-x-100" : "scale-x-0"
                                        }`}
                                    />
                                </div>
                            )}
                        </React.Fragment>
                    ))}
                </div>
            </div>
        </>
    );
};

export default FormHeader;
