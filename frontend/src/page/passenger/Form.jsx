import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ChevronLeft,
  Calendar,
  Clock,
  MapPin,
  Map,
  User,
  Check,
} from "lucide-react";
import MapPicker from "../../components/MapPicker";

// 模擬司機資料 (乘客直屬司機同組的三位司機)
const MOCK_TEAM_DRIVERS = [
  {
    id: "d1",
    name: "張先生",
    vehicle: "車牌號碼：TSM-7777",
    color: "bg-emerald-500",
    lightColor: "bg-emerald-100 text-emerald-700 border-emerald-200",
  },
  {
    id: "d2",
    name: "李小姐",
    vehicle: "車牌號碼：TNM-8888",
    color: "bg-blue-500",
    lightColor: "bg-blue-100 text-blue-700 border-blue-200",
  },
  {
    id: "d3",
    name: "王先生",
    vehicle: "車牌號碼：JKF-1234",
    color: "bg-amber-500",
    lightColor: "bg-amber-100 text-amber-700 border-amber-200",
  },
];

// 模擬司機行程資料 (每位司機的忙碌時段)
const generateMockSchedules = (startDate) => {
  const schedules = {};

  // 初始化每位司機的行程
  MOCK_TEAM_DRIVERS.forEach((driver) => {
    schedules[driver.id] = [];
  });

  // 固定幾個所有司機都忙碌的時段 (會顯示紅色)
  const allBusySlots = [
    { dayOffset: 1, hour: 10 },
    { dayOffset: 2, hour: 14 },
    { dayOffset: 3, hour: 9 },
    { dayOffset: 5, hour: 11 },
    { dayOffset: 6, hour: 15 },
    { dayOffset: 8, hour: 10 },
    { dayOffset: 10, hour: 16 },
  ];

  allBusySlots.forEach(({ dayOffset, hour }) => {
    const date = new Date(startDate);
    date.setDate(date.getDate() + dayOffset);
    const dateStr = date.toISOString().split("T")[0];
    const timeStr = `${String(hour).padStart(2, "0")}:00`;

    // 讓所有司機在這個時段都忙碌
    MOCK_TEAM_DRIVERS.forEach((driver) => {
      schedules[driver.id].push({
        date: dateStr,
        time: timeStr,
        passenger: "已有預約",
      });
    });
  });

  // 再隨機為每位司機產生一些額外的忙碌時段
  MOCK_TEAM_DRIVERS.forEach((driver) => {
    for (let dayOffset = 0; dayOffset < 14; dayOffset++) {
      const date = new Date(startDate);
      date.setDate(date.getDate() + dayOffset);
      const dateStr = date.toISOString().split("T")[0];

      // 隨機產生 0-2 個忙碌時段
      const numBusy = Math.floor(Math.random() * 3);
      for (let i = 0; i < numBusy; i++) {
        const hour = 8 + Math.floor(Math.random() * 11); // 8:00 - 18:00
        const timeStr = `${String(hour).padStart(2, "0")}:00`;

        // 檢查是否已存在
        const exists = schedules[driver.id].some(
          (s) => s.date === dateStr && s.time === timeStr,
        );
        if (!exists) {
          schedules[driver.id].push({
            date: dateStr,
            time: timeStr,
            passenger: "已有預約",
          });
        }
      }
    }
  });

  return schedules;
};

// 時段選項 (8:00 ~ 18:00，每小時一個)
const TIME_SLOTS = Array.from({ length: 11 }, (_, i) => {
  const hour = 8 + i;
  return `${String(hour).padStart(2, "0")}:00`;
});

