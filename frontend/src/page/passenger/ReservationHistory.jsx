import React, { useMemo, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

// 1. 服務類型配置
const CARS = [
  {
    id: "rehabilitation",
    name: "復康",
    price: 600,
    color: "bg-emerald-50 border-emerald-200",
    badge: "text-emerald-700 bg-emerald-100",
  },
  {
    id: "longterm",
    name: "長照",
    price: 700,
    color: "bg-blue-50 border-blue-200",
    badge: "text-blue-700 bg-blue-100",
  },
  {
    id: "selfpay",
    name: "自費",
    price: 500,
    color: "bg-amber-50 border-amber-200",
    badge: "text-amber-700 bg-amber-100",
  },
];

// 2. 獲取服務類型配置
const getServiceTypeConfig = (serviceType) => {
  if (!serviceType) return CARS[0];
  const type = String(serviceType).toLowerCase();
  return CARS.find((car) => car.id === type) || CARS[0];
};

// 3. 狀態對應顏色 (區分訂單狀態與行程狀態)
// 狀態流程: scheduled -> en_route(前往載客中) -> arrived(已抵達上車點) -> in_progress(去程進行中) -> completed(已抵達目的地)
const getStatusStyle = (status) => {
  const baseStyle = "shadow-sm text-white";

  switch (status?.toLowerCase()) {
    // === 訂單狀態 ===
    case "pending":
    case "預約中":
      return `${baseStyle} bg-amber-500`;

    case "scheduled":
    case "confirmed":
    case "預約成功":
      return `${baseStyle} bg-blue-600`;

    case "cancelled":
    case "已取消":
      return `${baseStyle} bg-red-500`;

    // === 行程狀態 ===
    case "en_route":
    case "heading":
    case "前往載客中":
    case "司機前往中":
      return `${baseStyle} bg-indigo-600`;

    case "arrived":
    case "已抵達上車點":
      return `${baseStyle} bg-orange-500`;

    case "in_progress":
    case "onboard":
    case "去程進行中":
    case "行程進行中":
      return `${baseStyle} bg-purple-500`;

    case "completed":
    case "已抵達目的地":
      return `${baseStyle} bg-emerald-600`;

    default:
      return "bg-slate-200 text-slate-600";
  }
};

// 4. 翻譯狀態 (乘客 UI 顯示)
const translateStatus = (status) => {
  const map = {
    // 訂單狀態
    pending: "預約中",
    scheduled: "預約成功",
    confirmed: "預約成功",
    cancelled: "已取消",
    // 行程狀態
    en_route: "司機前往中",
    heading: "司機前往中",
    arrived: "司機已抵達",
    in_progress: "進行中",
    onboard: "進行中",
    completed: "司機已抵達",
  };
  return map[status] || status || "未知";
};

// 5. 過濾按鈕
const FILTER_TABS = [
  { id: "all", label: "全部" },
  { id: "pending", label: "預約中" },
  { id: "active", label: "行程中" },
  { id: "completed", label: "已完成" },
  { id: "cancelled", label: "已取消" },
];

export default function ReservationHistory() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 3;

  // 取消預約的 Modal
  const [cancelModal, setCancelModal] = useState({
    isOpen: false,
    reservationId: null,
    reservationName: null,
  });
  const [canceling, setCanceling] = useState(false);

  // 司機追蹤 Modal
  const [trackingModal, setTrackingModal] = useState({
    isOpen: false,
    reservation: null,
  });

  // 🔥 返程呼叫狀態追蹤 (純前端模擬)
  const [returnTripStatus, setReturnTripStatus] = useState({});
  // 格式: { [reservationId]: { called: true, eta: 10 } }

  // 產生假的預計抵達時間（5~15分鐘後）
  const generateMockETA = () => {
    return Math.floor(Math.random() * 11) + 5;
  };

  function openTrackingModal(reservation) {
    setTrackingModal({ isOpen: true, reservation });
  }

  function closeTrackingModal() {
    setTrackingModal({ isOpen: false, reservation: null });
  }

  useEffect(() => {
    const fetchReservations = async () => {
      try {
        setLoading(true);
        // 🔥 乘客 ID = 3
        const response = await axios.get(
          "http://127.0.0.1:8000/api/reservations/?user_id=3",
        );

        const formattedData = response.data.map((item) => {
          const match = item.datetime?.match(
            /(\d{4})-(\d{2})-(\d{2})[T\s](\d{2}):(\d{2})(?::(\d{2}))?/,
          );

          let dateStr = "";
          let timeStr = "";

          if (match) {
            const [_, y, m, d, hh, mm] = match;
            dateStr = `${y}年${parseInt(m)}月${parseInt(d)}日`;
            timeStr = `${hh}:${mm}`;
          } else {
            const dateObj = new Date(item.datetime);
            if (!isNaN(dateObj.getTime())) {
              dateStr = dateObj.toLocaleDateString("zh-TW", {
                timeZone: "Asia/Taipei",
              });
              timeStr = dateObj.toLocaleTimeString("zh-TW", {
                hour: "2-digit",
                minute: "2-digit",
                hour12: false,
                timeZone: "Asia/Taipei",
              });
            }
          }

          return {
            id: `RES-${String(item.id).padStart(6, "0")}`,
            originalId: item.id,
            serviceType: item.reserve_type || "一般接送",
            date: dateStr,
            time: timeStr,
            pickup: item.pickup_location,
            dropoff: item.dropoff_location,
            driver: item.driver_name || "待指派",
            vehicle: "一般車輛",
            rating: null,
            rawStatus: item.status,
            status: translateStatus(item.status),
            statusColor: getStatusStyle(item.status),
          };
        });
        setBookings(formattedData);
        setError(null);
      } catch (err) {
        console.error("Fetch error:", err);
        setError("無法載入行程紀錄，請確認伺服器是否開啟。");
      } finally {
        setLoading(false);
      }
    };

    fetchReservations();
  }, []);

  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      const query = searchQuery.toLowerCase();
      const matchesSearch =
        !query.trim() ||
        b.id.toLowerCase().includes(query) ||
        b.pickup.toLowerCase().includes(query) ||
        b.dropoff.toLowerCase().includes(query) ||
        b.status.toLowerCase().includes(query);

      let matchesFilter = true;
      if (filterStatus === "pending") {
        matchesFilter = b.rawStatus === "pending";
      } else if (filterStatus === "active") {
        // 行程中：已接單但還沒抵達目的地
        matchesFilter = ["scheduled", "en_route", "arrived", "in_progress", "confirmed", "heading", "onboard"].includes(
          b.rawStatus,
        );
      } else if (filterStatus === "completed") {
        // 已完成：已抵達目的地
        matchesFilter =
          b.rawStatus === "completed" || b.rawStatus === "已抵達目的地";
      } else if (filterStatus === "cancelled") {
        matchesFilter = b.rawStatus === "cancelled" || b.rawStatus === "已取消";
      }

      return matchesSearch && matchesFilter;
    });
  }, [searchQuery, bookings, filterStatus]);

  const totalPages = Math.ceil(filteredBookings.length / itemsPerPage);
  const startIdx = (currentPage - 1) * itemsPerPage;
  const endIdx = startIdx + itemsPerPage;
  const paginatedBookings = filteredBookings.slice(startIdx, endIdx);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, filterStatus]);

  function openCancelModal(reservationId, displayId) {
    setCancelModal({
      isOpen: true,
      reservationId: reservationId,
      reservationName: displayId,
    });
  }

  function closeCancelModal() {
    setCancelModal({
      isOpen: false,
      reservationId: null,
      reservationName: null,
    });
  }

  async function confirmCancel() {
    try {
      setCanceling(true);
      await axios.patch(
        `http://127.0.0.1:8000/api/reservations/${cancelModal.reservationId}/`,
        { status: "cancelled" },
      );

      setBookings((prev) =>
        prev.map((b) =>
          b.originalId === cancelModal.reservationId
            ? {
                ...b,
                rawStatus: "cancelled",
                status: "已取消",
                statusColor: getStatusStyle("cancelled"),
              }
            : b,
        ),
      );

      closeCancelModal();
      alert("已成功取消預約");
    } catch (err) {
      console.error("Cancel reservation error:", err);
      alert("取消預約失敗，請稍後重試。");
    } finally {
      setCanceling(false);
    }
  }

  function handleNewBooking() {
    navigate("/");
  }

  return (
    <div className="min-h-dvh bg-gradient-to-b from-slate-50 to-white">
      <div className="mx-auto max-w-4xl px-6 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            我的行程紀錄
          </h1>
          <p className="mt-2 text-slate-600">檢視和管理您所有的用車行程。</p>
        </div>

        {/* 搜尋與過濾區塊 */}
        <div className="mb-6 space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
            <div className="relative">
              <svg
                className="absolute left-3 top-1/2 size-5 -translate-y-1/2 text-slate-400"
                viewBox="0 0 20 20"
                fill="currentColor"
                aria-hidden
              >
                <path
                  fillRule="evenodd"
                  d="M9 3.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM2 9a7 7 0 1112.452 4.391l3.328 3.329a.75.75 0 11-1.06 1.06l-3.329-3.328A7 7 0 012 9z"
                  clipRule="evenodd"
                />
              </svg>
              <input
                type="text"
                placeholder="搜尋訂單編號、地點、狀態..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-md border-0 bg-transparent py-2 pl-10 pr-4 text-slate-900 placeholder-slate-400 outline-none focus:ring-0"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {FILTER_TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilterStatus(tab.id)}
                className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors border ${
                  filterStatus === tab.id
                    ? "border-blue-600 bg-blue-600 text-white shadow-sm"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* 清單顯示區塊 */}
        <div className="space-y-3">
          {loading && (
            <div className="text-center py-12 text-slate-500">載入中...</div>
          )}

          {error && (
            <div className="rounded-md bg-red-50 p-4 text-center text-red-700">
              {error}
            </div>
          )}

          {!loading && !error && filteredBookings.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
              <svg
                className="mx-auto size-12 text-slate-300 mb-3"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.5}
              >
                <path d="M9 12h6m-6 4h6M7 3h10a2 2 0 012 2v14a2 2 0 01-2 2H7a2 2 0 01-2-2V5a2 2 0 012-2z" />
              </svg>
              <p className="text-slate-500">未找到符合條件的預約</p>
            </div>
          ) : (
            paginatedBookings.map((b) => (
              <div
                key={b.id}
                className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all hover:shadow-md"
              >
                <div className="flex flex-col md:flex-row">
                  {/* 左側：詳細資訊 (靜態) */}
                  <div className="p-6 md:w-2/3 md:border-r md:border-slate-100">
                    {/* Header */}
                    <div className="mb-4 flex items-center justify-between">
                      <div>
                        <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                          預約編號
                        </div>
                        <div className="font-mono text-lg font-bold text-slate-900">
                          {b.id}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                          預約時間
                        </div>
                        <div className="font-medium text-slate-900">
                          {b.date}{" "}
                          <span className="text-slate-300 mx-1">|</span>{" "}
                          {b.time}
                        </div>
                      </div>
                    </div>

                    {/* Route Visual */}
                    <div className="relative mb-6 pl-2">
                      <div className="absolute left-[7px] top-2 bottom-6 w-0.5 bg-slate-200" />
                      <div className="space-y-6">
                        <div className="relative flex items-start gap-4">
                          <div className="relative z-10 mt-1 size-4 rounded-full border-2 border-white bg-emerald-500 shadow-sm ring-1 ring-emerald-100" />
                          <div>
                            <div className="text-xs font-semibold text-slate-400 mb-0.5">
                              上車地點
                            </div>
                            <div className="font-medium text-slate-900">
                              {b.pickup}
                            </div>
                          </div>
                        </div>
                        <div className="relative flex items-start gap-4">
                          <div className="relative z-10 mt-1 size-4 rounded-full border-2 border-white bg-rose-500 shadow-sm ring-1 ring-rose-100" />
                          <div>
                            <div className="text-xs font-semibold text-slate-400 mb-0.5">
                              下車地點
                            </div>
                            <div className="font-medium text-slate-900">
                              {b.dropoff}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Info Grid */}
                    <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-50">
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex size-10 items-center justify-center rounded-lg ${getServiceTypeConfig(b.serviceType).badge} bg-opacity-10`}
                        >
                          <svg
                            className="size-5"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M13 10V3L4 14h7v7l9-11h-7z"
                            />
                          </svg>
                        </div>
                        <div>
                          <div className="text-xs font-medium text-slate-500">
                            服務類型
                          </div>
                          <div className="font-semibold text-slate-900">
                            {getServiceTypeConfig(b.serviceType).name}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="flex size-10 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                          <svg
                            className="size-5"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                            />
                          </svg>
                        </div>
                        <div>
                          <div className="text-xs font-medium text-slate-500">
                            司機
                          </div>
                          <div className="font-semibold text-slate-900">
                            {b.driver}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 右側：狀態與操作 (動態) */}
                  <div
                    className={`p-6 md:w-1/3 flex flex-col justify-between ${
                      (b.rawStatus === "en_route" || b.rawStatus === "heading") ||
                      b.rawStatus === "arrived" ||
                      (b.rawStatus === "in_progress" || b.rawStatus === "onboard")
                        ? "bg-indigo-50/50"
                        : "bg-slate-50/50"
                    }`}
                  >
                    <div>
                      <div className="mb-4 text-center md:text-right">
                        <span
                          className={`inline-flex items-center rounded-full px-4 py-1.5 text-sm font-bold tracking-wide shadow-sm ${b.statusColor}`}
                        >
                          {b.status}
                        </span>
                      </div>

                      {/* Status Message / ETA */}
                      {(b.rawStatus === "en_route" || b.rawStatus === "heading") && (
                        <div className="text-center md:text-right mb-6">
                          <div className="text-3xl font-bold text-indigo-600 font-mono tracking-tight">
                            ~{generateMockETA()}
                            <span className="text-base font-medium text-indigo-400 ml-1">
                              min
                            </span>
                          </div>
                          <div className="text-xs font-medium text-indigo-400">
                            預計抵達時間
                          </div>
                        </div>
                      )}
                      {b.rawStatus === "arrived" && (
                        <div className="text-center md:text-right mb-6">
                          <div className="text-lg font-bold text-orange-500">
                            司機已抵達
                          </div>
                          <div className="text-xs text-orange-400">
                            請前往上車地點
                          </div>
                        </div>
                      )}
                      {(b.rawStatus === "in_progress" || b.rawStatus === "onboard") && (
                        <div className="text-center md:text-right mb-6">
                          <div className="text-3xl font-bold text-purple-600 font-mono tracking-tight">
                            ~{generateMockETA() + 5}
                            <span className="text-base font-medium text-purple-400 ml-1">
                              min
                            </span>
                          </div>
                          <div className="text-xs font-medium text-purple-400">
                            預計抵達目的地
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="space-y-2 mt-auto">
                      {((b.rawStatus === "en_route" || b.rawStatus === "heading") ||
                        b.rawStatus === "arrived" ||
                        (b.rawStatus === "in_progress" || b.rawStatus === "onboard")) && (
                        <button
                          onClick={() => openTrackingModal(b)}
                          className="w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-indigo-700 hover:shadow-md transition-all active:scale-[0.98] flex items-center justify-center gap-2"
                        >
                          <svg
                            className="size-5"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                            />
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                            />
                          </svg>
                          追蹤司機
                        </button>
                      )}

                      {(b.rawStatus === "pending" ||
                        (b.rawStatus === "scheduled" || b.rawStatus === "confirmed")) && (
                        <button
                          onClick={() => openCancelModal(b.originalId, b.id)}
                          className="w-full rounded-xl border border-red-200 bg-white px-4 py-2.5 text-sm font-bold text-red-600 hover:bg-red-50 hover:border-red-300 transition-all active:scale-[0.98]"
                        >
                          取消預約
                        </button>
                      )}

                      {/* 返程呼叫按鈕：只有已完成的行程才能呼叫返程 */}
                      {b.rawStatus === "completed" ||
                      b.rawStatus === "已完成" ? (
                        returnTripStatus[b.originalId]?.called ? (
                          // 🔥 已呼叫返程：顯示司機前往中的狀態
                          <div className="space-y-3">
                            <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-200">
                              <div className="flex items-center justify-between mb-2">
                                <span className="inline-flex items-center rounded-full px-3 py-1 text-xs font-bold bg-indigo-600 text-white">
                                  司機前往中
                                </span>
                              </div>
                              <div className="text-center">
                                <div className="text-3xl font-bold text-indigo-600 font-mono tracking-tight">
                                  ~{returnTripStatus[b.originalId]?.eta || 10}
                                  <span className="text-base font-medium text-indigo-400 ml-1">
                                    min
                                  </span>
                                </div>
                                <div className="text-xs font-medium text-indigo-400">
                                  預計抵達時間
                                </div>
                              </div>
                            </div>
                            <button
                              onClick={() =>
                                openTrackingModal({
                                  ...b,
                                  rawStatus: "en_route",
                                  status: "司機前往中",
                                  pickup: b.dropoff, // 返程的上車點是原來的下車點
                                  dropoff: b.pickup, // 返程的下車點是原來的上車點
                                })
                              }
                              className="w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-indigo-700 hover:shadow-md transition-all active:scale-[0.98] flex items-center justify-center gap-2"
                            >
                              <svg
                                className="size-5"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                                />
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                                />
                              </svg>
                              追蹤司機
                            </button>
                          </div>
                        ) : (
                          // 尚未呼叫返程：顯示返程呼叫按鈕
                          <button
                            onClick={() => {
                              // 🔥 純前端模擬：記錄返程呼叫狀態
                              const eta = generateMockETA();
                              setReturnTripStatus((prev) => ({
                                ...prev,
                                [b.originalId]: { called: true, eta },
                              }));
                            }}
                            className="w-full rounded-xl border border-purple-300 bg-gradient-to-r from-purple-500 to-indigo-600 px-4 py-2.5 text-sm font-bold text-white shadow-md hover:from-purple-600 hover:to-indigo-700 transition-all active:scale-[0.98]"
                          >
                            🚗 返程呼叫
                          </button>
                        )
                      ) : (
                        b.rawStatus !== "cancelled" &&
                        b.rawStatus !== "已取消" && (
                          <div className="relative group">
                            <button
                              disabled
                              className="w-full rounded-xl border border-slate-200 bg-slate-100 px-4 py-2.5 text-sm font-bold text-slate-400 cursor-not-allowed"
                            >
                              返程呼叫
                            </button>
                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-1.5 bg-slate-800 text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                              ⏳ 需等待去程結束後才能呼叫返程
                            </div>
                          </div>
                        )
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* 分頁與 Modal 保持不變... */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
          {totalPages > 1 && (
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
              >
                上一頁
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                (page) => (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                      currentPage === page
                        ? "bg-blue-600 text-white"
                        : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {page}
                  </button>
                ),
              )}
              <button
                onClick={() =>
                  setCurrentPage((prev) => Math.min(totalPages, prev + 1))
                }
                disabled={currentPage === totalPages}
                className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
              >
                下一頁
              </button>
            </div>
          )}

          <button
            onClick={handleNewBooking}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-blue-600 px-5 py-2.5 text-white shadow hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            開始新預約
          </button>
        </div>

        {/* 取消確認 Modal */}
        {cancelModal.isOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur">
            <div className="mx-4 rounded-2xl bg-white p-6 shadow-xl max-w-sm w-full animate-in fade-in zoom-in-95">
              <div className="flex items-start gap-4">
                <div className="flex size-12 items-center justify-center rounded-full bg-red-100">
                  <svg
                    className="size-6 text-red-600"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path d="M12 9v2m0 4v2m-6.773-4h13.546a2 2 0 0 1 1.977 2.304l-1.255 6.355A2 2 0 0 1 17.496 21H6.504a2 2 0 0 1-1.977-2.304l1.255-6.355A2 2 0 0 1 5.227 11Z" />
                  </svg>
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-slate-900">
                    確認取消預約
                  </h3>
                  <p className="mt-2 text-sm text-slate-600">
                    您確定要取消預約{" "}
                    <strong>{cancelModal.reservationName}</strong>{" "}
                    嗎？此操作無法復原。
                  </p>
                </div>
              </div>

              <div className="mt-6 flex gap-3">
                <button
                  onClick={closeCancelModal}
                  disabled={canceling}
                  className="flex-1 rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition"
                >
                  取消
                </button>
                <button
                  onClick={confirmCancel}
                  disabled={canceling}
                  className="flex-1 rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50 transition"
                >
                  {canceling ? "處理中..." : "確認取消"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 司機追蹤 Modal */}
        {trackingModal.isOpen && trackingModal.reservation && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur">
            <div className="mx-4 rounded-2xl bg-white p-6 shadow-xl max-w-md w-full animate-in fade-in zoom-in-95">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-slate-900">查看狀態</h3>
                <button
                  onClick={closeTrackingModal}
                  className="rounded-full p-1 hover:bg-slate-100 transition"
                >
                  <svg
                    className="size-6 text-slate-500"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* 司機狀態 */}
              <div className="text-center mb-6">
                {(trackingModal.reservation.rawStatus === "en_route" || trackingModal.reservation.rawStatus === "heading") ? (
                  <>
                    <div className="mx-auto mb-4 flex size-20 items-center justify-center rounded-full bg-indigo-100 animate-pulse">
                      <svg
                        className="size-10 text-indigo-600"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2}
                      >
                        <path d="M8 7v8a2 2 0 002 2h6M8 7V5a2 2 0 012-2h6a2 2 0 012 2v10M8 7H6a2 2 0 00-2 2v6a2 2 0 002 2h2" />
                        <circle cx="7" cy="17" r="2" />
                        <circle cx="17" cy="17" r="2" />
                      </svg>
                    </div>
                    <div className="text-2xl font-bold text-indigo-600 mb-2">
                      司機前往中
                    </div>
                    <div className="text-slate-500">
                      司機正在前往您的上車地點
                    </div>
                  </>
                ) : (
                  <>
                    <div className="mx-auto mb-4 flex size-20 items-center justify-center rounded-full bg-orange-100">
                      <svg
                        className="size-10 text-orange-500"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                      >
                        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
                      </svg>
                    </div>
                    <div className="text-2xl font-bold text-orange-500 mb-2">
                      司機已抵達
                    </div>
                    <div className="text-slate-500">
                      司機已在您的上車地點等候
                    </div>
                  </>
                )}
              </div>

              {/* 預計抵達時間 (假資料) */}
              {(trackingModal.reservation.rawStatus === "en_route" || trackingModal.reservation.rawStatus === "heading") && (
                <div className="p-4 rounded-xl border border-indigo-200 bg-indigo-50 mb-6">
                  <div className="text-xs font-semibold text-indigo-600 mb-1">
                    ⏱️ 預計抵達時間
                  </div>
                  <div className="text-3xl font-bold text-indigo-700">
                    約 {generateMockETA()} 分鐘
                  </div>
                  <div className="text-xs text-indigo-500 mt-1">
                    依路況可能有所變動
                  </div>
                </div>
              )}

              {/* 司機資訊 */}
              <div className="p-4 rounded-xl bg-slate-50 mb-6">
                <div className="text-xs font-semibold text-slate-500 mb-2">
                  司機資訊
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex size-12 items-center justify-center rounded-full bg-slate-200">
                    <svg
                      className="size-6 text-slate-500"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                    >
                      <path
                        fillRule="evenodd"
                        d="M7.5 6a4.5 4.5 0 119 0 4.5 4.5 0 01-9 0zM3.751 20.105a8.25 8.25 0 0116.498 0 .75.75 0 01-.437.695A18.683 18.683 0 0112 22.5c-2.786 0-5.433-.608-7.812-1.7a.75.75 0 01-.437-.695z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </div>
                  <div>
                    <div className="font-medium text-slate-900">
                      {trackingModal.reservation.driver}
                    </div>
                    <div className="text-sm text-slate-500">
                      車牌號碼：ABC-1234
                    </div>
                    <div className="text-sm text-slate-500">
                      車型：Toyota Camry
                    </div>
                    <div className="text-sm text-slate-500">
                      連絡電話：0912-345-678
                    </div>
                  </div>
                </div>
              </div>

              {/* 上車地點 */}
              <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50 mb-6">
                <div className="text-xs font-semibold text-emerald-600 mb-1">
                  📍 上車地點
                </div>
                <div className="text-sm font-medium text-slate-900">
                  {trackingModal.reservation.pickup}
                </div>
              </div>

              <button
                onClick={closeTrackingModal}
                className="w-full rounded-md bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 transition"
              >
                關閉
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
