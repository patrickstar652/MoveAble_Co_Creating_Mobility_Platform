import React, { useMemo, useState, useEffect } from "react";
import axios from "axios";
import { Calendar, Clock, ChevronLeft, ChevronRight } from "lucide-react";
import AddSchedule from "./AddSchedule";
import EditSchedule from "./EditSchedule";
import { useResponsiveView } from "../../hooks/useResponsiveView";
import { useAuth } from "../../context/AuthContext";
import {
  getPositionStyle,
  getCurrentTimePosition,
  getWeekDates,
  formatDate,
} from "../../utils/scheduleHelpers";

// 服務類型配置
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

const getServiceTypeConfig = (type) => {
  const lowerType = String(type).toLowerCase();
  return (
    SERVICE_TYPES[lowerType] || {
      name: type || "一般",
      color: "bg-slate-100 text-slate-700 border border-slate-200",
    }
  );
};

export default function Schedule() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [bookings, setBookings] = useState([]);
  const [selectedDate, setSelectedDate] = useState(null);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState("calendar"); // "calendar" or "timeline"

  // 🔥 上線/離線狀態 (從後端取得)
  const [isOnline, setIsOnline] = useState(true);
  const [statusLoading, setStatusLoading] = useState(false); // 狀態切換中的 loading

  const [showAddSchedule, setShowAddSchedule] = useState(false);
  const [editingBooking, setEditingBooking] = useState(null);
  const { isMobile, daysToShow } = useResponsiveView();

  // 🔥 使用 AuthContext 取得登入用戶資訊
  const { user, isLoggedIn } = useAuth();

  // 🔥 動態決定司機 ID - 使用登入用戶的 ID
  // 如果已登入且有 user.id，使用該 ID；否則使用預設值
  const currentDriverId = isLoggedIn && user?.id ? user.id : 4;
  const currentDriverName = isLoggedIn && user?.name ? user.name : "司機";

  // 🔥 載入司機的上線/離線狀態
  const fetchDriverStatus = async () => {
    try {
      const response = await axios.get(
        `http://127.0.0.1:8000/api/driver-status/${currentDriverId}/`,
      );
      // 後端 status 可能是 'available' 或 'busy'，我們用 'available' 代表上線
      const statusFromBackend = response.data.status || "available";
      setIsOnline(statusFromBackend === "available");
    } catch (err) {
      console.error("無法取得司機狀態", err);
      // 如果取得失敗，預設顯示上線
      setIsOnline(true);
    }
  };

  // 🎭 生成今日示例數據（永久顯示）
  const generateTodayMockData = () => {
    const today = new Date();
    const todayStr = today.toISOString().split("T")[0];

    return [
      {
        id: "MOCK-1",
        originalId: 9001,
        date: todayStr,
        time: "08:30",
        fullDateTime: new Date(todayStr + "T08:30:00"),
        passenger: "王大明",
        phone: "0912-345-678",
        pickup: "台北市大安區信義路三段123號",
        dropoff: "台北榮民總醫院",
        serviceType: "rehabilitation",
        notes: "請協助準備輪椅",
        status: "已接受",
      },
      {
        id: "MOCK-2",
        originalId: 9002,
        date: todayStr,
        time: "10:00",
        fullDateTime: new Date(todayStr + "T10:00:00"),
        passenger: "李小華",
        phone: "0923-456-789",
        pickup: "新北市板橋區中山路二段88號",
        dropoff: "亞東醫院復健科",
        serviceType: "longterm",
        notes: "",
        status: "已接受",
      },
      {
        id: "MOCK-3",
        originalId: 9003,
        date: todayStr,
        time: "14:30",
        fullDateTime: new Date(todayStr + "T14:30:00"),
        passenger: "陳阿姨",
        phone: "0934-567-890",
        pickup: "台北市士林區文林路456號",
        dropoff: "台北市立聯合醫院",
        serviceType: "selfpay",
        notes: "需要兩位家屬陪同",
        status: "已接受",
      },
      {
        id: "MOCK-4",
        originalId: 9004,
        date: todayStr,
        time: "16:00",
        fullDateTime: new Date(todayStr + "T16:00:00"),
        passenger: "張伯伯",
        phone: "0945-678-901",
        pickup: "台北市內湖區成功路二段321號",
        dropoff: "三軍總醫院內湖院區",
        serviceType: "standard",
        notes: "",
        status: "已接受",
      },
    ];
  };

  const fetchDriverOrders = async () => {
    try {
      setLoading(true);

      const ordersResponse = await axios.get(
        `http://127.0.0.1:8000/api/driver-orders/?driver_id=${currentDriverId}`,
      );

      const reservationResponse = await axios.get(
        `http://127.0.0.1:8000/api/reservations/?driver_id=${currentDriverId}`,
      );

      const reservationMap = {};
      reservationResponse.data.forEach((res) => {
        reservationMap[res.id] = res;
      });

      const formattedData = ordersResponse.data.map((item) => {
        const match = item.start?.match(
          /(\d{4})-(\d{2})-(\d{2})[T\s](\d{2}):(\d{2})(?::(\d{2}))?/,
        );

        let dateStr = "";
        let timeStr = "";
        let dateObj;

        if (match) {
          const [_, y, m, d, hh, mm, ss] = match;
          dateStr = `${y}-${m}-${d}`;
          timeStr = `${hh}:${mm}`;
          dateObj = new Date(`${y}-${m}-${d}T${hh}:${mm}:${ss || "00"}`);
        } else {
          dateObj = new Date(item.start);
          if (isNaN(dateObj.getTime())) {
            console.warn("無法解析時間:", item.start);
            dateObj = new Date();
          }
          const y = dateObj.getFullYear();
          const m = String(dateObj.getMonth() + 1).padStart(2, "0");
          const d = String(dateObj.getDate()).padStart(2, "0");
          const hh = String(dateObj.getHours()).padStart(2, "0");
          const mm = String(dateObj.getMinutes()).padStart(2, "0");
          dateStr = `${y}-${m}-${d}`;
          timeStr = `${hh}:${mm}`;
        }

        const passengerName = item.title
          ? item.title.split(" - ")[0]
          : "未知乘客";

        const reservationData = reservationMap[item.id];
        const serviceType = reservationData?.reserve_type || "standard";
        const notes = reservationData?.notes || "";

        return {
          id: `ORD-${item.id}`,
          originalId: item.id,
          date: dateStr,
          time: timeStr,
          fullDateTime: dateObj, // ★ 新增：儲存完整時間物件用於比較
          passenger: passengerName,
          phone: "09XX-XXX-XXX",
          pickup: item.pickup,
          dropoff: item.dropoff,
          serviceType: serviceType,
          notes: notes,
          status:
            item.status === "completed"
              ? "已完成"
              : item.status === "cancelled"
                ? "已取消"
                : "已接受",
        };
      });

      setBookings(formattedData);
    } catch (error) {
      console.error("無法取得行程:", error);
      alert("載入失敗，請確認後端伺服器是否已啟動");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDriverOrders();
    fetchDriverStatus(); // 🔥 載入時也取得司機狀態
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
        {
          is_driver_hidden: true,
        },
      );
      setBookings((prev) => prev.filter((b) => b.originalId !== originalId));
    } catch (err) {
      console.error("移除失敗", err);
      alert("移除失敗，請稍後再試");
    }
  };

  // ... (中間日曆計算邏輯完全保持原樣) ...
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

  // 🔥 上線/離線切換 - 真正呼叫 API 更新資料庫
  const handleToggleOnline = async () => {
    const newStatus = isOnline ? "busy" : "available"; // 切換狀態

    try {
      setStatusLoading(true);

      // 發送 PATCH 請求更新資料庫
      await axios.patch(
        `http://127.0.0.1:8000/api/driver-status/${currentDriverId}/`,
        {
          status: newStatus,
        },
      );

      // 更新成功後，才改前端畫面
      setIsOnline(!isOnline);
    } catch (err) {
      console.error("狀態更新失敗", err);
      alert("狀態更新失敗，請稍後再試");
    } finally {
      setStatusLoading(false);
    }
  };

  return (
    <div className="min-h-dvh bg-linear-to-b from-slate-50 to-white">
      <main className="mx-auto max-w-7xl px-6 py-10">
        {/* 🔥 新增：上線/離線狀態區 */}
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

        {/* 🔥 今日行程區塊 */}
        {(() => {
          const todayStr = new Date().toISOString().split("T")[0];
          const realTodayBookings = bookings
            .filter((b) => b.date === todayStr)
            .sort((a, b) => a.time.localeCompare(b.time));

          // 🎭 合併真實數據和示例數據（僅用於今日行程展示）
          const mockData = generateTodayMockData();
          const todayBookings = [...mockData, ...realTodayBookings].sort(
            (a, b) => a.time.localeCompare(b.time),
          );

          return (
            <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-500 flex items-center justify-center">
                    <Calendar className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-slate-900">
                      今日行程
                    </h2>
                    <p className="text-sm text-slate-500">
                      {new Date().toLocaleDateString("zh-TW", {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                        weekday: "long",
                      })}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-slate-500">共</span>
                  <span className="px-3 py-1 rounded-full bg-blue-100 text-blue-700 font-semibold text-sm">
                    {todayBookings.length} 趟
                  </span>
                </div>
              </div>

              {loading ? (
                <div className="py-8 text-center text-slate-500">載入中...</div>
              ) : todayBookings.length === 0 ? (
                <div className="py-8 text-center">
                  <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-slate-100 flex items-center justify-center">
                    <Calendar className="w-8 h-8 text-slate-400" />
                  </div>
                  <p className="text-slate-500">今日尚無行程安排</p>
                  <p className="text-sm text-slate-400 mt-1">輕鬆一天！</p>
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {todayBookings.map((booking, index) => {
                    const now = new Date();
                    // 🎭 Mock 數據永遠不標記為已完成
                    const isMockData = booking.id.startsWith("MOCK-");
                    const isCompleted =
                      !isMockData &&
                      booking.fullDateTime &&
                      booking.fullDateTime < now;
                    const serviceConfig = getServiceTypeConfig(
                      booking.serviceType,
                    );

                    return (
                      <div
                        key={booking.id}
                        className={`relative rounded-xl border p-4 transition-all hover:shadow-md ${
                          isCompleted
                            ? "bg-slate-50 border-slate-200 opacity-60"
                            : "bg-white border-slate-200 hover:border-blue-300"
                        }`}
                      >
                        {/* 序號標籤 */}
                        <div className="absolute -top-2 -left-2 w-6 h-6 rounded-full bg-blue-500 text-white text-xs font-bold flex items-center justify-center shadow">
                          {index + 1}
                        </div>

                        {/* 時間與狀態 */}
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2">
                            <Clock className="w-4 h-4 text-blue-500" />
                            <span className="text-lg font-bold text-slate-900">
                              {booking.time}
                            </span>
                          </div>
                          <span
                            className={`px-2 py-1 rounded-md text-xs font-medium ${serviceConfig.color}`}
                          >
                            {serviceConfig.name}
                          </span>
                        </div>

                        {/* 乘客資訊 */}
                        <div className="mb-3">
                          <div className="font-semibold text-slate-900 mb-1">
                            {booking.passenger}
                          </div>
                          {booking.phone && (
                            <div className="text-sm text-slate-500">
                              {booking.phone}
                            </div>
                          )}
                        </div>

                        {/* 上下車地點 */}
                        <div className="space-y-2 text-sm">
                          <div className="flex items-start gap-2">
                            <div className="w-2 h-2 rounded-full bg-emerald-500 mt-1.5 flex-shrink-0" />
                            <div
                              className="text-slate-600 line-clamp-1"
                              title={booking.pickup}
                            >
                              {booking.pickup || "未設定"}
                            </div>
                          </div>
                          <div className="flex items-start gap-2">
                            <div className="w-2 h-2 rounded-full bg-red-500 mt-1.5 flex-shrink-0" />
                            <div
                              className="text-slate-600 line-clamp-1"
                              title={booking.dropoff}
                            >
                              {booking.dropoff || "未設定"}
                            </div>
                          </div>
                        </div>

                        {/* 已完成標記 */}
                        {isCompleted && (
                          <div className="absolute top-2 right-2">
                            <span className="px-2 py-0.5 rounded-full bg-slate-200 text-slate-600 text-xs font-medium">
                              已過時間
                            </span>
                          </div>
                        )}

                        {/* 備註 */}
                        {booking.notes && (
                          <div className="mt-3 pt-3 border-t border-slate-100">
                            <div className="text-xs text-amber-700 bg-amber-50 rounded-md p-2 line-clamp-2">
                              📝 {booking.notes}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })()}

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
                    <div className="rounded-md bg-slate-50 p-3 text-center text-sm text-slate-500">
                      此日無任務
                    </div>
                  ) : (
                    selectedDateBookings.map((booking) => {
                      // ★ 修改：嚴格過期判斷邏輯
                      const now = new Date();
                      const isExpired =
                        booking.fullDateTime && booking.fullDateTime < now;
                      const isCancelled =
                        booking.status === "已取消" ||
                        booking.status === "cancelled";
                      const canRemove = isExpired || isCancelled;

                      return (
                        <div
                          key={booking.id}
                          className="rounded-md border border-slate-200 bg-slate-50 p-3 text-xs space-y-1 group relative"
                        >
                          <div className="flex items-center gap-2 justify-between">
                            <span className="font-semibold text-slate-900">
                              {booking.passenger}
                            </span>
                            <span
                              className={`rounded-md px-2 py-0.5 font-medium text-xs ${
                                getServiceTypeConfig(booking.serviceType).color
                              }`}
                            >
                              {getServiceTypeConfig(booking.serviceType).name}
                            </span>
                          </div>
                          <div className="text-slate-600">
                            預約時間 {booking.time}
                          </div>
                          <div className="text-slate-600">
                            上車地點 {booking.pickup}
                          </div>
                          <div className="text-slate-600">
                            下車地點 {booking.dropoff}
                          </div>
                          {booking.phone && (
                            <div className="text-slate-600">
                              連絡電話 {booking.phone}
                            </div>
                          )}
                          {booking.notes && (
                            <div className="mt-2 rounded bg-amber-50 border border-amber-100 p-2 text-amber-800">
                              <div className="font-semibold mb-0.5">備註：</div>
                              <div className="whitespace-pre-wrap">
                                {booking.notes}
                              </div>
                            </div>
                          )}

                          <div className="pt-2 mt-2 border-t border-slate-200 flex gap-2">
                            {booking.status !== "已取消" &&
                              booking.status !== "cancelled" && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setEditingBooking(booking);
                                  }}
                                  className="flex-1 text-center rounded border border-blue-200 bg-blue-50 py-1 text-blue-600 hover:bg-blue-100 transition-colors"
                                >
                                  編輯
                                </button>
                              )}

                            {/* ★ 修改：只有過期或已取消才能看到移除按鈕 */}
                            {canRemove && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleHideBooking(booking.originalId);
                                }}
                                className="flex-1 text-center rounded border border-slate-300 bg-white py-1 text-slate-500 hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-colors"
                              >
                                移除
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}

                  <button
                    onClick={() => setShowAddSchedule(true)}
                    className="w-full rounded-md border border-blue-300 bg-blue-50 px-3 py-2 text-sm font-medium text-blue-700 hover:bg-blue-100 transition-colors"
                  >
                    + 新增服務行程
                  </button>
                </div>
              ) : (
                <div className="text-slate-500 text-sm">
                  請點擊左側日期查看行程
                </div>
              )}
            </div>
          </div>
        )}

        {/* Timeline View 保持原樣 (省略詳細內容，但記得保留原有的 rendering logic) */}
        {viewMode === "timeline" && (
          // ... (請保留原本的 Timeline 程式碼，這裡不重複貼上以節省篇幅，邏輯完全不動) ...
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            {/* Timeline Header */}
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

            {/* Timeline Grid */}
            {loading ? (
              <div className="py-20 text-center text-slate-500">
                行程載入中...
              </div>
            ) : (
              <div
                className="flex overflow-x-auto"
                style={{ height: "calc(100vh - 280px)" }}
              >
                {/* Time Axis */}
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

                {/* Days Grid */}
                <div
                  className={`flex-1 grid ${
                    isMobile ? "grid-cols-1" : "grid-cols-7"
                  } border-l border-slate-200`}
                >
                  {datesToShow.map((date, index) => {
                    const isToday =
                      new Date().toDateString() === date.toDateString();
                    const dateStr = date.toISOString().split("T")[0];
                    const dayBookings = bookings.filter(
                      (b) => b.date === dateStr,
                    );

                    return (
                      <div
                        key={index}
                        className="border-r border-slate-200 last:border-r-0"
                      >
                        {/* Day Header */}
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

                        {/* Timeline Content */}
                        <div className="relative" style={{ height: "1536px" }}>
                          {/* Hour Grid Lines */}
                          {Array.from({ length: 24 }, (_, i) => (
                            <div
                              key={i}
                              className="absolute left-0 right-0 h-16 border-b border-slate-100"
                              style={{ top: `${i * 64}px` }}
                            />
                          ))}

                          {/* Current Time Indicator */}
                          {isToday && (
                            <div
                              className="absolute left-0 right-0 h-0.5 bg-red-500 z-20"
                              style={{ top: getCurrentTimePosition() }}
                            >
                              <div className="absolute -left-2 -top-1.5 w-3 h-3 bg-red-500 rounded-full" />
                            </div>
                          )}

                          {/* Schedule Blocks */}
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
          onClose={() => setShowAddSchedule(false)}
          onSuccess={fetchDriverOrders}
        />
      )}

      {editingBooking && (
        <EditSchedule
          booking={editingBooking}
          onClose={() => setEditingBooking(null)}
          onSuccess={fetchDriverOrders}
        />
      )}
    </div>
  );
}
