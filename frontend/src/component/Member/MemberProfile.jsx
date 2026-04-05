import React, { useState } from "react";
import { User, Lock, Phone, CheckCircle2, Pencil } from "lucide-react";
import axios from "axios";

const API_BASE_URL = 'http://127.0.0.1:8000/api';

export default function MemberProfile({ user, updateUser }) {
  const [memberUpdateData, setMemberUpdateData] = useState({
    name: user?.user_name || user?.name || '',
    oldPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [tempPhone, setTempPhone] = useState(user?.phone_number || '');
  const [isPhoneVerified, setIsPhoneVerified] = useState(false);
  const [showOtpInput, setShowOtpInput] = useState(false);
  const [otpValue, setOtpValue] = useState('');

  const handleSendOtpDemo = () => {
    setShowOtpInput(true);
  };

  const handleVerifyOtpDemo = () => {
    if (!otpValue.trim()) return alert('請輸入驗證碼');
    // Demo 邏輯：隨便輸入即可通過
    setIsPhoneVerified(true);
    setShowOtpInput(false);
  };

  const inputStyle = "w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-blue-400 focus:ring-4 focus:ring-blue-50 text-sm font-medium transition-all rounded-xl p-3.5 outline-none";
  const labelStyle = "text-sm font-bold text-slate-700 mb-1.5 block";
  const cardStyle = "bg-white p-7 rounded-[2rem] shadow-sm border border-slate-100 transition-all";

  const handleUpdateMember = async () => {
    if (!memberUpdateData.name) return alert('姓名不能為空');
    if (memberUpdateData.newPassword) {
      if (memberUpdateData.newPassword.length < 6) return alert('新密碼長度至少需 6 位字元');
      if (memberUpdateData.newPassword === memberUpdateData.oldPassword) return alert('新密碼不能與舊密碼相同');
      if (memberUpdateData.newPassword !== memberUpdateData.confirmPassword) return alert('新密碼與確認密瑪不符');
    }
    if (tempPhone && tempPhone !== user.phone_number && !isPhoneVerified) {
      return alert('手機號碼已變動，請先完成簡訊驗證後再儲存');
    }
    try {
      const payload = {
        user_name: memberUpdateData.name,
        old_password: memberUpdateData.oldPassword,
        new_password: memberUpdateData.newPassword
      };
      if (isPhoneVerified && tempPhone && tempPhone !== user.phone_number) payload.phone_number = tempPhone;

      const res = await axios.patch(`${API_BASE_URL}/users/${user.user_id}/`, payload);
      if (res.data.status === 'success') {
        updateUser({ user_name: memberUpdateData.name, phone_number: payload.phone_number || user.phone_number });
        alert('資料更新成功！');
        setMemberUpdateData(prev => ({ ...prev, oldPassword: '', newPassword: '', confirmPassword: '' }));
        setIsEditingProfile(false);
        setIsPhoneVerified(false);
        setShowOtpInput(false);
        setOtpValue('');
      }
    } catch (err) { alert(err.response?.data?.message || '更新失敗'); }
  };

  return (
    <div className={cardStyle + " space-y-8 animate-in fade-in duration-500"}>
      <div className="flex items-center gap-4 mb-4">
        <div className="w-16 h-16 rounded-[1.25rem] bg-gradient-to-br from-blue-500 to-indigo-600 text-white flex items-center justify-center font-black text-2xl shadow-lg shadow-blue-100">
          {memberUpdateData.name?.[0] || 'M'}
        </div>
        <div>
          <h2 className="text-2xl font-black text-slate-800">帳號基本資料</h2>
          <p className="text-sm font-bold text-slate-400 mt-1">管理您的登入資訊與聯絡方式</p>
        </div>
      </div>

      <div className="bg-blue-50 border border-blue-100 rounded-[2rem] px-8 py-8 space-y-6 shadow-sm shadow-blue-50/50">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-black text-blue-400 uppercase tracking-widest mb-1.5 flex items-center gap-2">
              <span className="w-1.5 h-1.5 bg-blue-400 rounded-full"></span> 帳號資料
            </p>
            <p className="text-sm font-bold text-slate-500">檢視或編輯姓名與聯絡電話</p>
          </div>
          {!isEditingProfile && (
            <button onClick={() => { setIsEditingProfile(true); setTempPhone(user?.phone_number || ''); }}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-white border border-blue-100 text-blue-600 rounded-xl text-sm font-black hover:bg-white hover:shadow-lg hover:shadow-blue-200/40 transition-all active:scale-95">
              <Pencil size={14} /> 編輯資料
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="bg-white/50 p-5 rounded-2xl border border-white/60">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">會員姓名</p>
            {isEditingProfile ? (
              <input type="text" value={memberUpdateData.name} onChange={e => setMemberUpdateData({ ...memberUpdateData, name: e.target.value })} className={inputStyle + " bg-white border-blue-200 focus:shadow-lg"} placeholder="輸入姓名" />
            ) : (
              <p className="text-lg font-black text-slate-800">{user?.user_name || user?.name || '—'}</p>
            )}
          </div>
          <div className="bg-white/50 p-5 rounded-2xl border border-white/60">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">聯絡電話</p>
            {isEditingProfile ? (
              <div className="space-y-3">
                <div className="relative">
                  <input type="text" value={tempPhone} onChange={e => setTempPhone(e.target.value)} disabled={isPhoneVerified} className={inputStyle + (isPhoneVerified ? " bg-emerald-50 text-emerald-700 border-emerald-200" : " bg-white")} placeholder="0911222333" />
                  {isPhoneVerified && <div className="absolute right-4 top-1/2 -translate-y-1/2 text-emerald-600 font-black text-xs flex items-center gap-1"><CheckCircle2 size={14} />已驗證</div>}
                </div>
                {!isPhoneVerified && !showOtpInput && (
                  <button 
                    onClick={handleSendOtpDemo} 
                    className="w-full py-2.5 bg-slate-900 text-white rounded-xl text-xs font-black shadow-lg shadow-slate-200 hover:bg-blue-600 hover:shadow-blue-100 transition-all"
                  >
                    獲取驗證碼
                  </button>
                )}
                {!isPhoneVerified && showOtpInput && (
                  <div className="flex gap-2 animate-in slide-in-from-top-2 duration-300">
                    <input 
                      type="text" 
                      value={otpValue} 
                      onChange={e => setOtpValue(e.target.value)} 
                      className={inputStyle + " flex-1 bg-white border-blue-200"} 
                      placeholder="輸入驗證碼" 
                    />
                    <button 
                      onClick={handleVerifyOtpDemo}
                      className="px-4 bg-blue-600 text-white rounded-xl text-xs font-black hover:bg-blue-700 transition-all"
                    >
                      驗證
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-lg font-black text-slate-800 flex items-center gap-2"><Phone size={16} className="text-blue-500" />{user?.phone_number || '—'}</p>
            )}
          </div>
        </div>

        {isEditingProfile && (
          <div className="flex justify-end gap-3 pt-2">
            <button onClick={() => setIsEditingProfile(false)} className="px-6 py-3 text-sm font-black text-slate-400 bg-white border border-slate-100 rounded-xl hover:bg-slate-50 transition-all">取消</button>
            <button onClick={handleUpdateMember} className="px-8 py-3 text-sm font-black text-white bg-blue-600 rounded-xl shadow-xl shadow-blue-200 hover:bg-blue-700 active:scale-95 transition-all">確認儲存</button>
          </div>
        )}
      </div>

      <div className="pt-10 border-t border-slate-50">
        <div className="mb-6">
          <h3 className="text-lg font-black text-slate-800 flex items-center gap-2">
            <Lock size={20} className="text-indigo-500" /> 登入密碼
          </h3>
          <p className="text-xs font-bold text-slate-400 mt-1">在此可進行密碼修改</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-50/50 p-8 rounded-[2rem] border border-slate-100">
          <div className="md:col-span-2">
            <label className={labelStyle}>舊密碼</label>
            <input type="password" value={memberUpdateData.oldPassword} onChange={e => setMemberUpdateData({ ...memberUpdateData, oldPassword: e.target.value })} className={inputStyle} placeholder="目前的密碼" />
          </div>
          <div>
            <label className={labelStyle}>新密碼</label>
            <input type="password" value={memberUpdateData.newPassword} onChange={e => setMemberUpdateData({ ...memberUpdateData, newPassword: e.target.value })} className={inputStyle} placeholder="至少 6 位" />
          </div>
          <div>
            <label className={labelStyle}>確認新密碼</label>
            <input type="password" value={memberUpdateData.confirmPassword} onChange={e => setMemberUpdateData({ ...memberUpdateData, confirmPassword: e.target.value })}
              className={inputStyle + (memberUpdateData.confirmPassword && memberUpdateData.newPassword !== memberUpdateData.confirmPassword ? " border-red-300 bg-red-50 text-red-600" : "")} placeholder="再次輸入" />
            {memberUpdateData.confirmPassword && memberUpdateData.newPassword !== memberUpdateData.confirmPassword && <p className="text-[10px] font-black text-red-500 mt-2 ml-1">密碼不一致，請再次確認</p>}
          </div>
          <div className="md:col-span-2 flex justify-end pt-2">
            <button onClick={handleUpdateMember} className="px-8 py-3.5 bg-slate-900 text-white rounded-2xl font-black text-sm shadow-xl shadow-slate-200 hover:bg-indigo-600 hover:shadow-indigo-100 transition-all active:scale-95 flex items-center gap-2">
              <Lock size={16} /> 確認變更密碼
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
