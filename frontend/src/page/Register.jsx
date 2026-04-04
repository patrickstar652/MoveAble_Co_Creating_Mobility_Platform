import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserPlus, ChevronLeft, Plus, Trash2, Phone, Shield, CheckCircle2, AlertCircle } from 'lucide-react';

export default function Register() {
    const navigate = useNavigate();
    const [step, setStep] = useState(1); // 1=填寫資料, 2=手機驗證, 3=完成

    // 表單資料
    const [form, setForm] = useState({
        name: '',
        phone: '',
        is_longterm: false,
        id_card_number: '',
        social_status: '',     // 一般 / 低收入戶 / 中低收入戶
        address: '',
        health_condition: '',
        companions: [],        // [{ name, phone }]
        designated_driver_phone: '',
        contact_address: '',
        notes: '',
        privacy_agreed: false,
    });

    const [otpCode, setOtpCode] = useState('');
    const [otpSent, setOtpSent] = useState(false);
    const [errors, setErrors] = useState({});

    // 動態新增陪同者
    const addCompanion = () => {
        setForm(prev => ({
            ...prev,
            companions: [...prev.companions, { name: '', phone: '' }]
        }));
    };

    const removeCompanion = (index) => {
        setForm(prev => ({
            ...prev,
            companions: prev.companions.filter((_, i) => i !== index)
        }));
    };

    const updateCompanion = (index, field, value) => {
        setForm(prev => {
            const updated = [...prev.companions];
            updated[index] = { ...updated[index], [field]: value };
            return { ...prev, companions: updated };
        });
    };

    const updateField = (field, value) => {
        setForm(prev => ({ ...prev, [field]: value }));
        // 清除該欄位的錯誤
        if (errors[field]) {
            setErrors(prev => ({ ...prev, [field]: null }));
        }
    };

    // 驗證第一步
    const validateStep1 = () => {
        const newErrors = {};
        if (!form.name.trim()) newErrors.name = '請輸入姓名';
        if (!form.phone.trim()) newErrors.phone = '請輸入手機號碼';
        else if (!/^09\d{8}$/.test(form.phone.replace(/-/g, ''))) newErrors.phone = '手機號碼格式不正確（例：0912345678）';
        if (!form.address.trim()) newErrors.address = '請輸入住家地址';
        if (!form.privacy_agreed) newErrors.privacy_agreed = '請同意個資聲明';

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleNextStep = () => {
        if (validateStep1()) {
            setStep(2);
        }
    };

    const handleSendOTP = () => {
        // TODO: 呼叫後端 API 發送 OTP
        setOtpSent(true);
    };

    const handleVerifyOTP = () => {
        // TODO: 呼叫後端 API 驗證 OTP 並建立帳號
        // 成功後跳到完成頁
        setStep(3);
    };

    // ============ STEP 1: 填寫資料 ============
    const renderStep1 = () => (
        <div className="space-y-6">
            {/* 必填區塊 */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-5">
                <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                    <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs font-bold">1</div>
                    基本資料
                </h3>

                {/* 姓名 */}
                <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">
                        姓名 <span className="text-red-500">*</span>
                    </label>
                    <input
                        type="text"
                        value={form.name}
                        onChange={(e) => updateField('name', e.target.value)}
                        placeholder="請輸入真實姓名"
                        className={`w-full border p-3 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition ${errors.name ? 'border-red-300 bg-red-50' : 'border-gray-200'}`}
                    />
                    {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name}</p>}
                </div>

                {/* 手機號碼 */}
                <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">
                        手機號碼 <span className="text-red-500">*</span>
                        <span className="text-xs text-gray-400 font-normal ml-2">（將作為您的帳號 ID）</span>
                    </label>
                    <div className="relative">
                        <Phone size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                            type="tel"
                            value={form.phone}
                            onChange={(e) => updateField('phone', e.target.value)}
                            placeholder="0912345678"
                            className={`w-full border p-3 pl-10 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition ${errors.phone ? 'border-red-300 bg-red-50' : 'border-gray-200'}`}
                        />
                    </div>
                    {errors.phone && <p className="text-red-500 text-xs mt-1">{errors.phone}</p>}
                </div>

                {/* 住家地址 */}
                <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">
                        住家地址 <span className="text-red-500">*</span>
                    </label>
                    <input
                        type="text"
                        value={form.address}
                        onChange={(e) => updateField('address', e.target.value)}
                        placeholder="請輸入住家地址"
                        className={`w-full border p-3 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition ${errors.address ? 'border-red-300 bg-red-50' : 'border-gray-200'}`}
                    />
                    {errors.address && <p className="text-red-500 text-xs mt-1">{errors.address}</p>}
                </div>
            </div>

            {/* 長照資格 */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-5">
                <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                    <div className="w-6 h-6 bg-emerald-600 text-white rounded-full flex items-center justify-center text-xs font-bold">2</div>
                    長照補助資格
                </h3>

                {/* 長照勾選 */}
                <label className="flex items-center gap-3 p-3 rounded-xl border border-gray-200 cursor-pointer hover:bg-blue-50 transition">
                    <input
                        type="checkbox"
                        checked={form.is_longterm}
                        onChange={(e) => updateField('is_longterm', e.target.checked)}
                        className="w-5 h-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <div>
                        <span className="font-semibold text-gray-800">具有長照補助資格</span>
                        <p className="text-xs text-gray-500 mt-0.5">勾選後需填寫社會身份別</p>
                    </div>
                </label>

                {/* 長照展開欄位 */}
                {form.is_longterm && (
                    <div className="space-y-4 pl-2 border-l-4 border-emerald-200 ml-2 animate-in fade-in duration-300">
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-1">身分證字號（驗證用）</label>
                            <input
                                type="text"
                                value={form.id_card_number}
                                onChange={(e) => updateField('id_card_number', e.target.value.toUpperCase())}
                                placeholder="A123456789"
                                maxLength={10}
                                className="w-full border border-gray-200 p-3 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-1">社會身份別</label>
                            <select
                                value={form.social_status}
                                onChange={(e) => updateField('social_status', e.target.value)}
                                className="w-full border border-gray-200 p-3 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none bg-white"
                            >
                                <option value="">請選擇</option>
                                <option value="一般">一般</option>
                                <option value="低收入戶">低收入戶</option>
                                <option value="中低收入戶">中低收入戶</option>
                            </select>
                        </div>
                    </div>
                )}
            </div>

            {/* 身體狀況與備註 */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-5">
                <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                    <div className="w-6 h-6 bg-amber-500 text-white rounded-full flex items-center justify-center text-xs font-bold">3</div>
                    額外資訊
                </h3>

                <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">身體狀況</label>
                    <textarea
                        value={form.health_condition}
                        onChange={(e) => updateField('health_condition', e.target.value)}
                        placeholder="例如：行動不便需輪椅、視力障礙..."
                        rows={2}
                        className="w-full border border-gray-200 p-3 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none resize-none"
                    />
                </div>

                <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">聯絡地址（如與住家不同）</label>
                    <input
                        type="text"
                        value={form.contact_address}
                        onChange={(e) => updateField('contact_address', e.target.value)}
                        placeholder="選填"
                        className="w-full border border-gray-200 p-3 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                </div>

                <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">指定司機（電話號碼）</label>
                    <input
                        type="tel"
                        value={form.designated_driver_phone}
                        onChange={(e) => updateField('designated_driver_phone', e.target.value)}
                        placeholder="選填，填入司機的手機號碼"
                        className="w-full border border-gray-200 p-3 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                </div>

                <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">備註</label>
                    <textarea
                        value={form.notes}
                        onChange={(e) => updateField('notes', e.target.value)}
                        placeholder="選填，例如：希望的司機特徵..."
                        rows={2}
                        className="w-full border border-gray-200 p-3 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none resize-none"
                    />
                </div>
            </div>

            {/* 陪同者 */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-5">
                <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                        <div className="w-6 h-6 bg-violet-500 text-white rounded-full flex items-center justify-center text-xs font-bold">4</div>
                        陪同者
                    </h3>
                    <button
                        onClick={addCompanion}
                        className="flex items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-700 bg-blue-50 px-3 py-1.5 rounded-lg transition"
                    >
                        <Plus size={14} /> 新增陪同者
                    </button>
                </div>

                {form.companions.length === 0 && (
                    <p className="text-sm text-gray-400 text-center py-4">尚未新增陪同者（選填）</p>
                )}

                {form.companions.map((comp, index) => (
                    <div key={index} className="flex gap-3 items-start p-3 bg-gray-50 rounded-xl">
                        <div className="flex-1 space-y-2">
                            <input
                                type="text"
                                value={comp.name}
                                onChange={(e) => updateCompanion(index, 'name', e.target.value)}
                                placeholder="陪同者姓名"
                                className="w-full border border-gray-200 p-2.5 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                            />
                            <input
                                type="tel"
                                value={comp.phone}
                                onChange={(e) => updateCompanion(index, 'phone', e.target.value)}
                                placeholder="陪同者電話（選填）"
                                className="w-full border border-gray-200 p-2.5 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                            />
                        </div>
                        <button
                            onClick={() => removeCompanion(index)}
                            className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                        >
                            <Trash2 size={16} />
                        </button>
                    </div>
                ))}
            </div>

            {/* 個資聲明 */}
            <div className="bg-amber-50 rounded-2xl border border-amber-200 p-5">
                <label className={`flex items-start gap-3 cursor-pointer ${errors.privacy_agreed ? 'text-red-600' : ''}`}>
                    <input
                        type="checkbox"
                        checked={form.privacy_agreed}
                        onChange={(e) => updateField('privacy_agreed', e.target.checked)}
                        className="w-5 h-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500 mt-0.5"
                    />
                    <div>
                        <span className="font-semibold text-gray-800">我已閱讀並同意個資聲明</span>
                        <p className="text-xs text-gray-500 mt-1">
                            您的個人資料將依據個人資料保護法相關規定進行蒐集、處理及利用，僅供安心搭車行服務使用。
                        </p>
                    </div>
                </label>
                {errors.privacy_agreed && <p className="text-red-500 text-xs mt-2 ml-8">{errors.privacy_agreed}</p>}
            </div>

            {/* 下一步 */}
            <button
                onClick={handleNextStep}
                className="w-full bg-blue-600 text-white py-4 rounded-2xl font-bold text-lg shadow-lg shadow-blue-200 hover:bg-blue-700 hover:-translate-y-0.5 active:translate-y-0 transition-all"
            >
                下一步：手機驗證
            </button>
        </div>
    );

    // ============ STEP 2: 手機驗證 ============
    const renderStep2 = () => (
        <div className="max-w-sm mx-auto space-y-6">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 text-center space-y-6">
                <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center mx-auto">
                    <Phone size={36} className="text-blue-600" />
                </div>
                <div>
                    <h3 className="text-xl font-bold text-gray-800 mb-2">手機號碼驗證</h3>
                    <p className="text-sm text-gray-500">
                        我們將發送驗證碼至 <span className="font-bold text-gray-800">{form.phone}</span>
                    </p>
                </div>

                {!otpSent ? (
                    <button
                        onClick={handleSendOTP}
                        className="w-full bg-blue-600 text-white py-3.5 rounded-xl font-bold shadow-md hover:bg-blue-700 transition"
                    >
                        發送驗證碼
                    </button>
                ) : (
                    <div className="space-y-4">
                        <div className="bg-emerald-50 text-emerald-700 p-3 rounded-xl text-sm font-medium">
                            ✓ 驗證碼已送出
                        </div>
                        <input
                            type="text"
                            value={otpCode}
                            onChange={(e) => setOtpCode(e.target.value)}
                            placeholder="請輸入 6 位驗證碼"
                            maxLength={6}
                            className="w-full border border-gray-200 p-4 rounded-xl text-center text-2xl tracking-[0.5em] font-bold focus:ring-2 focus:ring-blue-500 outline-none"
                        />
                        <button
                            onClick={handleVerifyOTP}
                            disabled={otpCode.length < 6}
                            className="w-full bg-emerald-600 text-white py-3.5 rounded-xl font-bold shadow-md hover:bg-emerald-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            驗證並完成註冊
                        </button>
                    </div>
                )}

                <button
                    onClick={() => setStep(1)}
                    className="text-sm text-gray-400 hover:text-gray-600 transition"
                >
                    ← 返回修改資料
                </button>
            </div>
        </div>
    );

    // ============ STEP 3: 完成 ============
    const renderStep3 = () => (
        <div className="max-w-sm mx-auto text-center space-y-6">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 space-y-6">
                <div className="w-24 h-24 bg-emerald-100 rounded-full flex items-center justify-center mx-auto">
                    <CheckCircle2 size={48} className="text-emerald-600" />
                </div>
                <div>
                    <h3 className="text-2xl font-bold text-gray-800 mb-2">註冊成功！</h3>
                    <p className="text-sm text-gray-500">
                        歡迎加入安心搭車行，<span className="font-bold">{form.name}</span>！
                    </p>
                    <p className="text-xs text-gray-400 mt-2">
                        您的帳號為手機號碼：{form.phone}
                    </p>
                </div>
                <button
                    onClick={() => navigate('/login')}
                    className="w-full bg-blue-600 text-white py-3.5 rounded-xl font-bold shadow-md hover:bg-blue-700 transition"
                >
                    前往登入
                </button>
            </div>
        </div>
    );

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Header */}
            <header className="bg-white border-b border-gray-100 px-5 py-4 sticky top-0 z-10">
                <div className="max-w-2xl mx-auto flex items-center gap-4">
                    <button
                        onClick={() => step === 1 ? navigate('/') : setStep(step - 1)}
                        className="p-2 rounded-xl hover:bg-gray-100 transition text-gray-500"
                    >
                        <ChevronLeft size={20} />
                    </button>
                    <div className="flex-1">
                        <h1 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                            <UserPlus size={20} className="text-blue-600" />
                            我要加入
                        </h1>
                        <p className="text-xs text-gray-400">
                            {step === 1 && '填寫基本資料'}
                            {step === 2 && '手機號碼驗證'}
                            {step === 3 && '註冊完成'}
                        </p>
                    </div>
                    {/* 步驟指示器 */}
                    <div className="flex items-center gap-1.5">
                        {[1, 2, 3].map(s => (
                            <div key={s} className={`w-2.5 h-2.5 rounded-full transition-all ${s === step ? 'bg-blue-600 w-6' : s < step ? 'bg-emerald-500' : 'bg-gray-200'}`} />
                        ))}
                    </div>
                </div>
            </header>

            {/* Content */}
            <main className="max-w-2xl mx-auto px-5 py-6">
                {step === 1 && renderStep1()}
                {step === 2 && renderStep2()}
                {step === 3 && renderStep3()}
            </main>
        </div>
    );
}
