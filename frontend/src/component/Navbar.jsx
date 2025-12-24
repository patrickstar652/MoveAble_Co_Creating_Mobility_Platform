import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import {
  MapPin, Home, Car, Tent, User, Calendar,
  ClipboardList, Activity, Users, FileText, Bell
} from 'lucide-react';
import InclusiveIcon from './Home/icons/InclusiveIcon';

// Helper to map labels to Icons
const getIconForLabel = (label) => {
  switch (label) {
    case '首頁': return <Home size={18} />;
    case '預約車輛': return <Car size={18} />;
    case '安心搭車行': return <Car size={18} />;
    case '叫車紀錄': return <FileText size={18} />;
    case '活動服務站': return <Tent size={18} />;
    case '無障礙體驗': return <InclusiveIcon size={18} />;
    case '行程表': return <Calendar size={18} />;
    case '我的狀態': return <Activity size={18} />;
    case '訂單': return <ClipboardList size={18} />;
    case '司機管理': return <Users size={18} />;
    case '排班表': return <Calendar size={18} />;
    case '訂單管理': return <ClipboardList size={18} />;
    case '訂單分配': return <ClipboardList size={18} />;
    case '小組行程': return <Users size={18} />;
    case '車隊編組': return <Users size={18} />;
    case '服務區域': return <MapPin size={18} />;
    default: return <Home size={18} />;
  }
};

