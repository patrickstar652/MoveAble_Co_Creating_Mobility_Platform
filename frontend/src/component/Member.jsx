import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import { Map, User, Users, MapPin, Plus, Lock, Phone, X, CheckCircle2, Pencil, Trash2, Edit2, History, Package, Clock, ShoppingCart, MessageSquare, Edit3 } from 'lucide-react';
import PassengerModal from './PassengerModal';
import LocationPicker from './LocationPicker';
import Navbar from './Navbar';

const API_BASE_URL = 'http://127.0.0.1:8000/api';

const getDisplayName = (userLike, passengers = []) => {
    if (!userLike && passengers.length === 0) return '';
    return (
        userLike?.user_name ||
        userLike?.passenger_name ||
        userLike?.driver_name ||
        userLike?.name ||
        passengers?.[0]?.passenger_name ||
        ''
    );
};

// 模擬初始資料
const INITIAL_MEMBER_DATA = {
    id_number: 'ID_12345',
    phone: '0912-345-678',
    name: '王小明',
    nickname: '小王',
    assistive_device: '無',
    status: 'Active',
    avatar: null,
    disability_level: '重度',
    role: 'member'
};

const Member = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { isLoggedIn, user, updateUser, login, logout } = useAuth();
    const [currentPage, setCurrentPage] = useState(location.pathname === '/member' ? 'memberCenter' : 'login');

    React.useEffect(() => {
        if (location.pathname === '/member') {
            if (!isLoggedIn) navigate('/login');
            else setCurrentPage('memberCenter');
        } else if (location.pathname === '/login') {
            if (isLoggedIn) {
                if (user?.isPassenger) navigate('/booking');
                else setCurrentPage('memberCenter');
            } else {
                setCurrentPage('login');
            }
        }
    }, [location.pathname, isLoggedIn, user, navigate]);

    const [activeSidebarTab, setActiveSidebarTab] = useState('memberData');
    const [allPassengers, setAllPassengers] = useState([]);
    const [memberUpdateData, setMemberUpdateData] = useState({ name: '', oldPassword: '', newPassword: '', confirmPassword: '' });
    const [showAddPassenger, setShowAddPassenger] = useState(false);
    const [editingPassenger, setEditingPassenger] = useState(null);
    const [allCompanions, setAllCompanions] = useState([]);
    const [editingCompanion, setEditingCompanion] = useState(null);
    const [showAddCompanion, setShowAddCompanion] = useState(null);
    const [isDeletingCompanion, setIsDeletingCompanion] = useState(null);
    const [newCompanion, setNewCompanion] = useState({ name: '', relationship: '', companion_phone_number: '' });

    const [isEditingProfile, setIsEditingProfile] = useState(false);
    const [isEditingPhone, setIsEditingPhone] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [tempPhone, setTempPhone] = useState('');
    const [phoneOtpSent, setPhoneOtpSent] = useState(false);
    const [phoneOtp, setPhoneOtp] = useState('');
    const [isPhoneVerified, setIsPhoneVerified] = useState(false);

    const [resetStep, setResetStep] = useState(1);
    const [loginData, setLoginData] = useState({ phone_number: '', password: '' });
    const [isLoading, setIsLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');
    const [frequentLocations, setFrequentLocations] = useState([]);
    const [historyOrders, setHistoryOrders] = useState([]);
    const [ongoingProducts, setOngoingProducts] = useState([]);
    const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);
    const [editingOrder, setEditingOrder] = useState(null);
    const [orderModalType, setOrderModalType] = useState('edit');
    const [newLocation, setNewLocation] = useState({ name: '', address: '', detail: '', lat: null, lng: null });
    const [editingLocation, setEditingLocation] = useState(null);
    const [showLocationForm, setShowLocationForm] = useState(false);
    const [showOrderAddressMenu, setShowOrderAddressMenu] = useState(false);
    const [showMapPicker, setShowMapPicker] = useState(false);

    const managedPassengers = allPassengers;
    const managedCompanions = allCompanions;
    const displayUserName = getDisplayName(user, managedPassengers);

    React.useEffect(() => {
        if (currentPage !== 'memberCenter') return;
        const initialName = getDisplayName(user, managedPassengers);
        if (initialName) {
            setMemberUpdateData(prev => prev.name === initialName ? prev : { ...prev, name: initialName });
        }
    }, [user, managedPassengers, currentPage]);

    const handleLogin = async () => {
        if (!loginData.phone_number || !loginData.password) {
            setErrorMessage('請輸入手機號碼和密碼');
            return;
        }
        setIsLoading(true);
        setErrorMessage('');
        const r = await login(loginData.phone_number, loginData.password);
        setIsLoading(false);
        if (!r.success) setErrorMessage(r.message);
    };

    React.useEffect(() => {
        const fetchData = async () => {
            if (!user?.user_id) return;
            try {
                setIsLoading(true);
                const [locRes, pRes, cRes, buyRes, prodRes] = await Promise.all([
                    axios.get(`${API_BASE_URL}/frequent-locations/?user_id=${user.user_id}`),
                    axios.get(`${API_BASE_URL}/passengers/?user_id=${user.user_id}`),
                    axios.get(`${API_BASE_URL}/companions/?user_id=${user.user_id}`),
                    axios.get(`${API_BASE_URL}/buy/?user_id=${user.user_id}`),
                    axios.get(`${API_BASE_URL}/products/`)
                ]);
                setFrequentLocations(locRes.data);
                setAllPassengers(pRes.data || []);
                setAllCompanions(cRes.data || []);

                const products = prodRes.data || [];
                setOngoingProducts(products);

                const ordersWithUnit = (buyRes.data || []).map(order => {
                    const matched = products.find(p => (p.product_id || p.id) === order.product);
                    return {
                        ...order,
                        displayUnit: matched?.unit || '份',
                        product_name: matched?.product_name || order.product_name || "團購商品",
                        total_price: order.total_price || (matched ? matched.price * order.amount : 0)
                    };
                });
                setHistoryOrders(ordersWithUnit.sort((a, b) => (b.buy_record_id || b.id) - (a.buy_record_id || a.id)));

                setIsLoading(false);
            } catch (error) {
                console.error('獲取資料失敗:', error);
                setIsLoading(false);
            }
        };
        if (currentPage === 'memberCenter' && user?.user_id) fetchData();
    }, [user?.user_id, currentPage]);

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
                setPhoneOtpSent(false);
            }
        } catch (err) { alert(err.response?.data?.message || '更新失敗'); }
    };

    const handleAddPassenger = async (formData) => {
        try {
            const payload = {
                user: user.user_id,
                passenger_name: formData.name,
                id_number: formData.id_card || '',
                passenger_phone: formData.phone,
                notes: formData.notes || '',
                is_ltc_eligible: formData.is_longterm,
                ltc_subsidy_type: formData.social_status || 'none',
                care_level: formData.care_level || '',
                home_address: formData.address || '',
                home_lat: formData.lat,
                home_lng: formData.lng,
                need_stair: formData.need_stair,
                preferred_driver: formData.preferred_driver_id || null
            };
            if (formData.passenger_id) {
                const res = await axios.patch(`${API_BASE_URL}/passengers/${formData.passenger_id}/`, payload);
                setAllPassengers(prev => prev.map(p => p.passenger_id === formData.passenger_id ? res.data : p));
                setEditingPassenger(res.data);
                alert('更新成功！');
            } else {
                const res = await axios.post(`${API_BASE_URL}/passengers/`, payload);
                setAllPassengers(prev => [res.data, ...prev]);
                alert('新增成功！');
                setShowAddPassenger(false);
                setEditingPassenger(null);
            }
        } catch (err) { alert('儲存失敗：' + (JSON.stringify(err.response?.data) || '未知錯誤')); }
    };

    const handleSaveCompanion = async () => {
        if (!newCompanion.name) return alert('請填寫稱呼');
        if (!newCompanion.relationship) return alert('請選擇關係');
        try {
            if (editingCompanion) {
                // 修改
                const res = await axios.patch(`${API_BASE_URL}/companions/${editingCompanion.companion_id}/`, {
                    name: newCompanion.name,
                    companion_phone_number: newCompanion.companion_phone_number,
                    relationship: newCompanion.relationship,
                });
                setAllCompanions(prev => prev.map(c => c.companion_id === editingCompanion.companion_id ? res.data : c));
                alert('修改陪同者成功！');
            } else {
                // 新增
                const res = await axios.post(`${API_BASE_URL}/companions/`, {
                    passenger_id: showAddCompanion,
                    companion_name: newCompanion.name,
                    companion_phone_number: newCompanion.companion_phone_number,
                    relationship: newCompanion.relationship,
                });
                setAllCompanions(prev => [...prev, res.data]);
                alert('新增陪同者成功！');
            }
            setShowAddCompanion(null);
            setEditingCompanion(null);
            setNewCompanion({ name: '', relationship: '', companion_phone_number: '' });
        } catch (err) { alert(editingCompanion ? '修改失敗' : '新增失敗'); }
    };

    const handleEditCompanion = (companion) => {
        setEditingCompanion(companion);
        setNewCompanion({
            name: companion.name || companion.companion_name,
            relationship: companion.relationship,
            companion_phone_number: companion.companion_phone_number
        });
        setShowAddCompanion(true); // 隨便給個值開啟 Modal
    };

    const handleDeleteCompanion = async (id) => {
        if (!id || isDeletingCompanion) return;
        if (!window.confirm("確定要刪除這位陪同者嗎？")) return;
        
        try {
            setIsDeletingCompanion(id);
            console.log(`[DEBUG] 正在刪除陪同者, ID: ${id}`);
            await axios.delete(`${API_BASE_URL}/companions/${id}/`);
            
            // 同時更新三個可能的 state 來源 (為了保險)
            setAllCompanions(prev => prev.filter(c => (c.companion_id || c.id) !== id));
            setManagedCompanions(prev => prev.filter(c => (c.companion_id || c.id) !== id));
            
            alert('刪除成功');
        } catch (err) {
            console.error('[ERROR] 刪除陪同者失敗:', err.response?.data || err.message);
            const errorMsg = err.response?.data?.detail || err.response?.data?.error || '請檢查網路連線或稍後再試';
            alert(`刪除失敗: ${errorMsg}`);
        } finally {
            setIsDeletingCompanion(null);
        }
    };

    const handleSaveLocation = async () => {
        if (!newLocation.name || !newLocation.address) return alert('請填寫地點資訊');
        if (managedPassengers.length === 0) return alert('請先新增乘客');
        try {
            if (editingLocation) {
                // 修改
                const res = await axios.patch(`${API_BASE_URL}/frequent-locations/${editingLocation.location_id}/`, {
                    passenger: editingLocation.passenger,
                    name: newLocation.name,
                    address: newLocation.address,
                    detail: newLocation.detail,
                    lat: newLocation.lat,
                    lng: newLocation.lng
                });
                setFrequentLocations(prev => prev.map(loc => loc.location_id === editingLocation.location_id ? res.data : loc));
                alert('修改地點成功！');
            } else {
                // 新增
                const res = await axios.post(`${API_BASE_URL}/frequent-locations/`, {
                    passenger: managedPassengers[0].passenger_id,
                    name: newLocation.name,
                    address: newLocation.address,
                    detail: newLocation.detail,
                    lat: newLocation.lat,
                    lng: newLocation.lng
                });
                setFrequentLocations(prev => [...prev, res.data]);
                alert('新增地點成功！');
            }
            setNewLocation({ name: '', address: '', detail: '', lat: null, lng: null });
            setEditingLocation(null);
            setShowLocationForm(false);
        } catch (error) { alert(editingLocation ? '修改失敗' : '新增失敗'); }
    };

    const handleEditLocation = (location) => {
        setEditingLocation(location);
        setNewLocation({
            name: location.name,
            address: location.address,
            detail: location.detail || '',
            lat: location.lat,
            lng: location.lng
        });
        setShowLocationForm(true);
    };

    const handleDeleteLocation = async (id) => {
        try {
            await axios.delete(`${API_BASE_URL}/frequent-locations/${id}/`);
            setFrequentLocations(frequentLocations.filter(loc => loc.location_id !== id));
        } catch (error) { alert('刪除失敗'); }
    };

    // UI Styles
    const btnPrimary = "flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-700 text-white font-bold py-3.5 px-8 rounded-2xl shadow-xl shadow-blue-200 hover:scale-[1.02] transition-all active:scale-[0.98]";
    const btnSecondary = "flex items-center justify-center gap-2 text-xs font-bold bg-slate-900 text-white px-4 py-2.5 rounded-xl hover:bg-slate-800 transition-all shadow-md shadow-slate-200";
    const inputStyle = "w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-blue-400 focus:ring-4 focus:ring-blue-50 text-sm font-medium transition-all rounded-xl p-3.5 outline-none";
    const labelStyle = "text-sm font-bold text-slate-700 mb-1.5 block";
    const cardStyle = "bg-white p-7 rounded-[2rem] shadow-sm border border-slate-100 transition-all";
    const innerCardStyle = "p-5 rounded-3xl border border-slate-100 bg-white hover:border-slate-200 hover:shadow-md transition-all";

    const renderMemberDataTab = () => (
        <div className={cardStyle + " space-y-8 animate-in fade-in duration-500"}>
            <div className="flex items-center gap-4 mb-4">
                <div className="w-16 h-16 rounded-[1.25rem] bg-gradient-to-br from-blue-500 to-indigo-600 text-white flex items-center justify-center font-black text-2xl shadow-lg">
                    {memberUpdateData.name?.[0] || 'M'}
                </div>
                <div>
                    <h2 className="text-2xl font-black text-slate-800">帳號基本資料</h2>
                    <p className="text-sm font-bold text-slate-400 mt-1">管理您的登入資訊與聯絡方式</p>
                </div>
            </div>

            <div className="bg-blue-50 border border-blue-100 rounded-2xl px-6 py-5 space-y-5">
                <div className="flex items-start justify-between gap-4">
                    <div>
                        <p className="text-xs font-black text-blue-400 uppercase tracking-wider mb-1">帳號資料</p>
                        <p className="text-sm font-bold text-slate-400">檢視或編輯姓名與聯絡電話</p>
                    </div>
                    {!isEditingProfile && (
                        <button onClick={() => { setIsEditingProfile(true); setTempPhone(user?.phone_number || ''); }}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-blue-100 text-blue-600 rounded-xl text-sm font-black hover:bg-blue-50 transition-all">
                            <Pencil size={14} /> 編輯
                        </button>
                    )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                        <p className="text-xs font-black text-blue-400 uppercase tracking-wider mb-1">目前姓名</p>
                        {isEditingProfile ? (
                            <input type="text" value={memberUpdateData.name} onChange={e => setMemberUpdateData({ ...memberUpdateData, name: e.target.value })} className={inputStyle + " bg-white border-blue-200"} placeholder="輸入姓名" />
                        ) : (
                            <p className="text-base font-black text-slate-800">{displayUserName || '—'}</p>
                        )}
                    </div>
                    <div>
                        <p className="text-xs font-black text-blue-400 uppercase tracking-wider mb-1">登入電話</p>
                        {isEditingProfile ? (
                            <div className="space-y-3">
                                <div className="relative">
                                    <input type="text" value={tempPhone} onChange={e => setTempPhone(e.target.value)} disabled={isPhoneVerified} className={inputStyle + (isPhoneVerified ? " bg-emerald-50 text-emerald-700" : " bg-white")} placeholder="0911222333" />
                                    {isPhoneVerified && <div className="absolute right-3 top-1/2 -translate-y-1/2 text-emerald-600 font-black text-xs flex items-center gap-1"><CheckCircle2 size={14} />已驗證</div>}
                                </div>
                                {!isPhoneVerified && (
                                    <button onClick={() => { setPhoneOtpSent(true); alert('測試驗證碼 1234'); }} className="w-full py-2 bg-blue-600 text-white rounded-lg text-xs font-bold">獲取驗證碼</button>
                                )}
                            </div>
                        ) : (
                            <p className="text-base font-black text-slate-800 flex items-center gap-2"><Phone size={14} className="text-blue-500" />{user?.phone_number || '—'}</p>
                        )}
                    </div>
                </div>

                {isEditingProfile && (
                    <div className="flex justify-end gap-3 pt-2">
                        <button onClick={() => setIsEditingProfile(false)} className="px-5 py-3 text-sm font-bold text-slate-500 bg-white border border-slate-200 rounded-xl">取消</button>
                        <button onClick={handleUpdateMember} className="px-5 py-3 text-sm font-bold text-white bg-blue-600 rounded-xl shadow-lg shadow-blue-200">確認儲存</button>
                    </div>
                )}
            </div>

            <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest pt-6 border-t border-slate-100">登入密碼</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
                        className={inputStyle + (memberUpdateData.confirmPassword && memberUpdateData.newPassword !== memberUpdateData.confirmPassword ? " border-red-300 bg-red-50" : "")} placeholder="再次輸入" />
                    {memberUpdateData.confirmPassword && memberUpdateData.newPassword !== memberUpdateData.confirmPassword && <p className="text-[10px] font-black text-red-500 mt-1">密碼不一致</p>}
                </div>
                <div className="md:col-span-2 flex justify-end">
                    <button onClick={handleUpdateMember} className="px-8 py-3 bg-slate-800 text-white rounded-xl font-bold text-sm shadow-lg flex items-center gap-2">
                        <Lock size={16} /> 變更密碼
                    </button>
                </div>
            </div>
        </div>
    );

    const renderPassengerDataTab = () => (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className={cardStyle + " !p-0 overflow-hidden"}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-6 bg-slate-50/60 border-b border-slate-100">
                    <div>
                        <h2 className="text-lg font-black text-slate-800 flex items-center gap-2"><User className="text-blue-600" size={20} /> 個案清單</h2>
                        <p className="text-xs font-bold text-slate-400 mt-0.5">與您帳號分開管理的所有個案</p>
                    </div>
                    <button onClick={() => { setEditingPassenger(null); setShowAddPassenger(true); }} className={btnSecondary}><Plus size={14} />新增個案</button>
                </div>
                <div className="divide-y divide-slate-50">
                    {managedPassengers.length === 0 ? (
                        <div className="text-center py-14">
                            <User size={40} className="mx-auto text-slate-200 mb-3" />
                            <p className="font-bold text-slate-400">尚無資料</p>
                        </div>
                    ) : managedPassengers.map(p => (
                        <div key={p.passenger_id} onClick={() => { setEditingPassenger(p); setShowAddPassenger(true); }}
                            className="flex items-center gap-4 px-6 py-4 hover:bg-slate-50/80 transition-colors cursor-pointer group">
                            <div className="w-11 h-11 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center flex-shrink-0 font-black text-lg">
                                {p.passenger_name?.[0] || '?'}
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="font-black text-slate-800">{p.passenger_name}</span>
                                    {p.is_ltc_eligible && <span className="bg-emerald-100 text-emerald-700 text-[10px] font-black px-2 py-0.5 rounded-md">長照身分</span>}
                                </div>
                                <div className="text-xs font-bold text-slate-400 mt-1 flex flex-wrap gap-3">
                                    <span>身分證: {p.id_number}</span>
                                    <span>電話: {p.passenger_phone || p.phone}</span>
                                </div>
                            </div>
                            <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center group-hover:bg-blue-50 group-hover:text-blue-600 transition-colors">
                                <Edit2 size={14} />
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            <div className={cardStyle + " !p-0 overflow-hidden"}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-6 bg-slate-50/60 border-b border-slate-100">
                    <div>
                        <h2 className="text-lg font-black text-slate-800 flex items-center gap-2"><Users className="text-indigo-600" size={20} /> 陪同者清單</h2>
                        <p className="text-xs font-bold text-slate-400 mt-0.5">親友關聯資料</p>
                    </div>
                    {managedPassengers.length > 0 && (
                        <button onClick={() => setShowAddCompanion(managedPassengers[0].passenger_id)} className={btnSecondary}><Plus size={14} />新增陪同者</button>
                    )}
                </div>
                <div className="divide-y divide-slate-50">
                    {managedCompanions.map(c => {
                        const displayName = c.name || c.companion_name || '';
                        const displayRel = c.relationship || '';
                        const initial = displayName?.[0] || displayRel?.[0] || 'C';

                        return (
                            <div key={c.companion_id} className="flex items-center gap-4 px-6 py-4 group/item hover:bg-slate-50/50 transition-colors">
                                <div className="w-11 h-11 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-black">
                                    {initial}
                                </div>
                                <div className="flex-1">
                                    <p className="font-black text-slate-800">
                                        {displayName || '未具名'}
                                        <span className="text-xs text-slate-400 font-bold ml-1">{displayRel}</span>
                                    </p>
                                    <p className="text-xs text-slate-400 font-bold">{c.companion_phone_number}</p>
                                </div>
                                <div className="flex items-center gap-2">
                                    <button
                                        onClick={() => handleEditCompanion(c)}
                                        className="flex items-center gap-1 text-blue-600 text-xs font-bold border border-blue-100 px-3 py-1.5 rounded-xl hover:bg-blue-50 transition shadow-sm"
                                        title="修改"
                                    >
                                        <Edit3 size={14} /> 修改
                                    </button>
                                    <button
                                        onClick={() => handleDeleteCompanion(c.companion_id || c.id)}
                                        disabled={isDeletingCompanion === (c.companion_id || c.id)}
                                        className={`flex items-center gap-1 text-red-400 text-xs font-bold px-3 py-1.5 rounded-xl transition ${isDeletingCompanion === (c.companion_id || c.id) ? 'opacity-50 cursor-not-allowed' : 'hover:bg-red-50'}`}
                                        title="刪除"
                                    >
                                        {isDeletingCompanion === (c.companion_id || c.id) ? '刪除中...' : '刪除'}
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );

    const renderLocationsTab = () => (
        <div className="space-y-6 animate-in fade-in duration-500">
            <div className={cardStyle}>
                <div className="flex items-center justify-between mb-8">
                    <div>
                        <h2 className="text-2xl font-black text-slate-800 flex items-center gap-3"><MapPin className="text-blue-600" size={28} /> 常用地點</h2>
                        <p className="text-xs font-bold text-slate-400 mt-1 ml-10">管理您的常用接送地址</p>
                    </div>
                    {!showLocationForm && (
                        <button
                            onClick={() => {
                                setEditingLocation(null);
                                setNewLocation({ name: '', address: '', detail: '', lat: null, lng: null });
                                setShowLocationForm(true);
                            }}
                            className={btnSecondary}
                        >
                            <Plus size={16} /> 新增常用地點
                        </button>
                    )}
                </div>

                <div className="grid grid-cols-1 gap-4 mb-10">
                    {frequentLocations.map(loc => (
                        <div key={loc.location_id} className={innerCardStyle + " flex items-center justify-between"}>
                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center"><MapPin size={24} /></div>
                                <div>
                                    <div className="font-black text-slate-800">{loc.name}</div>
                                    <div className="text-sm font-bold text-slate-400 truncate max-w-xs">{loc.address}</div>
                                    {loc.detail && <div className="text-[10px] font-bold text-blue-500 mt-0.5">備註：{loc.detail}</div>}
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={() => handleEditLocation(loc)}
                                    className="flex items-center gap-1 text-blue-600 text-xs font-bold border border-blue-100 px-3 py-1.5 rounded-xl hover:bg-blue-50 transition shadow-sm"
                                >
                                    <Edit3 size={14} /> 修改
                                </button>
                                <button
                                    onClick={() => handleDeleteLocation(loc.location_id)}
                                    className="flex items-center gap-1 text-red-400 text-xs font-bold px-3 py-1.5 rounded-xl hover:bg-red-50 transition"
                                >
                                    移除
                                </button>
                            </div>
                        </div>
                    ))}
                </div>

                {showLocationForm && (
                    <div className="bg-slate-50 p-8 rounded-[2rem] border-2 border-blue-100 shadow-xl shadow-blue-50/50 animate-in slide-in-from-top-4 duration-300">
                        <h3 className="text-sm font-black text-blue-600 uppercase tracking-widest mb-6">{editingLocation ? '修改常用地點' : '新增常用地點'}</h3>
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-5">
                            <select
                                value={newLocation.name}
                                onChange={e => setNewLocation({ ...newLocation, name: e.target.value })}
                                className={inputStyle}
                            >
                                <option value="">選擇地點名稱</option>
                                <option value="住家">住家</option>
                                <option value="醫院診所">醫院診所</option>
                                <option value="公司">公司</option>
                                <option value="其他">其他</option>
                            </select>
                            <div className="lg:col-span-2 relative">
                                <input type="text" readOnly placeholder="地址" value={newLocation.address} onClick={() => setShowMapPicker(true)} className={inputStyle + " cursor-pointer"} />
                                <Map size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-blue-500" />
                            </div>
                        </div>
                        <div className="mb-6">
                            <label className={labelStyle}>地點補充說明 (選填)</label>
                            <input
                                type="text"
                                placeholder="例如：3樓、正門口、警衛室旁..."
                                value={newLocation.detail}
                                onChange={e => setNewLocation({ ...newLocation, detail: e.target.value })}
                                className={inputStyle}
                            />
                            <p className="text-[10px] text-slate-400 font-bold mt-1.5 ml-1">※ 此補充說明將在預約行程時自動帶入</p>
                        </div>
                        <div className="flex gap-3">
                            <button onClick={handleSaveLocation} className={btnPrimary + " w-full lg:w-auto"}>{editingLocation ? '確認修改' : '寫入常用地點'}</button>
                            <button
                                onClick={() => {
                                    setEditingLocation(null);
                                    setNewLocation({ name: '', address: '', detail: '', lat: null, lng: null });
                                    setShowLocationForm(false);
                                }}
                                className="px-5 py-3 text-sm font-bold text-slate-500 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-all font-sans"
                            >
                                取消
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );

    const renderOrdersTab = () => {
        const statusMap = {
            'confirmed': '待確認',
            'shipped': '待出貨',
            'completed': '已出貨',
            'failed': '無法出貨',
            'cancelled': '已取消',
        };

        const handleCancelOrder = async (id) => {
            if (isSubmitting) return;
            if (!window.confirm("確定要取消這筆訂單嗎？")) return;
            try {
                setIsSubmitting(true);
                await axios.patch(`${API_BASE_URL}/buy/${id}/`, { order_status: 'cancelled' });
                alert("訂單已取消");
                // Refresh data
                const res = await axios.get(`${API_BASE_URL}/buy/?user_id=${user.user_id}`);
                setHistoryOrders(res.data);
            } catch (error) { 
                console.error("取消訂單失敗:", error);
                alert("取消失敗"); 
            } finally {
                setIsSubmitting(false);
            }
        };

        const openOrderModal = (order, type) => {
            setOrderModalType(type);
            setEditingOrder({
                ...order,
                newAmount: order.amount || 1,
                newNotes: order.notes || '',
                newCycle: order.estimated_cycle_days || 30,
                newAddress: order.delivery_address || ''
            });
            setShowOrderAddressMenu(false);
            setIsOrderModalOpen(true);
        };

        return (
            <div className="space-y-6 animate-in fade-in duration-500">
                <div className={cardStyle}>
                    <h2 className="text-2xl font-black text-slate-800 flex items-center gap-3 mb-8"><History className="text-blue-600" size={28} /> 購買紀錄</h2>
                    <div className="space-y-4">
                        {historyOrders.length > 0 ? historyOrders.map(order => (
                            <div key={order.buy_record_id || order.id} className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm relative">
                                <div className="flex justify-between items-center mb-4">
                                    <span className="text-[10px] font-black bg-slate-50 text-slate-400 px-2 py-1 rounded-lg">訂單ID #{order.buy_record_id || order.id}</span>
                                    <span className={`text-xs font-black px-3 py-1 rounded-full ${order.order_status === 'completed' ? 'bg-green-100 text-green-600' :
                                        order.order_status === 'confirmed' ? 'bg-blue-100 text-blue-600' :
                                            'bg-slate-100 text-slate-400'
                                        }`}>
                                        {statusMap[order.order_status] || order.order_status}
                                    </span>
                                </div>
                                <div className="flex gap-4">
                                    <div className="bg-slate-50 w-16 h-16 rounded-2xl flex items-center justify-center shrink-0 border border-slate-100"><Package className="text-slate-300" size={32} /></div>
                                    <div className="flex-1">
                                        <div className="font-black text-slate-800 text-lg leading-tight mb-1">{order.product_name || "團購商品"}</div>
                                        <div className="flex flex-col gap-2 text-xs text-slate-500 font-bold mt-1">
                                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                                                <span className="flex items-center gap-1 text-slate-700 font-black"><Package size={12} className="text-slate-400" /> {order.amount} {order.displayUnit || '份'}</span>
                                                <span className="flex items-center gap-1 text-slate-700 font-black"><Clock size={12} className="text-slate-400" /> 消耗週期：{order.estimated_cycle_days || 0} 天</span>
                                                <span className="text-blue-700 font-black text-sm bg-blue-50 px-2 py-0.5 rounded-md">總計：${Math.round(order.total_price)}</span>
                                            </div>
                                            <div className="flex flex-col gap-1.5 border-t border-slate-50 pt-2">
                                                <div className="flex items-start gap-1">
                                                    <MapPin size={12} className="mt-0.5 shrink-0 text-slate-400" />
                                                    <span className="leading-relaxed text-left">配送地址：{order.delivery_address || '未填寫'}</span>
                                                </div>
                                                {order.notes && (
                                                    <div className="flex items-start gap-1 text-orange-500">
                                                        <MessageSquare size={12} className="mt-0.5 shrink-0" />
                                                        <span className="leading-relaxed text-left">備註：{order.notes}</span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                        <div className="flex justify-end items-center mt-4 gap-2">
                                            {order.order_status === 'confirmed' && (
                                                <>
                                                    <button onClick={() => openOrderModal(order, 'edit')} className="flex items-center gap-1 text-blue-600 text-xs font-bold border border-blue-100 px-3 py-1.5 rounded-xl hover:bg-blue-50 transition shadow-sm"><Edit3 size={14} /> 修改</button>
                                                    <button onClick={() => handleCancelOrder(order.buy_record_id || order.id)} className="flex items-center gap-1 text-red-400 text-xs font-bold px-3 py-1.5 rounded-xl hover:bg-red-50 transition">取消</button>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )) : (
                            <div className="py-20 text-center bg-white rounded-[40px] border-2 border-dashed border-slate-100 text-slate-300 font-bold">
                                還沒有購買紀錄喔！
                            </div>
                        )}
                    </div>
                </div>
            </div>
        );
    };

    const renderLoginPage = () => (
        <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 p-4 text-left">
            <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-sm border border-gray-100">
                <h2 className="text-2xl font-bold mb-6 text-center text-gray-800">會員登入</h2>

                {errorMessage && (
                    <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-600 rounded-lg text-sm">
                        {errorMessage}
                    </div>
                )}

                <div className="space-y-4 text-left font-sans">
                    <div className="space-y-1">
                        <label className="text-sm font-medium text-gray-700">手機號碼</label>
                        <input
                            type="tel"
                            placeholder="請輸入手機號碼"
                            value={loginData.phone_number}
                            onChange={(e) => setLoginData(prev => ({ ...prev, phone_number: e.target.value }))}
                            onKeyPress={(e) => e.key === 'Enter' && handleLogin()}
                            className="w-full border p-2.5 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                        />
                    </div>
                    <div className="space-y-1">
                        <label className="text-sm font-medium text-gray-700">密碼</label>
                        <input
                            type="password"
                            placeholder="請輸入密碼"
                            value={loginData.password}
                            onChange={(e) => setLoginData(prev => ({ ...prev, password: e.target.value }))}
                            onKeyPress={(e) => e.key === 'Enter' && handleLogin()}
                            className="w-full border p-2.5 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                        />

                    </div>
                    <button
                        onClick={handleLogin}
                        disabled={isLoading}
                        className="w-full bg-blue-600 text-white py-2.5 rounded-lg font-semibold hover:bg-blue-700 transition shadow-md disabled:opacity-50"
                    >
                        {isLoading ? '登入中...' : '登入'}
                    </button>
                    <div className="mt-3 pt-4 border-t border-gray-100">
                        <p className="text-center text-sm text-gray-500 mb-2">還沒有帳號？</p>
                        <button
                            onClick={() => navigate('/register')}
                            className="w-full bg-emerald-50 text-emerald-700 py-2.5 rounded-lg font-semibold hover:bg-emerald-100 transition border border-emerald-200"
                        >
                            我要加入
                        </button>
                    </div>
                    <div className="mt-3 text-center">
                        <button
                            onClick={() => navigate('/')}
                            className="text-sm text-gray-400 hover:text-gray-600"
                        >
                            返回首頁
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );

    if (currentPage === 'login') return renderLoginPage();
    if (currentPage === 'forgotPassword') return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50 p-4 text-left">
            <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-md border border-gray-100 text-left font-sans">
                <h2 className="text-2xl font-bold mb-4">重設密碼</h2>
                {resetStep === 1 ? (
                    <div className="space-y-4">
                        <p className="text-gray-500 text-sm">請輸入註冊的手機號碼以接收驗證碼</p>
                        <input type="text" placeholder="0912-345-678" className="w-full border p-2.5 rounded-lg mt-1" />
                        <button onClick={() => setResetStep(2)} className="w-full bg-blue-600 text-white py-2.5 rounded-lg font-bold">發送驗證碼</button>
                    </div>
                ) : resetStep === 2 ? (
                    <div className="space-y-4">
                        <p className="text-green-600 text-sm">驗證碼已送至手機，請輸入正確驗證碼</p>
                        <input type="text" placeholder="輸入 6 位驗證碼" className="w-full border p-2.5 rounded-lg text-center tracking-widest" />
                        <button onClick={() => setResetStep(3)} className="w-full bg-blue-600 text-white py-2.5 rounded-lg font-bold">驗證</button>
                    </div>
                ) : (
                    <div className="space-y-4">
                        <p className="text-gray-500 text-sm">請設定新密碼 (至少6個字)</p>
                        <input type="password" placeholder="新密碼" className="w-full border p-2.5 rounded-lg" />
                        <input type="password" placeholder="再次確認新密碼" className="w-full border p-2.5 rounded-lg" />
                        <button
                            onClick={() => { alert('密碼更新成功，請重新登入'); setCurrentPage('login'); }}
                            className="w-full bg-green-600 text-white py-2.5 rounded-lg font-bold"
                        >重設密碼</button>
                    </div>
                )}
                <button onClick={() => setCurrentPage('login')} className="w-full mt-4 text-gray-400 text-sm hover:text-gray-600">取消</button>
            </div>
        </div>
    );

    return (
        <div className="min-h-screen bg-slate-50 flex flex-col text-left font-sans">
            <Navbar />
            <div className="flex-1 flex flex-col lg:flex-row overflow-hidden max-w-7xl mx-auto w-full">
                <div className="w-full lg:w-72 shrink-0 py-8 px-4 lg:px-0 lg:pr-8">
                    <nav className="space-y-3 sticky top-8">
                        <button onClick={() => setActiveSidebarTab('memberData')} className={`w-full text-left px-5 py-4 rounded-2xl font-black transition-all flex items-center gap-3 ${activeSidebarTab === 'memberData' ? 'bg-white text-blue-700 shadow-md border border-slate-100 scale-[1.02]' : 'text-slate-500 hover:bg-slate-200/50'}`}>
                            <User size={20} /> 會員設定
                        </button>
                        <button onClick={() => setActiveSidebarTab('passengerData')} className={`w-full text-left px-5 py-4 rounded-2xl font-black transition-all flex items-center gap-3 ${activeSidebarTab === 'passengerData' ? 'bg-white text-blue-700 shadow-md border border-slate-100 scale-[1.02]' : 'text-slate-500 hover:bg-slate-200/50'}`}>
                            <Users size={20} /> 個案管理
                        </button>
                        <button onClick={() => setActiveSidebarTab('locations')} className={`w-full text-left px-5 py-4 rounded-2xl font-black transition-all flex items-center gap-3 ${activeSidebarTab === 'locations' ? 'bg-white text-blue-700 shadow-md border border-slate-100 scale-[1.02]' : 'text-slate-500 hover:bg-slate-200/50'}`}>
                            <MapPin size={20} /> 常用地點
                        </button>
                        <button onClick={() => setActiveSidebarTab('orders')} className={`w-full text-left px-5 py-4 rounded-2xl font-black transition-all flex items-center gap-3 ${activeSidebarTab === 'orders' ? 'bg-white text-blue-700 shadow-md border border-slate-100 scale-[1.02]' : 'text-slate-500 hover:bg-slate-200/50'}`}>
                            <History size={20} /> 購買紀錄
                        </button>
                    </nav>
                </div>

                <div className="flex-1 overflow-y-auto py-8 pb-32">
                    <div className="max-w-4xl">
                        <div className="mb-8 px-1">
                            <h1 className="text-3xl font-black text-slate-800 tracking-tight">個人資料管理</h1>
                            <p className="text-sm font-bold text-slate-400 mt-2">管理帳號與個案資料</p>
                        </div>
                        {activeSidebarTab === 'memberData' && renderMemberDataTab()}
                        {activeSidebarTab === 'passengerData' && renderPassengerDataTab()}
                        {activeSidebarTab === 'locations' && renderLocationsTab()}
                        {activeSidebarTab === 'orders' && renderOrdersTab()}
                    </div>
                </div>
            </div>

            <PassengerModal
                isOpen={showAddPassenger}
                onClose={() => { setShowAddPassenger(false); setEditingPassenger(null); }}
                onSave={handleAddPassenger}
                initialData={editingPassenger}
                contactInfo={{ name: user?.user_name, phone: user?.phone_number }}
            />

            {showAddCompanion && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-50 flex items-center justify-center p-4 animate-in fade-in duration-300">
                    <div className="bg-white rounded-[2.5rem] w-full max-w-sm shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
                        <div className="bg-gradient-to-br from-indigo-500 to-blue-600 p-8 text-white relative">
                            <button onClick={() => { setShowAddCompanion(null); setEditingCompanion(null); setNewCompanion({ name: '', relationship: '', companion_phone_number: '' }); }} className="absolute right-6 top-6 text-white/50 hover:text-white transition-colors"><X size={24} /></button>
                            <Users size={40} className="mb-4 text-indigo-100" />
                            <h3 className="text-2xl font-black">{editingCompanion ? '修改陪同親友' : '新增陪同親友'}</h3>
                            <p className="text-indigo-100/80 text-sm font-bold mt-1">{editingCompanion ? '修改親友的的基本聯絡資訊' : '請填寫親友的基本聯絡資訊'}</p>
                        </div>
                        <div className="p-8 space-y-6 text-left">
                            <div>
                                <label className={labelStyle}>稱呼</label>
                                <input type="text" value={newCompanion.name} onChange={e => setNewCompanion({ ...newCompanion, name: e.target.value })} className={inputStyle} placeholder="例如：李先生 / 王小姐" />
                            </div>
                            <div>
                                <label className={labelStyle}>與個案關係</label>
                                <select value={newCompanion.relationship} onChange={e => setNewCompanion({ ...newCompanion, relationship: e.target.value })} className={inputStyle}>
                                    <option value="">請選擇</option>
                                    <option value="配偶">配偶</option>
                                    <option value="父母">父母</option>
                                    <option value="子女">子女</option>
                                    <option value="親戚">親戚</option>
                                    <option value="朋友">朋友</option>
                                    <option value="看護">看護</option>
                                    <option value="其他">其他</option>
                                </select>
                            </div>
                            <div>
                                <label className={labelStyle}>聯絡電話 </label>
                                <input type="text" value={newCompanion.companion_phone_number} onChange={e => setNewCompanion({ ...newCompanion, companion_phone_number: e.target.value })} className={inputStyle} placeholder="請輸入電話號碼" />
                            </div>
                            <div className="flex gap-3 pt-4">
                                <button onClick={() => { setShowAddCompanion(null); setEditingCompanion(null); setNewCompanion({ name: '', relationship: '', companion_phone_number: '' }); }} className="flex-1 py-4 text-sm font-bold text-slate-400 bg-slate-50 rounded-2xl hover:bg-slate-100 transition-all">取消</button>
                                <button onClick={handleSaveCompanion} className="flex-2 py-4 px-10 bg-indigo-600 text-white rounded-2xl font-black shadow-lg shadow-indigo-100 hover:scale-[1.02] active:scale-[0.98] transition-all">確認儲存</button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {showMapPicker && (
                <LocationPicker onClose={() => setShowMapPicker(false)} onLocationSelect={loc => { setNewLocation(prev => ({ ...prev, address: loc.address, lat: loc.lat, lng: loc.lng })); setShowMapPicker(false); }} />
            )}

            {/* 訂單編輯 Modal */}
            {isOrderModalOpen && editingOrder && (
                <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-[100] backdrop-blur-sm text-left font-sans">
                    <div className="bg-white w-full max-w-md rounded-[40px] p-8 shadow-2xl animate-in zoom-in-95 duration-200">
                        <h2 className="text-xl font-black mb-6 flex items-center gap-2 text-slate-800">
                            <Edit3 className="text-blue-600" /> 修改訂單資訊
                        </h2>
                        <div className="space-y-6">
                            <div className="bg-slate-50 p-4 rounded-3xl border border-slate-100">
                                <label className="text-[10px] font-black text-slate-400 uppercase">訂購品項</label>
                                <div className="font-bold text-slate-800">{editingOrder.product_name}</div>
                            </div>
                            <div>
                                <label className="text-[10px] font-black text-slate-400 uppercase block mb-3">修改數量</label>
                                <div className="flex items-center gap-6">
                                    <button onClick={() => setEditingOrder(p => ({ ...p, newAmount: Math.max(1, p.newAmount - 1) }))} className="w-12 h-12 border-2 rounded-full flex items-center justify-center hover:bg-slate-50 transition"><Plus size={20} /></button>
                                    <span className="text-3xl font-black w-8 text-center">{editingOrder.newAmount}</span>
                                    <button onClick={() => setEditingOrder(p => ({ ...p, newAmount: p.newAmount + 1 }))} className="w-12 h-12 bg-slate-800 text-white rounded-full flex items-center justify-center active:scale-90 transition"><Plus size={20} /></button>
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-[10px] font-black text-slate-400 uppercase block mb-1">消耗週期 (天)</label>
                                    <input type="number" value={editingOrder.newCycle} onChange={e => setEditingOrder(p => ({ ...p, newCycle: parseInt(e.target.value) }))} className="w-full border-b-2 py-2 outline-none font-bold focus:border-blue-500 transition" />
                                </div>
                                <div>
                                    <label className="text-[10px] font-black text-slate-400 uppercase block mb-1">預估金額</label>
                                    <div className="py-2 font-black text-blue-600 text-xl">${Math.round((editingOrder.total_price / editingOrder.amount) * editingOrder.newAmount)}</div>
                                </div>
                            </div>
                            <div>
                                <div className="flex justify-between items-center mb-1">
                                    <label className="text-[10px] font-black text-slate-400 uppercase">配送地址</label>
                                    {frequentLocations.length > 0 && (
                                        <button
                                            onClick={() => setShowOrderAddressMenu(!showOrderAddressMenu)}
                                            className="text-[10px] font-black text-blue-600 hover:text-blue-700 flex items-center gap-1 transition-colors"
                                        >
                                            <MapPin size={10} /> 常用地點
                                        </button>
                                    )}
                                </div>
                                <div className="relative">
                                    <input type="text" value={editingOrder.newAddress} onChange={e => setEditingOrder(p => ({ ...p, newAddress: e.target.value }))} className="w-full border-b-2 py-2 outline-none font-bold focus:border-blue-500 transition" />
                                    {showOrderAddressMenu && (
                                        <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-100 rounded-2xl shadow-xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                                            <div className="max-h-48 overflow-y-auto">
                                                {frequentLocations.map(loc => (
                                                    <button
                                                        key={loc.location_id}
                                                        onClick={() => {
                                                            setEditingOrder(p => ({ ...p, newAddress: loc.address }));
                                                            setShowOrderAddressMenu(false);
                                                        }}
                                                        className="w-full text-left px-4 py-3 text-sm font-bold text-slate-600 hover:bg-slate-50 transition-colors border-b border-slate-50 last:border-0"
                                                    >
                                                        <div className="text-slate-800">{loc.name}</div>
                                                        <div className="text-[10px] text-slate-400 truncate">{loc.address}</div>
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                            <div>
                                <label className="text-[10px] font-black text-slate-400 uppercase block mb-1">訂單備註</label>
                                <input type="text" value={editingOrder.newNotes} onChange={e => setEditingOrder(p => ({ ...p, newNotes: e.target.value }))} className="w-full border-b-2 py-2 outline-none font-bold focus:border-blue-500 transition" />
                            </div>
                            <div className="flex gap-3 pt-4">
                                <button onClick={() => setIsOrderModalOpen(false)} className="flex-1 py-4 font-bold text-slate-500 bg-slate-50 rounded-3xl transition">取消</button>
                                <button onClick={async () => {
                                    try {
                                        const unitPrice = editingOrder.total_price / editingOrder.amount;
                                        const targetId = editingOrder.buy_record_id || editingOrder.id;
                                        await axios.patch(`${API_BASE_URL}/buy/${targetId}/`, {
                                            amount: editingOrder.newAmount,
                                            notes: editingOrder.newNotes,
                                            estimated_cycle_days: editingOrder.newCycle,
                                            delivery_address: editingOrder.newAddress,
                                            total_price: Math.round(unitPrice * editingOrder.newAmount)
                                        });
                                        alert("訂單修改成功");
                                        setIsOrderModalOpen(false);
                                        // Refresh
                                        const res = await axios.get(`${API_BASE_URL}/buy/?user_id=${user.user_id}`);
                                        setHistoryOrders(res.data);
                                    } catch (err) { alert("修改失敗"); }
                                }} className="flex-1 py-4 font-black text-white bg-blue-600 rounded-3xl shadow-lg transition active:scale-95">確認修改</button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Member;
