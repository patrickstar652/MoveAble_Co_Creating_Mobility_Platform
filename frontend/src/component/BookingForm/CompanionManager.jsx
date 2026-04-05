import React, { useState } from "react";
import { Plus, X, Edit2, Check, User, RefreshCw } from "lucide-react";
import axios from "axios";

const RELATIONSHIPS = ["家屬", "配偶", "子女", "朋友", "照護者", "社工", "鄰居", "其他"];

const CompanionManager = ({
    companions,
    setCompanions,
    accountCompanions,
    currentUserId,
    selectedPassengerId,
    refreshRegistry,
}) => {
    const [showAddForm, setShowAddForm] = useState(false);
    const [newCompanion, setNewCompanion] = useState({
        name: "",
        relationship: "",
        phone: "",
        saveToProfile: true,
    });
    const [isAddingCompanion, setIsAddingCompanion] = useState(false);

    const [editingIndex, setEditingIndex] = useState(null);
    const [companionDraft, setCompanionDraft] = useState({
        name: "",
        relationship: "",
        phone: "",
    });
    const [isSavingCompanion, setIsSavingCompanion] = useState(false);

    const addProfileCompanion = (profileCompanion) => {
        const exists = companions.some(
            (companion) => companion.name === profileCompanion.name && companion.phone === profileCompanion.phone,
        );
        if (!exists) {
            setCompanions([...companions, { ...profileCompanion, fromProfile: true }]);
        }
    };

    const removeCompanion = (index) => {
        setCompanions(companions.filter((_, itemIndex) => itemIndex !== index));
        if (editingIndex === index) setEditingIndex(null);
    };

    const openEditor = (index) => {
        const companion = companions[index];
        setCompanionDraft({
            name: companion.name || "",
            relationship: companion.relationship || "",
            phone: companion.phone || "",
        });
        setEditingIndex(index);
    };

    const saveEdit = async () => {
        if (editingIndex === null) return;
        const target = companions[editingIndex];
        try {
            setIsSavingCompanion(true);
            if (target.id) {
                await axios.patch(`/companions/${target.id}/`, {
                    user: currentUserId,
                    passenger: selectedPassengerId,
                    companion_name: companionDraft.name,
                    companion_phone_number: companionDraft.phone,
                    relationship: companionDraft.relationship,
                });
            }
            setCompanions(
                companions.map((companion, index) => (
                    index === editingIndex ? { ...companion, ...companionDraft } : companion
                )),
            );
            setEditingIndex(null);
            refreshRegistry();
        } catch (err) {
            alert("更新陪同者失敗");
        } finally {
            setIsSavingCompanion(false);
        }
    };

    const addNew = async () => {
        if (!newCompanion.name.trim() || !newCompanion.phone.trim()) return;
        try {
            setIsAddingCompanion(true);
            const res = await axios.post("/companions/", {
                user_id: currentUserId,
                passenger_id: selectedPassengerId,
                companion_name: newCompanion.name.trim(),
                companion_phone_number: newCompanion.phone.trim(),
                relationship: newCompanion.relationship || "其他",
            });
            const added = {
                ...newCompanion,
                name: newCompanion.name.trim(),
                id: res.data.companion_id,
                fromProfile: false,
            };
            setCompanions([...companions, added]);
            setNewCompanion({ name: "", relationship: "", phone: "", saveToProfile: true });
            setShowAddForm(false);
            refreshRegistry();
        } catch (err) {
            alert("新增陪同者失敗");
        } finally {
            setIsAddingCompanion(false);
        }
    };

    return (
        <div className="space-y-4 pt-4 border-t border-slate-100">
            <label className="text-xs font-black text-slate-500 uppercase tracking-wider ml-1">
                陪同者資訊
            </label>

            {companions.length > 0 && (
                <div className="space-y-2">
                    {companions.map((companion, index) => (
                        <div
                            key={index}
                            className="bg-blue-50/50 rounded-2xl px-4 py-3 flex items-center justify-between border border-blue-100/50"
                        >
                            <div>
                                <div className="font-bold text-slate-700 text-sm">{companion.name}</div>
                                <div className="text-[10px] text-slate-400 font-bold">
                                    {companion.relationship}
                                    {companion.phone && ` · ${companion.phone}`}
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => openEditor(index)}
                                    className="p-2 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors"
                                    aria-label="編輯陪同者"
                                >
                                    <Edit2 size={14} />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => removeCompanion(index)}
                                    className="p-2 text-slate-400 hover:text-red-500 rounded-lg transition-colors"
                                    aria-label="移除陪同者"
                                >
                                    <X size={16} />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {accountCompanions.length > 0 && (
                <div className="flex flex-wrap gap-2">
                    {accountCompanions.map((profileCompanion, index) => {
                        const isAdded = companions.some(
                            (companion) => companion.name === profileCompanion.name
                                && companion.phone === profileCompanion.phone,
                        );
                        return (
                            <button
                                key={profileCompanion.id || index}
                                type="button"
                                onClick={() => !isAdded && addProfileCompanion(profileCompanion)}
                                className={`flex items-center gap-2 px-3 py-2 rounded-xl border-2 text-[11px] font-black transition-all ${
                                    isAdded
                                        ? "border-blue-100 bg-blue-50 text-blue-300"
                                        : "border-dashed border-blue-200 bg-white hover:bg-blue-50 text-blue-600"
                                }`}
                            >
                                {isAdded ? <Check size={12} /> : <User size={12} />}
                                {profileCompanion.name}
                            </button>
                        );
                    })}
                </div>
            )}

            {editingIndex !== null && (
                <div className="bg-white border-2 border-blue-100 rounded-[2rem] p-6 space-y-4 shadow-xl animate-in zoom-in-95">
                    <div className="flex items-center justify-between">
                        <div className="text-sm font-black text-slate-800">編輯陪同者</div>
                        <X
                            size={18}
                            className="text-slate-400 cursor-pointer"
                            onClick={() => setEditingIndex(null)}
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <input
                            type="text"
                            value={companionDraft.name}
                            onChange={(e) => setCompanionDraft((prev) => ({ ...prev, name: e.target.value }))}
                            className="w-full bg-slate-50 rounded-xl py-2.5 px-3 font-bold text-sm"
                            placeholder="姓名"
                        />
                        <select
                            value={companionDraft.relationship}
                            onChange={(e) => setCompanionDraft((prev) => ({ ...prev, relationship: e.target.value }))}
                            className="w-full bg-slate-50 rounded-xl py-2.5 px-3 font-bold text-sm"
                        >
                            <option value="">關係</option>
                            {RELATIONSHIPS.map((relationship) => (
                                <option key={relationship} value={relationship}>
                                    {relationship}
                                </option>
                            ))}
                        </select>
                    </div>
                    <input
                        type="tel"
                        value={companionDraft.phone}
                        onChange={(e) => setCompanionDraft((prev) => ({ ...prev, phone: e.target.value }))}
                        className="w-full bg-slate-50 rounded-xl py-2.5 px-3 font-bold text-sm"
                        placeholder="電話"
                    />
                    <div className="flex gap-2">
                        <button
                            type="button"
                            onClick={() => setEditingIndex(null)}
                            className="flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-500 font-bold text-xs"
                        >
                            取消
                        </button>
                        <button
                            type="button"
                            onClick={saveEdit}
                            disabled={isSavingCompanion}
                            className="flex-1 py-2.5 rounded-xl bg-blue-600 text-white font-bold text-xs flex justify-center items-center gap-2"
                        >
                            {isSavingCompanion && <RefreshCw size={12} className="animate-spin" />}
                            儲存修改
                        </button>
                    </div>
                </div>
            )}

            {!showAddForm ? (
                <button
                    type="button"
                    onClick={() => setShowAddForm(true)}
                    className="w-full flex items-center justify-center gap-2 px-4 py-3.5 rounded-2xl border-2 border-dashed border-slate-200 bg-white hover:bg-slate-50 transition text-slate-400 text-xs font-black"
                >
                    <Plus size={16} />
                    新增陪同者
                </button>
            ) : (
                <div className="bg-slate-50 rounded-[2rem] p-6 space-y-4 border border-slate-100 animate-in slide-in-from-top-4">
                    <div className="flex items-center justify-between">
                        <div className="text-xs font-black text-slate-500">新增陪同者</div>
                        <X
                            size={18}
                            className="text-slate-400 cursor-pointer"
                            onClick={() => setShowAddForm(false)}
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <input
                            type="text"
                            value={newCompanion.name}
                            onChange={(e) => setNewCompanion((prev) => ({ ...prev, name: e.target.value }))}
                            className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-3 font-bold text-sm"
                            placeholder="姓名"
                        />
                        <select
                            value={newCompanion.relationship}
                            onChange={(e) => setNewCompanion((prev) => ({ ...prev, relationship: e.target.value }))}
                            className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-3 font-bold text-sm"
                        >
                            <option value="">關係</option>
                            {RELATIONSHIPS.map((relationship) => (
                                <option key={relationship} value={relationship}>
                                    {relationship}
                                </option>
                            ))}
                        </select>
                    </div>
                    <input
                        type="tel"
                        value={newCompanion.phone}
                        onChange={(e) => setNewCompanion((prev) => ({ ...prev, phone: e.target.value }))}
                        className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-3 font-bold text-sm"
                        placeholder="電話"
                    />
                    <button
                        type="button"
                        onClick={addNew}
                        disabled={isAddingCompanion}
                        className="w-full bg-blue-600 text-white rounded-xl py-3 text-xs font-black flex justify-center items-center gap-2"
                    >
                        {isAddingCompanion && <RefreshCw size={14} className="animate-spin" />}
                        確認新增
                    </button>
                </div>
            )}
        </div>
    );
};

export default CompanionManager;
