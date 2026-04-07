import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import axios from 'axios';
import {
    User, Phone, MapPin, HeartPulse, UserPlus, X, Car, CheckCircle2, AlertCircle, Edit2
} from 'lucide-react';
import LocationPicker from './LocationPicker';

const API_BASE_URL = 'http://127.0.0.1:8000/api';

const labelStyle = "block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5 ml-1";
const inputStyle = "w-full bg-white border border-slate-200 rounded-xl py-3 px-4 text-sm font-medium text-slate-800 focus:border-blue-400 focus:ring-4 focus:ring-blue-50 transition-all outline-none";

export default function PassengerModal({
    isOpen,
    onClose,
    onSave,
    initialData = null,
    contactInfo = { name: '', phone: '' },
    title = null,
    layout = 'modal'
}) {
    const isEditMode = !!initialData;
    const [isViewOnly, setIsViewOnly] = useState(isEditMode); // Start in view mode if we have data
    const [passengerForm, setPassengerForm] = useState({
        name: '',
        phone: '',
        address: '',
        lat: null,
        lng: null,
        preferred_driver_id: '',
        need_stair: false,
        notes: '',
        is_longterm: false,
        id_card: '',
        care_level: '',
        social_status: '',
        driver_phone: '',
        preferred_driver_name: '',
        sameAsContact: false
    });

    const [showMap, setShowMap] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isSaved, setIsSaved] = useState(false);
    const [driverQuery, setDriverQuery] = useState({
        status: 'idle', // 'idle', 'loading', 'success', 'error'
        name: '',
        errorMsg: ''
    });

    const [touched, setTouched] = useState({
        phone: false,
        idCard: false
    });

    // Populate form from initialData
    useEffect(() => {
        if (isOpen && initialData) {
            setPassengerForm({
                passenger_id: initialData.passenger_id || initialData.id,
                name: initialData.passenger_name || initialData.name || '',
                phone: initialData.phone || initialData.passenger_phone || '',
                address: initialData.home_address || initialData.address || '',
                lat: initialData.home_lat || initialData.lat || null,
                lng: initialData.home_lng || initialData.lng || null,
                preferred_driver_id: initialData.preferred_driver || initialData.preferred_driver_id || '',
                need_stair: initialData.need_stair || false,
                notes: initialData.notes || initialData.note || '',
                is_longterm: !!(initialData.is_ltc_eligible || initialData.is_longterm),
                id_card: initialData.id_number || initialData.id_card || '',
                care_level: initialData.care_level || '',
                social_status: initialData.ltc_subsidy_type || initialData.social_status || '',
                driver_phone: initialData.preferred_driver_phone || initialData.driver_phone || '',
                preferred_driver_name: initialData.preferred_driver_name || '',
                sameAsContact: false
            });
            setDriverQuery({ status: 'idle', name: '', errorMsg: '' });
            setTouched({ phone: false, idCard: false });
            setIsViewOnly(true); // Always start in view mode when opening existing passenger
        } else if (isOpen && !initialData) {
            // Reset to defaults for new passenger
            setPassengerForm({
                name: '',
                phone: '',
                address: '',
                lat: null,
                lng: null,
                preferred_driver_id: '',
                need_stair: false,
                notes: '',
                is_longterm: false,
                id_card: '',
                care_level: '',
                social_status: '',
                driver_phone: '',
                preferred_driver_name: '',
                sameAsContact: false
            });
            setDriverQuery({ status: 'idle', name: '', errorMsg: '' });
            setTouched({ phone: false, idCard: false });
            setIsViewOnly(false); // New passenger starts in edit mode
        }
    }, [isOpen, initialData]);

    const isPhoneValid = (phone) => /^09\d{8}$/.test(phone);
    const isIDCardValid = (id) => /^[A-Za-z][12]\d{8}$/.test(id);

    const phoneError = touched.phone && passengerForm.phone && !isPhoneValid(passengerForm.phone) ? "手機格式錯誤，請輸入 09 開頭的 10 碼數字" : "";
    const idCardError = touched.idCard && passengerForm.id_card && !isIDCardValid(passengerForm.id_card) ? "身分證字號格式錯誤" : "";

    // Specific LTC lock logic: if certified in edit mode, these fields are read-only
    const isLtcCertified = isEditMode && initialData?.is_ltc_eligible;

    const handleQueryDriver = async () => {
        if (!passengerForm.driver_phone || !isPhoneValid(passengerForm.driver_phone)) {
            setDriverQuery({ status: 'error', errorMsg: '手機格式錯誤', name: '' });
            return;
        }
        setDriverQuery({ status: 'loading', errorMsg: '', name: '' });
        try {
            const res = await axios.get(`${API_BASE_URL}/drivers/lookup/?phone_number=${passengerForm.driver_phone}`);
            if (res.data.status === 'success') {
                setDriverQuery({ status: 'success', errorMsg: '', name: res.data.driver_name });
                setPassengerForm(p => ({ ...p, preferred_driver_id: res.data.driver_id }));
            } else {
                setDriverQuery({ status: 'error', errorMsg: '查無此司機', name: '' });
            }
        } catch (err) {
            setDriverQuery({ status: 'error', errorMsg: '查無此司機', name: '' });
        }
    };

    const handleConfirm = async () => {
        if (!passengerForm.name.trim()) return alert("請填個案姓名！");
        if (!passengerForm.phone.trim() || !isPhoneValid(passengerForm.phone)) return alert("請填寫正確格式的聯絡電話！");
        if (!passengerForm.address.trim()) return alert("請填寫起始地/預設地址！");

        if (passengerForm.is_longterm) {
            if (!passengerForm.id_card?.trim() || !isIDCardValid(passengerForm.id_card)) return alert("請填寫正確格式的身分證字號！");
            if (!passengerForm.care_level?.toString().trim()) return alert("請填寫長照等級！");
            if (!passengerForm.social_status?.trim()) return alert("請填寫社會身份別！");
        }

        if (passengerForm.driver_phone && driverQuery.status !== 'success') {
            return alert("指定司機查無此人或尚未查詢");
        }

        setIsSubmitting(true);
        try {
            const result = await onSave(passengerForm);
            if (result?.success) {
                setIsSaved(true);
                // 1.5 秒後自動關閉
                setTimeout(() => {
                    setIsSaved(false);
                    onClose();
                }, 1500);
            } else {
                alert("儲存失敗，請稍後再試");
            }
        } catch (err) {
            alert("儲存發生錯誤");
        } finally {
            setIsSubmitting(false);
        }
    };

    if (!isOpen) return null;

    const isPageLayout = layout === 'page';
    const wrapperClassName = isPageLayout
        ? "min-h-screen bg-slate-50 flex justify-center py-10 px-4 sm:px-6 lg:px-8 overflow-y-auto"
        : "fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6";
    const panelClassName = isPageLayout
        ? "relative w-full max-w-2xl bg-white rounded-[2rem] shadow-sm border border-slate-100 overflow-hidden flex flex-col animate-in zoom-in-95 duration-200"
        : "relative w-full max-w-lg bg-white rounded-[2rem] shadow-2xl overflow-hidden flex flex-col max-h-full animate-in zoom-in-95 duration-200";

    const modalContent = (
        <div
            className={wrapperClassName}
            style={isPageLayout ? undefined : { backgroundColor: 'rgba(15, 23, 42, 0.4)' }}
        >
            {!isPageLayout && <div className="absolute inset-0" onClick={onClose}></div>}
            <div className={panelClassName}>
                <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                    <h3 className="text-lg font-black text-slate-800 flex items-center gap-2">
                        <UserPlus size={18} className="text-blue-600" /> {title || (isViewOnly ? "個案詳情卡" : (isEditMode ? "編輯個案資料" : "新增個案檔案"))}
                    </h3>
                    <div className="flex items-center gap-2">

                        <button onClick={onClose} className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors">
                            <X size={16} />
                        </button>
                    </div>
                </div>

                <div className="p-6 overflow-y-auto space-y-6">
                    {/* 姓名 */}
                    <div>
                        <label className={labelStyle + " flex justify-between items-center"}>
                            <span>個案姓名</span>
                            {!isEditMode && (
                                <label className="flex items-center gap-1.5 cursor-pointer group">
                                    <div className={`w-4 h-4 rounded flex items-center justify-center transition-all ${passengerForm.sameAsContact ? 'bg-blue-500' : 'bg-slate-200 group-hover:bg-slate-300'}`}>
                                        {passengerForm.sameAsContact && <CheckCircle2 size={12} className="text-white" />}
                                    </div>
                                    <input
                                        type="checkbox"
                                        className="hidden"
                                        checked={passengerForm.sameAsContact}
                                        onChange={(e) => {
                                            const checked = e.target.checked;
                                            setPassengerForm(p => ({
                                                ...p,
                                                sameAsContact: checked,
                                                name: checked ? contactInfo.name : '',
                                                phone: checked ? contactInfo.phone : ''
                                            }));
                                        }}
                                    />
                                    <span className="text-blue-500 hover:underline normal-case tracking-normal font-bold text-[11px]">同會員資料</span>
                                </label>
                            )}
                        </label>
                        <input
                            type="text"
                            placeholder="請輸入個案姓名"
                            disabled={isViewOnly}
                            value={passengerForm.name}
                            onChange={(e) => setPassengerForm(p => ({ ...p, name: e.target.value, sameAsContact: false }))}
                            className={inputStyle + (isViewOnly ? ' bg-slate-50/50 cursor-not-allowed' : '')}
                        />
                    </div>

                    {/* 電話 */}
                    <div>
                        <label className={labelStyle}>聯絡電話</label>
                        <input
                            type="tel"
                            placeholder="請輸入聯絡電話 (09開頭10碼)"
                            disabled={isViewOnly}
                            value={passengerForm.phone}
                            onChange={(e) => setPassengerForm(p => ({ ...p, phone: e.target.value, sameAsContact: false }))}
                            onBlur={() => setTouched(prev => ({ ...prev, phone: true }))}
                            className={inputStyle + (phoneError ? ' border-red-400 focus:ring-red-50 text-red-900' : '') + (isViewOnly ? ' bg-slate-50/50 cursor-not-allowed' : '')}
                        />
                        {phoneError && <p className="text-red-500 text-xs font-bold mt-1.5 ml-1">{phoneError}</p>}
                    </div>

                    {/* 地址 */}
                    <div>
                        <label className={labelStyle}>常用地址 (預設上車點)</label>
                        <div className="relative">
                            <MapPin size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-rose-400" />
                            <input
                                type="text"
                                readOnly
                                disabled={isViewOnly}
                                placeholder={isViewOnly ? "尚未填寫地址" : "點擊選擇地址"}
                                value={passengerForm.address}
                                onClick={() => !isViewOnly && setShowMap(true)}
                                className={inputStyle + " pl-11 " + (isViewOnly ? ' bg-slate-50/50 cursor-not-allowed' : 'cursor-pointer hover:bg-slate-50')}
                            />
                        </div>
                    </div>

                    {/* 長照認證 */}
                    <div className="space-y-3">
                        <div className={`flex items-center justify-between p-4 bg-emerald-50/50 border border-emerald-100 rounded-2xl ${isLtcCertified || isViewOnly ? 'cursor-not-allowed opacity-80' : 'cursor-pointer hover:bg-emerald-50'} transition-colors`}
                            onClick={() => !isLtcCertified && !isViewOnly && setPassengerForm(p => ({ ...p, is_longterm: !p.is_longterm }))}>
                            <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
                                    <HeartPulse size={16} />
                                </div>
                                <div>
                                    <p className="text-sm font-bold text-slate-800">具備長照認證</p>
                                    <p className="text-[10px] font-bold text-slate-400 mt-0.5">
                                        {isLtcCertified ? '長照身分已認證 (不可修改)' : (isViewOnly ? '長照補助資格' : '可享有長照補助費率')}
                                    </p>
                                </div>
                            </div>
                            <div className={`relative w-12 h-6 rounded-full transition-colors ${passengerForm.is_longterm ? 'bg-emerald-500' : 'bg-slate-200'}`}>
                                <div className={`absolute top-1 left-1 bg-white w-4 h-4 rounded-full transition-transform ${passengerForm.is_longterm ? 'translate-x-6' : 'translate-x-0'}`}></div>
                            </div>
                        </div>

                        {passengerForm.is_longterm && (
                            <div className="space-y-4 p-4 bg-emerald-50/30 border border-emerald-100 rounded-2xl animate-in fade-in slide-in-from-top-2">
                                <div>
                                    <label className={labelStyle}>身分證字號 <span className="text-red-500">*</span></label>
                                    <input
                                        type="text"
                                        placeholder="首字英文加九碼數字"
                                        value={passengerForm.id_card}
                                        maxLength={10}
                                        disabled={isLtcCertified || isViewOnly}
                                        onChange={(e) => setPassengerForm(p => ({ ...p, id_card: e.target.value.toUpperCase() }))}
                                        onBlur={() => setTouched(prev => ({ ...prev, idCard: true }))}
                                        className={inputStyle + (idCardError ? ' border-red-400 focus:ring-red-50' : ' focus:border-emerald-400 focus:ring-emerald-50') + (isLtcCertified || isViewOnly ? ' bg-emerald-50/50 cursor-not-allowed' : '')}
                                    />
                                    {idCardError && <p className="text-red-500 text-xs font-bold mt-1.5 ml-1">{idCardError}</p>}
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className={labelStyle}>長照等級 <span className="text-red-500">*</span></label>
                                        <select
                                            value={passengerForm.care_level}
                                            disabled={isLtcCertified || isViewOnly}
                                            onChange={(e) => setPassengerForm(p => ({ ...p, care_level: e.target.value }))}
                                            className={inputStyle + " !px-2" + (isLtcCertified || isViewOnly ? ' bg-emerald-50/50 cursor-not-allowed' : '')}
                                        >
                                            <option value="">請選擇</option>
                                            {[2, 3, 4, 5, 6, 7, 8].map(l => <option key={l} value={l}>第 {l} 級</option>)}
                                        </select>
                                    </div>
                                    <div>
                                        <label className={labelStyle}>社會身份別 <span className="text-red-500">*</span></label>
                                        <select
                                            value={passengerForm.social_status}
                                            disabled={isLtcCertified || isViewOnly}
                                            onChange={(e) => setPassengerForm(p => ({ ...p, social_status: e.target.value }))}
                                            className={inputStyle + " !px-2" + (isLtcCertified || isViewOnly ? ' bg-emerald-50/50 cursor-not-allowed' : '')}
                                        >
                                            <option value="">請選擇</option>
                                            <option value="一般戶">一般戶</option>
                                            <option value="中低收入戶">中低收入戶</option>
                                            <option value="低收入戶">低收入戶</option>
                                        </select>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* 指定司機與需求 */}
                    <div className="space-y-4">
                        <div>
                            <label className={labelStyle}>指定司機 (選填)</label>
                            <div className="flex gap-2">
                                <div className="relative flex-1">
                                    <Car size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                                    <input
                                        type="text"
                                        placeholder="司機電話號碼"
                                        disabled={isViewOnly}
                                        value={passengerForm.driver_phone}
                                        onChange={(e) => {
                                            setPassengerForm(p => ({ ...p, driver_phone: e.target.value, preferred_driver_id: null }));
                                            setDriverQuery({ status: 'idle', name: '', errorMsg: '' });
                                        }}
                                        className={inputStyle + " pl-10" + (driverQuery.status === 'error' ? ' border-red-400' : '') + (isViewOnly ? ' bg-slate-50/50 cursor-not-allowed' : '')}
                                    />
                                </div>
                                {!isViewOnly && (
                                    <button
                                        type="button"
                                        onClick={handleQueryDriver}
                                        disabled={driverQuery.status === 'loading'}
                                        className="px-4 bg-blue-50 border border-blue-100 text-blue-600 rounded-xl text-sm font-bold hover:bg-blue-100 transition shadow-sm"
                                    >
                                        {driverQuery.status === 'loading' ? '...' : '查詢'}
                                    </button>
                                )}
                            </div>
                            {isViewOnly && passengerForm.preferred_driver_name && (
                                <p className="text-blue-600 text-xs font-bold mt-1.5 ml-1 flex items-center gap-1"><Car size={12} /> 指定司機：{passengerForm.preferred_driver_name}</p>
                            )}
                            {driverQuery.status === 'success' && (
                                <p className="text-emerald-600 text-xs font-bold mt-1.5 ml-1 flex items-center gap-1"><CheckCircle2 size={12} /> 已確認：{driverQuery.name}</p>
                            )}
                            {driverQuery.status === 'error' && (
                                <p className="text-red-500 text-xs font-bold mt-1.5 ml-1">{driverQuery.errorMsg}</p>
                            )}
                        </div>

                        <label className={`flex items-center gap-3 bg-white border border-slate-200 rounded-xl py-3 px-3 ${isViewOnly ? 'cursor-not-allowed opacity-80' : 'cursor-pointer hover:bg-slate-50'} transition-all`}>
                            <div className={`w-5 h-5 rounded flex items-center justify-center transition-all ${passengerForm.need_stair ? 'bg-amber-500' : 'bg-slate-200'}`}>
                                {passengerForm.need_stair && <CheckCircle2 size={14} className="text-white" />}
                            </div>
                            <input
                                type="checkbox"
                                className="hidden"
                                disabled={isViewOnly}
                                checked={passengerForm.need_stair}
                                onChange={(e) => setPassengerForm(p => ({ ...p, need_stair: e.target.checked }))}
                            />
                            <span className="text-sm font-bold text-slate-700">需要爬梯機</span>
                        </label>

                        <div>
                            <label className={labelStyle}>其他備註 (選填)</label>
                            <textarea
                                rows="2"
                                placeholder={isViewOnly ? "無備註" : "填寫健康狀況或注意事項..."}
                                disabled={isViewOnly}
                                value={passengerForm.notes}
                                onChange={(e) => setPassengerForm(p => ({ ...p, notes: e.target.value }))}
                                className={inputStyle + " resize-none" + (isViewOnly ? ' bg-slate-50/50 cursor-not-allowed' : '')}
                            />
                        </div>
                    </div>
                </div>

                <div className="p-5 border-t border-slate-100 bg-slate-50/50 flex flex-col gap-3 mt-auto">
                    {isSaved && (
                        <div className="flex items-center justify-center gap-2 text-emerald-600 font-black text-sm py-1 animate-bounce">
                            <CheckCircle2 size={16} /> 資料已更新完成！
                        </div>
                    )}
                    <div className="grid grid-cols-2 gap-3">
                        <button 
                            onClick={onClose} 
                            disabled={isSubmitting}
                            className="w-full py-3 rounded-xl font-bold text-sm text-slate-500 bg-white border border-slate-200 hover:bg-slate-50 transition-colors disabled:opacity-50"
                        >
                            取消
                        </button>
                        {!isViewOnly ? (
                            <button 
                                onClick={handleConfirm} 
                                disabled={isSubmitting || isSaved}
                                className={`w-full py-3 rounded-xl font-bold text-sm text-white transition-all shadow-md flex items-center justify-center gap-2 ${
                                    isSaved ? 'bg-emerald-500' : 'bg-slate-900 hover:bg-slate-800'
                                } disabled:opacity-70`}
                            >
                                {isSubmitting ? (
                                    <>
                                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                        處理中...
                                    </>
                                ) : (
                                    isSaved ? "更新成功" : (isEditMode ? "更新資料" : "確認儲存")
                                )}
                            </button>
                        ) : (
                            <button onClick={() => setIsViewOnly(false)} className="w-full py-3 rounded-xl font-bold text-sm text-white bg-blue-600 hover:bg-blue-700 transition-colors shadow-md">進入編輯</button>
                        )}
                    </div>
                </div>

                {showMap && (
                    <LocationPicker
                        onLocationSelect={(data) => {
                            setPassengerForm(p => ({ ...p, address: data.address, lat: data.lat, lng: data.lng }));
                            setShowMap(false);
                        }}
                        onClose={() => setShowMap(false)}
                    />
                )}
            </div>
        </div>
    );

    if (isPageLayout) {
        return modalContent;
    }

    return createPortal(modalContent, document.body);
}
