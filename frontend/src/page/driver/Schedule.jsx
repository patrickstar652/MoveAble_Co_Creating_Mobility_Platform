import React, { useMemo, useState, useEffect } from "react";
import axios from "axios";
import {
  Calendar,
  Clock,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  ListChecks,
  MapPin,
  Phone,
  ArrowRight,
} from "lucide-react";
import AddSchedule from "./AddSchedule";
import AddPassengerForm from "./AddPassengerForm";
import EditSchedule from "./EditSchedule";
import { useResponsiveView } from "../../hooks/useResponsiveView";
import { useAuth } from "../../context/AuthContext";
import { useRidesRealtime } from "../../hooks/useRidesRealtime";
import {
  getPositionStyle,
  getCurrentTimePosition,
  getWeekDates,
  formatDate,
} from "../../utils/scheduleHelpers";

const SERVICE_TYPES = {
  rehabilitation: {
    name: "復康",
    color: "bg-emerald-100 text-emerald-700 border border-emerald-300",
  },
  longterm: {
    name: "長照",
    color: "bg-blue-100 text-blue-700 border border-blue-300",
  },
  selfpay: {
    name: "自費",
    color: "bg-amber-100 text-amber-700 border border-amber-300",
  },
  standard: {
    name: "一般",
    color: "bg-slate-100 text-slate-700 border border-slate-300",
  },
};

const RIDE_PURPOSE_MAP = {
  medical: {
    name: "醫療",
    color: "bg-rose-100 text-rose-700 border border-rose-300",
  },
  non_medical: {
    name: "非醫療",
    color: "bg-indigo-100 text-indigo-700 border border-indigo-300",
  },
};

const getServiceTypeConfig = (type) => {
  const lowerType = String(type).toLowerCase();
  return (
    SERVICE_TYPES[lowerType] || {
      name: type || "一般",
      color: "bg-slate-100 text-slate-700 border border-slate-200",
    }
  );
};

const getRidePurposeConfig = (purpose) => {
  return (
    RIDE_PURPOSE_MAP[purpose] || {
      name: purpose || "未知",
      color: "bg-slate-100 text-slate-700",
    }
  );
};

function KpiProgressBar({ kpi }) {
  if (!kpi) return null;

  return (
    <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-center gap-3 mb-5">
        <div className="w-10 h-10 rounded-xl bg-violet-500 flex items-center justify-center">
          <TrendingUp className="w-5 h-5 text-white" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-slate-900">KPI 進度</h2>
          <p className="text-sm text-slate-500">服務趟數追蹤</p>
        </div>
      </div>

      <div className="grid gap-4">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-slate-700">本日趟數</span>
            <span className="text-sm font-bold text-blue-600">0 / 13</span>
          </div>
          <div className="h-3 w-full bg-slate-200 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500 bg-blue-500"
              style={{ width: `0%` }}
            />
          </div>
          <div className="mt-1 text-xs text-slate-500 text-right">0%</div>
        </div>
      </div>
    </div>
  );
}

