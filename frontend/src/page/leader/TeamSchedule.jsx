import React, { useMemo, useState, useEffect, useDeferredValue } from "react";
import axios from "axios";
import {
  Calendar,
  Clock,
  ChevronLeft,
  ChevronRight,
  Users,
  Search,
  MapPin,
  TrendingUp,
  ListChecks,
  ArrowRight,
  X,
  User,
  Shield,
  Stethoscope,
  TriangleAlert,
  ChevronDown,
  Phone,
} from "lucide-react";
import { useResponsiveView } from "../../hooks/useResponsiveView";
import {
  getPositionStyle,
  getCurrentTimePosition,
  getWeekDates,
  formatDate,
} from "../../utils/scheduleHelpers";
import { useAuth } from "../../context/AuthContext";

// 服務類型配置 (保持原樣)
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

const RIDE_PURPOSE_MAP = {
  medical: {
    name: "醫療",
    color: "bg-rose-100 text-rose-700 border border-rose-300",
  },
  non_medical: {
    name: "非醫療",
    color: "bg-indigo-100 text-indigo-700 border border-indigo-300",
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

const getRidePurposeConfig = (purpose) => {
  return (
    RIDE_PURPOSE_MAP[purpose] || {
      name: purpose || "未知",
      color: "bg-slate-100 text-slate-700",
    }
  );
};

const formatCreatedAt = (value) => {
  if (!value) return "無";
  const normalized = String(value).replace(" ", "T");
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hour = String(date.getHours()).padStart(2, "0");
  const min = String(date.getMinutes()).padStart(2, "0");

  return `${year}-${month}-${day} ${hour}:${min}`;
};

function KpiProgressBar({ kpi }) {
  if (!kpi) return null;

  return (
    <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-center gap-3 mb-5">
        <div className="w-10 h-10 rounded-xl bg-violet-500 flex items-center justify-center">
          <TrendingUp className="w-5 h-5 text-white" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-slate-900">KPI 進度</h2>
          <p className="text-sm text-slate-500">組員服務趟數追蹤</p>
        </div>
      </div>

      <div className="grid gap-4">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-slate-700">本日趟數</span>
            <span className="text-sm font-bold text-blue-600">
              {kpi.today || 0} / {kpi.target || 13}
            </span>
          </div>
          <div className="h-3 w-full bg-slate-200 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500 bg-blue-500"
              style={{ width: `${Math.min(100, ((kpi.today || 0) / (kpi.target || 13)) * 100)}%` }}
            />
          </div>
          <div className="mt-1 text-xs text-slate-500 text-right">
            {Math.round(((kpi.today || 0) / (kpi.target || 13)) * 100)}%
          </div>
        </div>
      </div>
    </div>
  );
}

function DetailRideCard({ booking, onDetail }) {
  const serviceConfig = getServiceTypeConfig(booking.serviceType);
  const purposeConfig = getRidePurposeConfig(booking.ride_purpose);

  return (
    <div 
      onClick={() => onDetail?.(booking)}
      className="cursor-pointer rounded-2xl border border-slate-200 bg-gradient-to-br from-white to-slate-50 p-4 shadow-sm hover:border-blue-200 transition-colors"
    >
      <div className="mb-4 flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span
              className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                booking.rideType === "return"
                  ? "bg-emerald-100 text-emerald-700 border border-emerald-200"
                  : "bg-blue-100 text-blue-700 border border-blue-200"
              }`}
            >
              {booking.rideType === "return" ? "回程" : "去程"}
            </span>
            <div className="text-lg font-bold text-slate-900 truncate">
              {booking.passenger}
            </div>
          </div>
          <div className="text-sm font-medium text-slate-500">
            {booking.date} {booking.time}
          </div>
        </div>
        <span
          className={`shrink-0 rounded-full px-3 py-1 text-[10px] font-black uppercase ${serviceConfig.color}`}
        >
          {serviceConfig.name}
        </span>
      </div>

      <div className="space-y-3">
        <div className="flex items-start gap-3">
          <div className="mt-1 h-2 w-2 shrink-0 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.5)]" />
          <div className="min-w-0 flex-1">
            <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">
              上車
            </div>
            <div className="truncate text-sm font-bold text-slate-700">
              {booking.pickup}
            </div>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <div className="mt-1 h-2 w-2 shrink-0 rounded-full bg-orange-500 shadow-[0_0_8px_rgba(249,115,22,0.5)]" />
          <div className="min-w-0 flex-1">
            <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">
              下車
            </div>
            <div className="truncate text-sm font-bold text-slate-700">
              {booking.dropoff}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function RideCard({ booking, onDetail, variant = "default" }) {
  const purposeConfig = getRidePurposeConfig(booking.ride_purpose);
  return (
    <div
      onClick={() => onDetail?.(booking)}
      className="cursor-pointer relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
              booking.rideType === "return" ? "bg-emerald-100 text-emerald-700" : "bg-blue-100 text-blue-700"
            }`}>
              {booking.rideType === "return" ? "回程" : "去程"}
            </span>
            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${purposeConfig.color}`}>
              {purposeConfig.name}
            </span>
          </div>
          <h3 className="text-lg font-bold text-slate-900">{booking.passenger}</h3>
          <div className="flex items-center gap-2 mt-1 text-sm font-medium text-slate-500">
            <Clock className="w-4 h-4" /> {booking.time}
          </div>
        </div>
        <div className="h-10 w-10 rounded-xl bg-slate-50 flex items-center justify-center text-slate-400 border border-slate-100 group-hover:bg-blue-50 group-hover:text-blue-500 transition-colors">
          <ArrowRight className="w-5 h-5" />
        </div>
      </div>
      <div className="mt-4 space-y-2">
        <div className="flex items-center gap-2 text-xs text-slate-600">
          <MapPin className="w-3.5 h-3.5 text-blue-500" />
          <span className="truncate">{booking.pickup}</span>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-600">
          <MapPin className="w-3.5 h-3.5 text-orange-500" />
          <span className="truncate">{booking.dropoff}</span>
        </div>
      </div>
    </div>
  );
}

function RideDetailModal({ booking, onClose }) {
  if (!booking) return null;

  const serviceConfig = getServiceTypeConfig(booking.serviceType);
  const purposeConfig = getRidePurposeConfig(booking.ride_purpose);
  const isReturn = booking.rideType === "return";

  return (
    <div 
      onClick={onClose}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in duration-200"
    >
      <div 
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl rounded-[32px] border border-white/20 bg-white shadow-2xl overflow-hidden flex flex-col max-h-[95vh] animate-in zoom-in-95 duration-300"
      >
        
        {/* Header Section */}
        <div className="relative border-b border-slate-100 bg-white px-8 py-6">
          <div className="flex justify-between items-start gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-3">
                <span className="text-sm font-black text-slate-400">#{booking.originalId}</span>
                <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                  booking.rideType === "return" ? "bg-emerald-100 text-emerald-700" : "bg-blue-100 text-blue-700"
                }`}>
                  {booking.rideType === "return" ? "回程" : "去程"}
                </span>
                <span className={`px-2.5 py-1 rounded-full text-[10px] font-black ${serviceConfig.color}`}>
                  {serviceConfig.name}
                </span>
              </div>
              <h2 className="text-3xl font-black text-slate-900 mt-2 flex items-center gap-2">
                <User className="w-8 h-8 text-blue-600" />
                {booking.passenger}
              </h2>
              <div className="flex items-center gap-4 text-sm font-bold text-slate-500 mt-2">
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-4 h-4" /> {booking.date}
                </div>
                <div className="flex items-center gap-1.5">
                  <Clock className="w-4 h-4" /> {booking.time}
                </div>
              </div>
            </div>
            <button 
              onClick={onClose} 
              className="rounded-full bg-slate-100 p-2 text-slate-400 hover:bg-slate-200 hover:text-slate-600 transition-all active:scale-90"
            >
              <X size={24} />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto p-8 bg-slate-50/50">
          <div className="flex flex-col lg:flex-row gap-8">
            <div className="flex-1 space-y-8">
              
              {/* Info Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-1.5">
                  <div className="text-[11px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5" /> 乘客姓名
                  </div>
                  <div className="text-lg font-black text-slate-900">{booking.passenger}</div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[11px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5" /> 乘客電話
                  </div>
                  <div className="text-lg font-black text-slate-900">{booking.phone || "無"}</div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[11px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                    <Stethoscope className="w-3.5 h-3.5" /> 乘車用途
                  </div>
                  <div className="text-lg font-black text-slate-900">{purposeConfig.name}</div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[11px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" /> 訂單成立時間
                  </div>
                  <div className="text-lg font-black text-slate-900">{formatCreatedAt(booking.created_at)}</div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[11px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5" /> 陪同者/電話
                  </div>
                  <div className="text-lg font-black text-slate-900">
                    {`${booking.companion_name || "無"} / ${booking.companion_phone || "無"}`}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[11px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                    <TriangleAlert className="w-3.5 h-3.5" /> 其他備註
                  </div>
                  <div className="text-lg font-black text-slate-900">{booking.note || "無"}</div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[11px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                    <ListChecks className="w-3.5 h-3.5" /> 爬梯機服務
                  </div>
                  <div className="text-lg font-black text-slate-900">
                    {booking.need_stair === true ? "需要" : "不需要"}
                  </div>
                </div>

                {isReturn && (
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5" /> 去程司機
                    </div>
                    <div className="text-lg font-black text-slate-900">
                      {booking.go_trip_driver_name ? `${booking.go_trip_driver_name} (ID: ${booking.go_trip_driver_id})` : "未詳列"}
                    </div>
                  </div>
                )}
              </div>

              {/* Timeline Addresses */}
              <div className="relative pl-4 space-y-6">
                <div className="absolute left-[31px] top-8 bottom-8 w-0.5 bg-slate-200" />
                
                {/* Pickup */}
                <div className="relative flex items-start gap-6">
                  <div className="relative z-10 w-9 h-9 rounded-full bg-blue-600 flex items-center justify-center border-4 border-white shadow-xl mt-1 flex-shrink-0">
                    <span className="text-white font-black text-sm">上</span>
                  </div>
                  <div className="flex-1 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
                    <p className="text-xs font-black text-blue-600 mb-2 tracking-widest uppercase">上車地點</p>
                    <p className="text-xl font-black text-slate-900 leading-snug">{booking.pickup}</p>
                    {booking.pickup_description && (
                      <div className="mt-3 inline-flex items-center gap-2 bg-blue-50/50 px-3 py-1.5 rounded-xl border border-blue-100 text-blue-800 text-sm font-bold">
                        說明：{booking.pickup_description}
                      </div>
                    )}
                  </div>
                </div>

                {/* Dropoff */}
                <div className="relative flex items-start gap-6">
                  <div className="relative z-10 w-9 h-9 rounded-full bg-orange-500 flex items-center justify-center border-4 border-white shadow-xl mt-1 flex-shrink-0">
                    <span className="text-white font-black text-sm">下</span>
                  </div>
                  <div className="flex-1 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
                    <p className="text-xs font-black text-orange-600 mb-2 tracking-widest uppercase">下車地點</p>
                    <p className="text-xl font-black text-slate-900 leading-snug">{booking.dropoff}</p>
                    {booking.dropoff_description && (
                      <div className="mt-3 inline-flex items-center gap-2 bg-orange-50/50 px-3 py-1.5 rounded-xl border border-orange-100 text-orange-800 text-sm font-bold">
                        說明：{booking.dropoff_description}
                      </div>
                    )}
                  </div>
                </div>
              </div>

            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function TeamSchedule() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState("calendar");
  const [selectedBookingForDetail, setSelectedBookingForDetail] = useState(null);
  const [kpi, setKpi] = useState(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [pickerMonth, setPickerMonth] = useState(new Date());

  const { isMobile, daysToShow } = useResponsiveView();

  // 使用 AuthContext 取得登入用戶的 driver_id
  const { user, isLoggedIn } = useAuth();
  const CURRENT_LEADER_ID =
    isLoggedIn && user?.driver_id ? user.driver_id : null;

  const [driverList, setDriverList] = useState([]);
  const [selectedDriverId, setSelectedDriverId] = useState("");
  const [passengerKeyword, setPassengerKeyword] = useState("");
  const deferredPassengerKeyword = useDeferredValue(passengerKeyword);
  const selectedDriver = useMemo(
    () =>
      driverList.find(
        (driver) => String(driver.id) === String(selectedDriverId),
      ) || null,
    [driverList, selectedDriverId],
  );
  const passengerList = selectedDriver?.passengers || [];
  const filteredPassengers = useMemo(() => {
    const keyword = deferredPassengerKeyword.trim().toLowerCase();
    if (!keyword) return passengerList;
    return passengerList.filter((passenger) => {
      const name = String(passenger.passenger_name || "").toLowerCase();
      const phone = String(passenger.phone || "").toLowerCase();
      const address = String(passenger.home_address || "").toLowerCase();
      return (
        name.includes(keyword) ||
        phone.includes(keyword) ||
        address.includes(keyword)
      );
    });
  }, [passengerList, deferredPassengerKeyword]);

  // 1. 初始化：抓取「同組」的所有司機
  useEffect(() => {
    if (!CURRENT_LEADER_ID) return;
    const fetchTeamDrivers = async () => {
      try {
        const response = await axios.get(
          `http://127.0.0.1:8000/api/drivers/?leader_id=${CURRENT_LEADER_ID}`,
        );

        const drivers = response.data;
        setDriverList(drivers);

        // 預設選取列表中的第一位
        if (drivers && drivers.length > 0) {
          const myself = drivers.find((d) => d.id === CURRENT_LEADER_ID);
          setSelectedDriverId(myself ? myself.id : drivers[0].id);
        }
      } catch (err) {
        console.error("無法取得組員列表", err);
      }
    };
    fetchTeamDrivers();
  }, [CURRENT_LEADER_ID]);

  // 2. 當選取的司機 ID 改變，去抓該司機的行程
  useEffect(() => {
    if (!selectedDriverId) return;

    const fetchDriverSchedule = async () => {
      try {
        setLoading(true);
        const ordersRes = await axios.get(
          `http://127.0.0.1:8000/api/driver-orders/?driver_id=${selectedDriverId}`,
        );

        const ordersResData = ordersRes.data;
        const eventsData = ordersResData.events || [];
        const summary = ordersResData.summary || {};

        setKpi({
          today: summary.kpi_today || 0,
          target: summary.kpi_target || 13,
        });

        const formatted = eventsData.map((item) => {
          // 解析時間字串 (處理 ISO 格式)
          const normalized = item.start
            ? String(item.start).replace(" ", "T")
            : "";
          let d = normalized ? new Date(normalized) : new Date();
          if (isNaN(d.getTime())) {
            d = new Date();
          }
          const y = d.getFullYear();
          const m = String(d.getMonth() + 1).padStart(2, "0");
          const dd = String(d.getDate()).padStart(2, "0");
          const hh = String(d.getHours()).padStart(2, "0");
          const mm = String(d.getMinutes()).padStart(2, "0");

          const passengerName =
            item.passenger_name ||
            (item.title ? item.title.split("-")[0].trim() : "未知");

          return {
            originalId: item.id,
            id: `ORD-${item.id}`,
            date: `${y}-${m}-${dd}`,
            time: `${hh}:${mm}`,
            passenger: passengerName,
            phone: item.passenger_phone || "",
            pickup: item.pickup,
            dropoff: item.dropoff,
            rideType: item.ride_type || "go",
            serviceType: item.service_type || "standard",
            ride_purpose: item.ride_purpose,
            need_stair: item.need_stair,
            note: item.note || item.special_demand || "",
            status: item.status,
            // -- Rich Data Fields --
            created_at: item.created_at,
            pickup_description: item.pickup_description,
            dropoff_description: item.dropoff_description,
            companion_name: item.companion_name,
            companion_phone: item.companion_phone,
            go_trip_driver_id: item.go_trip_driver_id,
            go_trip_driver_name: item.go_trip_driver_name,
          };
        });
        setBookings(formatted);
      } catch (err) {
        console.error("無法取得行程", err);
      } finally {
        setLoading(false);
      }
    };
    fetchDriverSchedule();
  }, [selectedDriverId]);

  useEffect(() => {
    setPassengerKeyword("");
  }, [selectedDriverId]);

  // ... (UI Helper 保持原樣) ...
  const [selectedDate, setSelectedDate] = useState(new Date().getDate());
  const [searchQuery, setSearchQuery] = useState("");

  const selectedDateBookings = useMemo(() => {
    if (!selectedDate) return [];
    const dateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, "0")}-${String(selectedDate).padStart(2, "0")}`;
    return bookings.filter((b) => b.date === dateStr);
  }, [bookings, selectedDate, currentDate]);

  const nearestUpcomingRides = useMemo(() => {
    const now = new Date();
    return bookings
      .filter((b) => {
        if (b.status === "cancelled" || b.status === "completed") return false;
        const [hour, min] = b.time.split(":");
        const rideDate = new Date(b.date);
        rideDate.setHours(parseInt(hour), parseInt(min), 0);
        return rideDate >= now;
      })
      .sort((a, b) => {
        const da = new Date(`${a.date}T${a.time}`);
        const db = new Date(`${b.date}T${b.time}`);
        return da - db;
      })
      .slice(0, 4);
  }, [bookings]);

  const filteredSearchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase();
    return bookings.filter(
      (b) =>
        b.passenger.toLowerCase().includes(q) ||
        b.pickup.toLowerCase().includes(q) ||
        b.dropoff.toLowerCase().includes(q)
    );
  }, [bookings, searchQuery]);

  const monthName = currentDate.toLocaleString("zh-TW", {
    month: "long",
    year: "numeric",
  });

  const goToPrevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };
  const goToNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const daysInMonth = new Date(
    currentDate.getFullYear(),
    currentDate.getMonth() + 1,
    0,
  ).getDate();
  const firstDay = new Date(
    currentDate.getFullYear(),
    currentDate.getMonth(),
    1,
  ).getDay();
  const calendarDays = useMemo(() => {
    let arr = [];
    for (let i = 0; i < firstDay; i++) arr.push(null);
    for (let i = 1; i <= daysInMonth; i++) arr.push(i);
    return arr;
  }, [daysInMonth, firstDay]);

  const bookingsByDate = useMemo(() => {
    const map = {};
    bookings.forEach((b) => {
      if (!map[b.date]) map[b.date] = [];
      map[b.date].push(b);
    });
    return map;
  }, [bookings]);

  const getBookings = (day) => {
    if (!day) return [];
    const s = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    return bookingsByDate[s] || [];
  };

  const datesToShow = isMobile ? [currentDate] : getWeekDates(currentDate);

  return (
    <div className="min-h-dvh bg-linear-to-b from-slate-50 to-white">
      <main className="mx-auto max-w-7xl px-6 py-10">
        <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">
              組員時程檢視
            </h1>

            {/* ★★★ 下拉選單：只顯示同組組員 ★★★ */}
            <div className="mt-3 flex items-center gap-2 bg-white px-3 py-2 rounded-lg border border-slate-200 shadow-sm w-fit">
              <Users className="w-5 h-5 text-slate-500" />
              <select
                value={selectedDriverId}
                onChange={(e) => setSelectedDriverId(e.target.value)}
                className="bg-transparent border-none text-sm font-medium text-slate-700 outline-none cursor-pointer min-w-[150px]"
              >
                {driverList.length === 0 && <option value="">載入中...</option>}
                {driverList.map((driver) => (
                  <option key={driver.id} value={driver.id}>
                    {driver.username}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm text-slate-500">目前檢視組員</p>
              <h2 className="text-xl font-semibold text-slate-900">
                {selectedDriver?.username || "尚未選擇組員"}
              </h2>
            </div>
            <div className="inline-flex w-fit items-center rounded-full bg-blue-50 px-3 py-1 text-sm font-medium text-blue-700">
              負責 {passengerList.length} 位乘客
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50/80 p-4">
            <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-sm font-semibold text-slate-700">負責乘客</div>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <label className="relative block">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    value={passengerKeyword}
                    onChange={(e) => setPassengerKeyword(e.target.value)}
                    placeholder="搜尋姓名 / 電話 / 地址"
                    className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-700 outline-none transition focus:border-blue-300 focus:ring-2 focus:ring-blue-100 sm:w-64"
                  />
                </label>
                <div className="text-xs font-medium text-slate-500">
                  顯示 {filteredPassengers.length} / {passengerList.length}
                </div>
              </div>
            </div>
            {passengerList.length ? (
              filteredPassengers.length ? (
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                  <div className="max-h-[420px] overflow-auto">
                    <table className="w-full min-w-[720px] table-fixed text-sm">
                      <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 text-slate-600">
                        <tr>
                          <th className="w-[22%] px-4 py-2.5 text-left font-semibold">姓名</th>
                          <th className="w-[22%] px-4 py-2.5 text-left font-semibold">電話</th>
                          <th className="px-4 py-2.5 text-left font-semibold">地址</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredPassengers.map((passenger) => (
                          <tr
                            key={passenger.passenger_id}
                            className="hover:bg-slate-50/70"
                          >
                            <td className="px-4 py-3 font-semibold text-slate-900">
                              {passenger.passenger_name || "未命名乘客"}
                            </td>
                            <td className="px-4 py-3 text-slate-600">
                              {passenger.phone || "未提供電話"}
                            </td>
                            <td className="px-4 py-3 text-slate-600">
                              <span className="line-clamp-2">
                                {passenger.home_address || "未提供地址"}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-200 bg-white px-4 py-6 text-center text-sm text-slate-500">
                  找不到符合條件的乘客
                </div>
              )
            ) : (
              <div className="rounded-xl border border-dashed border-slate-200 bg-white px-4 py-6 text-center text-sm text-slate-500">
                目前沒有負責乘客
              </div>
            )}
          </div>
        </div>

        {viewMode === "calendar" && (
          <div className="grid gap-6 lg:grid-cols-3">
              {/* Calendar Left */}
              <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="mb-6 flex items-center justify-between">
                  <h2 className="text-xl font-black text-slate-900">{monthName}</h2>
                  <div className="flex gap-2">
                    <button onClick={goToPrevMonth} className="p-2 rounded-lg hover:bg-slate-100 text-slate-500 transition-colors">
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <div className="relative">
                      <button
                        onClick={() => setShowDatePicker((prev) => !prev)}
                        className="p-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-600 transition-colors shadow-sm"
                      >
                        <Calendar className="w-5 h-5" />
                      </button>
                      {showDatePicker && (
                        <>
                          <div className="fixed inset-0 z-40" onClick={() => setShowDatePicker(false)} />
                          <div className="absolute right-0 top-full mt-2 z-50 bg-white rounded-2xl shadow-2xl border border-slate-200 p-5 w-80">
                            <div className="flex items-center justify-between mb-4">
                              <button onClick={() => setPickerMonth(new Date(pickerMonth.getFullYear(), pickerMonth.getMonth() - 1, 1))} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500">
                                <ChevronLeft className="w-4 h-4" />
                              </button>
                              <div className="flex items-center gap-1">
                                <select
                                  value={pickerMonth.getFullYear()}
                                  onChange={(e) => setPickerMonth(new Date(Number(e.target.value), pickerMonth.getMonth(), 1))}
                                  className="appearance-none bg-transparent text-sm font-black text-slate-800 cursor-pointer hover:text-blue-600 focus:outline-none"
                                >
                                  {Array.from({ length: 11 }, (_, i) => new Date().getFullYear() - 5 + i).map((y) => (
                                    <option key={y} value={y}>{y}年</option>
                                  ))}
                                </select>
                                <select
                                  value={pickerMonth.getMonth()}
                                  onChange={(e) => setPickerMonth(new Date(pickerMonth.getFullYear(), Number(e.target.value), 1))}
                                  className="appearance-none bg-transparent text-sm font-black text-slate-800 cursor-pointer hover:text-blue-600 focus:outline-none"
                                >
                                  {Array.from({ length: 12 }, (_, i) => (
                                    <option key={i} value={i}>{i + 1}月</option>
                                  ))}
                                </select>
                              </div>
                              <button onClick={() => setPickerMonth(new Date(pickerMonth.getFullYear(), pickerMonth.getMonth() + 1, 1))} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500">
                                <ChevronRight className="w-4 h-4" />
                              </button>
                            </div>
                            <div className="grid grid-cols-7 text-center text-xs font-black text-slate-400 mb-2">
                              {["日", "一", "二", "三", "四", "五", "六"].map((d) => <div key={d} className="py-1">{d}</div>)}
                            </div>
                            <div className="grid grid-cols-7 gap-0.5">
                              {(() => {
                                const year = pickerMonth.getFullYear();
                                const month = pickerMonth.getMonth();
                                const firstDay = new Date(year, month, 1).getDay();
                                const today = new Date();
                                const cells = [];
                                for (let i = 0; i < firstDay; i++) cells.push(<div key={`e-${i}`} className="h-9" />);
                                for (let d = 1; d <= new Date(year, month + 1, 0).getDate(); d++) {
                                  const cellDate = new Date(year, month, d);
                                  const isToday = cellDate.toDateString() === today.toDateString();
                                  const isSelected = cellDate.toDateString() === new Date(currentDate.getFullYear(), currentDate.getMonth(), selectedDate).toDateString();
                                  const hasBk = bookings.some(b => b.date === `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`);
                                  cells.push(
                                    <button
                                      key={d}
                                      onClick={() => {
                                        setCurrentDate(new Date(year, month, 1));
                                        setSelectedDate(d);
                                        setShowDatePicker(false);
                                      }}
                                      className={`h-9 w-9 mx-auto rounded-full text-sm font-black transition-all relative flex items-center justify-center ${isSelected ? "bg-blue-600 text-white shadow-lg ring-2 ring-blue-300" : isToday ? "bg-blue-100 text-blue-700" : "text-slate-700 hover:bg-blue-50"}`}
                                    >
                                      {d}
                                      {hasBk && !isSelected && <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-blue-500" />}
                                    </button>
                                  );
                                }
                                return cells;
                              })()}
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                    <button onClick={goToNextMonth} className="p-2 rounded-lg hover:bg-slate-100 text-slate-500 transition-colors">
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                <div className="mb-2 grid grid-cols-7 text-center text-sm font-black text-slate-500">
                  {["日", "一", "二", "三", "四", "五", "六"].map((d) => <div key={d} className="py-2">{d}</div>)}
                </div>

                {loading ? (
                  <div className="py-10 text-center text-slate-500">載入中...</div>
                ) : (
                  <div className="grid grid-cols-7 gap-1">
                    {calendarDays.map((day, idx) => {
                      const dayBookings = getBookings(day);
                      const isSelected = selectedDate === day;
                      const isToday = day === new Date().getDate() && currentDate.getMonth() === new Date().getMonth() && currentDate.getFullYear() === new Date().getFullYear();
                      return (
                        <button
                          key={idx}
                          onClick={() => setSelectedDate(day)}
                          disabled={day === null}
                          className={`rounded-xl p-2 text-left text-xs transition-all min-h-24 overflow-hidden flex flex-col ${day === null ? "bg-transparent" : isSelected ? "ring-2 ring-blue-500 bg-blue-50 shadow-inner" : "bg-white border border-slate-200 hover:border-blue-200"}`}
                        >
                          {day && (
                            <>
                              <span className={`font-black mb-1 ${isToday ? "bg-blue-600 text-white w-6 h-6 rounded-full flex items-center justify-center text-[10px]" : "text-slate-900"}`}>{day}</span>
                              <div className="space-y-1 flex-1 overflow-y-auto">
                                {dayBookings.map((b) => (
                                  <div key={b.id} className={`rounded px-1.5 py-0.5 text-[10px] font-black truncate shadow-xs ${getServiceTypeConfig(b.serviceType).color}`}>
                                    {b.rideType === "return" ? "(回)" : "(去)"} {b.time} {b.passenger}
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

              {/* Detail Panel Right */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm h-fit">
                <div className="mb-6">
                  <h3 className="text-lg font-black text-slate-900 mb-4 flex items-center gap-2">
                    <Search className="w-5 h-5 text-blue-600" /> 行程查詢與詳情
                  </h3>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      placeholder="搜尋乘客姓名或地點..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all shadow-inner"
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  {searchQuery.trim() ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-xs font-black text-slate-400 uppercase tracking-widest">
                        <span>搜尋結果 ({filteredSearchResults.length})</span>
                      </div>
                      {filteredSearchResults.map((b) => <DetailRideCard key={b.id} booking={b} onDetail={setSelectedBookingForDetail} />)}
                    </div>
                  ) : selectedDate ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-xs font-black text-slate-400 uppercase tracking-widest">
                        <span>{currentDate.getFullYear()}-{String(currentDate.getMonth() + 1).padStart(2, "0")}-{String(selectedDate).padStart(2, "0")} 行程</span>
                      </div>
                      {selectedDateBookings.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-500 font-bold">此日無任務</div>
                      ) : (
                        selectedDateBookings.map((b) => <DetailRideCard key={b.id} booking={b} onDetail={setSelectedBookingForDetail} />)
                      )}
                    </div>
                  ) : (
                    <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-10 text-center text-sm text-slate-500 font-bold">
                      <Calendar className="w-8 h-8 mx-auto mb-3 text-slate-300" />
                      請點擊日期或搜尋。
                    </div>
                  )}
                </div>
              </div>
            </div>
        )}

        {viewMode === "timeline" && (
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden text-slate-900">
            <div className="bg-slate-50 border-b border-slate-200 p-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-black text-slate-900">
                  {isMobile ? formatDate(currentDate) : `${formatDate(datesToShow[0], true)} - ${formatDate(datesToShow[6], true)}`}
                </h2>
                <div className="flex gap-2">
                  <button onClick={() => { const d = new Date(currentDate); d.setDate(d.getDate() - daysToShow); setCurrentDate(d); }} className="p-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 transition-all"><ChevronLeft className="w-5 h-5 text-slate-400" /></button>
                  <button onClick={() => setCurrentDate(new Date())} className="px-5 py-2 rounded-xl border border-blue-300 bg-blue-50 text-blue-700 font-black text-sm">今天</button>
                  <button onClick={() => { const d = new Date(currentDate); d.setDate(d.getDate() + daysToShow); setCurrentDate(d); }} className="p-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 transition-all"><ChevronRight className="w-5 h-5 text-slate-400" /></button>
                </div>
              </div>
            </div>
            <div className="flex overflow-x-auto" style={{ height: "calc(100vh - 280px)" }}>
              <div className="flex-none w-14 border-r border-slate-200 bg-slate-50">
                {Array.from({ length: 24 }, (_, i) => <div key={i} className="h-16 text-[10px] font-black text-slate-400 pr-2 text-right border-b border-slate-100 pt-1 tracking-tighter">{String(i).padStart(2, "0")}:00</div>)}
              </div>
              <div className={`flex-1 grid ${isMobile ? "grid-cols-1" : "grid-cols-7"} border-l border-slate-200 shadow-inner`}>
                {datesToShow.map((date, idx) => {
                  const dayBookings = bookings.filter(b => b.date === date.toISOString().split("T")[0]);
                  return (
                    <div key={idx} className="border-r border-slate-200 last:border-r-0 relative group">
                      <div className="h-14 flex flex-col items-center justify-center border-b border-slate-200 sticky top-0 bg-slate-50 z-10 transition-colors group-hover:bg-slate-100/50">
                        <div className="text-[10px] font-black text-slate-400 uppercase">{date.toLocaleDateString("zh-TW", { weekday: "short" })}</div>
                        <div className="text-sm font-black text-slate-700">{date.getDate()}</div>
                      </div>
                      <div className="relative" style={{ height: "1536px" }}>
                        {Array.from({ length: 24 }, (_, i) => <div key={i} className="absolute inset-x-0 h-16 border-b border-slate-100/50" style={{ top: i * 64 }} />)}
                        {dayBookings.map((b) => (
                          <div key={b.id} onClick={() => setSelectedBookingForDetail(b)} className={`absolute left-1.5 right-1.5 ${getServiceTypeConfig(b.serviceType).color} border rounded-xl p-2 z-10 overflow-hidden cursor-pointer shadow-sm hover:shadow-md transition-all hover:scale-[1.02]`} style={getPositionStyle(b.time, b.time.split(":")[0] + ":" + (parseInt(b.time.split(":")[1]) + 30).toString().padStart(2, "0"))}>
                            <div className="text-[10px] font-black truncate opacity-80">{b.time}</div>
                            <div className="text-xs font-black truncate">{b.passenger}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {selectedBookingForDetail && (
          <RideDetailModal
            booking={selectedBookingForDetail}
            onClose={() => setSelectedBookingForDetail(null)}
          />
        )}
      </main>
    </div>
  );
}
