import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import {
  MapPin,
  Home,
  Car,
  Tent,
  User,
  Calendar,
  ClipboardList,
  Activity,
  Users,
  FileText,
  Bell,
  LogIn,
  LogOut,
  UserPlus,
} from "lucide-react";
import InclusiveIcon from "./Home/icons/InclusiveIcon";
import { useAuth } from "../context/AuthContext";
import DriverProfileModal from "./DriverProfileModal";
import { useRidesWebSocket } from "../hooks/useRidesWebSocket";

// Helper to map labels to Icons
const getIconForLabel = (label) => {
  switch (label) {
    case "首頁":
      return <Home size={18} />;
    case "預約車輛":
      return <Car size={18} />;
    case "安心搭車行":
      return <Car size={18} />;
    case "叫車紀錄":
      return <FileText size={18} />;
    case "活動服務站":
      return <Tent size={18} />;
    case "無障礙體驗":
      return <InclusiveIcon size={18} />;
    case "行程表":
      return <Calendar size={18} />;
    case "我的狀態":
      return <Activity size={18} />;
    case "訂單":
      return <ClipboardList size={18} />;
    case "乘客管理":
      return <Users size={18} />;
    case "申請司機":
      return <UserPlus size={18} />;
    case "全域調度中心":
      return <Activity size={18} />;
    case "服務區域配置":
      return <MapPin size={18} />;
    case "車隊管理":
      return <Users size={18} />;
    case "申請審核":
      return <UserPlus size={18} />;
    case "訂單分配":
      return <ClipboardList size={18} />;
    case "小組行程":
      return <Users size={18} />;
    case "小組設定":
      return <Users size={18} />;
    default:
      return <Home size={18} />;
  }
};

// 根據角色 ID 取得角色名稱
const getRoleName = (roleId) => {
  switch (roleId) {
    case 1:
      return "乘客";
    case 2:
      return "司機";
    case 3:
      return "管理員";
    case 4:
      return "組長";
    default:
      return "用戶";
  }
};

