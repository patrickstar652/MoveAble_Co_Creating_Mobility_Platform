import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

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

    // 處理登入 - 連接後端 API
    const handleLogin = async () => {
        if (!loginData.phone_number || !loginData.password) {
            setErrorMessage('請輸入手機號碼和密碼');
            return;
        }

        setIsLoading(true);
        setErrorMessage('');

        try {
            // 呼叫後端 API
            const response = await fetch('http://127.0.0.1:8000/api/login/', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    phone_number: loginData.phone_number,
                    password: loginData.password
                })
            });

            const data = await response.json();
            console.log('Login API Response:', data); // Debug 輸出

            if (data.status === 'success') {
                // 登入成功，調用 AuthContext 的 login 方法
                const userData = {
                    id: data.user.id,
                    name: data.user.name,
                    email: data.user.email,
                    phone_number: data.user.phone_number,
                    role: data.user.role,
                    role_id: data.user.role_id,
                    driver_profile_id: data.user.driver_profile_id,
                    is_team_leader: data.user.is_team_leader,
                    profile_image_url: data.user.profile_image_url
                };

                await login(userData);

                // 根據角色導向不同頁面
                // role_id: 1=會員, 2=司機, 3=平台管理者, 4=司機組長
                console.log('User role:', data.user.role, 'role_id:', data.user.role_id);

                if (data.user.role === 'driver' || data.user.role_id === 2 || data.user.role_id === 4) {
                    // 司機或組長導向行程表
                    if (data.user.driver_profile_id) {
                        localStorage.setItem('driver_id', data.user.driver_profile_id);
                    }
                    navigate('/driver/schedule');
                } else if (data.user.role === 'admin' || data.user.role_id === 3) {
                    navigate('/admin');
                } else {
                    // 一般會員導向首頁
                    navigate('/');
                }
            } else {
                // 登入失敗
                setErrorMessage(data.message || '登入失敗');
            }
        } catch (error) {
            console.error('Login error:', error);
            setErrorMessage('網路連線錯誤，請稍後再試');
        } finally {
            setIsLoading(false);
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
                    </div>
                    <button
                        onClick={handleLogin}
                        disabled={isLoading}
                        className="w-full bg-blue-600 text-white py-2.5 rounded-lg font-semibold hover:bg-blue-700 transition shadow-md disabled:opacity-50"
                    >
                        {isLoading ? '登入中...' : '登入'}
                    </button>
                    <div className="flex justify-between text-sm">
                        <button onClick={() => setCurrentPage('activation')} className="text-blue-600 hover:underline font-medium">帳號啟用</button>
                        <button onClick={() => { setCurrentPage('forgotPassword'); setResetStep(1); }} className="text-gray-500 hover:underline">忘記密碼？</button>
                    </div>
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

    // --- 子頁面 4: 帳號啟用 (4.1.1) ---
    const ActivationPage = () => {
        const [step, setStep] = useState(1);
        return (
            <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50 p-4 text-left">
                <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-md border border-gray-100">
                    <h2 className="text-2xl font-bold mb-2">帳號開通驗證</h2>
                    <p className="text-gray-500 mb-6 text-sm text-left">請驗證您的身分以啟用服務</p>
                    {step === 1 ? (
                        <div className="space-y-4">
                            <div className="text-left">
                                <label className="text-sm font-semibold">身分證字號</label>
                                <input type="text" placeholder="A123456789" className="w-full border p-2.5 rounded-lg mt-1" />
                            </div>
                            <div className="text-left">
                                <label className="text-sm font-semibold">手機號碼</label>
                                <input type="text" placeholder="0912-345-678" className="w-full border p-2.5 rounded-lg mt-1" />
                            </div>
                            <button onClick={() => setStep(2)} className="w-full bg-indigo-600 text-white py-2.5 rounded-lg font-bold hover:bg-indigo-700 transition">發送簡訊驗證碼</button>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            <div className="bg-green-50 text-green-700 p-3 rounded-lg text-sm text-center">驗證碼已送至您的手機</div>
                            <input type="text" placeholder="輸入 6 位驗證碼" className="w-full border p-3 rounded-lg text-center text-2xl tracking-[1em]" />
                            <button
                                onClick={() => {
                                    setMember({ ...member, status: 'Active' });
                                    alert('開通成功！現在您可以使用身分證與密碼登入。');
                                    setCurrentPage('login');
                                }}
                                className="w-full bg-green-600 text-white py-2.5 rounded-lg font-bold hover:bg-green-700 transition"
                            >完成開通</button>
                        </div>
                    )}
                    <button onClick={() => setCurrentPage('login')} className="w-full mt-4 text-gray-400 text-sm hover:text-gray-600">返回登入頁面</button>
                </div>
            </div>
        );
    };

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
                            <div className="w-24 h-24 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-500 text-3xl font-bold ring-4 ring-indigo-50">王</div>
                            <div className="text-left">
                                <button className="bg-white border border-gray-300 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-50 transition">更換大頭貼</button>
                                <p className="text-xs text-gray-400 mt-2 text-left">支援 JPG, PNG 格式</p>
                            </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left">
                            <div className="md:col-span-1">
                                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">姓名</label>
                                <input type="text" value={member.name} disabled className="w-full bg-gray-50 border-gray-200 border p-2.5 rounded-lg text-gray-500 mt-1 cursor-not-allowed" />
                            </div>
                            <div className="md:col-span-1">
                                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">身分證字號</label>
                                <input type="text" value={member.id_number} disabled className="w-full bg-gray-50 border-gray-200 border p-2.5 rounded-lg text-gray-500 mt-1 cursor-not-allowed" />
                            </div>
                            <div className="md:col-span-1">
                                <label className="text-xs font-bold text-gray-700 uppercase tracking-wider">暱稱</label>
                                <input type="text" defaultValue={member.nickname} className="w-full border border-gray-300 p-2.5 rounded-lg mt-1 focus:ring-2 focus:ring-blue-500 outline-none" />
                            </div>
                            <div className="md:col-span-1">
                                <label className="text-xs font-bold text-gray-700 uppercase tracking-wider">輔具需求</label>
                                <select defaultValue={member.assistive_device} className="w-full border border-gray-300 p-2.5 rounded-lg mt-1 focus:ring-2 focus:ring-blue-500 bg-white outline-none">
                                    <option value="無">無</option>
                                    <option value="手動輪椅">手動輪椅</option>
                                    <option value="電動輪椅">電動輪椅</option>
                                    <option value="助行器">助行器</option>
                                </select>
                            </div>
                            <div className="md:col-span-2">
                                <label className="text-xs font-bold text-gray-700 uppercase tracking-wider">常用上車地點</label>
                                <input type="text" placeholder="例：台北市民生東路三段..." className="w-full border border-gray-300 p-2.5 rounded-lg mt-1 focus:ring-2 focus:ring-blue-500 outline-none" />
                            </div>
                        </div>
                        <div className="space-y-4 pt-4 border-t">
                            <button onClick={() => alert('資料更新成功')} className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold shadow-lg hover:bg-blue-700 transition">儲存</button>
                            <button onClick={() => setCurrentPage('changePassword')} className="w-full text-blue-600 text-sm font-bold hover:underline">修改登入密碼</button>
                        </div>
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
        case 'activation': return <ActivationPage />;
        case 'forgotPassword': return <ForgotPasswordPage />;
        case 'changePassword': return <ChangePasswordPage />;
        case 'adminView': return <AdminViewPage />;
        case 'memberCenter': return <MemberProfilePage />;
        default: return loginPageJSX;
    }
};

export default Member;