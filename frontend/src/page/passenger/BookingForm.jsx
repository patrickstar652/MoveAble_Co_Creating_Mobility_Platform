import React from "react";
import { ArrowRightLeft } from "lucide-react";
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import 'dayjs/locale/zh-tw';

import { useAuth } from "../../context/AuthContext";
import { useBookingRegistry } from "../../hooks/useBookingRegistry";
import { useBookingForm } from "../../hooks/useBookingForm";

// Sub-components
import FormHeader from "../../component/BookingForm/FormHeader";
import PassengerStep from "../../component/BookingForm/PassengerStep";
import RouteStep from "../../component/BookingForm/RouteStep";
import SummaryStep from "../../component/BookingForm/SummaryStep";

export default function BookingForm() {
    const { user } = useAuth();
    const currentUserId = user?.user_id || user?.id || null;
    
    // Registry Hook: 負責抓取乘客、陪同者、常用地點清單
    const registry = useBookingRegistry();
    
    // Form Hook: 負責表單狀態、UI 步驟、資料校驗與提交
    const {
        form, setForm,
        step, setStep,
        selectedPassengerId, setSelectedPassengerId,
        passengerName, setPassengerName,
        passengerPhone, setPassengerPhone,
        initialPassengerData,
        isSubmitting,
        timeWarning,
        syncToProfile, setSyncToProfile,
        hasSpecialNeedsChanged,
        min24h,
        actions,
        frequentAction
    } = useBookingForm(registry);

    return (
        <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="zh-tw">
            <div className="min-h-screen bg-[#fdfdff] font-sans text-slate-900 selection:bg-blue-100 selection:text-blue-900 overflow-x-hidden">
                {/* 1. Header & Stepper */}
                <FormHeader step={step} setStep={setStep} />

                <main className="max-w-2xl mx-auto px-5 py-8 pb-32">
                    <form onSubmit={(e) => { e.preventDefault(); actions.handleSubmit(); }} className="space-y-10">
                        
                        {/* Step 1: Who */}
                        {step === 1 && (
                            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                                <PassengerStep
                                    registry={registry}
                                    selectedPassengerId={selectedPassengerId}
                                    setSelectedPassengerId={setSelectedPassengerId}
                                    passengerName={passengerName}
                                    setPassengerName={setPassengerName}
                                    passengerPhone={passengerPhone}
                                    setPassengerPhone={setPassengerPhone}
                                    initialPassengerData={initialPassengerData}
                                    form={form}
                                    setForm={setForm}
                                    currentUserId={currentUserId}
                                    refreshRegistry={registry.refreshRegistry}
                                />
                                <div className="pt-4">
                                    <button
                                        type="button"
                                        onClick={() => setStep(2)}
                                        className="w-full py-6 rounded-[2rem] bg-slate-900 text-white font-black text-xl shadow-xl hover:bg-slate-800 transition-all flex items-center justify-center gap-3 group"
                                    >
                                        下一步：設定行程
                                        <ArrowRightLeft className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* Step 2: Route */}
                        {step === 2 && (
                            <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
                                <RouteStep
                                    form={form}
                                    actions={actions}
                                    registry={registry}
                                    initialPassengerData={initialPassengerData}
                                    min24h={min24h}
                                    frequentAction={frequentAction}
                                    timeWarning={timeWarning}
                                />
                                <div className="flex gap-4 pt-4">
                                    <button
                                        type="button"
                                        onClick={() => setStep(1)}
                                        className="flex-1 py-5 rounded-[2rem] bg-white border-2 border-slate-100 text-slate-500 font-black text-lg hover:bg-slate-50 transition-all"
                                    >
                                        回上一步
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            if (!form.pickup_location || !form.dropoff_location) {
                                                alert("請填寫上、下車地點");
                                                return;
                                            }
                                            setStep(3);
                                        }}
                                        className="flex-[2] py-5 rounded-[2rem] bg-blue-600 text-white font-black text-lg shadow-lg shadow-blue-100 hover:bg-blue-700 transition-all flex items-center justify-center gap-3 group"
                                    >
                                        下一步：需求細節
                                        <ArrowRightLeft className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* Step 3: Details */}
                        {step === 3 && (
                            <SummaryStep
                                form={form}
                                actions={actions}
                                passengerName={passengerName}
                                initialPassengerData={initialPassengerData}
                                isSubmitting={isSubmitting}
                                syncToProfile={syncToProfile}
                                setSyncToProfile={setSyncToProfile}
                                hasSpecialNeedsChanged={hasSpecialNeedsChanged}
                                setStep={setStep}
                            />
                        )}
                    </form>
                </main>
            </div>
        </LocalizationProvider>
    );
}
