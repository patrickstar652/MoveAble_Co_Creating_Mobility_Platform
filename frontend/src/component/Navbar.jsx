import React, { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import {
  Activity,
  Bell,
  Calendar,
  Car,
  ClipboardList,
  FileText,
  Home,
  LogIn,
  LogOut,
  MapPin,
  ShoppingBag,
  User,
  UserPlus,
  Users,
} from "lucide-react";
import InclusiveIcon from "./Home/icons/InclusiveIcon";
import { useAuth } from "../context/AuthContext";
import DriverProfileModal from "./DriverProfileModal";
import { useRidesRealtime } from "../hooks/useRidesRealtime";
import { useResponsiveView } from "../hooks/useResponsiveView";
import {
  DRIVER_ROLE_ID,
  getRoleIdFromUser,
  LEADER_ROLE_ID,
  MANAGER_ROLE_ID,
  PASSENGER_ROLE_ID,
} from "../utils/auth";

const getRoleName = (roleId) => {
  switch (roleId) {
    case PASSENGER_ROLE_ID:
      return "會員";
    case DRIVER_ROLE_ID:
      return "司機";
    case MANAGER_ROLE_ID:
      return "管理員";
    case LEADER_ROLE_ID:
      return "隊長";
    default:
      return "使用者";
  }
};

const getDisplayName = (user) =>
  user?.name ||
  user?.user_name ||
  user?.passenger_name ||
  user?.driver_name ||
  user?.phone_number ||
  "使用者";

const getContactText = (user) =>
  user?.phone_number || user?.email || user?.id_number || "";

const passengerNavItems = [
  { label: "首頁", path: "/booking", icon: Home },
  { label: "預約搭車", path: "/booking/form", icon: Car },
  { label: "行程紀錄", path: "/history", icon: FileText },
  { label: "加值服務", path: "/value-added", icon: ShoppingBag },
];

const navItemsByRole = {
  [PASSENGER_ROLE_ID]: passengerNavItems,
  [DRIVER_ROLE_ID]: [
    { label: "接單管理", path: "/driver/dispatch", icon: ClipboardList },
    { label: "行程管理", path: "/driver/schedule", icon: Calendar },
    { label: "司機小組", path: "/driver/team-schedule", icon: Users },
  ],
  [MANAGER_ROLE_ID]: [],
  [LEADER_ROLE_ID]: [
    { label: "接單管理", path: "/leader/dispatch", icon: ClipboardList },
    { label: "行程管理", path: "/driver/schedule", icon: Calendar },
    { label: "司機小組", path: "/leader/team-schedule", icon: Users },
  ],
};

const isPassengerFlowPath = (pathname) =>
  pathname.startsWith("/booking/form") ||
  pathname.startsWith("/booking/pending") ||
  pathname.startsWith("/booking/success");

const isItemActive = (pathname, path) => {
  if (path === "/booking") {
    return pathname === "/booking";
  }

  if (path === "/booking/form") {
    return isPassengerFlowPath(pathname);
  }

  if (path === "/") {
    return pathname === "/";
  }

  return pathname.startsWith(path);
};

const getHomePath = (roleId, isLoggedIn) => {
  if (!isLoggedIn) return "/";

  switch (roleId) {
    case DRIVER_ROLE_ID:
      return "/driver/schedule";
    case MANAGER_ROLE_ID:
      return "/manager/dispatch";
    case LEADER_ROLE_ID:
      return "/driver/schedule";
    default:
      return "/booking";
  }
};

const getNotificationTargetPath = (roleId, type) => {
  // 如果是乘客身分，導向行程紀錄頁
  if (roleId === PASSENGER_ROLE_ID) {
    return "/history";
  }

  // 司機、隊長、管理員的跳轉邏輯
  const isExecutionType = ["dr_assigned", "driver_assigned", "ride_modified"].includes(type);
  const isDispatchType = ["dr_return_req", "team_assist", "new_match"].includes(type);

  if (isExecutionType) {
    return "/driver/schedule";
  }

  if (isDispatchType) {
    return roleId === LEADER_ROLE_ID ? "/leader/dispatch" : "/driver/dispatch";
  }

  // 預設根據角色
  switch (roleId) {
    case MANAGER_ROLE_ID:
      return "/manager/dispatch";
    case LEADER_ROLE_ID:
      return "/leader/dispatch";
    default:
      return "/driver/schedule";
  }
};

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isLoggedIn, logout } = useAuth();
  const { isMobile } = useResponsiveView();

  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);

  const notifRef = useRef(null);
  const userMenuRef = useRef(null);

  const roleId = getRoleIdFromUser(isLoggedIn ? user : null);
  const currentDriverId =
    user?.driver_id || user?.driver_profile_id || user?.id || null;
  const currentUserId = user?.id || user?.user_id || null;
  const navItems = useMemo(
    () => navItemsByRole[roleId] || passengerNavItems,
    [roleId],
  );
  const unreadCount = notifications.filter((item) => !item.is_read).length;

  const fetchNotifications = async () => {
    if (
      !isLoggedIn ||
      ![DRIVER_ROLE_ID, MANAGER_ROLE_ID, LEADER_ROLE_ID, PASSENGER_ROLE_ID].includes(roleId) ||
      !currentUserId
    ) {
      return;
    }

    try {
      const response = await axios.get(
        `http://127.0.0.1:8000/api/notifications/?user_id=${currentUserId}`,
      );
      setNotifications(response.data);
    } catch (error) {
      console.error("[Navbar] Failed to fetch notifications:", error);
    }
  };

  useEffect(() => {
    if (isLoggedIn && [DRIVER_ROLE_ID, MANAGER_ROLE_ID, LEADER_ROLE_ID, PASSENGER_ROLE_ID].includes(roleId)) {
      fetchNotifications();
      const intervalId = setInterval(fetchNotifications, 30000);
      return () => clearInterval(intervalId);
    }

    setNotifications([]);
    return undefined;
  }, [roleId, isLoggedIn, currentUserId]);

  useRidesRealtime(() => {
    if (isLoggedIn && [DRIVER_ROLE_ID, MANAGER_ROLE_ID, LEADER_ROLE_ID, PASSENGER_ROLE_ID].includes(roleId)) {
      fetchNotifications();
    }
  });

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setShowNotifDropdown(false);
      }

      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setShowUserMenu(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (
      isLoggedIn &&
      [DRIVER_ROLE_ID, MANAGER_ROLE_ID, LEADER_ROLE_ID].includes(roleId) &&
      location.pathname === "/"
    ) {
      navigate(getHomePath(roleId, isLoggedIn), { replace: true });
    }
  }, [isLoggedIn, roleId, location.pathname, navigate]);

  const handleNotificationClick = async (notification) => {
    try {
      if (!notification.is_read) {
        await axios.patch("http://127.0.0.1:8000/api/notifications/", {
          id: notification.notification_id,
        });

        setNotifications((prev) =>
          prev.map((item) =>
            item.notification_id === notification.notification_id
              ? { ...item, is_read: true }
              : item,
          ),
        );
      }

      setShowNotifDropdown(false);
      const targetPath = getNotificationTargetPath(roleId, notification.type);
      
      // 提取 metadata 中的 ride_id 或 order_id
      const meta = notification.metadata || {};
      const rideId = meta.ride_id || meta.order_id;
      
      console.log("[Navbar Debug] Notification clicked:", { 
        title: notification.title, 
        metadata: notification.metadata, 
        extractedRideId: rideId 
      });
      
      if (rideId) {
        navigate(`${targetPath}?ride_id=${rideId}`);
      } else {
        navigate(targetPath);
      }
    } catch (error) {
      console.error("[Navbar] Failed to handle notification click:", error);
    }
  };

  const handleHomeClick = () => {
    navigate(getHomePath(roleId, isLoggedIn));
  };

  const handleLogout = async () => {
    await logout();
    setShowUserMenu(false);
    navigate("/login");
  };

  const showNotificationBell =
    isLoggedIn && [DRIVER_ROLE_ID, MANAGER_ROLE_ID, LEADER_ROLE_ID, PASSENGER_ROLE_ID].includes(roleId);
  const showDriverProfileAction =
    isLoggedIn && [DRIVER_ROLE_ID, LEADER_ROLE_ID].includes(roleId);
  const showMemberCenterAction = isLoggedIn && roleId === PASSENGER_ROLE_ID;

  return (
    <>
      <header className="sticky top-0 z-50 flex h-[60px] items-center justify-between border-b border-gray-100 bg-white/95 px-5 py-3 backdrop-blur-sm">
        <div
          className="flex cursor-pointer items-center gap-2"
          onClick={handleHomeClick}
        >
          <div className="rounded-lg bg-blue-600 p-1.5 text-white shadow-sm">
            <MapPin size={20} fill="currentColor" />
          </div>
          <h1 className="truncate text-lg font-black tracking-tight text-blue-900">
            {isMobile ? "無障礙行動服務共創平台" : "無障礙行動服務共創平台"}
          </h1>
        </div>

        <div className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-4 md:flex">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isItemActive(location.pathname, item.path);

            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={`flex items-center gap-2 rounded-lg px-3 py-1.5 transition-colors ${active
                  ? "bg-blue-50 font-bold text-blue-600"
                  : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"
                  }`}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-4">
          {showNotificationBell && (
            <div className="relative" ref={notifRef}>
              <button
                onClick={() => setShowNotifDropdown((prev) => !prev)}
                className="relative rounded-full p-2 text-slate-500 transition-colors hover:bg-slate-100 focus:outline-none"
              >
                <Bell size={20} />
                {unreadCount > 0 && (
                  <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white ring-2 ring-white">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>

              {showNotifDropdown && (
                <div className="absolute right-0 z-20 mt-2 w-80 origin-top-right overflow-hidden rounded-xl border border-slate-100 bg-white shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none">
                  <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-3">
                    <h3 className="text-sm font-semibold text-slate-900">
                      通知列表
                    </h3>
                    <span className="text-xs text-slate-500">
                      {unreadCount} 則未讀
                    </span>
                  </div>

                  <div className="max-h-80 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="p-8 text-center text-sm text-slate-500">
                        目前沒有通知
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-50">
                        {notifications.map((notification) => (
                          <div
                            key={notification.notification_id}
                            onClick={() => handleNotificationClick(notification)}
                            className={`cursor-pointer px-4 py-3 transition-colors hover:bg-slate-50 ${!notification.is_read ? "bg-blue-50/50" : ""
                              }`}
                          >
                            <div className="flex items-start gap-3">
                              <div
                                className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${!notification.is_read
                                  ? "bg-blue-500"
                                  : "bg-slate-300"
                                  }`}
                              />
                              <div>
                                <p
                                  className={`text-sm ${!notification.is_read
                                    ? "font-semibold text-slate-900"
                                    : "text-slate-600"
                                    }`}
                                >
                                  {notification.title}
                                </p>
                                <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">
                                  {notification.message}
                                </p>
                                <p className="mt-1 text-[10px] text-slate-400">
                                  {new Date(notification.created_at).toLocaleString(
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

          {isLoggedIn ? (
            <div className="relative" ref={userMenuRef}>
              <div
                className="flex cursor-pointer items-center gap-3 border-l border-gray-200 pl-2"
                onClick={() => setShowUserMenu((prev) => !prev)}
              >
                <span className="hidden text-sm font-bold text-gray-700 md:block">
                  {getDisplayName(user)}
                  <span className="ml-1 text-xs font-normal text-gray-500">
                    ({getRoleName(roleId)})
                  </span>
                </span>
                <div className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full border border-gray-100 bg-gray-200">
                  <User size={20} className="text-gray-500" />
                </div>
              </div>

              {showUserMenu && (
                <div className="absolute right-0 z-50 mt-2 w-48 rounded-xl border border-gray-100 bg-white py-2 shadow-lg">
                  <div className="border-b border-gray-100 px-4 py-2">
                    <p className="text-sm font-bold text-gray-900">
                      {getDisplayName(user)}
                    </p>
                    {getContactText(user) && (
                      <p className="text-xs text-gray-500">
                        {getContactText(user)}
                      </p>
                    )}
                    <p className="mt-1 text-xs font-medium text-blue-600">
                      {getRoleName(roleId)}
                    </p>
                  </div>

                  {showMemberCenterAction && (
                    <button
                      onClick={() => {
                        setShowUserMenu(false);
                        navigate("/member");
                      }}
                      className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-gray-700 transition-colors hover:bg-gray-50"
                    >
                      <InclusiveIcon size={16} />
                      <span>會員中心</span>
                    </button>
                  )}

                  {showDriverProfileAction && (
                    <button
                      onClick={() => {
                        setShowUserMenu(false);
                        setShowProfileModal(true);
                      }}
                      className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-gray-700 transition-colors hover:bg-gray-50"
                    >
                      <User size={16} />
                      <span>司機資料</span>
                    </button>
                  )}

                  <button
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-red-600 transition-colors hover:bg-red-50"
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
              className="flex items-center gap-1 rounded-full bg-blue-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-blue-700"
            >
              <LogIn size={14} />
              <span>登入 / 註冊</span>
            </button>
          )}
        </div>
      </header>

      <DriverProfileModal
        isOpen={showProfileModal}
        onClose={() => setShowProfileModal(false)}
        driverId={currentDriverId}
      />

      {/* Mobile Bottom Navigation */}
      {isMobile && isLoggedIn && (
        <nav className="fixed bottom-0 left-0 right-0 z-[9999] h-[72px] border-t border-slate-100 bg-white shadow-[0_-4px_25px_-5px_rgba(0,0,0,0.1)] flex flex-col justify-center pb-safe animate-in slide-in-from-bottom-5 duration-300">
          <div className="flex w-full items-center justify-around px-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isItemActive(location.pathname, item.path);

              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => navigate(item.path)}
                  className={`flex flex-col items-center justify-center gap-1 min-w-[64px] transition-all active:scale-90 ${active ? "text-blue-600" : "text-slate-400"
                    }`}
                >
                  <div className={`relative flex h-10 w-10 items-center justify-center rounded-2xl transition-all ${active ? "bg-blue-50" : "bg-transparent"
                    }`}>
                    <Icon size={22} strokeWidth={active ? 2.5 : 2} />
                  </div>
                  <span className={`text-[10px] font-black tracking-tighter ${active ? "opacity-100" : "opacity-80"
                    }`}>
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </>
  );
};

export default Navbar;
