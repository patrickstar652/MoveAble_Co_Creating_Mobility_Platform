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

// 3. 🔥 修改狀態對應顏色 (改為實心深色背景，讓提示更顯眼)
const getStatusStyle = (status) => {
  // 共通樣式：加入 shadow-sm 增加立體感
  const baseStyle = "shadow-sm text-white"; 

  switch (status?.toLowerCase()) {
    case "completed":
    case "已完成":
      // 改為深綠色實心
      return `${baseStyle} bg-green-600`;
      
    case "confirmed":
    case "預約成功":
    case "司機已接單":
      // 改為深藍色實心
      return `${baseStyle} bg-blue-600`;
      
    case "heading":
    case "司機前往中":
      // 改為深靛色實心
      return `${baseStyle} bg-indigo-600`;
      
    case "arrived":
    case "司機已抵達":
      // 改為深橘色實心
      return `${baseStyle} bg-orange-500`;
      
    case "onboard":
    case "行程中":
      // 改為深紫色實心
      return `${baseStyle} bg-purple-600`;
      
    case "pending":
    case "預約中":
      // 預約中維持黃色系，但稍微加深一點確保文字清晰，或用深黃色
      return `${baseStyle} bg-amber-500`;
      
    case "cancelled":
    case "已取消":
      // 改為深紅色實心
      return `${baseStyle} bg-red-500`;
      
    default:
      return "bg-slate-200 text-slate-600";
  }
};

// 4. 翻譯狀態
const translateStatus = (status) => {
  const map = {
    pending: "預約中",
    confirmed: "預約成功", 
    heading: "司機前往中",
    arrived: "司機已抵達",
    onboard: "行程中",
    completed: "已完成",
    cancelled: "已取消",
  };
  return map[status] || status || "未知";
};

