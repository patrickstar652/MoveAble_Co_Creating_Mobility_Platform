import React, { useMemo, useState, useEffect } from "react";
import axios from "axios";
import AddSchedule from "./AddSchedule";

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
};

const getServiceTypeConfig = (type) => {
  const lowerType = String(type).toLowerCase();
  return (
    SERVICE_TYPES[lowerType] || {
      name: type || "一般",
      color: "bg-slate-100 text-slate-700",
    }
  );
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

      // 先從 driver-orders 獲取日曆數據
      const ordersResponse = await axios.get(
        "http://127.0.0.1:8000/api/driver-orders/?driver_id=1"
      );

      // 再從 reservation 獲取完整預約數據（包含 reserve_type）
      const reservationResponse = await axios.get(
        "http://127.0.0.1:8000/api/reservation/?driver_id=1"
      );

      // 建立預約 ID 對應的完整數據字典
      const reservationMap = {};
      reservationResponse.data.forEach((res) => {
        reservationMap[res.id] = res;
      });

      const formattedData = ordersResponse.data.map((item) => {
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

        const passengerName = item.title
          ? item.title.split(" - ")[0]
          : "未知乘客";

        // 從預約數據中獲取服務類型
        const reservationData = reservationMap[item.id];
        const serviceType = reservationData?.reserve_type || "rehabilitation";

        return {
          id: `ORD-${item.id}`,
          originalId: item.id, // 保留原始 ID 用於 API 操作
          date: dateStr,
          time: timeStr,
          passenger: passengerName,
          phone: "09XX-XXX-XXX",
          pickup: item.pickup,
          dropoff: item.dropoff,
          serviceType: serviceType,
          notes: "",
          // 這裡簡單判斷狀態，你可以依需求擴充
          status: item.status === "completed" ? "已完成" : item.status === "cancelled" ? "已取消" : "已接受",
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

  // 🔥 新增：處理移除/隱藏行程
  const handleHideBooking = async (originalId) => {
    if (!window.confirm("確定要將此行程從列表中移除嗎？\n(注意：資料不會被刪除，僅從您的行事曆隱藏)")) {
      return;
    }

    try {
      // 1. 發送 PATCH 請求更新後端
      await axios.patch(`http://127.0.0.1:8000/api/reservation/${originalId}/`, {
        is_driver_hidden: true
      });

      // 2. 更新前端狀態 (過濾掉被隱藏的那筆)
      setBookings(prev => prev.filter(b => b.originalId !== originalId));
      
      // 3. 提示成功 (選填)
      // alert("已從行事曆移除");

    } catch (err) {
      console.error("移除失敗", err);
      alert("移除失敗，請稍後再試");
    }
  };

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
                                  getServiceTypeConfig(booking.serviceType).color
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
                  selectedDateBookings.map((booking) => {
                    // 🔥 新增邏輯：判斷是否過期
                    const now = new Date();
                    // 組合預約的時間字串 (假設 booking.date 是 '2025-11-18', booking.time 是 '14:30')
                    const bookingDateTime = new Date(`${booking.date}T${booking.time}:00`);
                    
                    // 判斷：如果 "預約時間" 小於 "現在時間"，代表已經過期
                    const isExpired = bookingDateTime < now;

                    return (
                      <div
                        key={booking.id}
                        className="rounded-md border border-slate-200 bg-slate-50 p-3 text-xs space-y-1 group"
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
                        
                        {/* 🔥 修改按鈕顯示條件：只有 "過期" (isExpired) 或是 "狀態為取消" 的才能移除 */}
                        {(isExpired || booking.status === '已取消' || booking.status === 'cancelled') && (
                          <div className="pt-2 mt-2 border-t border-slate-200">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleHideBooking(booking.originalId);
                              }}
                              className="w-full text-center rounded border border-slate-300 bg-white py-1 text-slate-500 hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-colors"
                            >
                              從行事曆移除
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })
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