const Navbar = ({ activeNav, setActiveNav }) => {
  const navigate = useNavigate();
  const location = useLocation();

  // --- Role & User Config ---
  // 1: 乘客, 2: 司機, 3: 管理者 4:組長
  // 🔥 [開發模式] 改為 State 以便點擊按鈕切換
  const [roleId, setRoleId] = useState(() => {
    // 初始化時從 localStorage 讀取
    const saved = localStorage.getItem('currentRoleId');
    return saved ? parseInt(saved) : 2;
  });

  // 🔥 當 roleId 改變時，同步到 localStorage
  useEffect(() => {
    localStorage.setItem('currentRoleId', roleId.toString());
  }, [roleId]);

  // 🔥 根據角色動態決定 Driver ID: 司機=4, 組長=5
  const currentDriverId = roleId === 4 ? 5 : 4;

  // --- Navigation Config ---
  const navItems = {
    1: [
      { label: '首頁', path: '/' },
      { label: '安心搭車行', path: '/booking' },
      { label: '活動服務站', path: '/events' },
      { label: '無障礙體驗', path: '/inclusive' },
    ],
    2: [
      { label: '首頁', path: '/' },
      { label: '行程表', path: '/driver/schedule' },
      { label: '我的狀態', path: '/driver/status' },
      { label: '訂單', path: '/driver/orders' },
    ],
    3: [
      { label: '司機管理', path: '/manager/drivers' },
      { label: '排班表', path: '/manager/schedule' },
      { label: '訂單管理', path: '/manager/orders' },
      { label: '車隊編組', path: '/manager/team-arrangement' },
      { label: '服務區域', path: '/manager/service-area' },
    ],
    4: [
      { label: '行程表', path: '/driver/schedule' },
      { label: '我的狀態', path: '/driver/status' },
      { label: '訂單', path: '/driver/orders' },
      { label: '訂單分配', path: '/leader/dispatch' },
      { label: '小組行程', path: '/leader/team-schedule' },
    ],
  };

  const items = navItems[roleId] || navItems[1];
  const isActive = (path) => {
    if (path === '/' && location.pathname !== '/') return false;
    return location.pathname.startsWith(path);
  };

  // --- Notification Logic ---
  const [notifications, setNotifications] = useState([]);
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);
  const notifRef = useRef(null);

  const unreadCount = notifications.filter(n => !n.is_read).length;

  /* Debug/Fix Logic */
  const fetchNotifications = async () => {
    // Only fetch if Driver (2) or Leader (3/4)
    if (![2, 3, 4].includes(roleId)) return;

    try {
      console.log(`[Navbar] Fetching notifs for driverId=${currentDriverId}`);
      const res = await axios.get(`http://127.0.0.1:8000/api/notifications/?driver_id=${currentDriverId}`);
      console.log(`[Navbar] Got ${res.data.length} notifications`);
      setNotifications(res.data);
    } catch (err) {
      console.error("無法載入通知", err);
    }
  };

  useEffect(() => {
    // Fetch immediately when switching to Driver/Leader roles
    if ([2, 3, 4].includes(roleId)) {
      fetchNotifications();
      const interval = setInterval(fetchNotifications, 30000);
      return () => clearInterval(interval);
    } else {
      setNotifications([]);
    }
  }, [roleId]);

  // ... (handleClickOutside, handleNotificationClick... no changes needed)

  // ... (Render...)

  {/* 🔥 Debug Role Switcher */ }
  <div className="fixed bottom-4 right-4 z-[9999] bg-black/80 text-white p-3 rounded-2xl shadow-2xl backdrop-blur-md border border-white/10 flex flex-col gap-2">
    <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider text-center">Dev Mode: Role</div>
    <div className="flex gap-2 flex-wrap justify-center max-w-[200px]">
      <button
        onClick={() => setRoleId(1)}
        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${roleId === 1 ? 'bg-blue-500 text-white shadow-lg' : 'bg-white/10 text-gray-400 hover:bg-white/20'}`}
      >
        乘客
      </button>
      <button
        onClick={() => setRoleId(2)}
        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${roleId === 2 ? 'bg-green-500 text-white shadow-lg' : 'bg-white/10 text-gray-400 hover:bg-white/20'}`}
      >
        司機
      </button>
      <button
        onClick={() => setRoleId(4)}
        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${roleId === 4 ? 'bg-purple-500 text-white shadow-lg' : 'bg-white/10 text-gray-400 hover:bg-white/20'}`}
      >
        組長
      </button>
      <button
        onClick={() => setRoleId(3)}
        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${roleId === 3 ? 'bg-orange-500 text-white shadow-lg' : 'bg-white/10 text-gray-400 hover:bg-white/20'}`}
      >
        管理員
      </button>
    </div>
  </div>

  useEffect(() => {
    function handleClickOutside(event) {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setShowNotifDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [notifRef]);

  const handleNotificationClick = async (notif) => {
    try {
      if (!notif.is_read) {
        await axios.patch('http://127.0.0.1:8000/api/notifications/', { id: notif.id });
        setNotifications(prev => prev.map(n => n.id === notif.id ? { ...n, is_read: true } : n));
      }
      setShowNotifDropdown(false);
      navigate('/driver/schedule');
    } catch (err) {
      console.error("標示已讀失敗", err);
    }
  };

  // Helper to determine Home Path based on Role
  const getHomePath = (role) => {
    switch (role) {
      case 2: return '/driver/schedule'; // Driver Home
      case 3: return '/manager/drivers'; // Manager Home
      case 4: return '/leader/dispatch'; // Leader Home
      default: return '/';               // Passenger Home
    }
  };

  const handleHomeClick = () => {
    navigate(getHomePath(roleId));
  };

  // Redirect Driver to Schedule if they land on root '/'
  useEffect(() => {
    if (roleId === 2 && location.pathname === '/') {
      navigate('/driver/schedule', { replace: true });
    }
  }, [roleId, location.pathname, navigate]);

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

        {/* Desktop Navigation (Dynamic based on Role) */}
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

        {/* Right Side: Notifications & Profile */}
        <div className="flex items-center gap-4">

          {/* Notification Bell (Only for Driver/Leader/Manager) */}
          {[2, 3, 4].includes(roleId) && (
            <div className="relative" ref={notifRef}>
              <button
                onClick={() => setShowNotifDropdown(!showNotifDropdown)}
                className="relative p-2 rounded-full text-slate-500 hover:bg-slate-100 transition-colors focus:outline-none"
              >
                <Bell size={20} />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white ring-2 ring-white">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {/* Dropdown */}
              {showNotifDropdown && (
                <div className="absolute right-0 mt-2 w-80 origin-top-right rounded-xl border border-slate-100 bg-white shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none overflow-hidden z-20">
                  <div className="bg-slate-50 px-4 py-3 border-b border-slate-100 flex justify-between items-center">
                    <h3 className="text-sm font-semibold text-slate-900">通知中心</h3>
                    <span className="text-xs text-slate-500">{unreadCount} 則未讀</span>
                  </div>

                  <div className="max-h-80 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="p-8 text-center text-sm text-slate-500">
                        目前沒有新通知 🎉
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-50">
                        {notifications.map((notif) => (
                          <div
                            key={notif.id}
                            onClick={() => handleNotificationClick(notif)}
                            className={`cursor-pointer px-4 py-3 hover:bg-slate-50 transition-colors ${!notif.is_read ? 'bg-blue-50/50' : ''
                              }`}
                          >
                            <div className="flex items-start gap-3">
                              <div className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${!notif.is_read ? 'bg-blue-500' : 'bg-slate-300'}`} />
                              <div>
                                <p className={`text-sm ${!notif.is_read ? 'font-semibold text-slate-900' : 'text-slate-600'}`}>
                                  {notif.title}
                                </p>
                                <p className="mt-0.5 text-xs text-slate-500 line-clamp-2">
                                  {notif.message}
                                </p>
                                <p className="mt-1 text-[10px] text-slate-400">
                                  {new Date(notif.created_at).toLocaleString('zh-TW', { hour12: false })}
                                </p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* User Profile */}
          <div className="flex items-center gap-3 pl-2 border-l border-gray-200">
            <span className="hidden md:block text-sm font-bold text-gray-700 cursor-pointer">
              {roleId === 1 ? "王小明" :
                roleId === 2 ? "王大明 (司機)" :
                  roleId === 4 ? "李隊長 (組長)" :
                    "陳管理 (管理員)"}
            </span>
            <div className="w-8 h-8 rounded-full overflow-hidden border border-gray-100 bg-gray-200 cursor-pointer flex items-center justify-center">
              <User size={20} className="text-gray-500" />
            </div>
          </div>
        </div>
      </header>

      {/* 🔥 Debug Role Switcher */}
      <div className="fixed bottom-4 right-4 z-[9999] bg-black/80 text-white p-3 rounded-2xl shadow-2xl backdrop-blur-md border border-white/10 flex flex-col gap-2 hidden">
        <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider text-center">Dev Mode: Role</div>
        <div className="flex gap-2 flex-wrap justify-center max-w-[200px]">
          <button
            onClick={() => setRoleId(1)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${roleId === 1 ? 'bg-blue-500 text-white shadow-lg' : 'bg-white/10 text-gray-400 hover:bg-white/20'}`}
          >
            乘客
          </button>
          <button
            onClick={() => setRoleId(2)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${roleId === 2 ? 'bg-green-500 text-white shadow-lg' : 'bg-white/10 text-gray-400 hover:bg-white/20'}`}
          >
            司機
          </button>
          <button
            onClick={() => setRoleId(4)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${roleId === 4 ? 'bg-purple-500 text-white shadow-lg' : 'bg-white/10 text-gray-400 hover:bg-white/20'}`}
          >
            組長
          </button>
          <button
            onClick={() => setRoleId(3)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${roleId === 3 ? 'bg-orange-500 text-white shadow-lg' : 'bg-white/10 text-gray-400 hover:bg-white/20'}`}
          >
            管理員
          </button>
        </div>
      </div>
    </>
  );
};

export default Navbar;