// 5. 過濾按鈕
const FILTER_TABS = [
  { id: "all", label: "全部" },
  { id: "pending", label: "預約中" },
  { id: "active", label: "進行中" },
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

  // 返程呼叫狀態：記錄每個訂單的司機預計抵達時間
  const [returnCallStatus, setReturnCallStatus] = useState({});

  // 處理返程呼叫
  const handleReturnCall = (bookingId) => {
    // 先顯示 loading 狀態
    setReturnCallStatus(prev => ({
      ...prev,
      [bookingId]: {
        loading: true,
        called: false,
        arrivalTime: null
      }
    }));

    // 模擬 API 呼叫延遲，1.5 秒後顯示結果
    setTimeout(() => {
      const arrivalTime = new Date(Date.now() + 10 * 60 * 1000);
      const arrivalTimeStr = arrivalTime.toLocaleTimeString('zh-TW', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      });
      setReturnCallStatus(prev => ({
        ...prev,
        [bookingId]: {
          loading: false,
          called: true,
          arrivalTime: arrivalTimeStr
        }
      }));
    }, 1500);
  };


  // 取消預約的 Modal
  const [cancelModal, setCancelModal] = useState({
    isOpen: false,
    reservationId: null,
    reservationName: null,
  });
  const [canceling, setCanceling] = useState(false);

  useEffect(() => {
    const fetchReservations = async () => {
      try {
        setLoading(true);
        // 假設使用者 ID 為 1
        const response = await axios.get(
          "http://127.0.0.1:8000/api/reservation/?user_id=1"
        );

        const formattedData = response.data.map((item) => {
          const match = item.datetime?.match(
            /(\d{4})-(\d{2})-(\d{2})[T\s](\d{2}):(\d{2})(?::(\d{2}))?/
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
            driver: item.driver_profile
              ? `司機 #${item.driver_profile}`
              : "待指派",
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
        matchesFilter = ["confirmed", "heading", "arrived", "onboard"].includes(b.rawStatus);
      } else if (filterStatus === "completed") {
        matchesFilter = b.rawStatus === "completed" || b.rawStatus === "已完成";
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
        `http://127.0.0.1:8000/api/reservation/${cancelModal.reservationId}/`,
        { status: "cancelled" }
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
            : b
        )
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
    <div className="min-h-dvh bg-linear-to-b from-slate-50 to-white">
      <main className="mx-auto max-w-5xl px-6 py-10">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            我的叫車紀錄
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
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition"
              >
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div className="flex-1">
                    <div className="text-sm font-semibold text-slate-600 mb-1">
                      預約編號
                    </div>
                    <div className="font-mono text-lg font-bold text-slate-900">
                      {b.id}
                    </div>
                  </div>
                  {/* 🔥 這裡調整了 padding (px-4 py-1.5) 讓按鈕看起來更飽滿 */}
                  <span
                    className={`inline-flex items-center rounded-full px-4 py-1.5 text-xs font-bold tracking-wide ${b.statusColor}`}
                  >
                    {b.status}
                  </span>
                </div>

                {/* 地點 */}
                <div className="mb-4 space-y-3 pb-4 border-b">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-xs font-semibold text-slate-600 mb-1">
                        上車地點
                      </div>
                      <div className="text-sm font-medium text-slate-900">
                        {b.pickup}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-slate-600 mb-1">
                        下車地點
                      </div>
                      <div className="text-sm font-medium text-slate-900">
                        {b.dropoff}
                      </div>
                    </div>
                  </div>
                </div>

                {/* 詳細資訊 */}
                <div className="mb-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <div>
                    <div className="text-xs font-semibold text-slate-600 mb-1">
                      預約日期
                    </div>
                    <div className="text-sm font-medium text-slate-900">
                      {b.date}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-600 mb-1">
                      預約時間
                    </div>
                    <div className="text-sm font-medium text-slate-900">
                      {b.time}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-600 mb-1">
                      服務類型
                    </div>
                    <span
                      className={`inline-flex items-center rounded-md px-2 py-1 font-medium text-xs ${
                        getServiceTypeConfig(b.serviceType).badge
                      }`}
                    >
                      {getServiceTypeConfig(b.serviceType).name}
                    </span>
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-600 mb-1">
                      司機
                    </div>
                    <div className="text-sm font-medium text-slate-900">
                      {b.driver}
                    </div>
                  </div>
                </div>

                {/* 返程呼叫 Loading 狀態 */}
                {returnCallStatus[b.originalId]?.loading && (
                  <div className="mb-4 rounded-xl border-2 border-blue-200 bg-gradient-to-r from-blue-50 to-indigo-50 p-4">
                    <div className="flex items-center justify-center gap-3">
                      <svg className="size-6 text-blue-600 animate-spin" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      <span className="text-sm font-medium text-blue-700">正在呼叫返程司機...</span>
                    </div>
                  </div>
                )}

                {/* 返程呼叫狀態顯示 */}
                {returnCallStatus[b.originalId]?.called && (
                  <div className="mb-4 rounded-xl border-2 border-emerald-200 bg-gradient-to-r from-emerald-50 to-teal-50 p-4 animate-pulse">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="flex size-10 items-center justify-center rounded-full bg-emerald-100">
                          <svg className="size-5 text-emerald-600 animate-spin" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                          </svg>
                        </div>
                        <div>
                          <div className="text-sm font-semibold text-emerald-800">返程司機前往中</div>
                          <div className="text-xs text-emerald-600">從 {b.dropoff} 接您</div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-xs text-emerald-600 mb-1">預計抵達</div>
                        <div className="text-2xl font-bold font-mono text-emerald-700">
                          {returnCallStatus[b.originalId].arrivalTime}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* 按鈕區 */}
                {(b.rawStatus === "pending" || b.rawStatus === "confirmed") && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => openCancelModal(b.originalId, b.id)}
                      className="flex-1 rounded-md border border-red-300 bg-red-50 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-100 transition"
                    >
                      取消預約
                    </button>
                    {!returnCallStatus[b.originalId]?.called && !returnCallStatus[b.originalId]?.loading ? (
                      <button
                        onClick={() => handleReturnCall(b.originalId)}
                        className="flex-1 rounded-md border border-blue-300 bg-blue-50 px-4 py-2 text-sm font-medium text-blue-700 hover:bg-blue-100 transition"
                      >
                        返程呼叫
                      </button>
                    ) : (
                      <button
                        disabled
                        className="flex-1 rounded-md border border-slate-200 bg-slate-100 px-4 py-2 text-sm font-medium text-slate-400 cursor-not-allowed"
                      >
                        {returnCallStatus[b.originalId]?.loading ? '呼叫中...' : '已呼叫返程'}
                      </button>
                    )}
                  </div>
                )}

                {!(b.rawStatus === "pending" || b.rawStatus === "confirmed") && (
                  !returnCallStatus[b.originalId]?.called ? (
                    <button
                      onClick={() => handleReturnCall(b.originalId)}
                      className="w-full rounded-md border border-blue-300 bg-blue-50 px-4 py-2 text-sm font-medium text-blue-700 hover:bg-blue-100 transition"
                    >
                      返程呼叫
                    </button>
                  ) : (
                    <button
                      disabled
                      className="w-full rounded-md border border-slate-200 bg-slate-100 px-4 py-2 text-sm font-medium text-slate-400 cursor-not-allowed"
                    >
                      已呼叫返程
                    </button>
                  )
                )}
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
                )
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
      </main>

      <footer className="mt-12 border-t py-6 text-center text-sm text-slate-500">
        © {new Date().getFullYear()} CarGo. All rights reserved.
      </footer>
    </div>
  );
}