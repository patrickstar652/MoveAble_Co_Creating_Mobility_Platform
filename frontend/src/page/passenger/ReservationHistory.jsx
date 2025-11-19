import React, { useMemo, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

// 狀態對應顏色 helper
const getStatusStyle = (status) => {
  switch (status?.toLowerCase()) {
    case "completed":
    case "已完成":
      return "bg-green-100 text-green-700";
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

// 狀態翻譯 helper (英文 -> 中文)
// 🔥 修改：為了配合按鈕文字，我們調整一下翻譯對照
const translateStatus = (status) => {
  const map = {
    pending: "預約中", 
    completed: "已完成",
    cancelled: "已取消",
  };
  return map[status] || status || "未知";
};

// 定義過濾按鈕選項
const FILTER_TABS = [
  { id: "all", label: "全部" },
  { id: "pending", label: "預約中" },
  { id: "active", label: "進行中" },
  { id: "completed", label: "已完成" },
];

export default function ReservationHistory() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  
  // 🔥 新增：紀錄目前選中的過濾狀態 (預設為 'all')
  const [filterStatus, setFilterStatus] = useState("all");

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchReservations = async () => {
      try {
        setLoading(true);
        const response = await axios.get(
          "http://127.0.0.1:8000/api/reservation/?user_id=1"
        );

        const formattedData = response.data.map((item) => {
          const dateObj = new Date(item.datetime);
          const dateStr = dateObj.toLocaleDateString("zh-TW", {
            timeZone: "UTC",
          });
          const timeStr = dateObj.toLocaleTimeString("zh-TW", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: false,
            timeZone: "UTC",
          });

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

  // 🔥 修改：過濾邏輯加入 filterStatus 的判斷
  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      // 1. 文字搜尋邏輯
      const query = searchQuery.toLowerCase();
      const matchesSearch =
        !query.trim() ||
        b.id.toLowerCase().includes(query) ||
        b.pickup.toLowerCase().includes(query) ||
        b.dropoff.toLowerCase().includes(query) ||
        b.status.toLowerCase().includes(query);

      // 2. 按鈕狀態過濾邏輯
      let matchesFilter = true;
      if (filterStatus === "pending") {
        matchesFilter = b.status === "預約中";
      } else if (filterStatus === "active") {
        matchesFilter = b.status === "進行中";
      } else if (filterStatus === "completed") {
        matchesFilter = b.status === "已完成";
      }
      // filterStatus === 'all' 時 matchesFilter 維持 true

      return matchesSearch && matchesFilter;
    });
  }, [searchQuery, bookings, filterStatus]); // 記得把 filterStatus 加入依賴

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

        {/* 搜尋區塊 (包含搜尋欄與按鈕) */}
        <div className="mb-6 space-y-4">
          {/* 搜尋欄 */}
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

          {/* 🔥 新增：狀態過濾按鈕群組 */}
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
                      <span className="text-right font-medium text-slate-900 truncate max-w-[12rem]">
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