function RideCard({ booking, isHistory, onHide, variant = "default" }) {
  const purposeConfig = getRidePurposeConfig(booking.ride_purpose);
  const now = new Date();
  const isExpired = booking.fullDateTime && booking.fullDateTime < now;
  const isCancelled =
    booking.status === "已取消" || booking.status === "cancelled";
  const canRemove = isExpired || isCancelled;
  const isUpcomingHighlight = variant === "upcoming";

  if (isUpcomingHighlight) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-colors hover:border-blue-200 hover:shadow-md">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-slate-900">
              <Clock className="h-4 w-4 text-blue-500" />
              <span className="text-xl font-bold">{booking.time}</span>
              <span className="text-sm font-bold text-black">{booking.date}</span>
            </div>
            <div className="mt-3 text-lg font-semibold text-slate-900">
              {booking.passenger}
            </div>
            <div className="mt-1 flex items-center gap-2 text-sm font-bold text-black">
              <Phone className="h-4 w-4 text-slate-500" />
              <span>{booking.phone || "未提供電話"}</span>
            </div>
          </div>
          <div
            className={`rounded-full px-2.5 py-1 text-xs font-medium ${purposeConfig.color}`}
          >
            {purposeConfig.name}
          </div>
        </div>

        <div className="mt-4 grid gap-2">
          <div className="flex items-start gap-2 rounded-xl bg-slate-100 px-3 py-2.5">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
            <div className="min-w-0">
              <div className="text-xs font-bold text-black">上車地點</div>
              <div className="truncate text-sm font-bold text-black" title={booking.pickup}>
                {booking.pickup || "未設定"}
              </div>
            </div>
          </div>
          <div className="flex items-start gap-2 rounded-xl bg-slate-100 px-3 py-2.5">
            <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
            <div className="min-w-0">
              <div className="text-xs font-bold text-black">下車地點</div>
              <div className="truncate text-sm font-bold text-black" title={booking.dropoff}>
                {booking.dropoff || "未設定"}
              </div>
            </div>
          </div>
        </div>

        {canRemove && (
          <div className="mt-4 border-t border-slate-100 pt-3">
            <button
              onClick={(e) => {
                e.stopPropagation();
                onHide(booking.originalId);
              }}
              className="w-full rounded-xl border border-slate-200 bg-white py-2 text-sm font-medium text-slate-700 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600"
            >
              移除
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg ${
        isHistory
          ? "bg-slate-50 border-slate-200"
          : "bg-white border-slate-200 hover:border-blue-200"
      }`}
    >
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-blue-500" />
          <span className="text-3xl font-bold leading-none text-slate-900">
            {booking.time}
          </span>
          <span className="text-sm font-medium text-slate-500">{booking.date}</span>
        </div>
        <div className="flex items-center gap-2">
          {booking.is_subsidized && (
            <span className="px-2 py-0.5 rounded-md text-xs font-medium bg-green-100 text-green-700 border border-green-300">
              補助
            </span>
          )}
          <span
            className={`px-2 py-0.5 rounded-md text-xs font-medium ${purposeConfig.color}`}
          >
            {purposeConfig.name}
          </span>
          {isHistory && (
            <span
              className={`px-2 py-0.5 rounded-md text-xs font-medium ${
                booking.status === "已完成"
                  ? "bg-emerald-100 text-emerald-700"
                  : booking.status === "已取消"
                    ? "bg-red-100 text-red-700"
                    : "bg-slate-200 text-slate-600"
              }`}
            >
              {booking.status}
            </span>
          )}
        </div>
      </div>

      <div className="mb-3 rounded-xl bg-slate-50 px-3 py-2.5">
        <div className="font-semibold text-slate-900 mb-0.5">
          {booking.passenger}
        </div>
        {booking.phone && (
          <div className="text-sm text-slate-500">{booking.phone}</div>
        )}
      </div>

      <div className="space-y-2 text-sm">
        <div className="flex items-start gap-2 rounded-lg border border-slate-100 bg-slate-50/70 px-2.5 py-2">
          <div className="w-2 h-2 rounded-full bg-emerald-500 mt-1.5 flex-shrink-0" />
          <div className="text-slate-600 line-clamp-1" title={booking.pickup}>
            {booking.pickup || "未設定"}
          </div>
        </div>
        <div className="flex items-start gap-2 rounded-lg border border-slate-100 bg-slate-50/70 px-2.5 py-2">
          <div className="w-2 h-2 rounded-full bg-red-500 mt-1.5 flex-shrink-0" />
          <div className="text-slate-600 line-clamp-1" title={booking.dropoff}>
            {booking.dropoff || "未設定"}
          </div>
        </div>
      </div>

      {booking.need_stair !== null && booking.need_stair !== undefined && (
        <div className="mt-3 pt-3 border-t border-slate-100">
          <div className="text-xs text-amber-700 bg-amber-50 rounded-md p-2.5 line-clamp-2">
            爬梯機服務：{booking.need_stair ? "需要" : "不需要"}
          </div>
        </div>
      )}

      {booking.note && (
        <div className="mt-2">
          <div className="text-xs text-slate-500 bg-slate-50 rounded-md p-2.5 line-clamp-2">
            {booking.note}
          </div>
        </div>
      )}

      {!isHistory && (
        <div className="pt-3 mt-3 border-t border-slate-200">
          {canRemove && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onHide(booking.originalId);
              }}
              className="w-full text-center rounded-lg border border-slate-300 bg-white py-2 text-sm font-medium text-slate-500 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600"
            >
              移除
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// 共用行程資料轉換（使用本機時區，修復月曆日期錯位問題）
const parseRideItem = (item) => {
  // 後端回傳 "YYYY-MM-DD HH:MM:SS"（空格分隔），需換成 T 才符合 ISO 8601
  // 否則部分瀏覽器會回傳 Invalid Date
  const normalized = item.start ? String(item.start).replace(" ", "T") : "";
  let dateObj = normalized ? new Date(normalized) : new Date();
  if (isNaN(dateObj.getTime())) {
    dateObj = new Date();
  }
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getDate()).padStart(2, "0");
  const hh = String(dateObj.getHours()).padStart(2, "0");
  const mm = String(dateObj.getMinutes()).padStart(2, "0");
  const dateStr = `${y}-${m}-${d}`;
  const timeStr = `${hh}:${mm}`;
  const passengerName =
    item.passenger_name ||
    (item.title ? item.title.split(" - ")[0] : "未知乘客");
  return {
    id: `ORD-${item.id}`,
    originalId: item.id,
    date: dateStr,
    time: timeStr,
    fullDateTime: dateObj,
    passenger: passengerName,
    phone: item.passenger_phone || null,
    pickup: item.pickup,
    dropoff: item.dropoff,
    serviceType: "standard",
    note: item.note || "",
    need_stair: item.need_stair,
    ride_purpose: item.ride_purpose,
    is_subsidized: item.is_subsidized,
    status:
      item.status === "completed"
        ? "已完成"
        : item.status === "cancelled"
          ? "已取消"
          : "已接受",
  };
};

export default function Schedule() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [bookings, setBookings] = useState([]);
  const [selectedDate, setSelectedDate] = useState(null);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState("calendar");

  const [kpi, setKpi] = useState(null);
  const [upcomingRides, setUpcomingRides] = useState([]);
  const [tabLoading, setTabLoading] = useState(false);

  const [isOnline, setIsOnline] = useState(true);
  const [statusLoading, setStatusLoading] = useState(false);

  const [showAddSchedule, setShowAddSchedule] = useState(false);
  const [showAddPassengerForm, setShowAddPassengerForm] = useState(false);
  const [editingBooking, setEditingBooking] = useState(null);
  const { isMobile, daysToShow } = useResponsiveView();

  const { user, isLoggedIn } = useAuth();
  const currentDriverId = isLoggedIn
    ? user?.driver_id || user?.driver_profile_id || 1
    : 1;
  const currentDriverName = isLoggedIn && user?.name ? user.name : "司機";

  const fetchDriverStatus = async () => {
    try {
      const response = await axios.get(
        `http://127.0.0.1:8000/api/driver-status/${currentDriverId}/`,
      );
      setIsOnline(response.data.is_online ?? true);
    } catch (err) {
      console.error("無法取得司機狀態", err);
      setIsOnline(true);
    }
  };

  const fetchDriverOrders = async () => {
    try {
      setLoading(true);

      const ordersResponse = await axios.get(
        `http://127.0.0.1:8000/api/driver-orders/?driver_id=${currentDriverId}`,
      );

      const responseData = ordersResponse.data;
      const eventsData = Array.isArray(responseData)
        ? responseData
        : responseData.events || [];
      const kpiData = responseData.kpi || null;

      setKpi(kpiData);

      const formattedData = eventsData.map(parseRideItem);

      setBookings(formattedData);
    } catch (error) {
      console.error("無法取得行程:", error);
      alert("載入失敗，請確認後端伺服器是否已啟動");
    } finally {
      setLoading(false);
    }
  };

  const fetchTabData = async (tab) => {
    try {
      setTabLoading(true);
      const response = await axios.get(
        `http://127.0.0.1:8000/api/driver-orders/?driver_id=${currentDriverId}&tab=${tab}`,
      );

      const responseData = response.data;
      const eventsData = Array.isArray(responseData)
        ? responseData
        : responseData.events || [];

      if (responseData.kpi) {
        setKpi(responseData.kpi);
      }

      const formattedData = eventsData.map(parseRideItem);

      setUpcomingRides(formattedData);
    } catch (error) {
      console.error(`載入 ${tab} 行程失敗:`, error);
    } finally {
      setTabLoading(false);
    }
  };

  useEffect(() => {
    fetchDriverOrders();
    fetchDriverStatus();
    fetchTabData("upcoming");
  }, []);

  const handleHideBooking = async (originalId) => {
    if (
      !window.confirm(
        "確定要將此行程從列表中移除嗎？\n(注意：資料不會被刪除，僅從您的行事曆隱藏)",
      )
    ) {
      return;
    }

    try {
      await axios.patch(
        `http://127.0.0.1:8000/api/reservations/${originalId}/`,
        { is_driver_hidden: true },
      );
      setBookings((prev) => prev.filter((b) => b.originalId !== originalId));
      setUpcomingRides((prev) =>
        prev.filter((b) => b.originalId !== originalId),
      );
    } catch (err) {
      console.error("移除失敗", err);
      alert("移除失敗，請稍後再試");
    }
  };

  const handleRefreshAll = () => {
    fetchDriverOrders();
    fetchTabData("upcoming");
  };

  // Auto-refresh when rides table changes in Supabase Realtime
  useRidesRealtime(handleRefreshAll);

  const daysInMonth = new Date(
    currentDate.getFullYear(),
    currentDate.getMonth() + 1,
    0,
  ).getDate();

  const firstDayOfMonth = new Date(
    currentDate.getFullYear(),
    currentDate.getMonth(),
    1,
  ).getDay();

  const monthName = currentDate.toLocaleDateString("zh-TW", {
    month: "long",
    year: "numeric",
  });

  const calendarDays = useMemo(() => {
    const days = [];
    for (let i = 0; i < firstDayOfMonth; i++) days.push(null);
    for (let i = 1; i <= daysInMonth; i++) days.push(i);
    return days;
  }, [daysInMonth, firstDayOfMonth]);

  const getBookingsForDate = (day) => {
    if (!day) return [];
    const dateStr = `${currentDate.getFullYear()}-${String(
      currentDate.getMonth() + 1,
    ).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    return bookings.filter((b) => b.date === dateStr);
  };

  const goToPrevMonth = () =>
    setCurrentDate(
      new Date(currentDate.getFullYear(), currentDate.getMonth() - 1),
    );

  const goToNextMonth = () =>
    setCurrentDate(
      new Date(currentDate.getFullYear(), currentDate.getMonth() + 1),
    );

  const selectedDateBookings = selectedDate
    ? getBookingsForDate(selectedDate)
    : [];

  const datesToShow =
    viewMode === "timeline"
      ? isMobile
        ? [currentDate]
        : getWeekDates(currentDate)
      : [];

  const handleTimelinePrevious = () => {
    const newDate = new Date(currentDate);
    newDate.setDate(newDate.getDate() - daysToShow);
    setCurrentDate(newDate);
  };

  const handleTimelineNext = () => {
    const newDate = new Date(currentDate);
    newDate.setDate(newDate.getDate() + daysToShow);
    setCurrentDate(newDate);
  };

  const weekDayHeaders = ["日", "一", "二", "三", "四", "五", "六"];

  const handleToggleOnline = async () => {
    const newIsOnline = !isOnline;

    // 上線時嘗試取得 GPS 位置
    let locationPayload = {};
    if (newIsOnline && navigator.geolocation) {
      try {
        setStatusLoading(true);
        const position = await new Promise((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 0,
          });
        });
        locationPayload.current_location = {
          type: "Point",
          coordinates: [position.coords.longitude, position.coords.latitude],
        };
      } catch (err) {
        console.warn("無法取得位置:", err.message);
        // 位置取得失敗仍允許上線
      }
    }

    try {
      setStatusLoading(true);
      await axios.patch(
        `http://127.0.0.1:8000/api/driver-status/${currentDriverId}/`,
        { is_online: newIsOnline, ...locationPayload },
      );
      setIsOnline(newIsOnline);
    } catch (err) {
      console.error("狀態更新失敗", err);
      alert("狀態更新失敗，請稍後再試");
    } finally {
      setStatusLoading(false);
    }
  };

  // 即將到來：只顯示最近日期的行程（若同日有多筆則全部顯示）
  const nearestUpcomingRides = useMemo(() => {
    if (upcomingRides.length === 0) return [];
    const nearestDate = upcomingRides[0].date;
    return upcomingRides.filter((r) => r.date === nearestDate);
  }, [upcomingRides]);

  return (
    <div className="min-h-dvh bg-linear-to-b from-slate-50 to-white">
      <main className="mx-auto max-w-7xl px-6 py-10">
        <div
          className={`mb-6 rounded-2xl p-4 flex items-center justify-between ${isOnline ? "bg-emerald-50 border border-emerald-200" : "bg-slate-100 border border-slate-200"}`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`w-3 h-3 rounded-full ${isOnline ? "bg-emerald-500 animate-pulse" : "bg-slate-400"}`}
            />
            <div>
              <span
                className={`font-bold ${isOnline ? "text-emerald-700" : "text-slate-600"}`}
              >
                {isOnline ? "上線中" : "離線中"}
              </span>
              <span className="text-sm text-slate-500 ml-2">
                {isOnline ? "可接收新訂單" : "暫停接單"}
              </span>
            </div>
          </div>
          <button
            onClick={handleToggleOnline}
            disabled={statusLoading}
            className={`px-4 py-2 rounded-xl font-bold text-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
              isOnline
                ? "bg-slate-600 text-white hover:bg-slate-700"
                : "bg-emerald-600 text-white hover:bg-emerald-700"
            }`}
          >
            {statusLoading ? "切換中..." : isOnline ? "切換離線" : "切換上線"}
          </button>
        </div>

        <KpiProgressBar kpi={kpi} />

        <div className="mb-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-slate-200 bg-slate-50 px-6 py-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-blue-700 shadow-sm w-fit">
                <ListChecks className="w-4 h-4" />
                即將到來
                {nearestUpcomingRides.length > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 text-xs font-bold">
                    {nearestUpcomingRides.length}
                  </span>
                )}
              </div>
              <h2 className="mt-3 text-xl font-bold text-slate-900">下一批待出發行程</h2>
              {nearestUpcomingRides.length > 0 && (
                <p className="mt-1 text-sm font-bold text-black">
                  最近日期：{nearestUpcomingRides[0].date}，共 {nearestUpcomingRides.length} 筆
                </p>
              )}
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
              <button
                onClick={() => setShowAddSchedule(true)}
                className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700"
              >
                + 新增行程
              </button>
              <button
                onClick={() => setShowAddPassengerForm(true)}
                className="rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm ring-1 ring-slate-200 transition-colors hover:bg-slate-50"
              >
                + 新增乘客
              </button>
            </div>
          </div>

          <div className="p-6">
            {tabLoading ? (
              <div className="py-12 text-center text-slate-500">載入中...</div>
            ) : nearestUpcomingRides.length === 0 ? (
              <div className="py-12 text-center">
                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-slate-100 flex items-center justify-center">
                  <Calendar className="w-8 h-8 text-slate-400" />
                </div>
                <p className="text-slate-500">目前沒有即將到來的行程</p>
                <p className="text-sm text-slate-400 mt-1">
                  新行程會自動出現在這裡
                </p>
              </div>
            ) : (
              <div className="grid gap-3 lg:grid-cols-2">
                {nearestUpcomingRides.map((booking) => (
                  <RideCard
                    key={booking.id}
                    booking={booking}
                    isHistory={false}
                    onHide={handleHideBooking}
                    variant="upcoming"
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">
              時程管理
            </h1>
            <p className="mt-2 text-slate-600">查看您的排班行程</p>
          </div>

          <div className="flex gap-2 bg-slate-100 p-1 rounded-lg">
            <button
              onClick={() => setViewMode("calendar")}
              className={`flex items-center gap-2 px-4 py-2 rounded-md transition-colors ${
                viewMode === "calendar"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Calendar className="w-4 h-4" />
              <span className="hidden sm:inline">月曆</span>
            </button>
            <button
              onClick={() => setViewMode("timeline")}
              className={`flex items-center gap-2 px-4 py-2 rounded-md transition-colors ${
                viewMode === "timeline"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Clock className="w-4 h-4" />
              <span className="hidden sm:inline">時間軸</span>
            </button>
          </div>
        </div>

        {viewMode === "calendar" && (
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-xl font-semibold text-slate-900">
                  {monthName}
                </h2>
                <div className="flex gap-2">
                  <button
                    onClick={goToPrevMonth}
                    className="rounded-md border border-slate-300 bg-white p-2 hover:bg-slate-50"
                  >
                    上個月
                  </button>
                  <button
                    onClick={goToNextMonth}
                    className="rounded-md border border-slate-300 bg-white p-2 hover:bg-slate-50"
                  >
                    下個月
                  </button>
                </div>
              </div>

              <div className="mb-2 grid grid-cols-7 text-center text-sm font-medium text-slate-500">
                {weekDayHeaders.map((day) => (
                  <div key={day} className="py-2">
                    {day}
                  </div>
                ))}
              </div>

              {loading ? (
                <div className="py-10 text-center text-slate-500">
                  行程載入中...
                </div>
              ) : (
                <div className="grid grid-cols-7 gap-1">
                  {calendarDays.map((day, idx) => {
                    const dayBookings = getBookingsForDate(day);
                    const isSelected = selectedDate === day;

                    return (
                      <button
                        key={idx}
                        onClick={() => setSelectedDate(day)}
                        className={[
                          "rounded-md p-2 text-left text-xs transition min-h-24 overflow-hidden flex flex-col",
                          day === null ? "bg-transparent" : "",
                          isSelected && day !== null
                            ? "ring-2 ring-blue-500 bg-blue-50"
                            : "",
                          !isSelected && day !== null
                            ? "bg-white border border-slate-200 hover:border-slate-300"
                            : "",
                        ].join(" ")}
                        disabled={day === null}
                      >
                        {day && (
                          <>
                            <span className="font-semibold mb-1 text-slate-900">
                              {day}
                            </span>
                            <div className="space-y-1 flex-1 overflow-y-auto">
                              {dayBookings.map((booking) => (
                                <div
                                  key={booking.id}
                                  className={`rounded px-2 py-1 text-xs font-semibold truncate ${
                                    getServiceTypeConfig(booking.serviceType)
                                      .color
                                  }`}
                                  title={`${booking.passenger} - ${booking.time}`}
                                >
                                  {booking.time} {booking.passenger}
                                </div>
                              ))}
                            </div>
                          </>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm h-fit">
              <h3 className="mb-4 text-lg font-semibold text-slate-900">
                {selectedDate
                  ? `${currentDate.getFullYear()}-${String(
                      currentDate.getMonth() + 1,
                    ).padStart(2, "0")}-${String(selectedDate).padStart(
                      2,
                      "0",
                    )}`
                  : "選擇日期"}
              </h3>

              {selectedDate ? (
                <div className="space-y-3">
                  {selectedDateBookings.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 text-center text-sm text-slate-500">
                      此日無任務
                    </div>
                  ) : (
                    selectedDateBookings.map((booking) => {
                      return (
                        <div
                          key={booking.id}
                          className="rounded-2xl border border-slate-200 bg-gradient-to-br from-white to-slate-50 p-4 shadow-sm"
                        >
                          <div className="mb-4 flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
                            <div>
                              <div className="text-lg font-bold text-slate-900">
                                {booking.passenger}
                              </div>
                              <div className="mt-1 text-sm font-medium text-slate-500">
                                預約時間 {booking.time}
                              </div>
                            </div>
                            <span
                              className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                                getServiceTypeConfig(booking.serviceType).color
                              }`}
                            >
                              {getServiceTypeConfig(booking.serviceType).name}
                            </span>
                          </div>

                          <div className="space-y-3">
                            <div className="rounded-xl bg-white/80 p-3 ring-1 ring-slate-200/80">
                              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                                上車地點
                              </div>
                              <div className="mt-1 text-sm leading-6 text-slate-800">
                                {booking.pickup || "未設定"}
                              </div>
                            </div>

                            <div className="rounded-xl bg-white/80 p-3 ring-1 ring-slate-200/80">
                              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                                下車地點
                              </div>
                              <div className="mt-1 text-sm leading-6 text-slate-800">
                                {booking.dropoff || "未設定"}
                              </div>
                            </div>

                            <div className="grid gap-3 sm:grid-cols-2">
                              <div className="rounded-xl bg-white/80 p-3 ring-1 ring-slate-200/80">
                                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                                  聯絡電話
                                </div>
                                <div className="mt-1 text-sm font-medium text-slate-800">
                                  {booking.phone || "無"}
                                </div>
                              </div>

                              <div className="rounded-xl bg-white/80 p-3 ring-1 ring-slate-200/80">
                                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                                  用途
                                </div>
                                <div className="mt-1 text-sm font-medium text-slate-800">
                                  {booking.ride_purpose
                                    ? getRidePurposeConfig(booking.ride_purpose)
                                        .name
                                    : "未填寫"}
                                </div>
                              </div>
                            </div>

                            {booking.need_stair !== null &&
                              booking.need_stair !== undefined && (
                              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-900">
                                <div className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
                                  爬梯機服務
                                </div>
                                <div className="mt-1 text-sm font-medium">
                                  {booking.need_stair ? "需要" : "不需要"}
                                </div>
                              </div>
                            )}

                            {booking.note && (
                              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-slate-800">
                                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                  其他備註
                                </div>
                                <div className="mt-1 whitespace-pre-wrap text-sm leading-6">
                                  {booking.note}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}

                  <button
                    onClick={() => setShowAddSchedule(true)}
                    className="w-full rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-semibold text-blue-700 hover:bg-blue-100 transition-colors"
                  >
                    + 新增服務行程
                  </button>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 text-sm text-slate-500">
                  請點擊左側日期查看行程
                </div>
              )}
            </div>
          </div>
        )}

        {viewMode === "timeline" && (
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="bg-slate-50 border-b border-slate-200 p-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-slate-900">
                  {isMobile
                    ? formatDate(currentDate)
                    : `${formatDate(datesToShow[0], true)} - ${formatDate(
                        datesToShow[6],
                        true,
                      )}`}
                </h2>
                <div className="flex gap-2">
                  <button
                    onClick={handleTimelinePrevious}
                    className="p-2 rounded-md border border-slate-300 bg-white hover:bg-slate-50 transition-colors"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => setCurrentDate(new Date())}
                    className="px-4 py-2 rounded-md border border-blue-300 bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors text-sm font-medium"
                  >
                    今天
                  </button>
                  <button
                    onClick={handleTimelineNext}
                    className="p-2 rounded-md border border-slate-300 bg-white hover:bg-slate-50 transition-colors"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>

            {loading ? (
              <div className="py-20 text-center text-slate-500">
                行程載入中...
              </div>
            ) : (
              <div
                className="flex overflow-x-auto"
                style={{ height: "calc(100vh - 280px)" }}
              >
                <div className="flex-none w-14 border-r border-slate-200 bg-slate-50">
                  {Array.from({ length: 24 }, (_, i) => (
                    <div
                      key={i}
                      className="h-16 text-xs text-slate-500 pr-2 text-right border-b border-slate-100 pt-1"
                    >
                      {String(i).padStart(2, "0")}:00
                    </div>
                  ))}
                </div>

                <div
                  className={`flex-1 grid ${
                    isMobile ? "grid-cols-1" : "grid-cols-7"
                  } border-l border-slate-200`}
                >
                  {datesToShow.map((date, index) => {
                    const isToday =
                      new Date().toDateString() === date.toDateString();
                    const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
                    const dayBookings = bookings.filter(
                      (b) => b.date === dateStr,
                    );

                    return (
                      <div
                        key={index}
                        className="border-r border-slate-200 last:border-r-0"
                      >
                        <div
                          className={`h-14 flex flex-col items-center justify-center border-b border-slate-200 sticky top-0 z-10 ${
                            isToday ? "bg-blue-50" : "bg-slate-50"
                          }`}
                        >
                          <div className="text-xs text-slate-500">
                            {date.toLocaleDateString("zh-TW", {
                              weekday: "short",
                            })}
                          </div>
                          <div
                            className={`text-sm font-semibold ${
                              isToday ? "text-blue-600" : "text-slate-700"
                            }`}
                          >
                            {date.getDate()}
                          </div>
                        </div>

                        <div className="relative" style={{ height: "1536px" }}>
                          {Array.from({ length: 24 }, (_, i) => (
                            <div
                              key={i}
                              className="absolute left-0 right-0 h-16 border-b border-slate-100"
                              style={{ top: `${i * 64}px` }}
                            />
                          ))}

                          {isToday && (
                            <div
                              className="absolute left-0 right-0 h-0.5 bg-red-500 z-20"
                              style={{ top: getCurrentTimePosition() }}
                            >
                              <div className="absolute -left-2 -top-1.5 w-3 h-3 bg-red-500 rounded-full" />
                            </div>
                          )}

                          {dayBookings.map((booking) => {
                            const style = getPositionStyle(
                              booking.time,
                              booking.time.split(":")[0] +
                                ":" +
                                (parseInt(booking.time.split(":")[1]) + 30)
                                  .toString()
                                  .padStart(2, "0"),
                            );
                            const serviceConfig = getServiceTypeConfig(
                              booking.serviceType,
                            );

                            return (
                              <div
                                key={booking.id}
                                className={`absolute left-1 right-1 ${serviceConfig.color} border rounded-md p-2 cursor-pointer hover:shadow-lg transition-shadow z-10 overflow-hidden`}
                                style={style}
                                onClick={() => setEditingBooking(booking)}
                              >
                                <div className="text-xs font-semibold truncate">
                                  {booking.time}
                                </div>
                                <div className="text-xs font-medium truncate">
                                  {booking.passenger}
                                </div>
                                <div className="text-xs truncate opacity-80">
                                  {booking.pickup}
                                </div>
                                <div className="text-xs truncate opacity-80">
                                  → {booking.dropoff}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {showAddSchedule && (
        <AddSchedule
          selectedDate={selectedDate}
          currentDate={currentDate}
          driverId={currentDriverId}
          onClose={() => setShowAddSchedule(false)}
          onSuccess={handleRefreshAll}
        />
      )}

      {showAddPassengerForm && (
        <AddPassengerForm
          driverId={currentDriverId}
          onClose={() => setShowAddPassengerForm(false)}
          onSuccess={handleRefreshAll}
        />
      )}

      {editingBooking && (
        <EditSchedule
          booking={editingBooking}
          onClose={() => setEditingBooking(null)}
          onSuccess={handleRefreshAll}
        />
      )}
    </div>
  );
}
