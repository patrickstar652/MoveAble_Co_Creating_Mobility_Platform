import React, { useMemo, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios"; // 記得確保有安裝 axios

// 狀態對應顏色 helper
const getStatusStyle = (status) => {
  // 將後端的 status 字串轉為對應的樣式
  switch (status?.toLowerCase()) {
    case "completed":
    case "已完成":
      return "bg-green-100 text-green-700";
    case "confirmed":
    case "進行中":
      return "bg-blue-100 text-blue-700";
    case "pending":
    case "已預約":
      return "bg-amber-100 text-amber-700";
    case "cancelled":
    case "已取消":
      return "bg-red-100 text-red-700";
    default:
      return "bg-slate-100 text-slate-700";
  }
};

// 狀態翻譯 helper (英文 -> 中文)
const translateStatus = (status) => {
  const map = {
    pending: "處理中",
    confirmed: "已確認",
    completed: "已完成",
    cancelled: "已取消",
  };
  return map[status] || status || "未知";
};

export default function ReservationHistory() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");

  // 用來存從後端抓回來的資料
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // 1. 使用 useEffect 向後端抓資料
  // ... 你的程式碼 ...

  // 1. 使用 useEffect 向後端抓資料
  useEffect(() => {
    const fetchReservations = async () => {
      try {
        setLoading(true);
        const response = await axios.get(
          "http://127.0.0.1:8000/api/reservation/?user_id=1"
        );

        const formattedData = response.data.map((item) => {
          // 處理時間格式
          const dateObj = new Date(item.datetime);

          // 🔥 修改這裡：加上 { timeZone: 'UTC' }
          // 這樣瀏覽器就會直接顯示資料庫原本的時間，而不會自動 +8 小時

          const dateStr = dateObj.toLocaleDateString("zh-TW", {
            timeZone: "UTC",
          });

          const timeStr = dateObj.toLocaleTimeString("zh-TW", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: false,
            timeZone: "UTC", // <--- 關鍵：強制用 UTC 顯示
          });

          return {
            id: `RES-${String(item.id).padStart(6, "0")}`,
            originalId: item.id,
            serviceType: item.reserve_type || "一般接送",
            date: dateStr, // 現在日期會是正確的 17 號
            time: timeStr, // 現在時間會是正確的 22:03
            pickup: item.pickup_location,
            // ... 其他欄位不變 ...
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
        // ... 後面不變 ...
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
  }, []); // 空陣列代表只在畫面載入時執行一次

  // 搜尋過濾邏輯
  const filteredBookings = useMemo(() => {
    if (!searchQuery.trim()) return bookings;
    const query = searchQuery.toLowerCase();
    return bookings.filter(
      (b) =>
        b.id.toLowerCase().includes(query) ||
        b.pickup.toLowerCase().includes(query) ||
        b.dropoff.toLowerCase().includes(query) ||
        b.status.toLowerCase().includes(query)
    );
  }, [searchQuery, bookings]);

  function handleNewBooking() {
    navigate("/"); // 導向回首頁或填表頁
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

        {/* 搜尋欄 */}
        <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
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
              placeholder="搜尋預約編號、地點或狀態..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-md border-0 bg-slate-50 py-2 pl-10 pr-4 text-slate-900 placeholder-slate-400 outline-none focus:bg-white focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {/* 狀態顯示：載入中、錯誤、或清單 */}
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
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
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
            filteredBookings.map((b) => (
              <div
                key={b.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-md transition"
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  {/* 左側：基本資訊 */}
                  <div className="space-y-2 text-sm">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-slate-600">預約編號</span>
                      <span className="font-mono font-semibold text-slate-900">
                        {b.id}
                      </span>
                    </div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-slate-600">服務類型</span>
                      <span className="inline-flex items-center rounded-md bg-emerald-100 px-2 py-0.5 font-medium text-emerald-700 text-xs">
                        {b.serviceType}
                      </span>
                    </div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-slate-600">預約日期</span>
                      <span className="font-medium text-slate-900">
                        {b.date}
                      </span>
                    </div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-slate-600">預約時間</span>
                      <span className="font-medium text-slate-900">
                        {b.time}
                      </span>
                    </div>
                  </div>

                  {/* 右側：行程和司機 */}
                  <div className="space-y-2 text-sm">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-slate-600">上車地點</span>
                      <span className="text-right font-medium text-slate-900 truncate max-w-[12rem]">
                        {b.pickup}
                      </span>
                    </div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-slate-600">下車地點</span>
                      <span className="text-right font-medium text-slate-900 truncate max-w-48">
                        {b.dropoff}
                      </span>
                    </div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-slate-600">司機</span>
                      <span className="text-right font-medium text-slate-900">
                        {b.driver}
                      </span>
                    </div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-slate-600">狀態</span>
                      <span
                        className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-semibold ${b.statusColor}`}
                      >
                        {b.status}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* 操作按鈕 */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={handleNewBooking}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-blue-600 px-5 py-2.5 text-white shadow hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            開始新預約
          </button>
        </div>
      </main>

      <footer className="mt-12 border-t py-6 text-center text-sm text-slate-500">
        © {new Date().getFullYear()} CarGo. All rights reserved.
      </footer>
    </div>
  );
}
