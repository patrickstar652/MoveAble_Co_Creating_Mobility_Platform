import React, { useState } from "react";
import { Users, Shield, Phone, Edit2, X, RefreshCw } from "lucide-react";
import axios from "axios";
import CompanionManager from "./CompanionManager";

const STAIR_NEED_LABEL = "需要爬梯機";

const PassengerStep = ({
    registry,
    selectedPassengerId,
    setSelectedPassengerId,
    passengerName,
    setPassengerName,
    passengerPhone,
    setPassengerPhone,
    initialPassengerData,
    form,
    setForm,
    currentUserId,
    refreshRegistry,
}) => {
    const [showEditor, setShowEditor] = useState(false);
    const [draft, setDraft] = useState({ name: "", phone: "", notes: "", needStair: false });
    const [isSaving, setIsSaving] = useState(false);

    const openEditor = () => {
        setDraft({
            name: passengerName || "",
            phone: passengerPhone || "",
            notes: form.special_notes || initialPassengerData?.note || "",
            needStair: form.special_needs.includes(STAIR_NEED_LABEL),
        });
        setShowEditor(true);
    };

    const saveProfile = async () => {
        try {
            setIsSaving(true);
            await axios.patch(`/passengers/${selectedPassengerId}/`, {
                passenger_name: draft.name,
                phone: draft.phone,
                note: draft.notes,
                need_stair: draft.needStair,
            });
            setPassengerName(draft.name);
            setPassengerPhone(draft.phone);
            setForm((prev) => ({
                ...prev,
                special_notes: draft.notes,
                special_needs: draft.needStair ? [STAIR_NEED_LABEL] : [],
            }));
            setShowEditor(false);
            refreshRegistry();
        } catch (err) {
            alert("更新乘客資料失敗");
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <section className="bg-white rounded-[2rem] shadow-xl shadow-slate-200/40 border border-slate-50 overflow-hidden animate-in fade-in slide-in-from-bottom-4">
            <div className="p-7">
                <div className="flex items-center justify-between mb-6">
                    <h3 className="text-base font-black text-slate-800 flex items-center gap-2">
                        <Users size={18} className="text-blue-500" />
                        乘車人員
                    </h3>
                </div>

                <div className="space-y-6">
                    <div className="space-y-2">
                        <label className="text-xs font-black text-slate-500 uppercase tracking-wider ml-1">
                            選擇預約乘客
                        </label>
                        <select
                            value={selectedPassengerId || ""}
                            onChange={(e) => setSelectedPassengerId(Number(e.target.value))}
                            className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3.5 px-4 font-bold text-slate-800 outline-none focus:border-blue-300 focus:bg-white transition"
                        >
                            {registry.availablePassengers.map((passenger) => (
                                <option key={passenger.passenger_id} value={passenger.passenger_id}>
                                    {passenger.passenger_name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex items-center gap-4">
                        <div className="flex-1">
                            <div className="text-[11px] font-black text-slate-400 capitalize tracking-wider leading-none mb-1.5 flex items-center justify-between">
                                乘客姓名
                                {initialPassengerData?.is_ltc_eligible && (
                                    <div className="flex items-center gap-1 px-2 py-0.5 bg-emerald-50 border border-emerald-100 rounded-full text-[9px] font-black text-emerald-600">
                                        <Shield size={10} fill="currentColor" className="opacity-20" />
                                        長照資格
                                    </div>
                                )}
                            </div>
                            <div className="font-bold text-slate-800 text-lg">{passengerName}</div>
                            <div className="text-xs font-medium text-slate-400 flex items-center gap-1 mt-0.5">
                                <Phone size={10} />
                                {passengerPhone}
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={openEditor}
                            className="p-2.5 rounded-xl bg-white border border-slate-200 text-blue-600 hover:bg-blue-50 shadow-sm transition"
                            aria-label="編輯乘客資料"
                        >
                            <Edit2 size={18} />
                        </button>
                    </div>

                    {showEditor && (
                        <div className="bg-blue-50/70 border border-blue-100 rounded-2xl p-4 space-y-4 animate-in zoom-in-95">
                            <div className="flex items-center justify-between">
                                <div className="text-sm font-black text-slate-800">編輯乘客資料</div>
                                <X
                                    size={18}
                                    className="text-slate-400 cursor-pointer"
                                    onClick={() => setShowEditor(false)}
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <input
                                    type="text"
                                    value={draft.name}
                                    onChange={(e) => setDraft((prev) => ({ ...prev, name: e.target.value }))}
                                    className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-3 font-bold text-sm"
                                    placeholder="姓名"
                                />
                                <input
                                    type="tel"
                                    value={draft.phone}
                                    onChange={(e) => setDraft((prev) => ({ ...prev, phone: e.target.value }))}
                                    className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-3 font-bold text-sm"
                                    placeholder="電話"
                                />
                            </div>
                            <textarea
                                rows={3}
                                value={draft.notes}
                                onChange={(e) => setDraft((prev) => ({ ...prev, notes: e.target.value }))}
                                className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-3 font-medium text-sm resize-none"
                                placeholder="備註 / 特殊需求"
                            />
                            <div className="flex items-center justify-between pt-1">
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={draft.needStair}
                                        onChange={(e) => setDraft((prev) => ({ ...prev, needStair: e.target.checked }))}
                                        className="rounded border-slate-300 text-blue-600"
                                    />
                                    <span className="text-xs font-bold text-slate-500">{STAIR_NEED_LABEL}</span>
                                </label>
                                <div className="flex gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setShowEditor(false)}
                                        className="px-4 py-2 bg-white rounded-xl border text-xs font-bold transition"
                                    >
                                        取消
                                    </button>
                                    <button
                                        type="button"
                                        onClick={saveProfile}
                                        disabled={isSaving}
                                        className="px-6 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold flex items-center gap-2"
                                    >
                                        {isSaving && <RefreshCw size={14} className="animate-spin" />}
                                        儲存
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    <CompanionManager
                        companions={form.companions}
                        setCompanions={(companions) => setForm((prev) => ({ ...prev, companions }))}
                        accountCompanions={registry.profileCompanions}
                        currentUserId={currentUserId}
                        selectedPassengerId={selectedPassengerId}
                        refreshRegistry={refreshRegistry}
                    />
                </div>
            </div>
        </section>
    );
};

export default PassengerStep;
