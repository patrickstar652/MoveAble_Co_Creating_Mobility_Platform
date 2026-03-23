import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import { Map } from 'lucide-react';
import LocationPicker from './LocationPicker';

const API_BASE_URL = 'http://127.0.0.1:8000/api';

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
    role: 'member', // 'member' | 'driver' | 'admin'
    rideHistory: [
        { id: 'ORD-2026-001', date: '2026-01-20', route: '台北車站 -> 台北榮總', status: 'Completed', driver: '陳大志' },
        { id: 'ORD-2026-002', date: '2026-01-22', route: '南港軟體園區 -> 饒河夜市', status: 'Cancelled', driver: '李司機' },
    ],
    activities: [
        { name: '冬季健康操活動', date: '2025-12-15', type: '復健類' },
        { name: '長者交通安全講座', date: '2026-01-10', type: '教育類' }
    ]
};

const Member = () => {
    const navigate = useNavigate();
    const { login } = useAuth();
    const [currentPage, setCurrentPage] = useState('login');
    const [member, setMember] = useState(INITIAL_MEMBER_DATA);
    const [activeTab, setActiveTab] = useState('profile');
    const [resetStep, setResetStep] = useState(1);
    const [loginData, setLoginData] = useState({ phone_number: '', password: '' });
    const [isLoading, setIsLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');
    const [passengerData, setPassengerData] = useState(null);
    const [frequentLocations, setFrequentLocations] = useState([]);
    const [newLocation, setNewLocation] = useState({ name: '', address: '', lat: null, lng: null });
    const [showMapPicker, setShowMapPicker] = useState(false);
    const { user } = useAuth();

    // 取得乘客資料與常用地點
    React.useEffect(() => {
        const fetchData = async () => {
            if (!user?.user_id) return;

            try {
                // 1. 取得常用地點
                const locRes = await axios.get(`${API_BASE_URL}/frequent-locations/?user_id=${user.user_id}`);
                setFrequentLocations(locRes.data);

                // 2. 取得乘客詳細資料 (假設 user.passenger_id 存在，或透過 query)
                // 如果 AuthContext 沒存 passenger_id，我們可以用 user_id 查
                // 這裡先從 user 中嘗試獲取，或根據後端邏輯調整
                const pId = user.passenger_id || user.id; // 暫時假設
                const pRes = await axios.get(`${API_BASE_URL}/passengers/${pId}/`);
                setPassengerData(pRes.data);
            } catch (error) {
                console.error('獲取資料失敗:', error);
            }
        };

        if (currentPage === 'memberCenter') {
            fetchData();
        }
    }, [user, currentPage]);

    const handleAddLocation = async () => {
        if (!newLocation.name || !newLocation.address) return;
        try {
            const pId = user.passenger_id || user.id;
            const res = await axios.post(`${API_BASE_URL}/frequent-locations/`, {
                passenger: pId,
                name: newLocation.name,
                address: newLocation.address,
                lat: newLocation.lat,
                lng: newLocation.lng
            });
            setFrequentLocations([...frequentLocations, res.data]);
            setNewLocation({ name: '', address: '', lat: null, lng: null });
            alert('已新增常用地點');
        } catch (error) {
            console.error('新增失敗:', error);
            alert('新增失敗');
        }
    };

    const handleDeleteLocation = async (id) => {
        try {
            await axios.delete(`${API_BASE_URL}/frequent-locations/${id}/`);
            setFrequentLocations(frequentLocations.filter(loc => loc.location_id !== id));
        } catch (error) {
            alert('刪除失敗');
        }
    };

    // 處理登入
    const handleLogin = async () => {
        if (!loginData.phone_number || !loginData.password) {
            setErrorMessage('請輸入手機號碼和密碼');
            return;
        }

        setIsLoading(true);
        setErrorMessage('');

        const result = await login(loginData.phone_number, loginData.password);
        setIsLoading(false);

        if (result.success) {
            const userData = result.user;
            // 根據角色導向不同頁面
            if (userData.user_role === 'driver') {
                navigate('/driver/order');
            } else if (userData.user_role === 'admin') {
                navigate('/admin');
            } else {
                navigate('/booking');
            }
        } else {
            setErrorMessage(result.message || '登入失敗，請檢查手機號碼與密碼');
        }
    };


    // 登入頁面 JSX（直接定義在這裡，不要作為函數組件以避免輸入焦點丟失）
    const loginPageJSX = (
        <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 p-4 text-left">
            <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-sm border border-gray-100">
                <h2 className="text-2xl font-bold mb-6 text-center text-gray-800">會員登入</h2>

                {/* 錯誤訊息顯示 */}
                {errorMessage && (
                    <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-600 rounded-lg text-sm">
                        {errorMessage}
                    </div>
                )}

                <div className="space-y-4 text-left">
                    <div className="space-y-1">
                        <label className="text-sm font-medium text-gray-700">手機號碼</label>
                        <input
                            type="tel"
                            placeholder="請輸入手機號碼（例：0912345678）"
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
                        <div className="flex justify-end">
                            <button
                                onClick={() => { setCurrentPage('forgotPassword'); setResetStep(1); }}
                                className="text-xs text-gray-500 hover:text-blue-600 hover:underline transition-colors"
                            >
                                忘記密碼？
                            </button>
                        </div>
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



    // --- 子頁面 2: 忘記密碼重設 (4.2.2 Scenario 2) ---
    const ForgotPasswordPage = () => (
        <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50 p-4 text-left">
            <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-md border border-gray-100 text-left">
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

    // --- 子頁面 3: 修改密碼 (4.2.2 Scenario 1) ---
    const ChangePasswordPage = () => (
        <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50 p-4 text-left">
            <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-md border border-gray-100 text-left">
                <h2 className="text-2xl font-bold mb-6 text-center text-gray-800">密碼變更</h2>
                <div className="space-y-4">
                    <div>
                        <label className="text-sm font-medium text-gray-700">舊密碼</label>
                        <input type="password" placeholder="請輸入舊密碼" className="w-full border p-2.5 rounded-lg" />
                    </div>
                    <div>
                        <label className="text-sm font-medium text-gray-700">新密碼 (至少6位英數)</label>
                        <input type="password" placeholder="請輸入新密碼" className="w-full border p-2.5 rounded-lg" />
                    </div>
                    <div>
                        <label className="text-sm font-medium text-gray-700">確認新密碼</label>
                        <input type="password" placeholder="請再次輸入新密碼" className="w-full border p-2.5 rounded-lg" />
                    </div>
                    <button
                        onClick={() => { alert('您的密碼已變更'); setCurrentPage('memberCenter'); }}
                        className="w-full bg-blue-600 text-white py-2.5 rounded-lg font-bold shadow-md hover:bg-blue-700"
                    >更新密碼</button>
                    <button onClick={() => setCurrentPage('memberCenter')} className="w-full text-gray-400 text-sm text-center">取消並返回</button>
                </div>
            </div>
        </div>
    );


    // --- 子頁面 5: 個人資料維護 (個人中心 4.2.1) ---
    const MemberProfilePage = () => {
        const { logout } = useAuth();

        const handleLogout = async () => {
            await logout();
            navigate('/');
        };

        return (
            <div className="min-h-screen bg-gray-50 text-left">
                <header className="bg-white border-b px-6 py-4 flex justify-between items-center sticky top-0 z-10">
                    <div className="flex items-center gap-4">
                        <button onClick={() => navigate('/')} className="text-sm text-gray-500 hover:text-gray-700">← 返回首頁</button>
                        <h1 className="text-xl font-bold text-gray-800">個人資料管理</h1>
                    </div>
                    <button onClick={handleLogout} className="text-sm text-red-500 font-medium border border-red-200 px-3 py-1 rounded-md hover:bg-red-50 transition">安全登出</button>
                </header>
                <div className="max-w-2xl mx-auto p-6">
                    <div className="bg-white rounded-xl shadow-sm border p-8 space-y-8">
                        <div className="flex items-center space-x-6">
                            <div className="w-24 h-24 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-500 text-3xl font-bold ring-4 ring-indigo-50">
                                {passengerData?.passenger_name?.[0] || user?.name?.[0] || 'U'}
                            </div>
                            <div className="text-left">
                                <button className="bg-white border border-gray-300 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-50 transition">更換大頭貼</button>
                                <p className="text-xs text-gray-400 mt-2 text-left">支援 JPG, PNG 格式</p>
                            </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left">
                            <div className="md:col-span-1">
                                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">姓名</label>
                                <input type="text" value={passengerData?.passenger_name || user?.name || ''} disabled className="w-full bg-gray-50 border-gray-200 border p-2.5 rounded-lg text-gray-500 mt-1 cursor-not-allowed" />
                            </div>
                            <div className="md:col-span-1">
                                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">身分證字號</label>
                                <input type="text" value={passengerData?.id_number || ''} disabled className="w-full bg-gray-50 border-gray-200 border p-2.5 rounded-lg text-gray-500 mt-1 cursor-not-allowed" />
                            </div>
                            <div className="md:col-span-1">
                                <label className="text-xs font-bold text-gray-700 uppercase tracking-wider">聯絡電話</label>
                                <input type="text" value={user?.phone_number || ''} disabled className="w-full bg-gray-50 border-gray-200 border p-2.5 rounded-lg text-gray-500 mt-1 cursor-not-allowed" />
                            </div>
                            <div className="md:col-span-1">
                                <label className="text-xs font-bold text-gray-700 uppercase tracking-wider">輔具需求</label>
                                <select value={passengerData?.note || '無'} className="w-full border border-gray-300 p-2.5 rounded-lg mt-1 focus:ring-2 focus:ring-blue-500 bg-white outline-none">
                                    <option value="無">無</option>
                                    <option value="手動輪椅">手動輪椅</option>
                                    <option value="電動輪椅">電動輪椅</option>
                                    <option value="助行器">助行器</option>
                                </select>
                            </div>

                            {/* 常用地點管理 */}
                            <div className="md:col-span-2 space-y-4">
                                <label className="text-xs font-bold text-gray-700 uppercase tracking-wider block border-b pb-2">常用地點管理</label>

                                <div className="space-y-3">
                                    {frequentLocations.map((loc) => (
                                        <div key={loc.location_id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-100">
                                            <div className="flex-1">
                                                <div className="font-bold text-sm text-gray-800">{loc.name}</div>
                                                <div className="text-xs text-gray-500">{loc.address}</div>
                                            </div>
                                            <button
                                                onClick={() => handleDeleteLocation(loc.location_id)}
                                                className="text-red-400 hover:text-red-600 p-1"
                                            >
                                                <span className="text-xs">刪除</span>
                                            </button>
                                        </div>
                                    ))}
                                </div>

                                <div className="bg-blue-50 p-4 rounded-xl space-y-3 border border-blue-100 mt-4">
                                    <p className="text-xs font-bold text-blue-700">新增常用地點</p>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                        <input
                                            type="text"
                                            placeholder="地點名稱 (如: 家)"
                                            value={newLocation.name}
                                            onChange={(e) => setNewLocation({ ...newLocation, name: e.target.value })}
                                            className="md:col-span-1 border border-blue-200 p-2 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-300"
                                        />
                                        <div className="md:col-span-2 relative">
                                            <input
                                                type="text"
                                                placeholder="完整地址"
                                                value={newLocation.address}
                                                onChange={(e) => setNewLocation({ ...newLocation, address: e.target.value })}
                                                className="w-full border border-blue-200 p-2 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-300 pr-10"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowMapPicker(true)}
                                                className="absolute right-2 top-1/2 -translate-y-1/2 text-blue-500 hover:text-blue-700 p-1"
                                                title="在地圖上選取"
                                            >
                                                <Map size={18} />
                                            </button>
                                        </div>
                                    </div>
                                    <button
                                        onClick={handleAddLocation}
                                        className="w-full bg-blue-500 text-white py-2 rounded-lg text-sm font-bold hover:bg-blue-600 transition"
                                    >
                                        確認新增
                                    </button>
                                </div>
                            </div>
                        </div>
                        <div className="space-y-4 pt-4 border-t">
                            <button onClick={() => alert('資料更新成功')} className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold shadow-lg hover:bg-blue-700 transition">儲存</button>
                            <button onClick={() => setCurrentPage('changePassword')} className="w-full text-blue-600 text-sm font-bold hover:underline">修改登入密碼</button>
                        </div>

                        {showMapPicker && (
                            <LocationPicker
                                onClose={() => setShowMapPicker(false)}
                                onLocationSelect={(loc) => {
                                    setNewLocation(prev => ({
                                        ...prev,
                                        address: loc.address,
                                        lat: loc.lat,
                                        lng: loc.lng
                                    }));
                                }}
                            />
                        )}
                    </div>
                </div>
            </div>
        );
    };

    // --- 子頁面 6: 管理員視角 ---
    const AdminViewPage = () => (
        <div className="min-h-screen bg-slate-100 flex items-center justify-center text-left p-10">
            <div className="text-center">
                <h1 className="text-2xl font-bold mb-4">管理員後台</h1>
                <button onClick={() => navigate('/admin')} className="text-blue-500 underline">前往後台管理頁面</button>
            </div>
        </div>
    );

    // --- 頁面分配 (Router) ---
    switch (currentPage) {
        case 'forgotPassword': return <ForgotPasswordPage />;
        case 'changePassword': return <ChangePasswordPage />;
        case 'adminView': return <AdminViewPage />;
        case 'memberCenter': return <MemberProfilePage />;
        default: return loginPageJSX;
    }
};

export default Member;