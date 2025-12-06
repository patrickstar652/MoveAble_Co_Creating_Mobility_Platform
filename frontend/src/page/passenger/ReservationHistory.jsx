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
  if (!serviceType) return CARS[0]; // 預設為第一個
  
  const type = String(serviceType).toLowerCase();
  return CARS.find(car => car.id === type) || CARS[0];
};

// 3. 修改狀態對應顏色
const getStatusStyle = (status) => {
  switch (status?.toLowerCase()) {
    case "completed":
    case "已完成":
      return "bg-green-100 text-green-700";
    case "confirmed":
    case "預約成功":
      return "bg-blue-100 text-blue-700";
    case "pending":
    case "預約中":
      return "bg-amber-100 text-amber-700";
    case "cancelled":
    case "已取消":
      return "bg-red-100 text-red-700";
    default:
      return "bg-slate-100 text-slate-700";
  }
};

// 4. 翻譯狀態
const translateStatus = (status) => {
  const map = {
    pending: "預約中",
    confirmed: "預約成功",
    completed: "已完成",
    cancelled: "已取消",
  };
  return map[status] || status || "未知";
};

// 3. 修改過濾按鈕的文字
const FILTER_TABS = [
  { id: "all", label: "全部" },
  { id: "pending", label: "預約中" },
  { id: "active", label: "預約成功" },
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

  // 取消預約的 Modal 狀態
  const [cancelModal, setCancelModal] = useState({
    isOpen: false,
    reservationId: null,
    reservationName: null, // 這裡我們存預約編號或乘客名
  });
  const [canceling, setCanceling] = useState(false);

  useEffect(() => {
    const fetchReservations = async () => {
      try {
        setLoading(true);
        const response = await axios.get(
          "http://127.0.0.1:8000/api/reservation/?user_id=1"
        );

        const formattedData = response.data.map((item) => {
          // 將後端時間視為「本地時間字串」，避免重複套用時區造成 +8h 位移
          const match = item.datetime?.match(/(\d{4})-(\d{2})-(\d{2})[T\s](\d{2}):(\d{2})(?::(\d{2}))?/);
          
          let dateStr = '';
          let timeStr = '';
          
          if (match) {
            const [_, y, m, d, hh, mm] = match;
            dateStr = `${y}年${parseInt(m)}月${parseInt(d)}日`;
            timeStr = `${hh}:${mm}`;
          } else {
            // 後援：嘗試直接解析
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

  // 4. 修改過濾邏輯
  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      // 文字搜尋
      const query = searchQuery.toLowerCase();
      const matchesSearch =
        !query.trim() ||
        b.id.toLowerCase().includes(query) ||
        b.pickup.toLowerCase().includes(query) ||
        b.dropoff.toLowerCase().includes(query) ||
        b.status.toLowerCase().includes(query);

      // 按鈕狀態過濾
      let matchesFilter = true;
      if (filterStatus === "pending") {
        matchesFilter = b.status === "預約中";
      } else if (filterStatus === "active") {
        matchesFilter = b.status === "預約成功";
      } else if (filterStatus === "completed") {
        matchesFilter = b.status === "已完成";
      } else if (filterStatus === "cancelled") {
        matchesFilter = b.status === "已取消";
      }

      return matchesSearch && matchesFilter;
    });
  }, [searchQuery, bookings, filterStatus]);

  // 計算分頁資料
  const ITEMS_PER_PAGE = 3;
  const totalPages = Math.ceil(filteredBookings.length / ITEMS_PER_PAGE);
  const startIdx = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIdx = startIdx + ITEMS_PER_PAGE;
  const paginatedBookings = filteredBookings.slice(startIdx, endIdx);

  // 當過濾條件改變時重置頁碼
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, filterStatus]);

  // 打開取消 Modal
  function openCancelModal(reservationId, displayId) {
    setCancelModal({
      isOpen: true,
      reservationId: reservationId, // 這是給 API 用的原始 ID (例如: 5)
      reservationName: displayId,   // 這是顯示用的編號 (例如: RES-000005)
    });
  }

  // 關閉取消 Modal
  function closeCancelModal() {
    setCancelModal({
      isOpen: false,
      reservationId: null,
      reservationName: null,
    });
  }

  // 🔥🔥🔥 關鍵修改：解開這裡的註解，並實作取消邏輯 🔥🔥🔥
  async function confirmCancel() {
    try {
      setCanceling(true);
      
      // 1. 發送 API 請求給後端，將狀態改為 cancelled
      await axios.patch(
        `http://127.0.0.1:8000/api/reservation/${cancelModal.reservationId}/`,
        { status: "cancelled" }
      );

      // 2. 更新前端的 State (不用重新整理網頁)
      setBookings((prev) =>
        prev.map((b) =>
          b.originalId === cancelModal.reservationId
            ? { 
                ...b, 
                status: "已取消", 
                statusColor: getStatusStyle("cancelled") 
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
                placeholder="搜尋訂單編號、乘客姓名、電話、地點或服務類型..."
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
                {/* ... (中間顯示預約資料的部分保持不變) ... */}
                
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div className="flex-1">
                    <div className="text-sm font-semibold text-slate-600 mb-1">預約編號</div>
                    <div className="font-mono text-lg font-bold text-slate-900">{b.id}</div>
                  </div>
                  <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${b.statusColor}`}>
                    {b.status}
                  </span>
                </div>

                {/* 地點 */}
                <div className="mb-4 space-y-3 pb-4 border-b">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-xs font-semibold text-slate-600 mb-1">上車地點</div>
                      <div className="text-sm font-medium text-slate-900">{b.pickup}</div>
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-slate-600 mb-1">下車地點</div>
                      <div className="text-sm font-medium text-slate-900">{b.dropoff}</div>
                    </div>
                  </div>
                </div>

                {/* 詳細資訊 */}
                <div className="mb-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <div>
                    <div className="text-xs font-semibold text-slate-600 mb-1">預約日期</div>
                    <div className="text-sm font-medium text-slate-900">{b.date}</div>
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-600 mb-1">預約時間</div>
                    <div className="text-sm font-medium text-slate-900">{b.time}</div>
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-600 mb-1">服務類型</div>
                    <span className={`inline-flex items-center rounded-md px-2 py-1 font-medium text-xs ${getServiceTypeConfig(b.serviceType).badge}`}>
                      {getServiceTypeConfig(b.serviceType).name}
                    </span>
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-600 mb-1">司機</div>
                    <div className="text-sm font-medium text-slate-900">{b.driver}</div>
                  </div>
                </div>

                {/* 取消按鈕 */}
                {(b.status === "預約中" || b.status === "預約成功") && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => openCancelModal(b.originalId, b.id)} // 傳入原始ID和顯示編號
                      className="flex-1 rounded-md border border-red-300 bg-red-50 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-100 transition"
                    >
                      取消預約
                    </button>
                    <button
                      onClick={() => {
                        // 回程邏輯：交換上下車地點，創建新預約
                        const newBooking = {
                          date: b.date,
                          time: b.time,
                          pickup: b.dropoff,
                          dropoff: b.pickup,
                        };
                        navigate("/form", { state: newBooking });
                      }}
                      className="flex-1 rounded-md border border-blue-300 bg-blue-50 px-4 py-2 text-sm font-medium text-blue-700 hover:bg-blue-100 transition"
                    >
                      回程
                    </button>
                  </div>
                )}
                {(b.status === "預約中" || b.status === "預約成功") === false && (
                  <button
                    onClick={() => {
                      // 回程邏輯：交換上下車地點，創建新預約
                      const newBooking = {
                        date: b.date,
                        time: b.time,
                        pickup: b.dropoff,
                        dropoff: b.pickup,
                      };
                      navigate("/form", { state: newBooking });
                    }}
                    className="w-full rounded-md border border-blue-300 bg-blue-50 px-4 py-2 text-sm font-medium text-blue-700 hover:bg-blue-100 transition"
                  >
                    回程
                  </button>
                )}
              </div>
            ))
          )}
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
          {/* 分頁按鈕 */}
          {totalPages > 1 && (
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
              >
                上一頁
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                <button
                  key={page}
                  onClick={() => setCurrentPage(page)}
                  className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                    currentPage === page
                      ? 'bg-blue-600 text-white'
                      : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {page}
                </button>
              ))}
              <button
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
                className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
              >
                下一頁
              </button>
            </div>
          )}
          
          {/* 新預約按鈕 */}
          <button
            onClick={handleNewBooking}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-blue-600 px-5 py-2.5 text-white shadow hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            開始新預約
          </button>
        </div>

        {/* 🔥🔥🔥 取消確認 Modal 🔥🔥🔥 */}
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
                  onClick={confirmCancel} // 🔥 解除註解，綁定確認函式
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