export default function Form() {
  const navigate = useNavigate();

  // 步驟控制：1=填寫日期時間，2=選擇司機日曆，3=填寫詳細資訊
  const [step, setStep] = useState(1);

  // 基本表單資料
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [pickup, setPickup] = useState("");
  const [dropoff, setDropoff] = useState("");
  const [specialRequests, setSpecialRequests] = useState("");

  // 地圖選擇器狀態
  const [pickupMapOpen, setPickupMapOpen] = useState(false);
  const [dropoffMapOpen, setDropoffMapOpen] = useState(false);

  // 司機選擇
  const [selectedSlot, setSelectedSlot] = useState(null); // { driverId, date, time }
  const [driverSchedules, setDriverSchedules] = useState({});

  // 日曆導航
  const [calendarStartDate, setCalendarStartDate] = useState(null);

  // 計算日期範圍：未來 3~14 天
  const today = new Date();
  const minDate = new Date(today);
  minDate.setDate(minDate.getDate() + 3);
  const maxDate = new Date(today);
  maxDate.setDate(maxDate.getDate() + 14);

  const minDateStr = minDate.toISOString().split("T")[0];
  const maxDateStr = maxDate.toISOString().split("T")[0];

  const quickOptions = ["需要輪椅空間", "插管", "爬梯機"];

  function addQuickOption(option) {
    setSpecialRequests((prev) => {
      if (prev.trim() === "") return option;
      return prev + "、" + option;
    });
  }

  // 進入第二步驟：顯示司機日曆
  function handleShowCalendar() {
    if (!date || !time) {
      alert("請先選擇日期和時間");
      return;
    }
    const startDate = new Date(date);
    setCalendarStartDate(startDate);
    setDriverSchedules(generateMockSchedules(startDate));
    setStep(2);
  }

  // 返回第一步驟
  function handleBackToStep1() {
    setStep(1);
    setSelectedSlot(null);
  }

  // 進入第三步驟：填寫詳細資訊
  function handleGoToStep3() {
    if (!selectedSlot) {
      alert("請先選擇一個司機時段");
      return;
    }
    setStep(3);
  }

  // 返回第二步驟
  function handleBackToStep2() {
    setStep(2);
  }

  // 產生日曆日期 (從選擇日期開始的14天)
  const calendarDates = useMemo(() => {
    if (!calendarStartDate) return [];
    const dates = [];
    for (let i = 0; i < 14; i++) {
      const d = new Date(calendarStartDate);
      d.setDate(d.getDate() + i);
      dates.push(d);
    }
    return dates;
  }, [calendarStartDate]);

  // 檢查某個時段是否忙碌
  function isSlotBusy(driverId, dateStr, timeStr) {
    const schedule = driverSchedules[driverId] || [];
    return schedule.some((s) => s.date === dateStr && s.time === timeStr);
  }

  // 檢查該時段是否所有司機都忙碌
  function isAllDriversBusy(dateStr, timeStr) {
    return MOCK_TEAM_DRIVERS.every((driver) =>
      isSlotBusy(driver.id, dateStr, timeStr),
    );
  }

  // 取得該時段第一位可用的司機
  function getFirstAvailableDriver(dateStr, timeStr) {
    return MOCK_TEAM_DRIVERS.find(
      (driver) => !isSlotBusy(driver.id, dateStr, timeStr),
    );
  }

  // 點擊時段 - 自動指派第一位可用司機
  // 如果點擊的是使用者在第一步選擇的時段，使用精確時間
  function handleSlotClick(dateStr, slotHour) {
    const driver = getFirstAvailableDriver(dateStr, slotHour);
    if (!driver) return;

    // 判斷是否點擊使用者原本選擇的日期和時段
    const userHour = time ? time.split(":")[0] : "";
    const clickedSlotHour = slotHour.split(":")[0];

    let finalTime;
    if (dateStr === date && userHour === clickedSlotHour) {
      // 使用使用者原本輸入的精確時間
      finalTime = time;
    } else {
      // 其他時段使用整點
      finalTime = slotHour;
    }

    setSelectedSlot({ driverId: driver.id, date: dateStr, time: finalTime });
  }

  // 檢查是否為選中的時段
  function isSelectedSlot(driverId, dateStr, timeStr) {
    if (!selectedSlot) return false;
    return (
      selectedSlot.driverId === driverId &&
      selectedSlot.date === dateStr &&
      selectedSlot.time === timeStr
    );
  }

  // 確認預約
  function handleConfirmReservation() {
    if (!pickup || !dropoff) {
      alert("請填寫上車地點和下車地點");
      return;
    }

    const driver = MOCK_TEAM_DRIVERS.find(
      (d) => d.id === selectedSlot.driverId,
    );

    // 這裡暫時只顯示成功訊息，之後會接後端API
    alert(
      `✅ 預約成功！\n\n司機：${driver?.name}\n日期：${selectedSlot.date}\n時間：${selectedSlot.time}\n上車地點：${pickup}\n下車地點：${dropoff}`,
    );

    navigate("/history");
  }

  // 獲取選中司機資訊
  const selectedDriver = selectedSlot
    ? MOCK_TEAM_DRIVERS.find((d) => d.id === selectedSlot.driverId)
    : null;

  // 步驟標題和描述
  const stepInfo = {
    1: { title: "選擇日期時間", desc: "請選擇您希望出發的日期與時間" },
    2: { title: "選擇司機時段", desc: "從日曆中選擇您希望的司機與時段" },
    3: { title: "填寫行程資訊", desc: "請填寫上下車地點及其他需求" },
  };

  return (
    <div className="min-h-dvh bg-gradient-to-b from-slate-50 to-white">
      <main className="mx-auto max-w-6xl px-6 py-10">
        {/* 標題區 */}
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            {stepInfo[step].title}
          </h1>
          <p className="mt-2 text-slate-600">{stepInfo[step].desc}</p>

          {/* 步驟指示 */}
          <div className="flex items-center justify-center gap-3 mt-6">
            {[1, 2, 3].map((s) => (
              <React.Fragment key={s}>
                <div
                  className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all ${
                    step === s
                      ? "bg-blue-600 text-white shadow-lg shadow-blue-600/25"
                      : step > s
                        ? "bg-emerald-500 text-white"
                        : "bg-slate-200 text-slate-500"
                  }`}
                >
                  <span className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center text-xs font-bold">
                    {step > s ? <Check className="w-4 h-4" /> : s}
                  </span>
                  <span className="hidden sm:inline">
                    {s === 1 ? "日期時間" : s === 2 ? "選擇時段" : "行程資訊"}
                  </span>
                </div>
                {s < 3 && <div className="w-8 h-0.5 bg-slate-300" />}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* 步驟 1：日期時間選擇 */}
        {step === 1 && (
          <div className="max-w-md mx-auto">
            <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
              {/* 日期選擇 */}
              <div className="mb-6">
                <label className="flex items-center gap-2 text-sm font-medium text-slate-700 mb-2">
                  <Calendar className="w-4 h-4 text-blue-500" />
                  選擇日期
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  min={minDateStr}
                  max={maxDateStr}
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 shadow-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
                />
                <p className="mt-2 text-xs text-slate-500">
                  請選擇未來 3~14 天內的日期
                </p>
              </div>

              {/* 時間選擇 */}
              <div className="mb-8">
                <label className="flex items-center gap-2 text-sm font-medium text-slate-700 mb-2">
                  <Clock className="w-4 h-4 text-blue-500" />
                  選擇時間
                </label>
                <input
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 shadow-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
                />
              </div>

              {/* 下一步按鈕 */}
              <button
                type="button"
                onClick={handleShowCalendar}
                disabled={!date || !time}
                className="w-full rounded-xl bg-blue-600 px-6 py-4 text-white font-semibold shadow-lg shadow-blue-600/25 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                查看司機時刻表 →
              </button>
            </div>
          </div>
        )}

        {/* 步驟 2：司機日曆 */}
        {step === 2 && (
          <div className="space-y-6">
            {/* 返回按鈕和選擇摘要 */}
            <div className="flex items-center justify-between">
              <button
                onClick={handleBackToStep1}
                className="flex items-center gap-2 text-slate-600 hover:text-slate-900 transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
                返回修改
              </button>

              <div className="flex items-center gap-4 text-sm">
                <span className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700">
                  <Calendar className="w-4 h-4 inline mr-1" />
                  {date}
                </span>
                <span className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700">
                  <Clock className="w-4 h-4 inline mr-1" />
                  {time}
                </span>
              </div>
            </div>

            {/* 圖例說明 */}
            <div className="flex flex-wrap items-center gap-6 p-4 rounded-xl bg-white border border-slate-200 shadow-sm">
              <span className="text-sm font-medium text-slate-700">圖例：</span>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-amber-100 border-2 border-amber-400 ring-2 ring-amber-300" />
                <span className="text-sm text-slate-600">您選擇的時間</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-white border-2 border-slate-200" />
                <span className="text-sm text-slate-600">可預約</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-red-100 border-2 border-red-300" />
                <span className="text-sm text-slate-600">不可預約</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-blue-500" />
                <span className="text-sm text-slate-600">已選擇</span>
              </div>
            </div>

            {/* 日曆表格 */}
            <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[800px]">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200">
                      <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700 sticky left-0 bg-slate-50 z-10">
                        時段
                      </th>
                      {calendarDates.map((d, idx) => {
                        const dateStr = d.toISOString().split("T")[0];
                        const isToday =
                          dateStr === new Date().toISOString().split("T")[0];
                        const weekDay = [
                          "日",
                          "一",
                          "二",
                          "三",
                          "四",
                          "五",
                          "六",
                        ][d.getDay()];
                        return (
                          <th
                            key={idx}
                            className={`px-2 py-3 text-center text-xs font-semibold ${
                              isToday
                                ? "bg-blue-50 text-blue-700"
                                : "text-slate-600"
                            }`}
                          >
                            <div>
                              {d.getMonth() + 1}/{d.getDate()}
                            </div>
                            <div className="text-slate-400">({weekDay})</div>
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody>
                    {TIME_SLOTS.map((timeSlot) => (
                      <tr
                        key={timeSlot}
                        className="border-b border-slate-100 hover:bg-slate-50/50"
                      >
                        <td className="px-4 py-2 text-sm font-medium text-slate-700 sticky left-0 bg-white z-10 border-r border-slate-100">
                          {timeSlot}
                        </td>
                        {calendarDates.map((d, idx) => {
                          const dateStr = d.toISOString().split("T")[0];
                          const allBusy = isAllDriversBusy(dateStr, timeSlot);
                          const isSelected =
                            selectedSlot?.date === dateStr &&
                            selectedSlot?.time === timeSlot;
                          // 檢查是否為使用者在第一步選擇的日期時間
                          // time 格式為 "HH:MM"，timeSlot 格式為 "HH:00"
                          const userHour = time ? time.split(":")[0] : "";
                          const slotHour = timeSlot.split(":")[0];
                          const isUserPreferred =
                            dateStr === date && userHour === slotHour;

                          return (
                            <td key={idx} className="px-1 py-1">
                              <div className="relative group">
                                <button
                                  onClick={() =>
                                    handleSlotClick(dateStr, timeSlot)
                                  }
                                  disabled={allBusy}
                                  className={`w-full h-10 rounded-lg transition-all ${
                                    allBusy
                                      ? "bg-red-100 border-2 border-red-300 cursor-not-allowed"
                                      : isSelected
                                        ? "bg-blue-500 ring-2 ring-blue-600 ring-offset-1"
                                        : isUserPreferred
                                          ? "bg-amber-100 border-2 border-amber-400 ring-2 ring-amber-300"
                                          : "bg-white border-2 border-slate-200 hover:border-blue-400 hover:bg-blue-50"
                                  }`}
                                />
                                {/* 使用者選擇的時間提示 */}
                                {isUserPreferred && !allBusy && !isSelected && (
                                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-1.5 bg-amber-500 text-white text-xs rounded-lg whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-20">
                                    您選擇的時間
                                    <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-amber-500" />
                                  </div>
                                )}
                                {/* 自定義 tooltip - 只在紅色格子顯示 */}
                                {allBusy && (
                                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-1.5 bg-slate-800 text-white text-xs rounded-lg whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-20">
                                    司機預約已滿
                                    <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-800" />
                                  </div>
                                )}
                              </div>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* 選擇確認區 */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              {selectedSlot ? (
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-blue-500 flex items-center justify-center">
                      <Calendar className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-900">
                        已選擇時段
                      </h3>
                      <p className="text-sm text-slate-600">
                        {selectedSlot.date} {selectedSlot.time}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={handleGoToStep3}
                    className="w-full sm:w-auto rounded-xl bg-blue-600 px-8 py-3 text-white font-semibold shadow-lg shadow-blue-600/25 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all"
                  >
                    下一步：填寫行程資訊 →
                  </button>
                </div>
              ) : (
                <div className="text-center text-slate-500 py-4">
                  <Clock className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                  請在上方日曆中點選一個可用時段
                </div>
              )}
            </div>
          </div>
        )}

        {/* 步驟 3：填寫詳細資訊 */}
        {step === 3 && (
          <div className="max-w-2xl mx-auto">
            <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
              {/* 已選擇的時段 */}
              <div className="mb-6 p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-blue-500 flex items-center justify-center">
                    <Calendar className="w-6 h-6 text-white" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-slate-900">已選擇時段</h3>
                    <p className="text-sm text-slate-600">
                      {selectedSlot?.date} {selectedSlot?.time}
                    </p>
                  </div>
                  <button
                    onClick={handleBackToStep2}
                    className="text-sm text-blue-600 hover:text-blue-700 font-medium"
                  >
                    變更
                  </button>
                </div>
              </div>

              {/* 上下車地點 */}
              <div className="space-y-4 mb-6">
                <div>
                  <label className="flex items-center gap-2 text-sm font-medium text-slate-700 mb-2">
                    <MapPin className="w-4 h-4 text-emerald-500" />
                    上車地點
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="例如：台北車站東三門"
                      value={pickup}
                      onChange={(e) => setPickup(e.target.value)}
                      className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 shadow-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setPickupMapOpen(true)}
                      className="px-4 py-3 rounded-xl border border-slate-300 bg-white text-slate-600 hover:bg-slate-50 hover:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all flex items-center gap-2"
                      title="從地圖選擇"
                    >
                      <Map className="w-5 h-5" />
                      <span className="hidden sm:inline">地圖</span>
                    </button>
                  </div>
                </div>
                <div>
                  <label className="flex items-center gap-2 text-sm font-medium text-slate-700 mb-2">
                    <MapPin className="w-4 h-4 text-red-500" />
                    下車地點
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="例如：內湖科技園區"
                      value={dropoff}
                      onChange={(e) => setDropoff(e.target.value)}
                      className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 shadow-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setDropoffMapOpen(true)}
                      className="px-4 py-3 rounded-xl border border-slate-300 bg-white text-slate-600 hover:bg-slate-50 hover:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all flex items-center gap-2"
                      title="從地圖選擇"
                    >
                      <Map className="w-5 h-5" />
                      <span className="hidden sm:inline">地圖</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* 特殊需求 */}
              <div className="mb-8">
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  特殊需求（選填）
                </label>
                <div className="mb-3 flex flex-wrap gap-2">
                  {quickOptions.map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => addQuickOption(option)}
                      className="inline-flex items-center rounded-full border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 shadow-sm hover:bg-slate-50 hover:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
                    >
                      + {option}
                    </button>
                  ))}
                </div>
                <textarea
                  placeholder="點擊上方快速選項或手動輸入特殊需求"
                  value={specialRequests}
                  onChange={(e) => setSpecialRequests(e.target.value)}
                  rows={2}
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 shadow-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 resize-none transition-all"
                />
              </div>

              {/* 按鈕區 */}
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={handleBackToStep2}
                  className="flex-1 rounded-xl border border-slate-300 bg-white px-6 py-4 text-slate-700 font-semibold hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all"
                >
                  ← 返回
                </button>
                <button
                  type="button"
                  onClick={handleConfirmReservation}
                  disabled={!pickup || !dropoff}
                  className="flex-1 rounded-xl bg-blue-600 px-6 py-4 text-white font-semibold shadow-lg shadow-blue-600/25 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  確認預約 ✓
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* 上車地點地圖選擇器 */}
      <MapPicker
        isOpen={pickupMapOpen}
        onClose={() => setPickupMapOpen(false)}
        onSelect={(address) => setPickup(address)}
        title="選擇上車地點"
      />

      {/* 下車地點地圖選擇器 */}
      <MapPicker
        isOpen={dropoffMapOpen}
        onClose={() => setDropoffMapOpen(false)}
        onSelect={(address) => setDropoff(address)}
        title="選擇下車地點"
      />
    </div>
  );
}
