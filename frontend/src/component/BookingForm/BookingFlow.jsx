import React, { useState } from "react";
import { ArrowRightLeft } from "lucide-react";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import "dayjs/locale/zh-tw";

import { useAuth } from "../../context/AuthContext";
import { useBookingRegistry } from "../../hooks/useBookingRegistry";
import { useBookingForm } from "../../hooks/useBookingForm";
import FormHeader from "./FormHeader";
import PassengerStep from "./PassengerStep";
import RouteStep from "./RouteStep";
import SummaryStep from "./SummaryStep";

export default function BookingFlow({
    registryOptions = {},
    formOptions = {},
    onClose = null,
}) {
    const { user } = useAuth();
    const [selectedPassengerId, setSelectedPassengerId] = useState(
        formOptions.initialSelectedPassengerId
            ?? (formOptions.prefillFromUser === false ? null : user?.passenger_id || null),
    );

    const registry = useBookingRegistry({
        ...registryOptions,
        selectedPassengerId,
    });

    const {
        form,
        setForm,
        step,
        setStep,
        passengerName,
        setPassengerName,
        passengerPhone,
        setPassengerPhone,
        initialPassengerData,
        isSubmitting,
        timeWarning,
        syncToProfile,
        setSyncToProfile,
        hasSpecialNeedsChanged,
        min24h,
        actions,
        frequentAction,
    } = useBookingForm(registry, {
        ...formOptions,
        selectedPassengerIdState: {
            value: selectedPassengerId,
            set: setSelectedPassengerId,
        },
    });

    const selectedPassenger = registry.availablePassengers.find(
        (passenger) => Number(passenger.passenger_id) === Number(selectedPassengerId),
    );
    const ownerUserId = initialPassengerData?.user_id
        || selectedPassenger?.user_id
        || user?.user_id
        || null;

    return (
        <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="zh-tw">
            <div className="min-h-screen bg-[#fdfdff] font-sans text-slate-900 selection:bg-blue-100 selection:text-blue-900 overflow-x-hidden">
                <FormHeader step={step} setStep={setStep} onBack={onClose} />

                <main className="max-w-2xl mx-auto px-5 py-8 pb-32">
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            actions.handleSubmit();
                        }}
                        className="space-y-10"
                    >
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
                                    currentUserId={ownerUserId}
                                    refreshRegistry={registry.refreshRegistry}
                                />
                                <div className="pt-4">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            if (!selectedPassengerId) {
                                                alert("請先選擇乘客");
                                                return;
                                            }
                                            setStep(2);
                                        }}
                                        className="w-full py-6 rounded-[2rem] bg-slate-900 text-white font-black text-xl shadow-xl hover:bg-slate-800 transition-all flex items-center justify-center gap-3 group"
                                    >
                                        下一步：選擇時間地點
                                        <ArrowRightLeft className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                                    </button>
                                </div>
                            </div>
                        )}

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
                                        返回上一步
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            if (!form.pickup_location || !form.dropoff_location) {
                                                alert("請先填寫上車地點與下車地點");
                                                return;
                                            }
                                            setStep(3);
                                        }}
                                        className="flex-[2] py-5 rounded-[2rem] bg-blue-600 text-white font-black text-lg shadow-lg shadow-blue-100 hover:bg-blue-700 transition-all flex items-center justify-center gap-3 group"
                                    >
                                        下一步：確認需求
                                        <ArrowRightLeft className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                                    </button>
                                </div>
                            </div>
                        )}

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
