import React, { useMemo, useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Calendar,
  Clock,
  MapPin,
  Map,
  Check,
  Loader2,
  Navigation,
  ArrowRight,
} from "lucide-react";
import axios from "axios";
import MapPicker from "../../component/MapPicker";
import { useAuth } from "../../context/AuthContext";
import { calculateTravelTime, formatDuration, calculateBlockHeight } from "../../utils/distanceService";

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

  MOCK_TEAM_DRIVERS.forEach((driver) => {
    schedules[driver.id] = [];
  });

  // 固定幾個所有司機都忙碌的時段
  const allBusySlots = [
    { dayOffset: 1, hour: 10, duration: 60 },
    { dayOffset: 2, hour: 14, duration: 90 },
    { dayOffset: 3, hour: 9, duration: 45 },
    { dayOffset: 5, hour: 11, duration: 120 },
    { dayOffset: 6, hour: 15, duration: 60 },
  ];

  allBusySlots.forEach(({ dayOffset, hour, duration }) => {
    const date = new Date(startDate);
    date.setDate(date.getDate() + dayOffset);
    const dateStr = date.toISOString().split("T")[0];
    const timeStr = `${String(hour).padStart(2, "0")}:00`;

    MOCK_TEAM_DRIVERS.forEach((driver) => {
      schedules[driver.id].push({
        date: dateStr,
        time: timeStr,
        duration: duration, // 分鐘
        passenger: "已有預約",
      });
    });
  });

  return schedules;
};

// 時段選項 (8:00 ~ 18:00)
const TIME_SLOTS = Array.from({ length: 11 }, (_, i) => {
  const hour = 8 + i;
  const period = hour < 12 ? "上午" : "下午";
  const displayHour = hour <= 12 ? hour : hour - 12;
  return {
    value: `${String(hour).padStart(2, "0")}:00`,
    label: `${period}${displayHour}點`,
    hour: hour,
  };
});

// 每格高度 (增加高度讓格子更大更好點選)
const HOUR_HEIGHT = 64;

// API 基础 URL
const API_BASE_URL = 'http://127.0.0.1:8000/api';

