import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, Home, Car, Tent, User, LogIn, LogOut } from 'lucide-react';
import InclusiveIcon from '../icons/InclusiveIcon';
import { useAuth } from '../../../context/AuthContext';

const Header = ({ activeNav, setActiveNav }) => {
    const navigate = useNavigate();
    const { user, isLoggedIn, logout } = useAuth();
    const [showUserMenu, setShowUserMenu] = useState(false);

    const handleLogout = async () => {
        await logout();
        setShowUserMenu(false);
        navigate('/login');
    };

    return (
        <>
            <header className="px-5 py-3 flex justify-between items-center bg-white/95 backdrop-blur-sm sticky top-0 z-50 border-b border-gray-100 h-[60px]">
                {/* Logo & 網站名稱 */}
                <div className="flex items-center gap-2">
                    <div className="bg-blue-600 text-white p-1.5 rounded-lg shadow-sm">
                        <MapPin size={20} fill="currentColor" />
                    </div>
                    <h1 className="text-lg font-bold tracking-tight text-blue-900 truncate">無障礙行動服務共創平台</h1>
                </div>

                {/* Desktop Navigation */}
                <div className="hidden md:flex items-center gap-4 absolute left-1/2 transform -translate-x-1/2">
                    <button onClick={() => navigate('/')} className={`flex items-center gap-2 px-3 py-1.5 rounded-lg transition-colors ${activeNav === 'home' ? 'text-blue-600 bg-blue-50 font-bold' : 'text-gray-500 hover:text-gray-900'}`}>
                        <Home size={18} /><span>首頁</span>
                    </button>
                    <button onClick={() => navigate('/booking')} className={`flex items-center gap-2 px-3 py-1.5 rounded-lg transition-colors ${activeNav === 'ride' ? 'text-blue-600 bg-blue-50 font-bold' : 'text-gray-500 hover:text-gray-900'}`}>
                        <Car size={18} /><span>安心搭車行</span>
                    </button>
                    <button onClick={() => setActiveNav('service')} className={`flex items-center gap-2 px-3 py-1.5 rounded-lg transition-colors ${activeNav === 'service' ? 'text-blue-600 bg-blue-50 font-bold' : 'text-gray-500 hover:text-gray-900'}`}>
                        <Tent size={18} /><span>活動服務站</span>
                    </button>
                    <button onClick={() => setActiveNav('accessibility')} className={`flex items-center gap-2 px-3 py-1.5 rounded-lg transition-colors ${activeNav === 'accessibility' ? 'text-blue-600 bg-blue-50 font-bold' : 'text-gray-500 hover:text-gray-900'}`}>
                        <InclusiveIcon size={18} /><span>無障礙體驗</span>
                    </button>
                </div>

                {/* User Profile / Login Button */}
                <div className="flex items-center gap-4">
                    {isLoggedIn ? (
                        <div className="relative">
                            <div
                                className="flex items-center gap-2 cursor-pointer"
                                onClick={() => setShowUserMenu(!showUserMenu)}
                            >
                                <span className="hidden md:block text-sm font-bold text-gray-700">
                                    {user?.name || '用戶'}
                                </span>
                                <div className={`w-8 h-8 rounded-full overflow-hidden border cursor-pointer transition-all ${showUserMenu ? 'border-blue-500 ring-2 ring-blue-100' : 'border-gray-100 bg-gray-200'}`}>
                                    <User size={32} className="text-gray-400 mt-1.5 ml-0.5" />
                                </div>
                            </div>

                            {/* User Dropdown Menu */}
                            {showUserMenu && (
                                <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-lg border border-gray-100 py-2 z-50">
                                    <div className="px-4 py-2 border-b border-gray-100">
                                        <p className="text-sm font-bold text-gray-900">{user?.name}</p>
                                        <p className="text-xs text-gray-500">{user?.email}</p>
                                    </div>
                                    <button
                                        onClick={() => { navigate('/member'); setShowUserMenu(false); }}
                                        className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2 transition-colors"
                                    >
                                        <User size={16} />
                                        <span>個人中心</span>
                                    </button>
                                    {user?.role === 'admin' && (
                                        <button
                                            onClick={() => { navigate('/admin'); setShowUserMenu(false); }}
                                            className="w-full px-4 py-2 text-left text-sm text-blue-600 hover:bg-blue-50 flex items-center gap-2 transition-colors"
                                        >
                                            <span>🔧</span>
                                            <span>後台管理</span>
                                        </button>
                                    )}
                                    <button
                                        onClick={handleLogout}
                                        className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2 transition-colors"
                                    >
                                        <LogOut size={16} />
                                        <span>登出</span>
                                    </button>
                                </div>
                            )}
                        </div>
                    ) : (
                        <button
                            onClick={() => navigate('/login')}
                            className="flex items-center gap-1 bg-blue-600 text-white px-3 py-1.5 rounded-full text-xs font-bold shadow-sm hover:bg-blue-700 transition-colors"
                        >
                            <LogIn size={14} />
                            <span>登入/註冊</span>
                        </button>
                    )}
                </div>
            </header>
        </>
    );
};

export default Header;
