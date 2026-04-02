import React, { useMemo, useState, useEffect, useDeferredValue } from "react";
import axios from "axios";
import {
  Calendar,
  Clock,
  ChevronLeft,
  ChevronRight,
  Users,
  Search,
} from "lucide-react";
import { useResponsiveView } from "../../hooks/useResponsiveView";
import {
  getPositionStyle,
  getCurrentTimePosition,
  getWeekDates,
  formatDate,
} from "../../utils/scheduleHelpers";
import { useAuth } from "../../context/AuthContext";

// 服務類型配置 (保持原樣)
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
      name: purpose || "未填寫",
      color: "bg-slate-100 text-slate-700",
    }
  );
};

export default function TeamSchedule() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [bookings, setBookings] = useState([]);
  const [selectedDate, setSelectedDate] = useState(null);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState("calendar");
  const { isMobile, daysToShow } = useResponsiveView();

  // 使用 AuthContext 取得登入用戶的 driver_id
  const { user, isLoggedIn } = useAuth();
  const CURRENT_LEADER_ID =
    isLoggedIn && user?.driver_id ? user.driver_id : null;

  const [driverList, setDriverList] = useState([]);
  const [selectedDriverId, setSelectedDriverId] = useState("");
  const [passengerKeyword, setPassengerKeyword] = useState("");
  const deferredPassengerKeyword = useDeferredValue(passengerKeyword);
  const selectedDriver = useMemo(
    () =>
      driverList.find(
        (driver) => String(driver.id) === String(selectedDriverId),
      ) || null,
    [driverList, selectedDriverId],
  );
  const passengerList = selectedDriver?.passengers || [];
  const filteredPassengers = useMemo(() => {
    const keyword = deferredPassengerKeyword.trim().toLowerCase();
    if (!keyword) return passengerList;
    return passengerList.filter((passenger) => {
      const name = String(passenger.passenger_name || "").toLowerCase();
      const phone = String(passenger.phone || "").toLowerCase();
      const address = String(passenger.home_address || "").toLowerCase();
      return (
        name.includes(keyword) ||
        phone.includes(keyword) ||
        address.includes(keyword)
      );
    });
  }, [passengerList, deferredPassengerKeyword]);

  // 1. 初始化：抓取「同組」的所有司機
  useEffect(() => {
    if (!CURRENT_LEADER_ID) return;
    const fetchTeamDrivers = async () => {
      try {
        const response = await axios.get(
          `http://127.0.0.1:8000/api/drivers/?leader_id=${CURRENT_LEADER_ID}`,
        );

        const drivers = response.data;
        setDriverList(drivers);

        // 預設選取列表中的第一位
        if (drivers && drivers.length > 0) {
          const myself = drivers.find((d) => d.id === CURRENT_LEADER_ID);
          setSelectedDriverId(myself ? myself.id : drivers[0].id);
        }
      } catch (err) {
        console.error("無法取得組員列表", err);
      }
    };
    fetchTeamDrivers();
  }, [CURRENT_LEADER_ID]);

  // 2. 當選取的司機 ID 改變，去抓該司機的行程
  useEffect(() => {
    if (!selectedDriverId) return;

    const fetchDriverSchedule = async () => {
      try {
        setLoading(true);
        const ordersRes = await axios.get(
          `http://127.0.0.1:8000/api/driver-orders/?driver_id=${selectedDriverId}`,
        );

        const ordersResData = ordersRes.data;
        const eventsData = Array.isArray(ordersResData)
          ? ordersResData
          : ordersResData.events || [];

        const formatted = eventsData.map((item) => {
          // 解析時間字串 (處理 ISO 格式)
          const normalized = item.start
            ? String(item.start).replace(" ", "T")
            : "";
          let d = normalized ? new Date(normalized) : new Date();
          if (isNaN(d.getTime())) {
            d = new Date();
          }
          const y = d.getFullYear();
          const m = String(d.getMonth() + 1).padStart(2, "0");
          const dd = String(d.getDate()).padStart(2, "0");
          const hh = String(d.getHours()).padStart(2, "0");
          const mm = String(d.getMinutes()).padStart(2, "0");

          const passengerName =
            item.passenger_name ||
            (item.title ? item.title.split("-")[0].trim() : "未知");

          return {
            id: `ORD-${item.id}`,
            date: `${y}-${m}-${dd}`,
            time: `${hh}:${mm}`,
            passenger: passengerName,
            phone: item.passenger_phone || "",
            pickup: item.pickup,
            dropoff: item.dropoff,
            serviceType: "standard",
            ridePurpose: item.ride_purpose,
            needStair: item.need_stair,
            notes: item.note || item.special_demand || "",
            status: item.status,
          };
        });
        setBookings(formatted);
      } catch (err) {
        console.error("無法取得行程", err);
      } finally {
        setLoading(false);
      }
    };
    fetchDriverSchedule();
  }, [selectedDriverId]);

  useEffect(() => {
    setPassengerKeyword("");
  }, [selectedDriverId]);

  // ... (UI Helper 保持原樣) ...
  const daysInMonth = new Date(
    currentDate.getFullYear(),
    currentDate.getMonth() + 1,
    0,
  ).getDate();
  const firstDay = new Date(
    currentDate.getFullYear(),
    currentDate.getMonth(),
    1,
  ).getDay();
  const calendarDays = useMemo(() => {
    let arr = [];
    for (let i = 0; i < firstDay; i++) arr.push(null);
    for (let i = 1; i <= daysInMonth; i++) arr.push(i);
    return arr;
  }, [daysInMonth, firstDay]);

  // 🔥 效能優化：預先建立日期 -> 行程的 Map，避免每個格子重複過濾
  const bookingsByDate = useMemo(() => {
    const map = {};
    bookings.forEach((b) => {
      if (!map[b.date]) map[b.date] = [];
      map[b.date].push(b);
    });
    return map;
  }, [bookings]);

  const getBookings = (day) => {
    if (!day) return [];
    const s = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    return bookingsByDate[s] || [];
  };
  const selectedList = selectedDate ? getBookings(selectedDate) : [];

  // Timeline Helpers
  const datesToShow = isMobile ? [currentDate] : getWeekDates(currentDate);
  const handleTimelinePrevious = () => {
    const d = new Date(currentDate);
    d.setDate(d.getDate() - daysToShow);
    setCurrentDate(d);
  };
  const handleTimelineNext = () => {
    const d = new Date(currentDate);
    d.setDate(d.getDate() + daysToShow);
    setCurrentDate(d);
  };

  return (
    <div className="min-h-dvh bg-linear-to-b from-slate-50 to-white">
      <main className="mx-auto max-w-7xl px-6 py-10">
        <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">
              組員時程檢視
            </h1>

            {/* ★★★ 下拉選單：只顯示同組組員 ★★★ */}
            <div className="mt-3 flex items-center gap-2 bg-white px-3 py-2 rounded-lg border border-slate-200 shadow-sm w-fit">
              <Users className="w-5 h-5 text-slate-500" />
              <select
                value={selectedDriverId}
                onChange={(e) => setSelectedDriverId(e.target.value)}
                className="bg-transparent border-none text-sm font-medium text-slate-700 outline-none cursor-pointer min-w-[150px]"
              >
                {driverList.length === 0 && <option value="">載入中...</option>}
                {driverList.map((driver) => (
                  <option key={driver.id} value={driver.id}>
                    {driver.username}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex gap-2 bg-slate-100 p-1 rounded-lg self-start">
            <button
              onClick={() => setViewMode("calendar")}
              className={`flex items-center gap-2 px-4 py-2 rounded-md ${viewMode === "calendar" ? "bg-white shadow-sm" : "text-slate-600"}`}
            >
              <Calendar className="w-4 h-4" />{" "}
              <span className="hidden sm:inline">月曆</span>
            </button>
            <button
              onClick={() => setViewMode("timeline")}
              className={`flex items-center gap-2 px-4 py-2 rounded-md ${viewMode === "timeline" ? "bg-white shadow-sm" : "text-slate-600"}`}
            >
              <Clock className="w-4 h-4" />{" "}
              <span className="hidden sm:inline">時間軸</span>
            </button>
          </div>
        </div>

        <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm text-slate-500">目前檢視組員</p>
              <h2 className="text-xl font-semibold text-slate-900">
                {selectedDriver?.username || "尚未選擇組員"}
              </h2>
            </div>
            <div className="inline-flex w-fit items-center rounded-full bg-blue-50 px-3 py-1 text-sm font-medium text-blue-700">
              負責 {passengerList.length} 位乘客
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50/80 p-4">
            <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-sm font-semibold text-slate-700">負責乘客</div>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <label className="relative block">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    value={passengerKeyword}
                    onChange={(e) => setPassengerKeyword(e.target.value)}
                    placeholder="搜尋姓名 / 電話 / 地址"
                    className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-700 outline-none transition focus:border-blue-300 focus:ring-2 focus:ring-blue-100 sm:w-64"
                  />
                </label>
                <div className="text-xs font-medium text-slate-500">
                  顯示 {filteredPassengers.length} / {passengerList.length}
                </div>
              </div>
            </div>
            {passengerList.length ? (
              filteredPassengers.length ? (
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                  <div className="max-h-[420px] overflow-auto">
                    <table className="w-full min-w-[720px] table-fixed text-sm">
                      <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 text-slate-600">
                        <tr>
                          <th className="w-[22%] px-4 py-2.5 text-left font-semibold">姓名</th>
                          <th className="w-[22%] px-4 py-2.5 text-left font-semibold">電話</th>
                          <th className="px-4 py-2.5 text-left font-semibold">地址</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredPassengers.map((passenger) => (
                          <tr
                            key={passenger.passenger_id}
                            className="hover:bg-slate-50/70"
                          >
                            <td className="px-4 py-3 font-semibold text-slate-900">
                              {passenger.passenger_name || "未命名乘客"}
                            </td>
                            <td className="px-4 py-3 text-slate-600">
                              {passenger.phone || "未提供電話"}
                            </td>
                            <td className="px-4 py-3 text-slate-600">
                              <span className="line-clamp-2">
                                {passenger.home_address || "未提供地址"}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-200 bg-white px-4 py-6 text-center text-sm text-slate-500">
                  找不到符合條件的乘客
                </div>
              )
            ) : (
              <div className="rounded-xl border border-dashed border-slate-200 bg-white px-4 py-6 text-center text-sm text-slate-500">
                目前沒有負責乘客
              </div>
            )}
          </div>
        </div>

        {viewMode === "calendar" && (
          <div className="grid gap-6 lg:grid-cols-3">
            {/* 左側月曆 (保持原樣) */}
            <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-xl font-semibold text-slate-900">
                  {currentDate.getFullYear()} / {currentDate.getMonth() + 1}
                </h2>
                <div className="flex gap-2">
                  <button
                    onClick={() =>
                      setCurrentDate(
                        new Date(
                          currentDate.getFullYear(),
                          currentDate.getMonth() - 1,
                        ),
                      )
                    }
                    className="rounded-md border p-2 hover:bg-slate-50"
                  >
                    上個月
                  </button>
                  <button
                    onClick={() =>
                      setCurrentDate(
                        new Date(
                          currentDate.getFullYear(),
                          currentDate.getMonth() + 1,
                        ),
                      )
                    }
                    className="rounded-md border p-2 hover:bg-slate-50"
                  >
                    下個月
                  </button>
                </div>
              </div>

              <div className="mb-2 grid grid-cols-7 text-center text-sm font-medium text-slate-500">
                {["日", "一", "二", "三", "四", "五", "六"].map((d) => (
                  <div key={d} className="py-2">
                    {d}
                  </div>
                ))}
              </div>

              {loading ? (
                <div className="py-20 text-center text-slate-500">
                  行程載入中...
                </div>
              ) : (
                <div className="grid grid-cols-7 gap-1">
                  {calendarDays.map((day, idx) => {
                    const dayBookings = getBookings(day);
                    return (
                      <button
                        key={idx}
                        onClick={() => setSelectedDate(day)}
                        disabled={!day}
                        className={`rounded-md p-2 text-left text-xs min-h-24 flex flex-col ${selectedDate === day && day ? "ring-2 ring-blue-500 bg-blue-50" : "bg-white border border-slate-200"}`}
                      >
                        {day && (
                          <>
                            <span className="font-semibold mb-1">{day}</span>
                            <div className="space-y-1 flex-1 overflow-y-auto">
                              {dayBookings.map((b) => (
                                <div
                                  key={b.id}
                                  className={`rounded px-2 py-1 truncate ${getServiceTypeConfig(b.serviceType).color}`}
                                >
                                  {b.time} {b.passenger}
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

            {/* 右側資訊 (保持原樣) */}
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
              <div className="space-y-3">
                {selectedList.length > 0 ? (
                  selectedList.map((b) => (
                    <div
                      key={b.id}
                      className="rounded-2xl border border-slate-200 bg-gradient-to-br from-white to-slate-50 p-4 shadow-sm"
                    >
                      <div className="mb-4 flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
                        <div>
                          <div className="text-lg font-bold text-slate-900">
                            {b.passenger}
                          </div>
                          <div className="mt-1 text-sm font-medium text-slate-500">
                            預約時間 {b.time}
                          </div>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${getServiceTypeConfig(b.serviceType).color}`}
                        >
                          {getServiceTypeConfig(b.serviceType).name}
                        </span>
                      </div>

                      <div className="space-y-3">
                        <div className="rounded-xl bg-white/80 p-3 ring-1 ring-slate-200/80">
                          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            上車地點
                          </div>
                          <div className="mt-1 text-sm leading-6 text-slate-800">
                            {b.pickup || "未設定"}
                          </div>
                        </div>

                        <div className="rounded-xl bg-white/80 p-3 ring-1 ring-slate-200/80">
                          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            下車地點
                          </div>
                          <div className="mt-1 text-sm leading-6 text-slate-800">
                            {b.dropoff || "未設定"}
                          </div>
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2">
                          <div className="rounded-xl bg-white/80 p-3 ring-1 ring-slate-200/80">
                            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                              聯絡電話
                            </div>
                            <div className="mt-1 text-sm font-medium text-slate-800">
                              {b.phone || "無"}
                            </div>
                          </div>

                          <div className="rounded-xl bg-white/80 p-3 ring-1 ring-slate-200/80">
                            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                              用途
                            </div>
                            <div className="mt-1 text-sm font-medium text-slate-800">
                              {getRidePurposeConfig(b.ridePurpose).name}
                            </div>
                          </div>
                        </div>

                        {b.needStair !== null && b.needStair !== undefined && (
                          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-900">
                            <div className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
                              爬梯機服務
                            </div>
                            <div className="mt-1 text-sm font-medium">
                              {b.needStair ? "需要" : "不需要"}
                            </div>
                          </div>
                        )}

                        {b.notes && (
                          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-slate-800">
                            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                              其他備註
                            </div>
                            <div className="mt-1 whitespace-pre-wrap text-sm leading-6">
                              {b.notes}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 text-center text-sm text-slate-500">
                    無行程
                  </div>
                )}
              </div>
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
                    : `${formatDate(datesToShow[0], true)} - ${formatDate(datesToShow[6], true)}`}
                </h2>
                <div className="flex gap-2">
                  <button
                    onClick={handleTimelinePrevious}
                    className="p-2 rounded-md border border-slate-300 bg-white hover:bg-slate-50"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => setCurrentDate(new Date())}
                    className="px-4 py-2 rounded-md border border-blue-300 bg-blue-50 text-blue-700 font-medium text-sm"
                  >
                    今天
                  </button>
                  <button
                    onClick={handleTimelineNext}
                    className="p-2 rounded-md border border-slate-300 bg-white hover:bg-slate-50"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>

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
                className={`flex-1 grid ${isMobile ? "grid-cols-1" : "grid-cols-7"} border-l border-slate-200`}
              >
                {datesToShow.map((date, idx) => {
                  const dateStr = date.toISOString().split("T")[0];
                  const dayBookings = bookings.filter(
                    (b) => b.date === dateStr,
                  );
                  return (
                    <div
                      key={idx}
                      className="border-r border-slate-200 last:border-r-0 relative"
                    >
                      <div className="h-14 flex flex-col items-center justify-center border-b border-slate-200 sticky top-0 bg-slate-50 z-10">
                        <div className="text-xs text-slate-500">
                          {date.toLocaleDateString("zh-TW", {
                            weekday: "short",
                          })}
                        </div>
                        <div className="text-sm font-semibold text-slate-700">
                          {date.getDate()}
                        </div>
                      </div>
                      <div className="relative" style={{ height: "1536px" }}>
                        {Array.from({ length: 24 }, (_, i) => (
                          <div
                            key={i}
                            className="absolute inset-x-0 h-16 border-b border-slate-100"
                            style={{ top: i * 64 }}
                          />
                        ))}
                        {dayBookings.map((booking) => (
                          <div
                            key={booking.id}
                            className={`absolute left-1 right-1 ${getServiceTypeConfig(booking.serviceType).color} border rounded-md p-2 z-10 overflow-hidden`}
                            style={getPositionStyle(
                              booking.time,
                              booking.time.split(":")[0] +
                                ":" +
                                (parseInt(booking.time.split(":")[1]) + 30)
                                  .toString()
                                  .padStart(2, "0"),
                            )}
                          >
                            <div className="text-xs font-semibold truncate">
                              {booking.time}
                            </div>
                            <div className="text-xs truncate">
                              {booking.passenger}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
