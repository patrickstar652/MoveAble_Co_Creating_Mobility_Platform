import React, { useMemo, useState, useEffect } from "react";
import axios from "axios";
import AddSchedule from "./AddSchedule";
import EditSchedule from "./EditSchedule";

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

  const [showAddSchedule, setShowAddSchedule] = useState(false);
  const [editingBooking, setEditingBooking] = useState(null);

  const fetchDriverOrders = async () => {
    try {
      setLoading(true);

      const ordersResponse = await axios.get(
        "http://127.0.0.1:8000/api/driver-orders/?driver_id=1"
      );

      const reservationResponse = await axios.get(
        "http://127.0.0.1:8000/api/reservation/?driver_id=1"
      );

      const reservationMap = {};
      reservationResponse.data.forEach((res) => {
        reservationMap[res.id] = res;
      });

      const formattedData = ordersResponse.data.map((item) => {
        // 將後端時間視為「本地時間字串」，避免重複套用時區造成 +8h 位移
        const match = item.start?.match(/(\d{4})-(\d{2})-(\d{2})[T\s](\d{2}):(\d{2})(?::(\d{2}))?/);

        let dateStr = '';
        let timeStr = '';
        let dateObj;

        if (match) {
          const [_, y, m, d, hh, mm, ss] = match;
          dateStr = `${y}-${m}-${d}`;
          timeStr = `${hh}:${mm}`;
          // 以本地時間建立 Date 物件（不再當作 UTC）避免多加 8 小時
          dateObj = new Date(`${y}-${m}-${d}T${hh}:${mm}:${ss || '00'}`);
        } else {
          // 後援：嘗試直接解析；若失敗就用現在時間
          dateObj = new Date(item.start);
          if (isNaN(dateObj.getTime())) {
            console.warn('無法解析時間:', item.start);
            dateObj = new Date();
          }
          // 仍產出字串，避免 Intl 額外時區轉換
          const y = dateObj.getFullYear();
          const m = String(dateObj.getMonth() + 1).padStart(2, '0');
          const d = String(dateObj.getDate()).padStart(2, '0');
          const hh = String(dateObj.getHours()).padStart(2, '0');
          const mm = String(dateObj.getMinutes()).padStart(2, '0');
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
          passenger: passengerName,
          phone: "09XX-XXX-XXX",
          pickup: item.pickup,
          dropoff: item.dropoff,
          serviceType: serviceType,
          notes: notes,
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

  const handleHideBooking = async (originalId) => {
    if (
      !window.confirm(
        "確定要將此行程從列表中移除嗎？\n(注意：資料不會被刪除，僅從您的行事曆隱藏)"
      )
    ) {
      return;
    }

    try {
      await axios.patch(
        `http://127.0.0.1:8000/api/reservation/${originalId}/`,
        {
          is_driver_hidden: true,
        }
      );
      setBookings((prev) => prev.filter((b) => b.originalId !== originalId));
    } catch (err) {
      console.error("移除失敗", err);
      alert("移除失敗，請稍後再試");
    }
  };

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

  const calendarDays = useMemo(() => {
    const days = [];
    for (let i = 0; i < firstDayOfMonth; i++) days.push(null);
    for (let i = 1; i <= daysInMonth; i++) days.push(i);
    return days;
  }, [daysInMonth, firstDayOfMonth]);

  const getBookingsForDate = (day) => {
    if (!day) return [];
    // 這裡的格式也是 YYYY-MM-DD (補0)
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
          {/* 左側：日曆區塊 */}
          <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-xl font-semibold text-slate-900">
                {monthName}
              </h2>
              <div className="flex gap-2">
                <button onClick={goToPrevMonth} className="rounded-md border border-slate-300 bg-white p-2 hover:bg-slate-50">上個月</button>
                <button onClick={goToNextMonth} className="rounded-md border border-slate-300 bg-white p-2 hover:bg-slate-50">下個月</button>
              </div>
            </div>

            <div className="mb-4 grid grid-cols-7 gap-1 text-center text-xs font-semibold text-slate-600">
              {["日", "一", "二", "三", "四", "五", "六"].map((day) => (
                <div key={day} className="py-2">{day}</div>
              ))}
            </div>

            {loading ? (
              <div className="py-10 text-center text-slate-500">行程載入中...</div>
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
                        isSelected && day !== null ? "ring-2 ring-blue-500 bg-blue-50" : "",
                        !isSelected && day !== null ? "bg-white border border-slate-200 hover:border-slate-300" : "",
                      ].join(" ")}
                      disabled={day === null}
                    >
                      {day && (
                        <>
                          <span className="font-semibold mb-1 text-slate-900">{day}</span>
                          <div className="space-y-1 flex-1 overflow-y-auto">
                            {dayBookings.map((booking) => (
                              <div
                                key={booking.id}
                                className={`rounded px-2 py-1 text-xs font-semibold truncate ${getServiceTypeConfig(booking.serviceType).color}`}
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

          {/* 右側：側邊欄詳細資訊 */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm h-fit">
            <h3 className="mb-4 text-lg font-semibold text-slate-900">
              {selectedDate
                ? `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, "0")}-${String(selectedDate).padStart(2, "0")}`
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
                    // 這裡只是用來比對過期狀態，簡單用日期字串比較即可
                    const bookingDate = new Date(booking.date); 
                    const today = new Date();
                    today.setHours(0,0,0,0);
                    
                    // 只要訂單日期 < 今天日期，就算過期
                    const isExpired = bookingDate < today;

                    return (
                      <div key={booking.id} className="rounded-md border border-slate-200 bg-slate-50 p-3 text-xs space-y-1 group relative">
                        <div className="flex items-center gap-2 justify-between">
                          <span className="font-semibold text-slate-900">{booking.passenger}</span>
                          <span className={`rounded-md px-2 py-0.5 font-medium text-xs ${getServiceTypeConfig(booking.serviceType).color}`}>
                            {getServiceTypeConfig(booking.serviceType).name}
                          </span>
                        </div>
                        <div className="text-slate-600">預約時間 {booking.time}</div>
                        <div className="text-slate-600">上車地點 {booking.pickup}</div>
                        <div className="text-slate-600">下車地點 {booking.dropoff}</div>
                        {booking.phone && <div className="text-slate-600">連絡電話 {booking.phone}</div>}
                        {booking.notes && (
                          <div className="mt-2 rounded bg-amber-50 border border-amber-100 p-2 text-amber-800">
                            <div className="font-semibold mb-0.5">備註：</div>
                            <div className="whitespace-pre-wrap">{booking.notes}</div>
                          </div>
                        )}
                        
                        <div className="pt-2 mt-2 border-t border-slate-200 flex gap-2">
                          {booking.status !== '已取消' && booking.status !== 'cancelled' && (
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

                          {(isExpired || booking.status === '已完成' || booking.status === 'completed' || booking.status === '已取消' || booking.status === 'cancelled') && (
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
              <div className="rounded-md bg-slate-50 p-4 text-center text-sm text-slate-500">
                請在日曆上選擇一個日期
              </div>
            )}
          </div>
        </div>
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