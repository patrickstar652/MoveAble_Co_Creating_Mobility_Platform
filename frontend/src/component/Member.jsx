import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import { Map, User, Users, MapPin, Plus, Lock, Phone, X, CheckCircle2, Pencil, Edit2 } from 'lucide-react';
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
    const { isLoggedIn, user, updateUser } = useAuth();
    const [currentPage, setCurrentPage] = useState(location.pathname === '/member' ? 'memberCenter' : 'login');

    React.useEffect(() => {
        if (location.pathname === '/member') {
            if (!isLoggedIn) navigate('/login');
            else setCurrentPage('memberCenter');
        } else if (location.pathname === '/login') {
            if (isLoggedIn) navigate('/member');
            else setCurrentPage('login');
        }
    }, [location.pathname, isLoggedIn, navigate]);

    const [activeSidebarTab, setActiveSidebarTab] = useState('memberData');
    const [allPassengers, setAllPassengers] = useState([]);
    const [memberUpdateData, setMemberUpdateData] = useState({ name: '', oldPassword: '', newPassword: '', confirmPassword: '' });
    const [showAddPassenger, setShowAddPassenger] = useState(false);
    const [editingPassenger, setEditingPassenger] = useState(null);
    const [allCompanions, setAllCompanions] = useState([]);
    const [showAddCompanion, setShowAddCompanion] = useState(null);
    const [newCompanion, setNewCompanion] = useState({ companion_name: '', relationship: '', companion_phone_number: '' });
    
    const [isEditingProfile, setIsEditingProfile] = useState(false);
    const [isEditingPhone, setIsEditingPhone] = useState(false);
    const [tempPhone, setTempPhone] = useState('');
    const [phoneOtpSent, setPhoneOtpSent] = useState(false);
    const [phoneOtp, setPhoneOtp] = useState('');
    const [isPhoneVerified, setIsPhoneVerified] = useState(false);

    const [resetStep, setResetStep] = useState(1);
    const [loginData, setLoginData] = useState({ phone_number: '', password: '' });
    const [isLoading, setIsLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');
    const [frequentLocations, setFrequentLocations] = useState([]);
    const [newLocation, setNewLocation] = useState({ name: '', address: '', lat: null, lng: null });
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

    React.useEffect(() => {
        const fetchData = async () => {
            if (!user?.user_id) return;
            try {
                const [locRes, pRes, cRes] = await Promise.all([
                    axios.get(`${API_BASE_URL}/frequent-locations/?user_id=${user.user_id}`),
                    axios.get(`${API_BASE_URL}/passengers/?user_id=${user.user_id}`),
                    axios.get(`${API_BASE_URL}/companions/?user_id=${user.user_id}`)
                ]);
                setFrequentLocations(locRes.data);
                setAllPassengers(pRes.data || []);
                setAllCompanions(cRes.data || []);
            } catch (error) {
                console.error('獲取資料失敗:', error);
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

    const handleAddCompanion = async () => {
        if (!newCompanion.companion_name || !newCompanion.companion_phone_number) return alert('請填寫必填欄位');
        try {
            const res = await axios.post(`${API_BASE_URL}/companions/`, {
                passenger_id: showAddCompanion,
                companion_name: newCompanion.companion_name,
                companion_phone_number: newCompanion.companion_phone_number,
                relationship: newCompanion.relationship,
            });
            setAllCompanions(prev => [...prev, res.data]);
            setShowAddCompanion(null);
            setNewCompanion({ companion_name: '', relationship: '', companion_phone_number: '' });
            alert('新增陪同者成功！');
        } catch (err) { alert('新增失敗'); }
    };

    const handleAddLocation = async () => {
        if (!newLocation.name || !newLocation.address) return alert('請填寫地點資訊');
        if (managedPassengers.length === 0) return alert('請先新增乘客');
        try {
            const res = await axios.post(`${API_BASE_URL}/frequent-locations/`, {
                passenger: managedPassengers[0].passenger_id,
                name: newLocation.name,
                address: newLocation.address,
                lat: newLocation.lat,
                lng: newLocation.lng
            });
            setFrequentLocations(prev => [...prev, res.data]);
            setNewLocation({ name: '', address: '', lat: null, lng: null });
            alert('新增地點成功！');
        } catch (error) { alert('新增失敗'); }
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
                                    {isPhoneVerified && <div className="absolute right-3 top-1/2 -translate-y-1/2 text-emerald-600 font-black text-xs flex items-center gap-1"><CheckCircle2 size={14}/>已驗證</div>}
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

            <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest pt-6 border-t border-slate-100">🛡️ 安全密碼</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="md:col-span-2">
                    <label className={labelStyle}>舊密碼</label>
                    <input type="password" value={memberUpdateData.oldPassword} onChange={e => setMemberUpdateData({...memberUpdateData, oldPassword: e.target.value})} className={inputStyle} placeholder="目前的密碼" />
                </div>
                <div>
                    <label className={labelStyle}>新密碼</label>
                    <input type="password" value={memberUpdateData.newPassword} onChange={e => setMemberUpdateData({...memberUpdateData, newPassword: e.target.value})} className={inputStyle} placeholder="至少 6 位" />
                </div>
                <div>
                    <label className={labelStyle}>確認新密碼</label>
                    <input type="password" value={memberUpdateData.confirmPassword} onChange={e => setMemberUpdateData({...memberUpdateData, confirmPassword: e.target.value})} 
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
                        <h2 className="text-lg font-black text-slate-800 flex items-center gap-2"><User className="text-blue-600" size={20}/> 個案清單</h2>
                        <p className="text-xs font-bold text-slate-400 mt-0.5">與您帳號分開管理的所有個案</p>
                    </div>
                    <button onClick={() => { setEditingPassenger(null); setShowAddPassenger(true); }} className={btnSecondary}><Plus size={14}/>新增個案</button>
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
                        <h2 className="text-lg font-black text-slate-800 flex items-center gap-2"><Users className="text-indigo-600" size={20}/> 陪同者清單</h2>
                        <p className="text-xs font-bold text-slate-400 mt-0.5">親友關聯資料</p>
                    </div>
                </div>
                <div className="divide-y divide-slate-50">
                    {managedCompanions.map(c => (
                        <div key={c.companion_id} className="flex items-center gap-4 px-6 py-4">
                            <div className="w-11 h-11 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-black">
                                {c.companion_name?.[0]}
                            </div>
                            <div className="flex-1">
                                <p className="font-black text-slate-800">{c.companion_name} <span className="text-xs text-slate-400 font-bold ml-1">{c.relationship}</span></p>
                                <p className="text-xs text-slate-400 font-bold">{c.companion_phone_number}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );

    const renderLocationsTab = () => (
        <div className="space-y-6 animate-in fade-in duration-500">
            <div className={cardStyle}>
                <h2 className="text-2xl font-black text-slate-800 flex items-center gap-3 mb-8"><MapPin className="text-blue-600" size={28}/> 常用地點</h2>
                <div className="grid grid-cols-1 gap-4 mb-10">
                    {frequentLocations.map(loc => (
                        <div key={loc.location_id} className={innerCardStyle + " flex items-center justify-between"}>
                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center"><MapPin size={24}/></div>
                                <div>
                                    <div className="font-black text-slate-800">{loc.name}</div>
                                    <div className="text-sm font-bold text-slate-400 truncate max-w-xs">{loc.address}</div>
                                </div>
                            </div>
                            <button onClick={() => handleDeleteLocation(loc.location_id)} className="text-xs font-bold text-red-500 hover:text-white border-2 border-red-50 hover:bg-red-500 px-4 py-2 rounded-xl transition-all">移除</button>
                        </div>
                    ))}
                </div>

                <div className="bg-slate-50 p-8 rounded-[2rem] border border-slate-200">
                    <h3 className="text-sm font-black text-blue-600 uppercase tracking-widest mb-6">新增地點</h3>
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                        <input type="text" placeholder="地點名稱" value={newLocation.name} onChange={e=>setNewLocation({...newLocation, name: e.target.value})} className={inputStyle} />
                        <div className="lg:col-span-2 relative">
                            <input type="text" readOnly placeholder="地址" value={newLocation.address} onClick={()=>setShowMapPicker(true)} className={inputStyle + " cursor-pointer"} />
                            <Map size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-blue-500" />
                        </div>
                    </div>
                    <button onClick={handleAddLocation} className={btnPrimary + " mt-6 w-full lg:w-auto"}>寫入常用地點</button>
                </div>
            </div>
        </div>
    );

    const renderLoginPage = () => (
        <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 p-4">
            <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-sm border border-gray-100">
                <h2 className="text-2xl font-bold mb-6 text-center text-gray-800">會員登入</h2>
                {errorMessage && <div className="mb-4 p-3 bg-red-50 text-red-600 rounded-lg text-sm">{errorMessage}</div>}
                <div className="space-y-4">
                    <input type="tel" placeholder="手機號碼" value={loginData.phone_number} onChange={e=>setLoginData({...loginData, phone_number: e.target.value})} className="w-full border p-2.5 rounded-lg" />
                    <input type="password" placeholder="密碼" value={loginData.password} onChange={e=>setLoginData({...loginData, password: e.target.value})} className="w-full border p-2.5 rounded-lg" />
                    <button onClick={async () => { setIsLoading(true); const r = await login(loginData.phone_number, loginData.password); setIsLoading(false); if(!r.success) setErrorMessage(r.message); }} className="w-full bg-blue-600 text-white py-2.5 rounded-lg font-bold">登入</button>
                    <button onClick={() => navigate('/register')} className="w-full bg-emerald-50 text-emerald-700 py-2.5 rounded-lg font-bold">我要註冊</button>
                </div>
            </div>
        </div>
    );

    if (currentPage === 'login') return renderLoginPage();
    if (currentPage === 'forgotPassword') return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
            <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-md">
                <h2 className="text-2xl font-bold mb-4">重設密碼</h2>
                <div className="space-y-4">
                    <p className="text-gray-500 text-sm">請輸入手機號碼</p>
                    <input type="text" className="w-full border p-2.5 rounded-lg" placeholder="0911222333" />
                    <button onClick={()=>setCurrentPage('login')} className="w-full bg-blue-600 text-white py-2.5 rounded-lg font-bold">返回登入</button>
                </div>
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
                <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-[2rem] w-full max-w-sm shadow-2xl p-8">
                        <h3 className="text-xl font-black text-slate-800 mb-6">新增陪同親友</h3>
                        <div className="space-y-4 text-left">
                            <input type="text" value={newCompanion.companion_name} onChange={e=>setNewCompanion({...newCompanion, companion_name: e.target.value})} className={inputStyle} placeholder="親友姓名" />
                            <input type="text" value={newCompanion.companion_phone_number} onChange={e=>setNewCompanion({...newCompanion, companion_phone_number: e.target.value})} className={inputStyle} placeholder="親友電話" />
                            <div className="flex justify-end gap-3 mt-4">
                                <button onClick={() => setShowAddCompanion(null)} className="px-4 py-2 text-sm font-bold text-slate-500">取消</button>
                                <button onClick={handleAddCompanion} className="px-6 py-2 bg-slate-900 text-white rounded-xl font-bold">儲存</button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {showMapPicker && (
                <LocationPicker onClose={() => setShowMapPicker(false)} onLocationSelect={loc => { setNewLocation(prev => ({ ...prev, address: loc.address, lat: loc.lat, lng: loc.lng })); setShowMapPicker(false); }} />
            )}
        </div>
    );
};

export default Member;
