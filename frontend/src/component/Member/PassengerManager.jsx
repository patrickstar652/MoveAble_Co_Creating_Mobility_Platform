import React, { useState } from "react";
import { User, Users, Plus, Pencil, Trash2, Edit2, Edit3, MapPin, Phone } from "lucide-react";
import PassengerModal from "../PassengerModal";

export default function PassengerManager({
  passengers,
  companions,
  onSavePassenger,
  onSaveCompanion,
  onDeleteCompanion,
  contactInfo
}) {
  const [isPassengerModalOpen, setIsPassengerModalOpen] = useState(false);
  const [editingPassenger, setEditingPassenger] = useState(null);

  const [isCompanionModalOpen, setIsCompanionModalOpen] = useState(false);
  const [editingCompanion, setEditingCompanion] = useState(null);
  const [currentPassengerIdForCompanion, setCurrentPassengerIdForCompanion] = useState(null);
  const [newCompanion, setNewCompanion] = useState({ name: '', relationship: '', companion_phone_number: '' });

  const btnSecondary = "flex items-center justify-center gap-2 text-xs font-black bg-slate-900 text-white px-5 py-3 rounded-2xl hover:bg-blue-600 hover:shadow-lg hover:shadow-blue-100 transition-all active:scale-95";
  const cardStyle = "bg-white p-7 rounded-[2.5rem] shadow-sm border border-slate-100 transition-all";
  const inputStyle = "w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-blue-400 focus:ring-4 focus:ring-blue-50 text-sm font-medium transition-all rounded-xl p-3.5 outline-none";

  const handleOpenCompanionModal = (passengerId, companion = null) => {
    if (companion) {
      setEditingCompanion(companion);
      setNewCompanion({
        name: companion.name || companion.companion_name,
        relationship: companion.relationship,
        companion_phone_number: companion.companion_phone_number
      });
    } else {
      setEditingCompanion(null);
      setNewCompanion({ name: '', relationship: '', companion_phone_number: '' });
    }
    setCurrentPassengerIdForCompanion(passengerId);
    setIsCompanionModalOpen(true);
  };

  const handleSaveCompanion = () => {
    if (!newCompanion.name.trim()) {
      return alert("請輸入陪同者姓名！");
    }
    onSaveCompanion(newCompanion, editingCompanion?.companion_id || editingCompanion?.id, currentPassengerIdForCompanion);
    setIsCompanionModalOpen(false);
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">

      {/* 乘客列表 */}
      <div className={cardStyle + " !p-0 overflow-hidden"}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-8 bg-slate-50/60 border-b border-slate-100">
          <div>
            <h2 className="text-xl font-black text-slate-800 flex items-center gap-2">
              <User className="text-blue-600" size={24} /> 個案清單
            </h2>
            <p className="text-xs font-bold text-slate-400 mt-1">管理您帳戶下所有長期照顧個案</p>
          </div>
          <button onClick={() => { setEditingPassenger(null); setIsPassengerModalOpen(true); }} className={btnSecondary}>
            <Plus size={16} /> 新增個案資訊
          </button>
        </div>

        <div className="divide-y divide-slate-50 px-4 py-4">
          {passengers.length === 0 ? (
            <div className="text-center py-16 opacity-40">
              <User size={48} className="mx-auto text-slate-300 mb-4" />
              <p className="font-black text-slate-400">目前尚無個案資料</p>
            </div>
          ) : passengers.map(p => (
            <div key={p.passenger_id} onClick={() => { setEditingPassenger(p); setIsPassengerModalOpen(true); }}
              className="flex items-center gap-5 px-6 py-5 hover:bg-slate-50/80 rounded-[2rem] transition-all cursor-pointer group">
              <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center flex-shrink-0 font-black text-xl shadow-sm border border-emerald-50">
                {p.passenger_name?.[0] || '?'}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="font-black text-lg text-slate-800">{p.passenger_name}</span>
                  {p.is_ltc_eligible && <span className="bg-emerald-100 text-emerald-700 text-[10px] font-black px-2.5 py-1 rounded-lg">長照資格</span>}
                  {p.need_stair && <span className="bg-amber-100 text-amber-700 text-[10px] font-black px-2.5 py-1 rounded-lg">爬梯機需求</span>}
                </div>
                <div className="text-xs font-bold text-slate-400 flex flex-wrap gap-x-6 gap-y-1">
                  <span className="flex items-center gap-1"><Phone size={12} className="text-slate-300" /> {p.passenger_phone || p.phone || '未提供'}</span>
                  <span className="flex items-center gap-1 truncate"><MapPin size={12} className="text-slate-300" /> {p.home_address || '未設定地址'}</span>
                </div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-white border border-slate-100 text-slate-400 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white group-hover:shadow-blue-100 group-hover:shadow-lg transition-all active:scale-95">
                <Edit2 size={16} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 陪同者列表 */}
      <div className={cardStyle + " !p-0 overflow-hidden"}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-8 bg-slate-50/60 border-b border-slate-100">
          <div>
            <h2 className="text-xl font-black text-slate-800 flex items-center gap-2">
              <Users className="text-indigo-600" size={24} /> 陪同者清單
            </h2>
            <p className="text-xs font-bold text-slate-400 mt-1">管理乘車陪同親友</p>
          </div>
          {passengers.length > 0 && (
            <button onClick={() => handleOpenCompanionModal(passengers[0].passenger_id)} className={btnSecondary}>
              <Plus size={16} /> 新增陪同親友
            </button>
          )}
        </div>

        <div className="divide-y divide-slate-50 px-4 py-4">
          {companions.length === 0 ? (
            <div className="text-center py-16 opacity-30">
              <Users size={48} className="mx-auto text-slate-300 mb-4" />
              <p className="font-black text-slate-400">目前尚無陪同者資料</p>
            </div>
          ) : companions.map(c => {
            const displayName = c.name || c.companion_name || '未具名';
            return (
              <div key={c.companion_id} className="flex items-center gap-5 px-6 py-5 hover:bg-slate-50/80 rounded-[2rem] transition-all group">
                <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-black text-lg border border-indigo-100 flex-shrink-0">
                  {displayName[0]}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <p className="font-black text-slate-800 text-base">{displayName}</p>
                    <span className="text-[10px] font-black bg-slate-100 text-slate-500 px-2 py-0.5 rounded-md">{c.relationship}</span>
                  </div>
                  <p className="text-xs text-slate-400 font-bold flex items-center gap-2">
                    <span className="flex items-center gap-1"><Phone size={12} className="text-slate-300" /> {c.companion_phone_number || '未提供電話'}</span>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => handleOpenCompanionModal(c.passenger_id, c)} className="w-10 h-10 rounded-xl bg-white border border-slate-100 text-slate-400 flex items-center justify-center hover:bg-blue-600 hover:text-white hover:shadow-lg hover:shadow-blue-100 transition-all active:scale-95">
                    <Edit3 size={16} />
                  </button>
                  <button onClick={() => onDeleteCompanion(c.companion_id || c.id)} className="w-10 h-10 rounded-xl bg-white border border-slate-100 text-slate-400 flex items-center justify-center hover:bg-red-500 hover:text-white hover:shadow-lg hover:shadow-red-100 transition-all active:scale-95">
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Modals */}
      <PassengerModal
        isOpen={isPassengerModalOpen}
        onClose={() => setIsPassengerModalOpen(false)}
        onSave={onSavePassenger}
        initialData={editingPassenger}
        contactInfo={contactInfo}
      />

      {isCompanionModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-[9999] animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-sm rounded-[2.5rem] p-8 relative shadow-2xl border border-slate-100 animate-in zoom-in-95 duration-300">
            <h3 className="text-xl font-black text-slate-800 mb-6 flex items-center gap-2">
              <Plus className="text-indigo-600" /> {editingCompanion ? '修改陪同者' : '新增陪同者'}
            </h3>
            <div className="space-y-5">
              <div>
                <label className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-1.5 block">
                  稱呼 / 姓名 <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={newCompanion.name}
                  onChange={e => setNewCompanion({ ...newCompanion, name: e.target.value })}
                  className={inputStyle + (!newCompanion.name.trim() ? " border-red-300 bg-red-50/30" : "")}
                  placeholder="例如：王大明、女兒"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-1.5 block">關係</label>
                <select value={newCompanion.relationship} onChange={e => setNewCompanion({ ...newCompanion, relationship: e.target.value })} className={inputStyle}>
                  <option value="">請選擇與個案關係</option>
                  <option value="本人">本人</option>
                  <option value="配偶">配偶</option>
                  <option value="子女">子女</option>
                  <option value="親戚">親戚</option>
                  <option value="看護/外籍移工">看護/外籍移工</option>
                  <option value="社工">社工</option>
                  <option value="其他">其他</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-1.5 block">聯絡電話</label>
                <input type="tel" value={newCompanion.companion_phone_number} onChange={e => setNewCompanion({ ...newCompanion, companion_phone_number: e.target.value })} className={inputStyle} placeholder="0911222333" />
              </div>
              <div className="flex gap-3 pt-4">
                <button onClick={() => setIsCompanionModalOpen(false)} className="px-6 py-3.5 text-sm font-black text-slate-400 bg-white border border-slate-100 rounded-2xl hover:bg-slate-50 transition-all flex-1">取消</button>
                <button onClick={handleSaveCompanion} className="px-6 py-3.5 text-sm font-black text-white bg-slate-900 rounded-2xl shadow-xl shadow-slate-200 flex-1 hover:bg-indigo-600 transition-all">確認儲存</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
