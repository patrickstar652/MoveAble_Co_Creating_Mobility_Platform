import React, { useMemo, useState, useEffect } from "react";
import axios from "axios";

// 服務類型對應顏色
const SERVICE_TYPE_COLORS = {
  復康: "bg-emerald-100 text-emerald-700 border border-emerald-300",
  長照: "bg-blue-100 text-blue-700 border border-blue-300",
  自費: "bg-amber-100 text-amber-700 border border-amber-300",
  // 給一個預設 fallback
  一般: "bg-slate-100 text-slate-700",
};

export default function Schedule() {
  const [currentDate, setCurrentDate] = useState(new Date()); // 預設為當前月份
  const [bookings, setBookings] = useState([]); // 初始為空
  const [selectedDate, setSelectedDate] = useState(null);
  const [loading, setLoading] = useState(true);

  // 只有顯示表單狀態，不處理實際 POST (因為目前後端 View 只有 GET)
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    date: "",
    time: "",
    passenger: "",
    phone: "",
    pickup: "",
    dropoff: "",
    serviceType: "復康",
    notes: "",
  });

  // --- 1. 透過 useEffect 抓取後端資料 ---
  useEffect(() => {
    const fetchDriverOrders = async () => {
      try {
        setLoading(true);
        // 直接指定 driver_id=1
        const response = await axios.get(
          "http://127.0.0.1:8000/api/driver-orders/?driver_id=1"
        );

        // --- 資料轉換 ---
        const formattedData = response.data.map((item) => {
          // item.start 是 ISO String (e.g., 2025-11-17T14:03:00Z)
          const dateObj = new Date(item.start);

          // 1. 修改這裡：將 'UTC' 改成 'Asia/Taipei'
          const dateStr = dateObj
            .toLocaleDateString("zh-TW", {
              timeZone: "Asia/Taipei", // <--- 強制轉成台灣日期
              year: "numeric",
              month: "2-digit",
              day: "2-digit",
            })
            .split("/")
            .join("-"); // 確保格式為 YYYY-MM-DD (有些瀏覽器會用 / 分隔)

          // 2. 修改這裡：將 'UTC' 改成 'Asia/Taipei'
          const timeStr = dateObj.toLocaleTimeString("zh-TW", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: false,
            timeZone: "Asia/Taipei", // <--- 強制轉成台灣時間 (+8)
          });

          // 3. 從 title 拆解乘客姓名 (後端格式: "王小明 - 台北車站")
          const passengerName = item.title
            ? item.title.split(" - ")[0]
            : "未知乘客";

          return {
            id: `ORD-${item.id}`, // 加上前綴
            date: dateStr, // 用於日曆比對
            time: timeStr, // 用於顯示
            passenger: passengerName,
            phone: "09XX-XXX-XXX", // 目前 API 沒回傳電話，先給預設或去後端補上
            pickup: item.pickup,
            dropoff: item.dropoff,
            // 如果後端沒回傳 serviceType，先給預設值，或你可以根據 reserve_type 判斷
            serviceType: "復康",
            notes: "",
            status: item.status === "completed" ? "已完成" : "已接受",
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

    fetchDriverOrders();
  }, []); // 只在元件掛載時執行一次

  // --- 以下為日曆邏輯 (保持不變) ---

  // 取得該月的天數及起始日期
  const daysInMonth = new Date(
    currentDate.getFullYear(),
    currentDate.getMonth() + 1,
    0
  ).getDate();
  const firstDayOfMonth = new Date(
    currentDate.getFullYear(),
    currentDate.getMonth(),
    1
  ).getDay();
  const monthName = currentDate.toLocaleDateString("zh-TW", {
    month: "long",
    year: "numeric",
  });

  // 生成日期陣列
  const calendarDays = useMemo(() => {
    const days = [];
    for (let i = 0; i < firstDayOfMonth; i++) days.push(null);
    for (let i = 1; i <= daysInMonth; i++) days.push(i);
    return days;
  }, [daysInMonth, firstDayOfMonth]);

  // 取得指定日期的預約
  const getBookingsForDate = (day) => {
    if (!day) return [];
    // 確保這裡產生的格式也是 YYYY-MM-DD
    const dateStr = `${currentDate.getFullYear()}-${String(
      currentDate.getMonth() + 1
    ).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    return bookings.filter((b) => b.date === dateStr);
  };

  const goToPrevMonth = () =>
    setCurrentDate(
      new Date(currentDate.getFullYear(), currentDate.getMonth() - 1)
    );
  const goToNextMonth = () =>
    setCurrentDate(
      new Date(currentDate.getFullYear(), currentDate.getMonth() + 1)
    );

  // 前端新增預約 (僅更新 UI，未寫入後端，因為目前 View 只有 GET)
  const handleAddBooking = (e) => {
    e.preventDefault();
    if (
      !formData.date ||
      !formData.time ||
      !formData.passenger ||
      !formData.pickup
    ) {
      alert("請填寫必填欄位");
      return;
    }
    const newBooking = {
      id: `ORD-LOCAL-${Date.now()}`,
      ...formData,
      status: "已接受",
    };
    setBookings([...bookings, newBooking]);
    setShowForm(false);
    alert("預約已新增 (僅顯示於本地，未寫入資料庫)");
  };

  const selectedDateBookings = selectedDate
    ? getBookingsForDate(selectedDate)
    : [];

  return (
    <div className="min-h-dvh bg-linear-to-b from-slate-50 to-white">
      <main className="mx-auto max-w-7xl px-6 py-10">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            時程管理
          </h1>
          <p className="mt-2 text-slate-600">查看您的排班行程 (Driver ID: 1)</p>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* 日曆區塊 */}
          <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            {/* 月份控制 */}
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

            {/* 星期標題 */}
            <div className="mb-4 grid grid-cols-7 gap-1 text-center text-xs font-semibold text-slate-600">
              {["日", "一", "二", "三", "四", "五", "六"].map((day) => (
                <div key={day} className="py-2">
                  {day}
                </div>
              ))}
            </div>

            {/* 載入中狀態 */}
            {loading ? (
              <div className="py-10 text-center text-slate-500">
                行程載入中...
              </div>
            ) : (
              /* 日期格子 */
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
                                  SERVICE_TYPE_COLORS[booking.serviceType] ||
                                  SERVICE_TYPE_COLORS["一般"]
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

          {/* 側邊欄：詳細資訊 */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm h-fit">
            <h3 className="mb-4 text-lg font-semibold text-slate-900">
              {selectedDate
                ? `${currentDate.getFullYear()}-${String(
                    currentDate.getMonth() + 1
                  ).padStart(2, "0")}-${String(selectedDate).padStart(2, "0")}`
                : "選擇日期"}
            </h3>

            {selectedDate ? (
              <div className="space-y-3">
                {selectedDateBookings.length === 0 ? (
                  <div className="rounded-md bg-slate-50 p-3 text-center text-sm text-slate-500">
                    此日無任務
                  </div>
                ) : (
                  selectedDateBookings.map((booking) => (
                    <div
                      key={booking.id}
                      className="rounded-md border border-slate-200 bg-slate-50 p-3 text-xs space-y-1"
                    >
                      <div className="flex items-center gap-2 justify-between">
                        <span className="font-semibold text-slate-900">
                          {booking.passenger}
                        </span>
                        <span
                          className={`rounded-md px-2 py-0.5 font-medium text-xs ${
                            SERVICE_TYPE_COLORS[booking.serviceType] ||
                            SERVICE_TYPE_COLORS["一般"]
                          }`}
                        >
                          {booking.serviceType}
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
                    </div>
                  ))
                )}

                {/* 這裡我先保留新增按鈕，但要記得這只是前端狀態，不會存入資料庫 */}
                <button
                  onClick={() => setShowForm(!showForm)}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  {showForm ? "取消" : "+ 臨時新增 (本地)"}
                </button>
              </div>
            ) : (
              <div className="rounded-md bg-slate-50 p-4 text-center text-sm text-slate-500">
                請在日曆上選擇一個日期
              </div>
            )}

            {/* 表單部分保持不變，省略以節省空間 */}
            {showForm && selectedDate && (
              <form
                onSubmit={handleAddBooking}
                className="mt-4 space-y-3 border-t border-slate-200 pt-4"
              >
                {/* ... 你的表單欄位 ... */}
                <div className="text-xs text-red-500 text-center">
                  注意：此新增僅供暫時預覽，不會寫入後端
                </div>
                <input
                  type="time"
                  value={formData.time}
                  onChange={(e) =>
                    setFormData({ ...formData, time: e.target.value })
                  }
                  className="w-full rounded border border-slate-300 px-2 py-1"
                  required
                />
                <input
                  type="text"
                  placeholder="乘客"
                  value={formData.passenger}
                  onChange={(e) =>
                    setFormData({ ...formData, passenger: e.target.value })
                  }
                  className="w-full rounded border border-slate-300 px-2 py-1"
                  required
                />
                <input
                  type="text"
                  placeholder="上車地點"
                  value={formData.pickup}
                  onChange={(e) =>
                    setFormData({ ...formData, pickup: e.target.value })
                  }
                  className="w-full rounded border border-slate-300 px-2 py-1"
                  required
                />
                <button
                  type="submit"
                  className="w-full bg-blue-600 text-white rounded py-1"
                >
                  確認新增
                </button>
              </form>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
