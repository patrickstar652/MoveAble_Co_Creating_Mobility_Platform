import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { UserPlus, ChevronLeft, Plus, Trash2, Phone, Shield, CheckCircle2, AlertCircle, Lock, Map } from 'lucide-react';
import LocationPicker from '../component/LocationPicker';

const API_BASE_URL = 'http://127.0.0.1:8000/api';

export default function Register() {
    const navigate = useNavigate();
    const { login } = useAuth();
    const [step, setStep] = useState(1); // 1=填寫資料, 2=手機驗證, 3=完成
    const [showMapHome, setShowMapHome] = useState(false);
    const [mapFrequentIndex, setMapFrequentIndex] = useState(null); // 用來記錄哪一個常用地點正在開啟地圖

    // 表單資料
    const [form, setForm] = useState({
        // 1. 聯絡人資訊 (用來接收驗證碼)
        contact: {
            name: '',
            phone: '',
            relationship: '本人', // 本人, 子女, 配偶, 其他
        },
        // 2. 使用人資訊 (實際搭車乘客)
        passenger: {
            sameAsContact: false,
            name: '',
            phone: '',
            is_longterm: false,
            id_card_number: '',
            social_status: '一般',     // 一般 / 低收入戶 / 中低收入戶
            ltc_level: '',             // 長照級別 2-8
            address: '',
            lat: null,
            lng: null,
            need_stair: false,
            companions: [],
            common_locations: [],
            designated_driver_phone: '',
            preferred_driver_id: null,
            designated_driver_name: '',
            notes: '',
            auto_add_to_locations: false, // 是否自動加入常用地點
        },
        privacy_agreed: false,
        add_contact_to_companions: false, // 是否將聯絡人加入常用陪同者
        password: '',
        confirm_password: '',
    });

    const [otpCode, setOtpCode] = useState('');
    const [otpSent, setOtpSent] = useState(false);
    const [errors, setErrors] = useState({});
    const [isRegistering, setIsRegistering] = useState(false);
    const [submitError, setSubmitError] = useState(null);
    const [isConflict, setIsConflict] = useState(false);

    const updateField = (path, value) => {
        const keys = path.split('.');
        setForm(prev => {
            let newState = { ...prev };

            if (keys.length === 1) {
                newState = { ...prev, [keys[0]]: value };
            } else if (keys.length === 2) {
                newState = {
                    ...prev,
                    [keys[0]]: { ...prev[keys[0]], [keys[1]]: value }
                };
            }

            // 特殊邏輯：如果是本人，同步更新乘客姓名與電話
            if (newState.contact.relationship === '本人') {
                if (path === 'contact.name' || path === 'contact.relationship') {
                    newState.passenger = { ...newState.passenger, name: newState.contact.name, sameAsContact: true };

                    // 如果從非本人改為本人，則取消勾選「加到常用陪同者」並移除該筆資料
                    if (path === 'contact.relationship' && newState.add_contact_to_companions) {
                        newState.add_contact_to_companions = false;
                        newState.passenger = {
                            ...newState.passenger,
                            companions: newState.passenger.companions.filter(c => !c._isAuto)
                        };
                    }
                }
                if (path === 'contact.phone') {
                    newState.passenger = { ...newState.passenger, phone: newState.contact.phone };
                }
            } else if (path === 'contact.relationship') {
                // 如果關係改為非本人，清空乘客姓名與電話
                newState.passenger = { ...newState.passenger, name: '', phone: '', sameAsContact: false };
            }

            // 特別邏輯：如果啟用了「自動加入陪同者」，同步更新陪同者清單中的聯絡人資訊
            if (newState.add_contact_to_companions && (path.startsWith('contact.'))) {
                const autoIndex = newState.passenger.companions.findIndex(c => c._isAuto);
                if (autoIndex >= 0) {
                    const updatedCompanions = [...newState.passenger.companions];
                    updatedCompanions[autoIndex] = {
                        ...updatedCompanions[autoIndex],
                        name: newState.contact.name,
                        relationship: newState.contact.relationship,
                        phone: newState.contact.phone
                    };
                    newState.passenger = { ...newState.passenger, companions: updatedCompanions };
                }
            }

            // 即時密碼檢查
            if (path === 'confirm_password' || (path === 'password' && prev.confirm_password)) {
                const p1 = path === 'password' ? value : prev.password;
                const p2 = path === 'confirm_password' ? value : prev.confirm_password;

                if (p1 !== p2 && p2) {
                    setErrors(e => ({ ...e, confirm_password: '兩次密碼不一致' }));
                } else {
                    setErrors(e => ({ ...e, confirm_password: null }));
                }
            }

            return newState;
        });

        if (errors[path]) {
            setErrors(prev => ({ ...prev, [path]: null }));
        }
    };

    const toggleSameAsContact = (checked) => {
        setForm(prev => {
            const newPassenger = { ...prev.passenger, sameAsContact: checked };
            if (checked) {
                newPassenger.name = prev.contact.name;
                newPassenger.phone = prev.contact.phone;
            }
            return { ...prev, passenger: newPassenger };
        });
    };

    // 動態新增陪同者
    const addCompanion = () => {
        setForm(prev => ({
            ...prev,
            passenger: {
                ...prev.passenger,
                companions: [...prev.passenger.companions, { name: '', relationship: '', phone: '' }]
            }
        }));
    };

    const removeCompanion = (index) => {
        setForm(prev => {
            const removedItem = prev.passenger.companions[index];
            const updated = prev.passenger.companions.filter((_, i) => i !== index);
            const newState = {
                ...prev,
                passenger: {
                    ...prev.passenger,
                    companions: updated
                }
            };
            // 如果刪掉的是自動加入的聯絡人，則勾選框也要取消
            if (removedItem._isAuto) {
                newState.add_contact_to_companions = false;
            }
            return newState;
        });
    };

    const handleCompanionToggle = (checked) => {
        setForm(prev => {
            const currentCompanions = [...prev.passenger.companions];
            let newCompanions;

            if (checked) {
                // 如果勾選，加入聯絡人資訊（若尚未加入）
                const exists = currentCompanions.some(c => c._isAuto);
                if (!exists) {
                    newCompanions = [
                        {
                            name: prev.contact.name,
                            relationship: prev.contact.relationship,
                            phone: prev.contact.phone,
                            _isAuto: true
                        },
                        ...currentCompanions
                    ];
                } else {
                    newCompanions = currentCompanions;
                }
            } else {
                // 如果取消勾選，移除標記為 _isAuto 的聯絡人
                newCompanions = currentCompanions.filter(c => !c._isAuto);
            }

            return {
                ...prev,
                add_contact_to_companions: checked,
                passenger: {
                    ...prev.passenger,
                    companions: newCompanions
                }
            };
        });
    };

    const updateCompanion = (index, field, value) => {
        setForm(prev => {
            const updated = [...prev.passenger.companions];
            updated[index] = { ...updated[index], [field]: value };
            return {
                ...prev,
                passenger: { ...prev.passenger, companions: updated }
            };
        });
    };

    // 常在地點管理
    const addLocation = () => {
        setForm(prev => ({
            ...prev,
            passenger: {
                ...prev.passenger,
                common_locations: [...prev.passenger.common_locations, { label: '', address: '', detail: '', lat: null, lng: null }]
            }
        }));
    };

    const handleLocationSelectHome = (loc) => {
        setForm(prev => ({
            ...prev,
            passenger: {
                ...prev.passenger,
                address: loc.address,
                lat: loc.lat,
                lng: loc.lng
            }
        }));
        setShowMapHome(false);
    };

    const handleLocationSelectFrequent = (loc, index) => {
        setForm(prev => {
            const newLocations = [...prev.passenger.common_locations];
            newLocations[index] = {
                ...newLocations[index],
                address: loc.address,
                lat: loc.lat,
                lng: loc.lng
            };
            return {
                ...prev,
                passenger: {
                    ...prev.passenger,
                    common_locations: newLocations
                }
            };
        });
        setMapFrequentIndex(null);
    };

    const updateLocation = (index, field, value) => {
        setForm(prev => {
            const updated = [...prev.passenger.common_locations];
            updated[index] = { ...updated[index], [field]: value };
            return {
                ...prev,
                passenger: { ...prev.passenger, common_locations: updated }
            };
        });
    };

    const handleAddressChange = (val) => {
        setForm(prev => {
            let newLocations = [...prev.passenger.common_locations];
            if (prev.passenger.auto_add_to_locations) {
                const autoIndex = newLocations.findIndex(loc => loc._isAuto);
                if (autoIndex >= 0) {
                    newLocations[autoIndex] = { ...newLocations[autoIndex], address: val };
                }
            }
            return {
                ...prev,
                passenger: {
                    ...prev.passenger,
                    address: val,
                    common_locations: newLocations
                }
            };
        });
        if (errors['passenger.address']) {
            setErrors(prev => ({ ...prev, 'passenger.address': null }));
        }
    };

    const handleAutoAddChange = (checked) => {
        setForm(prev => {
            let newLocations = [...prev.passenger.common_locations];
            if (checked) {
                const exists = newLocations.some(loc => loc._isAuto);
                if (!exists) {
                    newLocations.push({
                        label: '住家',
                        address: prev.passenger.address,
                        detail: '',
                        _isAuto: true
                    });
                }
            } else {
                newLocations = newLocations.filter(loc => !loc._isAuto);
            }
            return {
                ...prev,
                passenger: {
                    ...prev.passenger,
                    auto_add_to_locations: checked,
                    common_locations: newLocations
                }
            };
        });
    };

    const handleDriverLookup = async () => {
        const phone = form.passenger.designated_driver_phone.trim();
        if (!phone) {
            updateField('passenger.designated_driver_name', '');
            updateField('passenger.preferred_driver_id', null);
            alert('請先輸入司機手機號碼');
            return;
        }

        try {
            const response = await axios.get(`${API_BASE_URL}/drivers/lookup/`, {
                params: { phone_number: phone }
            });
            if (response.data.status === 'success') {
                updateField('passenger.designated_driver_name', response.data.driver_name);
                updateField('passenger.preferred_driver_id', response.data.driver_id);
            }
        } catch (error) {
            updateField('passenger.designated_driver_name', '');
            updateField('passenger.preferred_driver_id', null);
            const msg = error.response?.data?.message || '查無此司機';
            alert(msg);
        }
    };

    // 驗證第一步
    const validateStep1 = () => {
        const newErrors = {};
        if (!form.contact.name.trim()) newErrors['contact.name'] = '請輸入聯絡人姓名';
        if (!form.contact.phone.trim()) newErrors['contact.phone'] = '請輸入手機號碼';
        else if (!/^09\d{8}$/.test(form.contact.phone.replace(/-/g, ''))) newErrors['contact.phone'] = '格式不正確';

        if (!form.passenger.sameAsContact && !form.passenger.name.trim()) newErrors['passenger.name'] = '請輸入乘客姓名';
        if (!form.passenger.address.trim()) newErrors['passenger.address'] = '請輸入住家地址';

        if (form.passenger.is_longterm) {
            if (!form.passenger.ltc_level) newErrors['passenger.ltc_level'] = '請選擇長照級別';
            if (!form.passenger.id_card_number.trim()) newErrors['passenger.id_card_number'] = '請輸入身分證字號';
        }

        // 密碼驗證
        if (!form.password) {
            newErrors['password'] = '請輸入密碼';
        } else if (form.password.length < 6) {
            newErrors['password'] = '密碼至少 6 位';
        }

        if (!form.confirm_password) {
            newErrors['confirm_password'] = '請再次輸入密碼以確認';
        } else if (form.password !== form.confirm_password) {
            newErrors['confirm_password'] = '兩次密碼不一致';
        }

        if (!form.privacy_agreed) newErrors.privacy_agreed = '請同意個資聲明';

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleNextStep = async () => {
        if (validateStep1()) {
            try {
                // 1. 檢查手機號碼是否已註冊
                const phone = form.contact.phone.replace(/-/g, '').trim();
                const phoneRes = await axios.get(`${API_BASE_URL}/register/check-phone/`, {
                    params: { phone }
                });

                if (phoneRes.data.exists) {
                    alert("此手機號碼已被註冊，請直接登入或使用其他號碼。");
                    return;
                }

                // 2. 如果選用長照服務，檢查身分證字號是否已註冊
                if (form.passenger.is_longterm && form.passenger.id_card_number) {
                    const idNumber = form.passenger.id_card_number.trim().toUpperCase();
                    const idRes = await axios.get(`${API_BASE_URL}/register/check-id/`, {
                        params: { id_number: idNumber }
                    });

                    if (idRes.data.exists) {
                        alert("此身分證字號已被註冊，請檢查輸入是否正確。");
                        return;
                    }
                }

                setStep(2);
            } catch (error) {
                console.error("Check duplicate error:", error);
                alert("檢查資料重複時發生錯誤，請稍後再試。");
            }
        } else {
            alert("請檢查是否有漏填或格式錯誤的欄位，欄位下方會有紅字提示！");
        }
    };

    const handleSendOTP = () => {
        // TODO: 呼叫後端 API 發送 OTP
        setOtpSent(true);
    };

    const handleVerifyOTP = async () => {
        if (isRegistering) return;
        setIsRegistering(true);
        setSubmitError(null);
        setIsConflict(false);

        // Demo Mode: 任意 6 位數即通過
        // 將表單資料送到後端建立帳號
        try {
            const payloadPassenger = { ...form.passenger };

            const response = await axios.post(`${API_BASE_URL}/register/`, {
                contact: form.contact,
                passenger: payloadPassenger,
                password: form.password || form.contact.phone.replace(/-/g, '').slice(-6),
                add_contact_to_companions: form.add_contact_to_companions,
            });

            if (response.data.status === 'success') {
                // 自動登入
                if (response.data.token && response.data.user) {
                    await login({ user: response.data.user, token: response.data.token }, null);
                }
                setStep(3);
            } else {
                setSubmitError(response.data.message || '註冊失敗');
            }
        } catch (error) {
            const msg = error.response?.data?.message || '註冊失敗，請稍後再試';
            setSubmitError(msg);
            if (error.response?.status === 409) {
                setIsConflict(true);
            }
        } finally {
            setIsRegistering(false);
        }
    };

    // ============ 常數設定 ============
    const RELATIONSHIPS = ['本人', '子女', '配偶', '父母', '兄弟姊妹', '朋友', '看護', '其他'];
    const LTC_LEVELS = ['1', '2', '3', '4', '5', '6', '7', '8'];

    // ============ STEP 1: 填寫資料 ============
    const renderStep1 = () => (
        <div className="space-y-6">
            {/* 1. 聯絡人資訊 */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-5">
                <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                    <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs font-bold">1</div>
                    聯絡人資訊
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1">姓名 <span className="text-red-500">*</span></label>
                        <input
                            type="text"
                            value={form.contact.name}
                            onChange={(e) => updateField('contact.name', e.target.value)}
                            placeholder="請輸入姓名"
                            className={`w-full border p-3 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition ${errors['contact.name'] ? 'border-red-300 bg-red-50' : 'border-gray-200'}`}
                        />
                        {errors['contact.name'] && <p className="text-red-500 text-xs mt-1">{errors['contact.name']}</p>}
                    </div>
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1">關係 <span className="text-red-500">*</span></label>
                        <select
                            value={form.contact.relationship}
                            onChange={(e) => updateField('contact.relationship', e.target.value)}
                            className="w-full border border-gray-200 p-3 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none bg-white"
                        >
                            {RELATIONSHIPS.map(rel => <option key={rel} value={rel}>{rel}</option>)}
                        </select>
                    </div>
                </div>

                <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">
                        手機號碼 <span className="text-red-500">*</span>
                        <span className="ml-2 text-xs font-normal text-gray-500">（此號碼將用於帳號登入及接收驗證碼）</span>
                    </label>
                    <div className="relative">
                        <Phone size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                            type="tel"
                            value={form.contact.phone}
                            onChange={(e) => updateField('contact.phone', e.target.value)}
                            placeholder="請輸入手機號碼（帳號）"
                            className={`w-full border p-3 pl-10 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition ${errors['contact.phone'] ? 'border-red-300 bg-red-50' : 'border-gray-200'}`}
                        />
                    </div>
                    {errors['contact.phone'] && <p className="text-red-500 text-xs mt-1">{errors['contact.phone']}</p>}
                </div>

                {form.contact.relationship !== '本人' && (
                    <div className="pt-2">
                        <label className="flex items-center gap-2 cursor-pointer group p-3 bg-blue-50/50 border border-blue-100 rounded-xl hover:bg-blue-100 transition">
                            <input
                                type="checkbox"
                                checked={form.add_contact_to_companions}
                                onChange={(e) => handleCompanionToggle(e.target.checked)}
                                className="w-5 h-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                            />
                            <div className="ml-1">
                                <span className="text-sm font-bold text-blue-700 group-hover:text-blue-800 transition">將我（聯絡人）設定為乘客的常用陪同者</span>
                            </div>
                        </label>
                    </div>
                )}
            </div>

            {/* 2. 使用人資訊 */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-5">
                <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                        <div className="w-6 h-6 bg-teal-600 text-white rounded-full flex items-center justify-center text-xs font-bold">2</div>
                        使用人（乘客）資訊
                    </h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-in fade-in duration-300">
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1">乘客姓名 <span className="text-red-500">*</span></label>
                        <input
                            type="text"
                            value={form.passenger.name}
                            onChange={(e) => updateField('passenger.name', e.target.value)}
                            placeholder="請輸入乘客姓名"
                            readOnly={form.contact.relationship === '本人'}
                            className={`w-full border p-3 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition ${errors['passenger.name'] ? 'border-red-300 bg-red-50' : 'border-gray-200'} ${form.contact.relationship === '本人' ? 'bg-gray-50 text-gray-500' : ''}`}
                        />
                        {errors['passenger.name'] && <p className="text-red-500 text-xs mt-1">{errors['passenger.name']}</p>}
                    </div>
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1">乘客電話</label>
                        <input
                            type="tel"
                            value={form.passenger.phone}
                            onChange={(e) => updateField('passenger.phone', e.target.value)}
                            placeholder="請輸入聯絡電話"
                            readOnly={form.contact.relationship === '本人'}
                            className={`w-full border p-3 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition border-gray-200 ${form.contact.relationship === '本人' ? 'bg-gray-50 text-gray-500' : ''}`}
                        />
                        {errors['passenger.phone'] && <p className="text-red-500 text-xs mt-1">{errors['passenger.phone']}</p>}
                    </div>
                </div>

                <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">地址 <span className="text-red-500">*</span></label>
                    <div className="flex gap-2">
                        <input
                            type="text"
                            value={form.passenger.address}
                            onClick={() => setShowMapHome(true)}
                            readOnly
                            placeholder="點擊以選擇住家地址"
                            className={`flex-1 border p-3 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition cursor-pointer hover:bg-gray-50 ${errors['passenger.address'] ? 'border-red-300 bg-red-50' : 'border-gray-200'}`}
                        />
                        <button
                            type="button"
                            onClick={() => setShowMapHome(true)}
                            className="px-4 py-2 bg-slate-100 text-slate-600 rounded-xl hover:bg-slate-200 transition flex items-center gap-2"
                        >
                            <Map className="w-4 h-4" />
                            <span className="hidden md:inline">地圖選擇</span>
                        </button>
                    </div>
                    {errors['passenger.address'] && <p className="text-red-500 text-xs mt-1">{errors['passenger.address']}</p>}
                    <label className="flex items-center gap-2 mt-2 cursor-pointer text-sm font-semibold text-gray-600 hover:text-blue-600 transition">
                        <input
                            type="checkbox"
                            checked={form.passenger.auto_add_to_locations}
                            onChange={(e) => handleAutoAddChange(e.target.checked)}
                            className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        加入到常用聯絡資訊 (自動帶入常用地點)
                    </label>
                </div>

                {/* 長照補助 */}
                <div className="pt-2">
                    <label className="flex items-center gap-3 p-3 rounded-xl border border-gray-200 cursor-pointer hover:bg-emerald-50 transition">
                        <input
                            type="checkbox"
                            checked={form.passenger.is_longterm}
                            onChange={(e) => updateField('passenger.is_longterm', e.target.checked)}
                            className="w-5 h-5 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                        />
                        <div>
                            <span className="font-semibold text-gray-800">具有長照補助資格</span>
                        </div>
                    </label>

                    {form.passenger.is_longterm && (
                        <div className="mt-3 space-y-4 pl-4 border-l-4 border-emerald-200 animate-in fade-in duration-300">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-1">長照級別 <span className="text-red-500">*</span></label>
                                    <select
                                        value={form.passenger.ltc_level}
                                        onChange={(e) => updateField('passenger.ltc_level', e.target.value)}
                                        className={`w-full border p-3 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none bg-white transition ${errors['passenger.ltc_level'] ? 'border-red-300 bg-red-50' : 'border-gray-200'}`}
                                    >
                                        <option value="">請選擇等級 (2-8)</option>
                                        {LTC_LEVELS.slice(1).map(lv => <option key={lv} value={lv}>{lv} 級</option>)}
                                    </select>
                                    {errors['passenger.ltc_level'] && <p className="text-red-500 text-xs mt-1">{errors['passenger.ltc_level']}</p>}
                                </div>
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-1">社會身份別 <span className="text-red-500">*</span></label>
                                    <select
                                        value={form.passenger.social_status}
                                        onChange={(e) => updateField('passenger.social_status', e.target.value)}
                                        className="w-full border border-gray-200 p-3 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none bg-white"
                                    >
                                        <option value="一般">一般</option>
                                        <option value="低收入戶">低收入戶</option>
                                        <option value="中低收入戶">中低收入戶</option>
                                    </select>
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-1">身分證字號（長照驗證用） <span className="text-red-500">*</span></label>
                                <input
                                    type="text"
                                    value={form.passenger.id_card_number}
                                    onChange={(e) => updateField('passenger.id_card_number', e.target.value.toUpperCase())}
                                    placeholder="請輸入乘客身分證字號"
                                    maxLength={10}
                                    className={`w-full border p-3 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition ${errors['passenger.id_card_number'] ? 'border-red-300 bg-red-50' : 'border-gray-200'}`}
                                />
                                {errors['passenger.id_card_number'] && <p className="text-red-500 text-xs mt-1">{errors['passenger.id_card_number']}</p>}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* 3. 額外需求 */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-5">
                <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                    <div className="w-6 h-6 bg-amber-500 text-white rounded-full flex items-center justify-center text-xs font-bold">3</div>
                    額外需求
                </h3>

                <label className="flex items-center gap-3 p-3 rounded-xl border border-gray-200 cursor-pointer hover:bg-amber-50 transition">
                    <input
                        type="checkbox"
                        checked={form.passenger.need_stair}
                        onChange={(e) => updateField('passenger.need_stair', e.target.checked)}
                        className="w-5 h-5 rounded border-gray-300 text-amber-600 focus:ring-amber-500"
                    />
                    <span className="font-semibold text-gray-800">需要爬梯機服務</span>
                </label>

                <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">其他備註</label>
                    <textarea
                        value={form.passenger.notes}
                        onChange={(e) => updateField('passenger.notes', e.target.value)}
                        placeholder="例如：需協助搬運行李、對某些氣味過敏..."
                        rows={2}
                        className="w-full border border-gray-200 p-3 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none resize-none"
                    />
                </div>
            </div>

            {/* 4. 常用上車地點 */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-5">
                <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                        <div className="w-6 h-6 bg-orange-500 text-white rounded-full flex items-center justify-center text-xs font-bold">4</div>
                        常用地點 <span className="text-xs text-gray-400 font-normal">（預約時可快速帶入）</span>
                    </h3>
                    <button
                        onClick={addLocation}
                        className="flex items-center gap-1 text-sm font-semibold text-orange-600 hover:text-orange-700 bg-orange-50 px-3 py-1.5 rounded-lg transition"
                    >
                        <Plus size={14} /> 新增地點
                    </button>
                </div>

                {form.passenger.common_locations.map((loc, index) => (
                    <div key={index} className="p-4 bg-gray-50 rounded-xl space-y-4 relative group">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                                <label className="block text-xs font-semibold text-gray-500 mb-1">類別</label>
                                <select
                                    value={loc.label}
                                    onChange={(e) => updateLocation(index, 'label', e.target.value)}
                                    className="w-full border border-gray-200 p-2.5 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 outline-none bg-white"
                                >
                                    <option value="">請選擇</option>
                                    <option value="住家">住家</option>
                                    <option value="醫院診所">醫院診所</option>
                                    <option value="其他">其他</option>
                                </select>
                            </div>
                            <div className="md:col-span-2">
                                <label className="block text-xs font-semibold text-gray-500 mb-1">詳細地址</label>
                                <div className="relative">
                                    <input
                                        type="text"
                                        value={loc.address}
                                        onClick={() => setMapFrequentIndex(index)}
                                        readOnly
                                        placeholder="點擊以選擇地址"
                                        className="w-full border border-gray-200 p-2.5 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 outline-none pr-10 cursor-pointer hover:bg-gray-100/50"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setMapFrequentIndex(index)}
                                        className="absolute right-2 top-1/2 -translate-y-1/2 text-orange-500 hover:text-orange-700 p-1"
                                        title="在地圖上選取"
                                    >
                                        <Map size={16} />
                                    </button>
                                </div>
                            </div>
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-gray-500 mb-1">地點描述</label>
                            <input
                                type="text"
                                value={loc.detail}
                                onChange={(e) => updateLocation(index, 'detail', e.target.value)}
                                placeholder="填寫地點詳細描述"
                                className="w-full border border-gray-200 p-2.5 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 outline-none"
                            />
                        </div>
                        <button
                            onClick={() => {
                                const deletedItem = form.passenger.common_locations[index];
                                const updated = form.passenger.common_locations.filter((_, i) => i !== index);
                                if (deletedItem._isAuto) {
                                    setForm(prev => ({
                                        ...prev,
                                        passenger: {
                                            ...prev.passenger,
                                            auto_add_to_locations: false,
                                            common_locations: updated
                                        }
                                    }));
                                } else {
                                    updateField('passenger.common_locations', updated);
                                }
                            }}
                            className="absolute -top-2 -right-2 bg-white text-red-400 p-1.5 rounded-full shadow-sm border border-gray-100 hover:text-red-600 opacity-0 group-hover:opacity-100 transition"
                        >
                            <Trash2 size={14} />
                        </button>
                    </div>
                ))}
            </div>

            {/* 5. 陪同者 */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-5">
                <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                        <div className="w-6 h-6 bg-violet-500 text-white rounded-full flex items-center justify-center text-xs font-bold">5</div>
                        常用陪同者 <span className="text-xs text-gray-400 font-normal">（選填）</span>
                    </h3>
                    <button
                        onClick={addCompanion}
                        className="flex items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-700 bg-blue-50 px-3 py-1.5 rounded-lg transition"
                    >
                        <Plus size={14} /> 新增
                    </button>
                </div>

                {form.passenger.companions.map((comp, index) => (
                    <div key={index} className="flex gap-3 items-start p-3 bg-gray-50 rounded-xl">
                        <div className="flex-1 space-y-2">
                            <div className="grid grid-cols-2 gap-2">
                                <div>
                                    <label className="block text-xs font-semibold text-gray-500 mb-1">姓名</label>
                                    <input
                                        type="text"
                                        value={comp.name}
                                        onChange={(e) => updateCompanion(index, 'name', e.target.value)}
                                        placeholder="請輸入陪同者姓名"
                                        className="w-full border border-gray-200 p-2.5 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-gray-500 mb-1">關係</label>
                                    <select
                                        value={comp.relationship}
                                        onChange={(e) => updateCompanion(index, 'relationship', e.target.value)}
                                        className="w-full border border-gray-200 p-2.5 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white"
                                    >
                                        <option value="">請選擇</option>
                                        {RELATIONSHIPS.slice(1).map(rel => <option key={rel} value={rel}>{rel}</option>)}
                                    </select>
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-gray-500 mb-1">聯絡電話</label>
                                <input
                                    type="tel"
                                    value={comp.phone}
                                    onChange={(e) => updateCompanion(index, 'phone', e.target.value)}
                                    placeholder="請輸入陪同者聯絡電話"
                                    className="w-full border border-gray-200 p-2.5 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                                />
                            </div>
                        </div>
                        <button
                            onClick={() => removeCompanion(index)}
                            className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition mt-5"
                        >
                            <Trash2 size={16} />
                        </button>
                    </div>
                ))}
            </div>

            {/* 6. 指定司機 */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-5">
                <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                        <div className="w-6 h-6 bg-pink-500 text-white rounded-full flex items-center justify-center text-xs font-bold">6</div>
                        指定司機 <span className="text-xs text-gray-400 font-normal">（選填）</span>
                    </h3>
                </div>

                <div className="space-y-3">
                    <label className="block text-sm font-semibold text-gray-700">司機手機號碼</label>
                    <div className="flex gap-2">
                        <input
                            type="tel"
                            value={form.passenger.designated_driver_phone}
                            onChange={(e) => updateField('passenger.designated_driver_phone', e.target.value)}
                            placeholder="輸入手機號碼查詢司機"
                            className="flex-1 border border-gray-200 p-3 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                        />
                        <button
                            onClick={handleDriverLookup}
                            className="bg-gray-100 text-gray-700 font-semibold px-4 py-3 rounded-xl hover:bg-gray-200 transition whitespace-nowrap"
                        >
                            查詢司機
                        </button>
                    </div>
                    {form.passenger.designated_driver_name && (
                        <div className="flex items-center gap-2 text-sm text-emerald-600 bg-emerald-50 p-3 rounded-xl border border-emerald-100">
                            <CheckCircle2 size={16} />
                            <span>成功綁定指定司機：<strong>{form.passenger.designated_driver_name}</strong></span>
                        </div>
                    )}
                </div>
            </div>

            {/* 密碼設定 */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-5">
                <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                    <div className="w-6 h-6 bg-indigo-600 text-white rounded-full flex items-center justify-center text-xs font-bold">7</div>
                    設定登入密碼
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1">
                            密碼 <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                            <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                            <input
                                type="password"
                                value={form.password}
                                onChange={(e) => updateField('password', e.target.value)}
                                placeholder="請輸入密碼"
                                className={`w-full border p-3 pl-10 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition ${errors.password ? 'border-red-300 bg-red-50' : 'border-gray-200'}`}
                            />
                        </div>
                        {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password}</p>}
                    </div>
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1">
                            確認密碼 <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                            <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                            <input
                                type="password"
                                value={form.confirm_password}
                                onChange={(e) => updateField('confirm_password', e.target.value)}
                                placeholder="請再次輸入密碼"
                                className={`w-full border p-3 pl-10 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition ${errors.confirm_password ? 'border-red-300 bg-red-50' : 'border-gray-200'}`}
                            />
                        </div>
                        {errors.confirm_password && <p className="text-red-500 text-xs mt-1">{errors.confirm_password}</p>}
                    </div>
                </div>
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
        </div >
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
                        我們將發送驗證碼至 <span className="font-bold text-gray-800">{form.contact.phone}</span>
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
                            disabled={otpCode.length < 6 || isRegistering}
                            className={`w-full ${isRegistering ? 'bg-emerald-400' : 'bg-emerald-600 hover:bg-emerald-700'} text-white py-3.5 rounded-xl font-bold shadow-md transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2`}
                        >
                            {isRegistering ? (
                                <>
                                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                                    註冊處理中...
                                </>
                            ) : (
                                '驗證並完成註冊'
                            )}
                        </button>

                        {submitError && (
                            <div className="bg-red-50 border border-red-200 text-red-600 p-4 rounded-xl text-sm flex flex-col items-center gap-3 animate-in fade-in slide-in-from-top-2 duration-300">
                                <div className="flex items-center gap-2 font-semibold">
                                    <AlertCircle size={16} />
                                    {submitError}
                                </div>
                                {isConflict && (
                                    <button
                                        onClick={() => navigate('/login')}
                                        className="bg-red-600 text-white px-4 py-2 rounded-lg font-bold hover:bg-red-700 transition shadow-sm w-full"
                                    >
                                        直接前往登入
                                    </button>
                                )}
                            </div>
                        )}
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
                        歡迎加入安心搭車行，<span className="font-bold">{form.contact.name}</span>！
                    </p>
                    <p className="text-xs text-gray-400 mt-2">
                        您的帳號為手機號碼：{form.contact.phone}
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
            {/* 地圖選擇器彈窗 */}
            {showMapHome && (
                <LocationPicker
                    onClose={() => setShowMapHome(false)}
                    onLocationSelect={handleLocationSelectHome}
                    initialAddress={form.passenger.address}
                    initialLocation={form.passenger.lat ? { lat: form.passenger.lat, lng: form.passenger.lng } : null}
                />
            )}

            {mapFrequentIndex !== null && (
                <LocationPicker
                    onClose={() => setMapFrequentIndex(null)}
                    onLocationSelect={(loc) => handleLocationSelectFrequent(loc, mapFrequentIndex)}
                    initialAddress={form.passenger.common_locations[mapFrequentIndex]?.address}
                    initialLocation={form.passenger.common_locations[mapFrequentIndex]?.lat ? { lat: form.passenger.common_locations[mapFrequentIndex].lat, lng: form.passenger.common_locations[mapFrequentIndex].lng } : null}
                />
            )}
        </div>
    );
}