export default function Form() {
  const navigate = useNavigate();
  const { user } = useAuth();

  // 步驟控制：1=選擇上下車地點，2=選擇日期時段，3=確認預約
  const [step, setStep] = useState(1);

  // 地點資料 (包含座標)
  const [pickupData, setPickupData] = useState(null); // { address, lat, lng }
  const [dropoffData, setDropoffData] = useState(null);

  // 行車時間資料
  const [travelInfo, setTravelInfo] = useState(null); // { distance, duration, totalDuration, ... }
  const [isCalculating, setIsCalculating] = useState(false);

  // 其他表單資料
  const [specialRequests, setSpecialRequests] = useState("");
  const [companionCount, setCompanionCount] = useState(0); // 陡同人數
  const [tripPurpose, setTripPurpose] = useState(""); // 行程目的（非必填）

  // 地圖選擇器狀態
  const [pickupMapOpen, setPickupMapOpen] = useState(false);
  const [dropoffMapOpen, setDropoffMapOpen] = useState(false);

  // 時段選擇
  const [selectedSlot, setSelectedSlot] = useState(null); // { driverId, date, time }

  const [selectedHourSlot, setSelectedHourSlot] = useState(null);
  const [selectedMinute, setSelectedMinute] = useState(0);

  // 常用地點
  const [frequentLocations, setFrequentLocations] = useState([]);

  // 初始化司機行程數據
  const today = new Date();
  const [driverSchedules] = useState(() => generateMockSchedules(today));

  // 產生日曆日期（週視圖 7 天）
  const calendarDates = useMemo(() => {
    const dates = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() + i);
      dates.push(d);
    }
    return dates;
  }, []);

  const quickOptions = ["需要輪椅空間", "插管", "爬梯機"];

  // 計算行車時間
  const calculateTravel = useCallback(async () => {
    if (!pickupData || !dropoffData) return;

    setIsCalculating(true);
    try {
      const result = await calculateTravelTime(
        { lat: pickupData.lat, lng: pickupData.lng },
        { lat: dropoffData.lat, lng: dropoffData.lng },
        true // 包含等待時間
      );
      setTravelInfo(result);
    } catch (error) {
      console.error("計算行車時間失敗:", error);
      // 使用預設值
      setTravelInfo({
        distance: "未知",
        duration: "約 30 分鐘",
        durationValue: 1800,
        totalDuration: 2700, // 45 分鐘（含等待）
        formattedTotal: "45 分鐘",
      });
    }
    setIsCalculating(false);
  }, [pickupData, dropoffData]);

  // 當上下車地點都選擇後，自動計算行車時間
  useEffect(() => {
    if (pickupData && dropoffData) {
      calculateTravel();
    }
  }, [pickupData, dropoffData, calculateTravel]);

  // 取得常用地點
  useEffect(() => {
    const fetchFrequentLocations = async () => {
      if (!user?.user_id) return;
      try {
        const res = await axios.get(`${API_BASE_URL}/frequent-locations/?user_id=${user.user_id}`);
        setFrequentLocations(res.data);
      } catch (error) {
        console.error("無法取得常用地點:", error);
      }
    };
    fetchFrequentLocations();
  }, [user]);

  // 處理地點選擇
  function handlePickupSelect(address, location) {
    setPickupData({ address, lat: location.lat, lng: location.lng });
  }

  function handleDropoffSelect(address, location) {
    setDropoffData({ address, lat: location.lat, lng: location.lng });
  }

  function addQuickOption(option) {
    setSpecialRequests((prev) => {
      if (prev.trim() === "") return option;
      return prev + "、" + option;
    });
  }

  // 進入第二步驟：選擇時段
  function handleGoToStep2() {
    if (!pickupData || !dropoffData) {
      alert("請選擇上下車地點");
      return;
    }
    if (!travelInfo) {
      alert("正在計算行車時間，請稍候");
      return;
    }
    setStep(2);
  }

  // 進入第三步驟：確認預約
  function handleGoToStep3() {
    if (!selectedSlot) {
      alert("請先選擇一個時段");
      return;
    }
    setStep(3);
  }

  function handleBackToStep1() {
    setStep(1);
  }

  function handleBackToStep2() {
    setStep(2);
  }

  // 檢查某個時段是否忙碌
  function isSlotBusy(driverId, dateStr, timeStr) {
    const schedule = driverSchedules[driverId] || [];
    return schedule.some((s) => s.date === dateStr && s.time === timeStr);
  }

  function isAllDriversBusy(dateStr, timeStr) {
    return MOCK_TEAM_DRIVERS.every((driver) =>
      isSlotBusy(driver.id, dateStr, timeStr)
    );
  }

  function getFirstAvailableDriver(dateStr, timeStr) {
    return MOCK_TEAM_DRIVERS.find(
      (driver) => !isSlotBusy(driver.id, dateStr, timeStr)
    );
  }

  // 點擊時段
  function handleSlotClick(dateStr, slotHour) {
    const driver = getFirstAvailableDriver(dateStr, slotHour);
    if (!driver) return;

    const hour = parseInt(slotHour.split(":")[0]);
    setSelectedHourSlot({ date: dateStr, hour: hour });
    setSelectedMinute(0);
    setTimePickerOpen(true);
  }

  // 確認時間選擇
  function handleConfirmTime() {
    if (!selectedHourSlot) return;

    const { date: dateStr, hour } = selectedHourSlot;
    const timeStr = `${String(hour).padStart(2, "0")}:${String(selectedMinute).padStart(2, "0")}`;
    const driver = getFirstAvailableDriver(dateStr, `${String(hour).padStart(2, "0")}:00`);

    if (driver) {
      setSelectedSlot({ driverId: driver.id, date: dateStr, time: timeStr });
      setTimePickerOpen(false);
      setSelectedHourSlot(null);
      setSelectedMinute(0);
    }
  }

  function increaseMinute() {
    setSelectedMinute((prev) => (prev + 1) % 60);
  }

  function decreaseMinute() {
    setSelectedMinute((prev) => (prev - 1 + 60) % 60);
  }

  function setQuickMinute(minute) {
    setSelectedMinute(minute);
  }

  // 確認預約
  async function handleConfirmReservation() {
    if (!user) {
      alert("請先登入");
      navigate("/login");
      return;
    }

    try {
      const datetimeStr = `${selectedSlot.date}T${selectedSlot.time}:00`;

      const reservationData = {
        passenger: user.passenger_id || null,  // FK to Passengers table
        user_id: user.user_id || user.id,      // fallback for perform_create lookup
        ride_date: datetimeStr,
        pickup_address: pickupData.address,
        dropoff_address: dropoffData.address,
        pickup_description: `${pickupData.lat},${pickupData.lng}`,
        dropoff_description: `${dropoffData.lat},${dropoffData.lng}`,
        ride_purpose: tripPurpose === "復健" || tripPurpose === "看診" || tripPurpose === "洗腎" ? "medical" : "non_medical",
        special_demand: specialRequests || "",
        status: "scheduled",
        ride_type: "go"
      };

      const response = await axios.post(
        `${API_BASE_URL}/reservations/`,
        reservationData
      );

      if (response.status === 201 || response.status === 200) {
        alert(
          `✅ 預約成功！\n\n日期：${selectedSlot.date}\n時間：${selectedSlot.time}\n上車：${pickupData.address}\n下車：${dropoffData.address}\n預估時間：${travelInfo?.formattedTotal || "45分鐘"}\n陪同人數：${companionCount}人${tripPurpose ? `\n行程目的：${tripPurpose}` : ""}\n\n訂單編號：${response.data.id}`
        );
        navigate("/history");
      }
    } catch (error) {
      console.error("預約失敗：", error);
      const errorMsg = error.response?.data?.detail || error.response?.data?.message || "預約失敗，請稍後再試";
      alert(`❌ 預約失敗\n\n${errorMsg}`);
    }
  }

  // 計算預約區塊高度（像素）
  const bookingBlockHeight = useMemo(() => {
    if (!travelInfo) return HOUR_HEIGHT; // 預設1小時
    return calculateBlockHeight(travelInfo.totalDuration, HOUR_HEIGHT);
  }, [travelInfo]);

  // 步驟標題
  const stepInfo = {
    1: { title: "選擇上下車地點", desc: "請選擇您的上車與下車地點" },
    2: { title: "選擇日期時段", desc: "請從日曆中選擇您希望的搭乘時間" },
    3: { title: "確認預約", desc: "請確認您的預約資訊" },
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
                  className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all ${step === s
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
                    {s === 1 ? "地點" : s === 2 ? "時段" : "確認"}
                  </span>
                </div>
                {s < 3 && <div className="w-8 h-0.5 bg-slate-300" />}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* 步驟 1：選擇上下車地點 */}
        {step === 1 && (
          <div className="max-w-2xl mx-auto space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
              {/* 上車地點 */}
              <div className="mb-6">
                <label className="flex items-center gap-2 text-sm font-medium text-slate-700 mb-2">
                  <MapPin className="w-4 h-4 text-emerald-500" />
                  上車地點
                </label>
                <div className="flex gap-2">
                  <div className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-slate-900">
                    {pickupData?.address || "尚未選擇"}
                  </div>
                  <button
                    type="button"
                    onClick={() => setPickupMapOpen(true)}
                    className="px-4 py-3 rounded-xl border-2 border-blue-500 bg-blue-50 text-blue-700 hover:bg-blue-100 transition-all flex items-center gap-2 font-medium"
                  >
                    <Map className="w-5 h-5" />
                    <span className="hidden sm:inline">選擇</span>
                  </button>
                </div>
                {/* 常用地點快速選擇 */}
                {frequentLocations.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {frequentLocations.map(loc => (
                      <button
                        key={`pickup-${loc.location_id}`}
                        onClick={() => setPickupData({ address: loc.address, lat: loc.lat, lng: loc.lng })}
                        className="text-[10px] bg-slate-100 hover:bg-slate-200 text-slate-600 px-2 py-1 rounded-full border border-slate-200 transition-colors"
                      >
                        📍 {loc.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* 下車地點 */}
              <div className="mb-6">
                <label className="flex items-center gap-2 text-sm font-medium text-slate-700 mb-2">
                  <MapPin className="w-4 h-4 text-red-500" />
                  下車地點
                </label>
                <div className="flex gap-2">
                  <div className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-slate-900">
                    {dropoffData?.address || "尚未選擇"}
                  </div>
                  <button
                    type="button"
                    onClick={() => setDropoffMapOpen(true)}
                    className="px-4 py-3 rounded-xl border-2 border-blue-500 bg-blue-50 text-blue-700 hover:bg-blue-100 transition-all flex items-center gap-2 font-medium"
                  >
                    <Map className="w-5 h-5" />
                    <span className="hidden sm:inline">選擇</span>
                  </button>
                </div>
                {/* 常用地點快速選擇 */}
                {frequentLocations.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {frequentLocations.map(loc => (
                      <button
                        key={`dropoff-${loc.location_id}`}
                        onClick={() => setDropoffData({ address: loc.address, lat: loc.lat, lng: loc.lng })}
                        className="text-[10px] bg-slate-100 hover:bg-slate-200 text-slate-600 px-2 py-1 rounded-full border border-slate-200 transition-colors"
                      >
                        📍 {loc.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* 行車時間顯示 */}
              {isCalculating && (
                <div className="flex items-center gap-3 p-4 rounded-xl bg-blue-50 border border-blue-200">
                  <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
                  <span className="text-sm text-blue-800">正在計算行車時間...</span>
                </div>
              )}

              {travelInfo && !isCalculating && (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                  <div className="flex items-center gap-3">
                    <Navigation className="w-5 h-5 text-emerald-600" />
                    <div>
                      <p className="text-sm font-medium text-emerald-900">
                        預估行程時間：{travelInfo.formattedTotal}
                      </p>
                      <p className="text-xs text-emerald-700">
                        距離：{travelInfo.distance}（含 15 分鐘等待時間）
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* 陪同人數 */}
              <div className="mt-6">
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  陪同人數
                </label>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setCompanionCount(Math.max(0, companionCount - 1))}
                    className="w-10 h-10 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xl font-bold transition-all"
                  >
                    −
                  </button>
                  <span className="text-xl font-semibold text-slate-900 w-8 text-center">
                    {companionCount}
                  </span>
                  <button
                    type="button"
                    onClick={() => setCompanionCount(Math.min(5, companionCount + 1))}
                    className="w-10 h-10 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xl font-bold transition-all"
                  >
                    +
                  </button>
                  <span className="text-sm text-slate-500">人（不含乘客本人）</span>
                </div>
              </div>

              {/* 行程目的 */}
              <div className="mt-6">
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  行程目的（選填）
                </label>
                <div className="mb-3 flex flex-wrap gap-2">
                  {["復健", "看診", "洗腎", "其他"].map((purpose) => (
                    <button
                      key={purpose}
                      type="button"
                      onClick={() => setTripPurpose(purpose)}
                      className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${tripPurpose === purpose
                        ? "bg-blue-600 text-white"
                        : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                    >
                      {purpose}
                    </button>
                  ))}
                </div>
                {tripPurpose === "其他" && (
                  <input
                    type="text"
                    placeholder="請輸入行程目的"
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                    onChange={(e) => setTripPurpose(e.target.value || "其他")}
                  />
                )}
              </div>

              {/* 特殊需求 */}
              <div className="mt-6">
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  特殊需求（選填）
                </label>
                <div className="mb-3 flex flex-wrap gap-2">
                  {quickOptions.map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => addQuickOption(option)}
                      className="inline-flex items-center rounded-full border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50 transition-colors"
                    >
                      + {option}
                    </button>
                  ))}
                </div>
                <textarea
                  placeholder="點擊上方快速選項或手動輸入"
                  value={specialRequests}
                  onChange={(e) => setSpecialRequests(e.target.value)}
                  rows={2}
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 resize-none"
                />
              </div>

              {/* 下一步按鈕 */}
              <button
                onClick={handleGoToStep2}
                disabled={!pickupData || !dropoffData || isCalculating}
                className="w-full mt-6 rounded-xl bg-blue-600 px-6 py-4 text-white font-semibold shadow-lg shadow-blue-600/25 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
              >
                下一步：選擇時段
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}

        {/* 步驟 2：選擇日期時段 */}
        {step === 2 && (
          <div className="space-y-6">
            {/* 行程摘要 */}
            <div className="max-w-2xl mx-auto p-4 rounded-xl bg-blue-50 border border-blue-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Navigation className="w-5 h-5 text-blue-600" />
                  <div>
                    <p className="text-sm font-medium text-blue-900">
                      預估時間：{travelInfo?.formattedTotal || "計算中..."}
                    </p>
                    <p className="text-xs text-blue-700">
                      {pickupData?.address?.substring(0, 20)}... → {dropoffData?.address?.substring(0, 20)}...
                    </p>
                  </div>
                </div>
                <button
                  onClick={handleBackToStep1}
                  className="text-sm text-blue-600 hover:text-blue-700 font-medium"
                >
                  修改
                </button>
              </div>
            </div>

            {/* 選擇時間按鈕 */}
            <div className="flex justify-center">
              <button
                onClick={() => {
                  const todayStr = new Date().toISOString().split("T")[0];
                  const firstAvailableHour = TIME_SLOTS.find(slot => !isAllDriversBusy(todayStr, slot.value));
                  if (firstAvailableHour) {
                    setSelectedHourSlot({ date: todayStr, hour: firstAvailableHour.hour });
                  } else {
                    const tomorrow = new Date();
                    tomorrow.setDate(tomorrow.getDate() + 1);
                    setSelectedHourSlot({ date: tomorrow.toISOString().split("T")[0], hour: 9 });
                  }
                  setSelectedMinute(0);
                  setTimePickerOpen(true);
                }}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 text-white font-semibold shadow-lg shadow-emerald-600/25 hover:bg-emerald-700 transition-all"
              >
                <Clock className="w-5 h-5" />
                點此選擇預約時間
              </button>
            </div>

            {/* Google Calendar 風格週視圖 */}
            <div className="rounded-2xl overflow-hidden shadow-lg bg-white border border-slate-200">
              {/* 頂部日期欄 */}
              <div className="flex border-b border-slate-200 bg-slate-50">
                <div className="w-20 flex-shrink-0 p-3 text-xs text-slate-500 border-r border-slate-200">
                  GMT+08
                </div>
                <div className="flex-1 grid grid-cols-7">
                  {calendarDates.map((d, idx) => {
                    const dateStr = d.toISOString().split("T")[0];
                    const isTodayDate = dateStr === new Date().toISOString().split("T")[0];
                    const weekDayNames = ["週日", "週一", "週二", "週三", "週四", "週五", "週六"];
                    const weekDay = weekDayNames[d.getDay()];

                    return (
                      <div
                        key={idx}
                        className={`p-3 text-center border-r border-slate-200 last:border-r-0 ${isTodayDate ? "bg-blue-50" : ""
                          }`}
                      >
                        <div className={`text-xs font-medium ${isTodayDate ? "text-blue-600" : "text-slate-500"}`}>
                          {weekDay}
                        </div>
                        <div className={`mt-1 text-2xl font-light ${isTodayDate
                          ? "bg-blue-600 text-white rounded-full w-10 h-10 flex items-center justify-center mx-auto"
                          : "text-slate-700"
                          }`}>
                          {d.getDate()}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 時間格子區域 */}
              <div className="flex max-h-[500px] overflow-y-auto">
                {/* 左側時間軸 */}
                <div className="w-20 flex-shrink-0 border-r border-slate-200 bg-white">
                  {TIME_SLOTS.map((slot, idx) => (
                    <div
                      key={slot.value}
                      className="flex items-start justify-end pr-3 text-xs text-slate-500"
                      style={{ height: `${HOUR_HEIGHT}px`, paddingTop: idx === 0 ? '0' : '0' }}
                    >
                      {slot.label}
                    </div>
                  ))}
                </div>

                {/* 格子區域 - 無白框樣式 */}
                <div className="flex-1 grid grid-cols-7 relative">
                  {/* 現在時間指示線 */}
                  {(() => {
                    const now = new Date();
                    const currentHour = now.getHours();
                    const currentMinute = now.getMinutes();
                    if (currentHour >= 8 && currentHour <= 18) {
                      const topPosition = (currentHour - 8) * HOUR_HEIGHT + (currentMinute / 60) * HOUR_HEIGHT;
                      const todayIndex = calendarDates.findIndex(
                        d => d.toISOString().split("T")[0] === now.toISOString().split("T")[0]
                      );
                      if (todayIndex !== -1) {
                        return (
                          <div
                            className="absolute z-10 pointer-events-none"
                            style={{
                              top: `${topPosition}px`,
                              left: `${(todayIndex / 7) * 100}%`,
                              width: `${100 / 7}%`
                            }}
                          >
                            <div className="flex items-center">
                              <div className="w-3 h-3 rounded-full bg-red-500" style={{ marginLeft: '-6px' }}></div>
                              <div className="flex-1 h-0.5 bg-red-500"></div>
                            </div>
                          </div>
                        );
                      }
                    }
                    return null;
                  })()}

                  {/* 日期欄位 */}
                  {calendarDates.map((d, dateIdx) => {
                    const dateStr = d.toISOString().split("T")[0];
                    const isTodayDate = dateStr === new Date().toISOString().split("T")[0];

                    return (
                      <div
                        key={dateIdx}
                        className={`border-r border-slate-200 last:border-r-0 relative ${isTodayDate ? "bg-blue-50/30" : ""}`}
                      >
                        {/* 時段格線（背景線條） */}
                        {TIME_SLOTS.map((slot) => {
                          const allBusy = isAllDriversBusy(dateStr, slot.value);
                          const isSelected = selectedSlot?.date === dateStr &&
                            selectedSlot?.time.startsWith(slot.value.split(":")[0]);

                          return (
                            <div
                              key={slot.value}
                              className="border-b border-slate-100 relative group cursor-pointer hover:bg-blue-50/50 transition-colors"
                              style={{ height: `${HOUR_HEIGHT}px` }}
                              onClick={() => !allBusy && handleSlotClick(dateStr, slot.value)}
                            >
                              {/* 不可預約標記 */}
                              {allBusy && (
                                <div className="absolute inset-1 rounded bg-red-100/50 flex items-center justify-center">
                                  <span className="text-xs text-red-400">不可預約</span>
                                </div>
                              )}
                            </div>
                          );
                        })}

                        {/* 已選擇的預約區塊 - 動態高度（最小56px） */}
                        {selectedSlot?.date === dateStr && (
                          <div
                            className="absolute left-1 right-1 bg-blue-500 rounded-lg shadow-lg z-20 p-2 text-white cursor-pointer hover:bg-blue-600 transition-colors overflow-hidden"
                            style={{
                              top: `${(parseInt(selectedSlot.time.split(":")[0]) - 8) * HOUR_HEIGHT + 4}px`,
                              height: `${Math.max(bookingBlockHeight, 56) - 8}px`,
                              minHeight: '56px',
                            }}
                            onClick={() => handleSlotClick(dateStr, selectedSlot.time.split(":")[0] + ":00")}
                          >
                            <div className="text-sm font-semibold">新預約</div>
                            <div className="text-xs opacity-90 mt-0.5">
                              {selectedSlot.time}
                            </div>
                            <div className="text-xs opacity-75">
                              {travelInfo?.formattedTotal}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 底部圖例 */}
              <div className="flex items-center gap-6 px-4 py-3 border-t border-slate-200 bg-slate-50">
                <span className="text-xs font-medium text-slate-600">圖例：</span>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded bg-white border border-slate-200" />
                  <span className="text-xs text-slate-600">可預約</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded bg-red-100 border border-red-200" />
                  <span className="text-xs text-slate-600">不可預約</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded bg-blue-500" />
                  <span className="text-xs text-slate-600">已選擇</span>
                </div>
              </div>
            </div>

            {/* 選擇確認區 - 新增手動選擇按鈕 */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              {selectedSlot ? (
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-blue-500 flex items-center justify-center">
                      <Calendar className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-900">已選擇時段</h3>
                      <p className="text-sm text-slate-600">
                        {selectedSlot.date} {selectedSlot.time}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2 w-full sm:w-auto">
                    <button
                      onClick={() => {
                        setSelectedHourSlot({ date: selectedSlot.date, hour: parseInt(selectedSlot.time.split(":")[0]) });
                        setSelectedMinute(parseInt(selectedSlot.time.split(":")[1]) || 0);
                        setTimePickerOpen(true);
                      }}
                      className="flex-1 sm:flex-none rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-700 font-medium hover:bg-slate-50 transition-all"
                    >
                      修改時間
                    </button>
                    <button
                      onClick={handleGoToStep3}
                      className="flex-1 sm:flex-none rounded-xl bg-blue-600 px-6 py-3 text-white font-semibold shadow-lg shadow-blue-600/25 hover:bg-blue-700 transition-all"
                    >
                      下一步 →
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-4 py-4">
                  <div className="text-center text-slate-500">
                    <Clock className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                    點擊上方日曆格子選擇時段，或使用下方按鈕手動選擇
                  </div>
                  <button
                    onClick={() => {
                      // 預設選今天的第一個可用時段
                      const todayStr = new Date().toISOString().split("T")[0];
                      const firstAvailableHour = TIME_SLOTS.find(slot => !isAllDriversBusy(todayStr, slot.value));
                      if (firstAvailableHour) {
                        setSelectedHourSlot({ date: todayStr, hour: firstAvailableHour.hour });
                        setSelectedMinute(0);
                        setTimePickerOpen(true);
                      } else {
                        // 嘗試明天
                        const tomorrow = new Date();
                        tomorrow.setDate(tomorrow.getDate() + 1);
                        const tomorrowStr = tomorrow.toISOString().split("T")[0];
                        setSelectedHourSlot({ date: tomorrowStr, hour: 9 });
                        setSelectedMinute(0);
                        setTimePickerOpen(true);
                      }
                    }}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-white font-semibold shadow-lg shadow-emerald-600/25 hover:bg-emerald-700 transition-all"
                  >
                    <Clock className="w-5 h-5" />
                    手動選擇時間
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 步驟 3：確認預約 */}
        {step === 3 && (
          <div className="max-w-2xl mx-auto">
            <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
              <h3 className="text-lg font-semibold text-slate-900 mb-6">預約資訊確認</h3>

              {/* 時段 */}
              <div className="flex items-center gap-4 p-4 rounded-xl bg-blue-50 border border-blue-200 mb-4">
                <Calendar className="w-6 h-6 text-blue-600" />
                <div>
                  <p className="text-sm text-blue-700">預約時間</p>
                  <p className="font-semibold text-blue-900">
                    {selectedSlot?.date} {selectedSlot?.time}
                  </p>
                </div>
              </div>

              {/* 上車地點 */}
              <div className="flex items-start gap-4 p-4 rounded-xl bg-emerald-50 border border-emerald-200 mb-4">
                <MapPin className="w-6 h-6 text-emerald-600 flex-shrink-0" />
                <div>
                  <p className="text-sm text-emerald-700">上車地點</p>
                  <p className="font-medium text-emerald-900">{pickupData?.address}</p>
                </div>
              </div>

              {/* 下車地點 */}
              <div className="flex items-start gap-4 p-4 rounded-xl bg-red-50 border border-red-200 mb-4">
                <MapPin className="w-6 h-6 text-red-600 flex-shrink-0" />
                <div>
                  <p className="text-sm text-red-700">下車地點</p>
                  <p className="font-medium text-red-900">{dropoffData?.address}</p>
                </div>
              </div>

              {/* 預估時間 */}
              <div className="flex items-center gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200 mb-4">
                <Clock className="w-6 h-6 text-slate-600" />
                <div>
                  <p className="text-sm text-slate-600">預估行程時間</p>
                  <p className="font-semibold text-slate-900">
                    {travelInfo?.formattedTotal} （距離：{travelInfo?.distance}）
                  </p>
                </div>
              </div>

              {/* 陪同人數與行程目的 */}
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div className="p-4 rounded-xl bg-purple-50 border border-purple-200">
                  <p className="text-sm text-purple-700">陪同人數</p>
                  <p className="font-semibold text-purple-900">{companionCount} 人</p>
                </div>
                {tripPurpose && (
                  <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-200">
                    <p className="text-sm text-indigo-700">行程目的</p>
                    <p className="font-semibold text-indigo-900">{tripPurpose}</p>
                  </div>
                )}
              </div>

              {/* 特殊需求 */}
              {specialRequests && (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 mb-6">
                  <p className="text-sm text-amber-700">特殊需求</p>
                  <p className="font-medium text-amber-900">{specialRequests}</p>
                </div>
              )}

              {/* 按鈕區 */}
              <div className="flex gap-3">
                <button
                  onClick={handleBackToStep2}
                  className="flex-1 rounded-xl border border-slate-300 bg-white px-6 py-4 text-slate-700 font-semibold hover:bg-slate-50 transition-all"
                >
                  ← 返回
                </button>
                <button
                  onClick={handleConfirmReservation}
                  className="flex-1 rounded-xl bg-blue-600 px-6 py-4 text-white font-semibold shadow-lg shadow-blue-600/25 hover:bg-blue-700 transition-all"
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
        onSelect={handlePickupSelect}
        title="選擇上車地點"
      />

      {/* 下車地點地圖選擇器 */}
      <MapPicker
        isOpen={dropoffMapOpen}
        onClose={() => setDropoffMapOpen(false)}
        onSelect={handleDropoffSelect}
        title="選擇下車地點"
      />

      {/* 時間選擇彈窗 - 加強版 */}
      {timePickerOpen && selectedHourSlot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-xl font-bold text-slate-900">選擇預約時間</h3>
                  <p className="text-sm text-slate-500 mt-1">請選擇日期與時間</p>
                </div>
                <button
                  onClick={() => {
                    setTimePickerOpen(false);
                    setSelectedHourSlot(null);
                  }}
                  className="p-2 rounded-lg hover:bg-slate-100 transition-colors"
                >
                  <svg className="w-6 h-6 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* 日期選擇 */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-slate-700 mb-2">選擇日期</label>
                <div className="grid grid-cols-7 gap-1">
                  {calendarDates.map((d, idx) => {
                    const dateStr = d.toISOString().split("T")[0];
                    const isSelected = selectedHourSlot.date === dateStr;
                    const weekDayNames = ["日", "一", "二", "三", "四", "五", "六"];

                    return (
                      <button
                        key={idx}
                        onClick={() => setSelectedHourSlot({ ...selectedHourSlot, date: dateStr })}
                        className={`p-2 rounded-lg text-center transition-all ${isSelected
                          ? "bg-blue-600 text-white"
                          : "bg-slate-100 hover:bg-slate-200 text-slate-700"
                          }`}
                      >
                        <div className="text-xs">{weekDayNames[d.getDay()]}</div>
                        <div className="font-bold">{d.getDate()}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 小時選擇 */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-slate-700 mb-2">選擇時段</label>
                <div className="grid grid-cols-4 gap-2">
                  {TIME_SLOTS.map((slot) => {
                    const isSelected = selectedHourSlot.hour === slot.hour;
                    const isBusy = isAllDriversBusy(selectedHourSlot.date, slot.value);

                    return (
                      <button
                        key={slot.value}
                        onClick={() => !isBusy && setSelectedHourSlot({ ...selectedHourSlot, hour: slot.hour })}
                        disabled={isBusy}
                        className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${isBusy
                          ? "bg-slate-100 text-slate-300 cursor-not-allowed"
                          : isSelected
                            ? "bg-blue-600 text-white"
                            : "bg-slate-100 hover:bg-slate-200 text-slate-700"
                          }`}
                      >
                        {slot.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 分鐘微調 */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-slate-700 mb-2">精確時間</label>
                <div className="flex items-center justify-center gap-4 p-4 bg-slate-50 rounded-xl">
                  <button
                    onClick={decreaseMinute}
                    className="w-10 h-10 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xl font-bold transition-all"
                  >
                    −
                  </button>
                  <div className="flex items-center gap-1 px-4">
                    <span className="text-3xl font-bold text-slate-900">
                      {String(selectedHourSlot.hour).padStart(2, "0")}
                    </span>
                    <span className="text-3xl font-bold text-slate-400">:</span>
                    <span className="text-3xl font-bold text-blue-600">
                      {String(selectedMinute).padStart(2, "0")}
                    </span>
                  </div>
                  <button
                    onClick={increaseMinute}
                    className="w-10 h-10 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xl font-bold transition-all"
                  >
                    +
                  </button>
                </div>

                {/* 快速鍵 */}
                <div className="flex gap-2 justify-center mt-3">
                  {[0, 15, 30, 45].map((min) => (
                    <button
                      key={min}
                      onClick={() => setQuickMinute(min)}
                      className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${selectedMinute === min
                        ? "bg-blue-500 text-white"
                        : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
                        }`}
                    >
                      :{String(min).padStart(2, "0")}
                    </button>
                  ))}
                </div>
              </div>

              {/* 確認按鈕 */}
              <button
                onClick={handleConfirmTime}
                className="w-full py-3 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700 transition-all shadow-lg shadow-blue-600/25"
              >
                確認選擇 {selectedHourSlot.date} {String(selectedHourSlot.hour).padStart(2, "0")}:{String(selectedMinute).padStart(2, "0")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