const Navbar = ({ activeNav, setActiveNav }) => {
  const navigate = useNavigate();
  const location = useLocation();

  // 🔥 使用 AuthContext 取得用戶資訊
  const { user, isLoggedIn, logout } = useAuth();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);

  // --- Role & User Config ---
  // 根據登入用戶的 role_id 決定顯示內容，未登入時預設為乘客 (1)
  // 優先使用 role_id (數字)，如果沒有則根據 role (字串) 判斷
  const getRoleIdFromUser = () => {
    if (!isLoggedIn || !user) return 1;

    // 優先使用 role_id (數字)
    if (user.role_id) return user.role_id;

    // 如果沒有 role_id，根據 role 字串判斷
    switch (user.role) {
      case "driver":
        return user.is_team_leader ? 4 : 2;
      case "admin":
        return 3;
      case "member":
        return 1;
      default:
        return 1;
    }
  };

  const roleId = getRoleIdFromUser();

  // 根據角色動態決定 Driver ID (用於通知查詢)
  const currentDriverId =
    user?.driver_id || user?.driver_profile_id || user?.id || null;
  const currentUserId = user?.id || user?.user_id || null;

  // --- Navigation Config ---
  const navItems = {
    1: [
      { label: "首頁", path: "/" },
      { label: "安心搭車行", path: "/booking" },
    ],
    2: [
      { label: "行程表", path: "/driver/schedule" },
      { label: "訂單", path: "/driver/orders" },
      { label: "乘客管理", path: "/driver/passengers" },
    ],
    3: [
      { label: "全域調度中心", path: "/manager/dispatch" },
      { label: "服務區域配置", path: "/manager/service-area" },
      { label: "車隊管理", path: "/manager/fleet" },
      { label: "申請審核", path: "/manager/driver-requests" },
      { label: "小組設定", path: "/manager/teams" },
    ],
    4: [
      { label: "行程表", path: "/driver/schedule" },
      { label: "訂單", path: "/driver/orders" },
      { label: "乘客管理", path: "/leader/passengers" },
      { label: "申請司機", path: "/leader/driver-request" },
      { label: "訂單分配", path: "/leader/dispatch" },
      { label: "小組行程", path: "/leader/team-schedule" },
    ],
  };

  const items = navItems[roleId] || navItems[1];
  const isActive = (path) => {
    if (path === "/" && location.pathname !== "/") return false;
    return location.pathname.startsWith(path);
  };

  // --- Notification Logic ---
  const [notifications, setNotifications] = useState([]);
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);
  const notifRef = useRef(null);
  const userMenuRef = useRef(null);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const fetchNotifications = async () => {
    // Only fetch if logged in and has Driver/Leader/Manager role
    if (!isLoggedIn || ![2, 3, 4].includes(roleId) || !currentUserId) return;

    try {
      console.log(`[Navbar] Fetching notifs for userId=${currentUserId}`);
      const res = await axios.get(
        `http://127.0.0.1:8000/api/notifications/?user_id=${currentUserId}`,
      );
      console.log(`[Navbar] Got ${res.data.length} notifications`);
      setNotifications(res.data);
    } catch (err) {
      console.error("無法載入通知", err);
    }
  };

  useEffect(() => {
    // Fetch immediately when switching to Driver/Leader roles
    if (isLoggedIn && [2, 3, 4].includes(roleId)) {
      fetchNotifications();
      const interval = setInterval(fetchNotifications, 30000);
      return () => clearInterval(interval);
    } else {
      setNotifications([]);
    }
  }, [roleId, isLoggedIn, currentUserId]);

  useRidesWebSocket(() => {
    if (isLoggedIn && [2, 3, 4].includes(roleId) && currentUserId) {
      fetchNotifications();
    }
  });

  useEffect(() => {
    function handleClickOutside(event) {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setShowNotifDropdown(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setShowUserMenu(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleNotificationClick = async (notif) => {
    try {
      if (!notif.is_read) {
        await axios.patch("http://127.0.0.1:8000/api/notifications/", {
          id: notif.notification_id,
        });
        setNotifications((prev) =>
          prev.map((n) =>
            n.notification_id === notif.notification_id
              ? { ...n, is_read: true }
              : n,
          ),
        );
      }
      setShowNotifDropdown(false);
      if (roleId === 4) {
        navigate("/leader/dispatch");
      } else {
        navigate("/driver/schedule");
      }
    } catch (err) {
      console.error("標示已讀失敗", err);
    }
  };

  // Helper to determine Home Path based on Role
  const getHomePath = (role) => {
    switch (role) {
      case 2:
        return "/driver/schedule"; // Driver Home
      case 3:
        return "/manager/dispatch"; // Manager Home (全域調度中心)
      case 4:
        return "/leader/dispatch"; // Leader Home
      default:
        return "/"; // Passenger Home
    }
  };

  const handleHomeClick = () => {
    navigate(getHomePath(roleId));
  };

  const handleLogout = async () => {
    await logout();
    setShowUserMenu(false);
    navigate("/login");
  };

  // Redirect Driver to Schedule if they land on root '/'
  useEffect(() => {
    if (isLoggedIn && roleId === 2 && location.pathname === "/") {
      navigate("/driver/schedule", { replace: true });
    }
  }, [roleId, location.pathname, navigate, isLoggedIn]);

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
          <h1 className="text-lg font-bold tracking-tight text-blue-900 truncate">
            無障礙行動服務共創平台
          </h1>
        </div>

        {/* Desktop Navigation (Dynamic based on Role) */}
        <div className="hidden md:flex items-center gap-4 absolute left-1/2 transform -translate-x-1/2">
          {items.map((item) => (
            <button
              key={item.label}
              onClick={() => navigate(item.path)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg transition-colors ${
                isActive(item.path)
                  ? "text-blue-600 bg-blue-50 font-bold"
                  : "text-gray-500 hover:text-gray-900 hover:bg-gray-50"
              }`}
            >
              {getIconForLabel(item.label)}
              <span>{item.label}</span>
            </button>
          ))}
        </div>

        {/* Right Side: Notifications & Profile */}
        <div className="flex items-center gap-4">
          {/* Notification Bell (Only for Driver/Leader/Manager when logged in) */}
          {isLoggedIn && [2, 3, 4].includes(roleId) && (
            <div className="relative" ref={notifRef}>
              <button
                onClick={() => setShowNotifDropdown(!showNotifDropdown)}
                className="relative p-2 rounded-full text-slate-500 hover:bg-slate-100 transition-colors focus:outline-none"
              >
                <Bell size={20} />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white ring-2 ring-white">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>

              {/* Dropdown */}
              {showNotifDropdown && (
                <div className="absolute right-0 mt-2 w-80 origin-top-right rounded-xl border border-slate-100 bg-white shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none overflow-hidden z-20">
                  <div className="bg-slate-50 px-4 py-3 border-b border-slate-100 flex justify-between items-center">
                    <h3 className="text-sm font-semibold text-slate-900">
                      通知中心
                    </h3>
                    <span className="text-xs text-slate-500">
                      {unreadCount} 則未讀
                    </span>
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
                            key={notif.notification_id}
                            onClick={() => handleNotificationClick(notif)}
                            className={`cursor-pointer px-4 py-3 hover:bg-slate-50 transition-colors ${
                              !notif.is_read ? "bg-blue-50/50" : ""
                            }`}
                          >
                            <div className="flex items-start gap-3">
                              <div
                                className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${!notif.is_read ? "bg-blue-500" : "bg-slate-300"}`}
                              />
                              <div>
                                <p
                                  className={`text-sm ${!notif.is_read ? "font-semibold text-slate-900" : "text-slate-600"}`}
                                >
                                  {notif.title}
                                </p>
                                <p className="mt-0.5 text-xs text-slate-500 line-clamp-2">
                                  {notif.message}
                                </p>
                                <p className="mt-1 text-[10px] text-slate-400">
                                  {new Date(notif.created_at).toLocaleString(
                                    "zh-TW",
                                    { hour12: false },
                                  )}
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

          {/* User Profile / Login Button */}
          {isLoggedIn ? (
            <div className="relative" ref={userMenuRef}>
              <div
                className="flex items-center gap-3 pl-2 border-l border-gray-200 cursor-pointer"
                onClick={() => setShowUserMenu(!showUserMenu)}
              >
                <span className="hidden md:block text-sm font-bold text-gray-700">
                  {user?.name || "用戶"}
                  <span className="text-xs font-normal text-gray-500 ml-1">
                    ({getRoleName(roleId)})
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
                    <p className="text-sm font-bold text-gray-900">
                      {user?.name}
                    </p>
                    <p className="text-xs text-gray-500">{user?.email}</p>
                    <p className="text-xs text-blue-600 font-medium mt-1">
                      {getRoleName(roleId)}
                    </p>
                  </div>
                  {[2, 4].includes(roleId) && (
                    <button
                      onClick={() => {
                        setShowUserMenu(false);
                        setShowProfileModal(true);
                      }}
                      className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2 transition-colors"
                    >
                      <User size={16} />
                      <span>個人資料</span>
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
              onClick={() => navigate("/login")}
              className="flex items-center gap-1 bg-blue-600 text-white px-3 py-1.5 rounded-full text-xs font-bold shadow-sm hover:bg-blue-700 transition-colors"
            >
              <LogIn size={14} />
              <span>登入/註冊</span>
            </button>
          )}
        </div>
      </header>

      <DriverProfileModal
        isOpen={showProfileModal}
        onClose={() => setShowProfileModal(false)}
        driverId={currentDriverId}
      />
    </>
  );
};

export default Navbar;
