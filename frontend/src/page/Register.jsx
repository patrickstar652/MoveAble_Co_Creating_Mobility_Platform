import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import {
    User, Phone, Lock, CheckCircle2, Plus, Trash2, Edit2,
    MapPin, UserPlus, AlertCircle, ChevronRight, UserCircle
} from 'lucide-react';
import PassengerModal from '../component/PassengerModal';
import PrivacyPolicyModal from '../component/PrivacyPolicyModal';

const API_BASE_URL = 'http://127.0.0.1:8000/api';

export default function Register() {
    const navigate = useNavigate();
    const { login } = useAuth();

    // ==========================================
    // State: 會員資料 (Member Data)
    // ==========================================
    const [contact, setContact] = useState({
        name: '',
        phone: '',
        password: '',
        confirmPassword: '',
        privacyAgreed: false,
    });

    const [otpState, setOtpState] = useState({
        sent: false,
        code: '',
        verified: false,
    });

    const [errorMsg, setErrorMsg] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    // ==========================================
    // State: 乘客資料 (Passenger Data)
    // ==========================================
    const [passengers, setPassengers] = useState([]);
    const [editingPassenger, setEditingPassenger] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isPrivacyModalOpen, setIsPrivacyModalOpen] = useState(false);


    const [touched, setTouched] = useState({
        contactPhone: false,
        contactPassword: false,
        contactConfirmPassword: false
    });

    // ==========================================
    // Handlers
    // ==========================================
    const updateContact = (field, value) => {
        setContact(prev => ({ ...prev, [field]: value }));
        if (errorMsg) setErrorMsg("");
    };

    const isPhoneValid = (phone) => /^09\d{8}$/.test(phone);

    const contactPhoneError = touched.contactPhone && contact.phone && !isPhoneValid(contact.phone) ? "手機格式錯誤，請輸入 09 開頭的 10 碼數字" : "";
    const passwordError = touched.contactPassword && contact.password && contact.password.length < 6 ? "密碼長度需至少 6 碼" : "";
    const confirmPasswordError = touched.contactConfirmPassword && contact.confirmPassword && contact.password !== contact.confirmPassword ? "兩次密碼輸入不一致" : "";


    const handleSendOTP = async () => {
        if (!contact.phone || !isPhoneValid(contact.phone)) {
            setErrorMsg("請輸入有效的手機號碼 (09開頭共10碼數字)");
            return;
        }

        // Check if phone exists (Optional verification)
        try {
            const res = await axios.get(`${API_BASE_URL}/check-phone/?phone=${contact.phone}`);
            if (res.data.exists) {
                setErrorMsg("此手機號碼已被註冊，請直接登入");
                return;
            }
        } catch (err) {
            console.error(err);
        }

        setErrorMsg("");
        setOtpState(prev => ({ ...prev, sent: true }));
    };

    const handleVerifyOTP = () => {
        if (otpState.code.length !== 4) {
            setErrorMsg("驗證碼需為4碼");
            return;
        }
        setOtpState(prev => ({ ...prev, verified: true }));
        setErrorMsg("");
    };

    const handleAddPassenger = (formData) => {
        if (editingPassenger) {
            // Update existing
            setPassengers(prev => prev.map(p => p.id === editingPassenger.id ? { ...formData, id: p.id } : p));
            setEditingPassenger(null);
        } else {
            // Add new
            setPassengers(prev => [...prev, { ...formData, id: Date.now() }]);
        }
        setIsModalOpen(false);
        return { success: true }; // Essential to prevent false "Storage Failed" alerts
    };

    const handleEditPassenger = (p) => {
        setEditingPassenger(p);
        setIsModalOpen(true);
    };

    const removePassenger = (idToRemove) => {
        setPassengers(prev => prev.filter(p => p.id !== idToRemove));
    };

    const handleSubmit = async () => {
        // Validation
        if (!contact.name.trim()) return setErrorMsg("請填寫會員姓名");
        if (!isPhoneValid(contact.phone)) return setErrorMsg("請填寫正確格式的會員電話");
        if (!otpState.verified) return setErrorMsg("請先完成手機號碼驗證");
        if (contact.password.length < 6) return setErrorMsg("密碼長度需至少6碼");
        if (contact.password !== contact.confirmPassword) return setErrorMsg("兩次密碼輸入不一致");
        if (!contact.privacyAgreed) return setErrorMsg("請勾選同意個資聲明");

        if (passengers.length === 0) {
            return setErrorMsg("請至少新增一位個案資料");
        }

        const payload = {
            contact: {
                name: contact.name,
                phone: contact.phone,
            },
            password: contact.password,
            passengers: passengers.map(p => ({
                name: p.name,
                phone: p.phone || contact.phone, // fallback
                address: p.address,
                lat: p.lat,
                lng: p.lng,
                preferred_driver_id: p.preferred_driver_id || null,
                need_stair: p.need_stair,
                notes: p.notes,
                is_longterm: p.is_longterm,
                id_card: p.is_longterm ? p.id_card : null,
                care_level: p.is_longterm ? p.care_level : null,
                social_status: p.is_longterm ? p.social_status : null,
                sameAsContact: false
            }))
        };

        try {
            setIsSubmitting(true);
            const response = await axios.post(`${API_BASE_URL}/register/`, payload);
            if (response.data.status === 'success') {
                alert("註冊成功！請重新登入。");
                navigate('/login');
            }
        } catch (err) {
            setIsSubmitting(false);
            setErrorMsg(err.response?.data?.message || "註冊失敗，請稍後再試。");
        }
    };

    // ==========================================
    // RENDER 
    // ==========================================
    return (
        <div className="min-h-screen bg-slate-50 flex justify-center py-10 px-4 sm:px-6 lg:px-8 overflow-y-auto">
            <div className="w-full max-w-2xl space-y-8">

                {/* Header */}
                <div className="text-center">
                    <div className="mx-auto w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center mb-4 shadow-lg shadow-blue-200">
                        <UserPlus size={32} className="text-white" />
                    </div>
                    <h2 className="text-3xl font-black text-slate-900 tracking-tight">建立帳號</h2>
                    <p className="mt-2 text-sm font-medium text-slate-500">
                        加入我們，輕鬆管理您的所有長照接送行程
                    </p>
                </div>

                {errorMsg && (
                    <div className="bg-red-50 text-red-600 p-4 rounded-xl flex items-center gap-3 text-sm font-bold animate-in fade-in slide-in-from-top-2 border border-red-100 shadow-sm shadow-red-50">
                        <AlertCircle size={18} /> {errorMsg}
                    </div>
                )}

                {/* ===================================== */}
                {/* Section 1: 會員資料 (Member Data)        */}
                {/* ===================================== */}
                <div className="bg-white p-7 rounded-[2rem] shadow-sm border border-slate-100 transition-all">
                    <h3 className="text-lg font-black text-slate-800 mb-6 flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs font-bold leading-none select-none">1</span>
                        會員基本資料
                    </h3>

                    <div className="space-y-5">
                        {/* 姓名 */}
                        <div>
                            <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5 ml-1">會員姓名</label>
                            <div className="relative">
                                <User size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                                <input
                                    type="text"
                                    placeholder="請輸入姓名"
                                    value={contact.name}
                                    onChange={(e) => updateContact('name', e.target.value)}
                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pl-11 pr-4 text-sm font-medium text-slate-800 focus:bg-white focus:border-blue-400 focus:ring-4 focus:ring-blue-50 transition-all outline-none"
                                />
                            </div>
                        </div>

                        {/* 電話與驗證 */}
                        <div>
                            <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5 ml-1">電話號碼 (作為登入帳號)</label>
                            <div className="flex gap-2">
                                <div className="relative flex-1">
                                    <Phone size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                                    <input
                                        type="tel"
                                        placeholder="請輸入電話號碼"
                                        value={contact.phone}
                                        disabled={otpState.verified}
                                        onChange={(e) => updateContact('phone', e.target.value)}
                                        onBlur={() => setTouched(prev => ({ ...prev, contactPhone: true }))}
                                        className={`w-full bg-slate-50 border rounded-xl py-3 pl-11 pr-4 text-sm font-medium transition-all outline-none disabled:opacity-60 disabled:cursor-not-allowed ${contactPhoneError ? 'border-red-400 focus:bg-white focus:ring-4 focus:ring-red-50 text-red-900' : 'border-slate-200 text-slate-800 focus:bg-white focus:border-blue-400 focus:ring-4 focus:ring-blue-50'}`}
                                    />
                                </div>
                                {!otpState.verified && (
                                    <button
                                        onClick={handleSendOTP}
                                        disabled={otpState.sent}
                                        className="bg-slate-900 text-white px-5 rounded-xl text-sm font-bold shadow-md hover:bg-slate-800 transition-all disabled:opacity-50 whitespace-nowrap"
                                    >
                                        {otpState.sent ? '已發送' : '傳送驗證碼'}
                                    </button>
                                )}
                                {otpState.verified && (
                                    <div className="bg-emerald-50 text-emerald-600 px-5 rounded-xl flex items-center justify-center gap-1.5 text-sm font-bold font-mono">
                                        <CheckCircle2 size={16} /> 已驗證
                                    </div>
                                )}
                            </div>
                            {contactPhoneError && <p className="text-red-500 text-xs font-bold mt-1.5 ml-1">{contactPhoneError}</p>}
                        </div>

                        {/* 驗證碼輸入 (Conditional) */}
                        {otpState.sent && !otpState.verified && (
                            <div className="animate-in fade-in slide-in-from-top-2 bg-blue-50/50 p-4 rounded-2xl border border-blue-100 flex gap-2">
                                <input
                                    type="text"
                                    maxLength={4}
                                    placeholder="輸入4碼 OTP"
                                    value={otpState.code}
                                    onChange={(e) => setOtpState(prev => ({ ...prev, code: e.target.value }))}
                                    className="flex-1 bg-white border border-blue-200 rounded-xl py-3 px-4 text-sm font-bold text-center tracking-widest text-blue-900 placeholder:tracking-normal placeholder:font-medium placeholder:text-blue-300 focus:border-blue-400 focus:ring-4 focus:ring-blue-100 transition-all outline-none"
                                />
                                <button
                                    onClick={handleVerifyOTP}
                                    className="bg-blue-600 text-white px-6 rounded-xl text-sm font-bold shadow-lg shadow-blue-200 hover:bg-blue-700 transition-all"
                                >
                                    驗證
                                </button>
                            </div>
                        )}

                        {/* 密碼 */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5 ml-1">設定密碼</label>
                                <div className="relative">
                                    <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                                    <input
                                        type="password"
                                        placeholder="至少6碼"
                                        value={contact.password}
                                        onChange={(e) => updateContact('password', e.target.value)}
                                        onBlur={() => setTouched(prev => ({ ...prev, contactPassword: true }))}
                                        className={`w-full bg-slate-50 border rounded-xl py-3 pl-11 pr-4 text-sm font-medium transition-all outline-none ${passwordError ? 'border-red-400 focus:bg-white focus:ring-4 focus:ring-red-50 text-red-900' : 'border-slate-200 text-slate-800 focus:bg-white focus:border-blue-400 focus:ring-4 focus:ring-blue-50'}`}
                                    />
                                </div>
                                {passwordError && <p className="text-red-500 text-xs font-bold mt-1.5 ml-1">{passwordError}</p>}
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5 ml-1">確認密碼</label>
                                <div className="relative">
                                    <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                                    <input
                                        type="password"
                                        placeholder="再次輸入密碼"
                                        value={contact.confirmPassword}
                                        onChange={(e) => updateContact('confirmPassword', e.target.value)}
                                        onBlur={() => setTouched(prev => ({ ...prev, contactConfirmPassword: true }))}
                                        className={`w-full bg-slate-50 border rounded-xl py-3 pl-11 pr-4 text-sm font-medium transition-all outline-none ${confirmPasswordError ? 'border-red-400 focus:bg-white focus:ring-4 focus:ring-red-50 text-red-900' : 'border-slate-200 text-slate-800 focus:bg-white focus:border-blue-400 focus:ring-4 focus:ring-blue-50'}`}
                                    />
                                </div>
                                {confirmPasswordError && <p className="text-red-500 text-xs font-bold mt-1.5 ml-1">{confirmPasswordError}</p>}
                            </div>
                        </div>

                        {/* 同意書 */}
                        <div className="pt-2">
                            <label className="flex items-center gap-3 cursor-pointer group">
                                <div className={`w-5 h-5 rounded flex items-center justify-center transition-all ${contact.privacyAgreed ? 'bg-blue-600' : 'bg-slate-200 group-hover:bg-slate-300'}`}>
                                    {contact.privacyAgreed && <CheckCircle2 size={14} className="text-white" />}
                                </div>
                                <input
                                    type="checkbox"
                                    className="hidden"
                                    checked={contact.privacyAgreed}
                                    onChange={(e) => updateContact('privacyAgreed', e.target.checked)}
                                />
                                <span className="text-sm font-bold text-slate-600 select-none">
                                    我已詳閱並同意 <button type="button" onClick={(e) => { e.preventDefault(); setIsPrivacyModalOpen(true); }} className="text-blue-600 hover:underline">個資保護聲明</button> 與服務條款
                                </span>
                            </label>
                        </div>
                    </div>
                </div>

                {/* ===================================== */}
                {/* Section 2: 乘客資料 (Passenger Data)     */}
                {/* ===================================== */}
                <div className="bg-white p-7 rounded-[2rem] shadow-sm border border-slate-100 transition-all">
                    <div className="flex items-center justify-between mb-6">
                        <h3 className="text-lg font-black text-slate-800 flex items-center gap-2">
                            <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center text-xs font-bold leading-none select-none">2</span>
                            個案基本資料
                        </h3>
                        <button
                            onClick={() => setIsModalOpen(true)}
                            className="flex items-center gap-1.5 text-xs font-bold bg-slate-900 text-white px-3 py-1.5 rounded-lg hover:bg-slate-800 transition-colors shadow-sm"
                        >
                            <Plus size={14} /> 新增
                        </button>
                    </div>

                    {passengers.length === 0 ? (
                        <div className="py-10 text-center border-2 border-dashed border-slate-100 rounded-2xl bg-slate-50/50">
                            <UserCircle size={40} className="mx-auto text-slate-300 mb-2" />
                            <p className="text-sm font-bold text-slate-500">尚無個案資訊</p>
                            <p className="text-xs font-medium text-slate-400 mt-0.5">請點選右上角新增，建立本人或家人乘車資訊</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {passengers.map(p => (
                                <div key={p.id} className="group flex items-center justify-between p-4 rounded-2xl border border-slate-100 bg-white hover:border-slate-200 hover:shadow-sm transition-all">
                                    <div className="flex items-center gap-4">
                                        <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0">
                                            <User size={18} />
                                        </div>
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <span className="font-bold text-slate-800">{p.name}</span>
                                                {p.is_longterm && (
                                                    <span className="text-[10px] font-bold bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded">長照</span>
                                                )}
                                                {p.need_stair && (
                                                    <span className="text-[10px] font-bold bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded">爬梯機</span>
                                                )}
                                            </div>
                                            <div className="text-xs font-medium text-slate-400 mt-0.5 flex items-center gap-1 truncate max-w-[200px] sm:max-w-xs">
                                                <MapPin size={10} /> {p.address}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-1">
                                        <button
                                            onClick={() => handleEditPassenger(p)}
                                            className="w-8 h-8 rounded-full flex items-center justify-center text-blue-300 hover:text-blue-500 hover:bg-blue-50 transition-colors"
                                            title="編輯個案"
                                        >
                                            <Edit2 size={16} />
                                        </button>
                                        <button
                                            onClick={() => removePassenger(p.id)}
                                            className="w-8 h-8 rounded-full flex items-center justify-center text-red-300 hover:text-red-500 hover:bg-red-50 transition-colors"
                                            title="刪除個案"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* ===================================== */}
                {/* Submit Action                         */}
                {/* ===================================== */}
                <div className="pt-4">
                    <button
                        onClick={handleSubmit}
                        disabled={isSubmitting}
                        className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-700 text-white font-bold text-lg py-4 rounded-2xl shadow-xl shadow-blue-200 hover:scale-[1.01] active:scale-[0.99] transition-all disabled:opacity-70 disabled:hover:scale-100"
                    >
                        {isSubmitting ? "建立中..." : "完成註冊"} <ChevronRight size={20} />
                    </button>
                    <p className="text-center mt-5 text-sm font-bold text-slate-400">
                        已有帳號？ <button onClick={() => navigate('/login')} className="text-blue-600 hover:underline">立即登入</button>
                    </p>
                </div>

            </div>

            {/* Modal: Add Passenger */}
            <PassengerModal
                isOpen={isModalOpen}
                onClose={() => {
                    setIsModalOpen(false);
                    setEditingPassenger(null);
                }}
                onSave={handleAddPassenger}
                initialData={editingPassenger}
                contactInfo={{ name: contact.name, phone: contact.phone }}
            />

            {/* Modal: Privacy Policy */}
            <PrivacyPolicyModal
                isOpen={isPrivacyModalOpen}
                onClose={() => setIsPrivacyModalOpen(false)}
            />
        </div>
    );
}
