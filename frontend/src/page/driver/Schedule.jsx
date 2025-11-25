import React, { useMemo, useState, useEffect } from "react";
import axios from "axios";
import AddSchedule from "./AddSchedule";

// 服務類型對應顏色
const SERVICE_TYPE_COLORS = {
  復康: "bg-emerald-100 text-emerald-700 border border-emerald-300",
  長照: "bg-blue-100 text-blue-700 border border-blue-300",
  自費: "bg-amber-100 text-amber-700 border border-amber-300",
  一般: "bg-slate-100 text-slate-700",
};

export default function Schedule() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [bookings, setBookings] = useState([]);
  const [selectedDate, setSelectedDate] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showAddSchedule, setShowAddSchedule] = useState(false);

  // 重新加載行程資料
  const fetchDriverOrders = async () => {
    try {
      setLoading(true);
      const response = await axios.get(
        "http://127.0.0.1:8000/api/driver-orders/?driver_id=1"
      );

      const formattedData = response.data.map((item) => {
        const dateObj = new Date(item.start);
        const dateStr = dateObj
          .toLocaleDateString("zh-TW", {
            timeZone: "Asia/Taipei",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
          })
          .split("/")
          .join("-");

        const timeStr = dateObj.toLocaleTimeString("zh-TW", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
          timeZone: "Asia/Taipei",
        });

        const passengerName = item.title ? item.title.split(" - ")[0] : "未知乘客";

        return {
          id: `ORD-${item.id}`,
          date: dateStr,
          time: timeStr,
          passenger: passengerName,
          phone: "09XX-XXX-XXX",
          pickup: item.pickup,
          dropoff: item.dropoff,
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

  useEffect(() => {
    fetchDriverOrders();
  }, []);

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

                <button
                  onClick={() => setShowAddSchedule(true)}
                  className="w-full rounded-md border border-blue-300 bg-blue-50 px-3 py-2 text-sm font-medium text-blue-700 hover:bg-blue-100 transition-colors"
                >
                  + 新增行程
                </button>
              </div>
            ) : (
              <div className="rounded-md bg-slate-50 p-4 text-center text-sm text-slate-500">
                請在日曆上選擇一個日期
              </div>
            )}
          </div>
        </div>
      </main>

      {/* AddSchedule 模態框 */}
      {showAddSchedule && (
        <AddSchedule
          selectedDate={selectedDate}
          currentDate={currentDate}
          onClose={() => setShowAddSchedule(false)}
          onSuccess={fetchDriverOrders}
        />
      )}
    </div>
  );
}
