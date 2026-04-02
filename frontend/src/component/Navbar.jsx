import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import {
  MapPin, Home, Car, Tent, User, Calendar,
  ClipboardList, Activity, Users, FileText, Bell, LogIn, LogOut, UserPlus,
  ShoppingBag
} from 'lucide-react';
import InclusiveIcon from './Home/icons/InclusiveIcon';
import { useAuth } from '../context/AuthContext';

// Helper to map labels to Icons
const getIconForLabel = (label) => {
  switch (label) {
    case '首頁': return <Home size={18} />;
    case '預約搭車': return <Car size={18} />;
    case '安心搭車行': return <Car size={18} />;
    case '行程管理': return <Calendar size={18} />;
    case '叫車紀錄': return <FileText size={18} />;
    case '加值服務': return <ShoppingBag size={18} />;
    case '活動服務站': return <Tent size={18} />;
    case '無障礙體驗': return <InclusiveIcon size={18} />;
    case '行程表': return <Calendar size={18} />;
    case '我的狀態': return <Activity size={18} />;
    case '訂單': return <ClipboardList size={18} />;
    case '乘客管理': return <Users size={18} />;
    case '申請司機': return <UserPlus size={18} />;
    case '全域調度中心': return <Activity size={18} />;
    case '服務區域配置': return <MapPin size={18} />;
    case '車隊管理': return <Users size={18} />;
    case '申請審核': return <UserPlus size={18} />;
    case '訂單分配': return <ClipboardList size={18} />;
    case '小組行程': return <Users size={18} />;
    default: return <Home size={18} />;
  }
};

// 根據角色 ID 取得角色名稱
const getRoleName = (roleId) => {
  if (roleId === 3 || roleId === 'admin') return '管理者';
  if (roleId === 2 || roleId === 4 || roleId === 'driver') return '司機';
  return '會員';
};

const Navbar = ({ activeNav, setActiveNav }) => {
  const navigate = useNavigate();
  const location = useLocation();

  const { user, isLoggedIn, logout } = useAuth();
  const [showUserMenu, setShowUserMenu] = useState(false);

  // 取得真實角色 ID，預設為 1 (會員)
  const roleId = user?.role_id || 1;

  // --- Navigation Config ---
  const navItems = [
    { label: '首頁', path: '/booking' },
    { label: '預約搭車', path: '/booking/form' },
    { label: '行程管理', path: '/history' },
    { label: '加值服務', path: '/value-added' },
  ];

  const items = navItems;
  const isActive = (path) => {
    const currentPath = location.pathname;
    const currentSearch = location.search;
    const fullCurrentPath = currentPath + currentSearch;

    if (path.includes('?')) {
      return fullCurrentPath.includes(path);
    }

    if (path === '/booking') {
      return currentPath === '/booking' && !currentSearch;
    }

    if (path === '/' && currentPath !== '/') return false;
    return currentPath.startsWith(path);
  };

  const userMenuRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setShowUserMenu(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleHomeClick = () => {
    navigate('/booking');
  };

  const handleLogout = async () => {
    await logout();
    setShowUserMenu(false);
    navigate('/login');
  };

  return (
    <>
      <header className="px-5 py-3 flex justify-between items-center bg-white/95 backdrop-blur-sm sticky top-0 z-50 border-b border-gray-100 h-[60px]">
        {/* Logo */}
        <div
          className="flex items-center gap-2 cursor-pointer"
          onClick={handleHomeClick}
        >
          <div className="bg-blue-600 text-white p-1.5 rounded-lg shadow-sm">
            <MapPin size={20} fill="currentColor" />
          </div>
          <h1 className="text-lg font-bold tracking-tight text-blue-900 truncate">無障礙行動服務共創平台</h1>
        </div>

        {/* Desktop Navigation */}
        <div className="hidden md:flex items-center gap-4 absolute left-1/2 transform -translate-x-1/2">
          {items.map((item) => (
            <button
              key={item.label}
              onClick={() => navigate(item.path)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg transition-colors ${isActive(item.path)
                ? 'text-blue-600 bg-blue-50 font-bold'
                : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'
                }`}
            >
              {getIconForLabel(item.label)}
              <span>{item.label}</span>
            </button>
          ))}
        </div>

        {/* Right Side: Profile */}
        <div className="flex items-center gap-4">
          {/* User Profile / Login Button */}
          {isLoggedIn ? (
            <div className="relative" ref={userMenuRef}>
              <div
                className="flex items-center gap-3 pl-2 border-l border-gray-200 cursor-pointer"
                onClick={() => setShowUserMenu(!showUserMenu)}
              >
                <span className="hidden md:block text-sm font-bold text-gray-700">
                  {user?.user_name || user?.passenger_name || '用戶'}
                  <span className="text-xs font-normal text-gray-500 ml-1">
                    (會員)
                  </span>
                </span>
                <div className="w-8 h-8 rounded-full overflow-hidden border border-gray-100 bg-gray-200 flex items-center justify-center">
                  <User size={20} className="text-gray-500" />
                </div>
              </div>

              {/* User Dropdown Menu */}
              {showUserMenu && (
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-lg border border-gray-100 py-2 z-50">
                  <div className="px-4 py-2 border-b border-gray-100">
                    <p className="text-sm font-bold text-gray-900">{user?.user_name || user?.passenger_name || '用戶'}</p>
                    <p className="text-xs text-gray-500">{user?.email}</p>
                    <p className="text-xs text-blue-600 font-medium mt-1">會員</p>
                  </div>
                  <button
                    onClick={() => { navigate('/member'); setShowUserMenu(false); }}
                    className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2 transition-colors"
                  >
                    <User size={16} />
                    <span>個人資料</span>
                  </button>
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

export default Navbar;