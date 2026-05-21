import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Navbar from './Navbar';

// Hooks
import { useMember } from '../hooks/useMember';

// Components
import MemberSidebar from './Member/MemberSidebar';
import MemberProfile from './Member/MemberProfile';
import PassengerManager from './Member/PassengerManager';
import RouteManager from './Member/RouteManager';
import LocationManager from './Member/LocationManager';
import OrderHistoryTab from './Member/OrderHistoryTab';
import LoginView from './Member/LoginView';
import { getHomePathFromUser } from '../utils/auth';

const Member = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { isLoggedIn, user, updateUser, login, logout } = useAuth();
    
    // 狀態渲染與路由控制
    const [currentPage, setCurrentPage] = useState(location.pathname === '/member' ? 'memberCenter' : 'login');
    const [activeSidebarTab, setActiveSidebarTab] = useState('memberData');
    const [errorMessage, setErrorMessage] = useState('');
    const [isLoggingIn, setIsLoggingIn] = useState(false);
    const loginEntry = location.state?.entry || 'passenger';

    // Business Logic Hook
    const member = useMember(user);

    // 路由同步與授權檢查
    useEffect(() => {
        if (isLoggedIn && !user) return;

        const userHomePath = getHomePathFromUser(user);

        if (location.pathname === '/member') {
            if (!isLoggedIn) {
                navigate('/login');
            } else if (user?.isPassenger) {
                setCurrentPage('memberCenter');
            } else {
                navigate(userHomePath, { replace: true });
            }
        } else if (location.pathname === '/login') {
            if (isLoggedIn) {
                navigate(userHomePath, { replace: true });
            } else {
                setCurrentPage('login');
            }
        }
    }, [location.pathname, isLoggedIn, user, navigate]);

    // 處理登入
    const handleLogin = async (phone, password) => {
        setIsLoggingIn(true);
        setErrorMessage('');
        const res = await login(phone, password);
        setIsLoggingIn(false);
        if (!res.success) setErrorMessage(res.message);
    };

    // 處理登出
    const handleLogout = () => {
        logout();
        navigate('/');
    };

    // 渲染主內容區塊
    const renderContent = () => {
        switch (activeSidebarTab) {
            case 'memberData':
                return <MemberProfile user={user} updateUser={updateUser} />;
            case 'passengerData':
                return (
                    <PassengerManager 
                        passengers={member.allPassengers}
                        companions={member.allCompanions}
                        onSavePassenger={member.savePassenger}
                        onSaveCompanion={member.saveCompanion}
                        onDeleteCompanion={member.deleteCompanion}
                        contactInfo={user}
                    />
                );
            case 'routes':
                return (
                    <RouteManager
                        routes={member.frequentRoutes}
                        passengers={member.allPassengers}
                        onSaveRoute={member.saveFrequentRoute}
                        onDeleteRoute={member.deleteFrequentRoute}
                    />
                );
            case 'locations':
                return (
                    <LocationManager 
                        locations={member.frequentLocations}
                        passengers={member.allPassengers}
                        onSaveLocation={member.saveLocation}
                        onDeleteLocation={member.deleteLocation}
                    />
                );
            case 'orders':
                return (
                    <OrderHistoryTab 
                        orders={member.historyOrders}
                        frequentLocations={member.frequentLocations}
                        onCancelOrder={member.cancelOrder}
                        onRefresh={member.refresh}
                    />
                );
            default:
                return <MemberProfile user={user} updateUser={updateUser} />;
        }
    };

    // 判斷是否為登入模式
    if (currentPage === 'login') {
        return (
            <LoginView 
                onLogin={handleLogin}
                onNavigate={navigate}
                isLoading={isLoggingIn}
                errorMessage={errorMessage}
                showJoinButton={loginEntry !== 'driver'}
            />
        );
    }

    return (
        <div className="min-h-screen bg-slate-50 font-sans">
            <Navbar />
            
            <main className="max-w-7xl mx-auto px-4 py-10">
                <div className="flex flex-col lg:flex-row gap-8">
                    {/* 左側選單 */}
                    <MemberSidebar 
                        activeTab={activeSidebarTab} 
                        onTabChange={setActiveSidebarTab}
                        onLogout={handleLogout}
                    />

                    {/* 右側內容區塊 */}
                    <div className="flex-1 min-w-0">
                        {member.loading ? (
                            <div className="flex flex-col items-center justify-center py-32 space-y-4">
                                <div className="w-12 h-12 border-4 border-blue-100 border-t-blue-600 rounded-full animate-spin"></div>
                                <p className="text-sm font-black text-slate-400">正在準備您的專屬資料...</p>
                            </div>
                        ) : (
                            renderContent()
                        )}
                    </div>
                </div>
            </main>

            {/* 頁尾微裝飾 */}
        </div>
    );
};

export default Member;
