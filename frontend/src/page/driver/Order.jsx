import React, { useMemo, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { useRidesRealtime } from "../../hooks/useRidesRealtime";
import {
  Calendar,
  Clock,
  User,
  Navigation,
  ChevronRight,
  MapPin,
  Car,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Stethoscope,
  Shield,
  Users,
  ChevronDown,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";

// 1. 定義狀態對應的顯示文字與顏色
// 狀態流程: pending_accept -> scheduled -> en_route -> arrived -> in_progress -> completed
const STATUS_CONFIG = {
  pending_accept: {
    text: "待接單",
    color: "bg-yellow-100 text-yellow-700",
    nextAction: null,
    nextStatus: null,
  },
  scheduled: {
    text: "已排程",
    color: "bg-blue-100 text-blue-700",
    nextAction: "前往載客中",
    nextStatus: "en_route",
  },
  confirmed: {
    text: "預約成功",
    color: "bg-blue-100 text-blue-700",
    nextAction: "前往載客中",
    nextStatus: "en_route",
  },
  en_route: {
    text: "前往載客中",
    color: "bg-indigo-100 text-indigo-700",
    nextAction: "已抵達",
    nextStatus: "arrived",
  },
  arrived: {
    text: "已抵達",
    color: "bg-amber-100 text-amber-700",
    nextAction: "去程進行中",
    nextStatus: "in_progress",
  },
  in_progress: {
    text: "去程進行中",
    color: "bg-purple-100 text-purple-700",
    nextAction: "已抵達",
    nextStatus: "completed",
  },
  completed: {
    text: "已完成",
    color: "bg-green-100 text-green-700",
    nextAction: null,
    nextStatus: null,
  },
  ongoing: {
    text: "進行中",
    color: "bg-purple-100 text-purple-700",
    nextAction: "完成行程",
    nextStatus: "completed",
  },
  pending: {
    text: "待接",
    color: "bg-gray-100 text-gray-700",
    nextAction: null,
    nextStatus: null,
  },
  cancelled: {
    text: "已取消",
    color: "bg-red-100 text-red-700",
    nextAction: null,
    nextStatus: null,
  },
};

const TRIP_TYPE_CONFIG = {
  go: {
    text: "去程",
    shortText: "去",
    className: "bg-sky-50 text-sky-700 border-sky-200",
  },
  return: {
    text: "回程",
    shortText: "回",
    className: "bg-amber-50 text-amber-700 border-amber-200",
  },
  default: {
    text: "單程",
    shortText: "單",
    className: "bg-slate-100 text-slate-600 border-slate-200",
  },
};

function formatApiDateTimeToTaipei(value) {
  if (!value) {
    return { date: "", time: "" };
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    const normalized = String(value).replace(" ", "T");
    const [datePart, timePart] = normalized.split("T");
    return {
      date: datePart || "",
      time: timePart ? timePart.slice(0, 5) : "",
    };
  }

  const formatter = new Intl.DateTimeFormat("zh-TW", {
    timeZone: "Asia/Taipei",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  const parts = formatter.formatToParts(parsed);
  const getPart = (type) =>
    parts.find((part) => part.type === type)?.value || "";

  return {
    date: `${getPart("year")}-${getPart("month")}-${getPart("day")}`,
    time: `${getPart("hour")}:${getPart("minute")}`,
  };
}

function formatCreatedAtTaipei(value) {
  const { date, time } = formatApiDateTimeToTaipei(value);
  if (!date || !time) {
    return "無資料";
  }
  return `${date} ${time}`;
}

export default function Order() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionLoading, setActionLoading] = useState(null); // 追蹤哪個訂單正在操作
  const [expandedOrders, setExpandedOrders] = useState({}); // 追蹤展開的訂單

  const toggleExpand = (id) => {
    setExpandedOrders((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  // 分頁狀態
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5; // 每頁顯示 5 筆訂單

  // 轉讓原因 Modal 狀態
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectTargetId, setRejectTargetId] = useState(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [otherReason, setOtherReason] = useState("");

  // 🔥 使用 AuthContext 取得登入用戶資訊
  const { user, isLoggedIn, loading: authLoading } = useAuth();

  // 🔥 使用 driver_profile_id（Drivers 表的 PK）而非 user.id
  const currentDriverId = isLoggedIn
    ? user?.driver_id || user?.driver_profile_id || null
    : null;
  const currentDriverName = isLoggedIn && user?.name ? user.name : "司機";

  // 用途對照表
  const purposeMap = {
    medical: "醫療",
    non_medical: "非醫療",
  };

  // 抓取訂單資料
  const fetchOrders = async () => {
    if (!currentDriverId) {
      setBookings([]);
      setError("找不到目前登入司機的資料。");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const ordersRes = await axios.get(
        `http://127.0.0.1:8000/api/driver-orders/?driver_id=${currentDriverId}`,
      );

      const eventsData = Array.isArray(ordersRes.data)
        ? ordersRes.data
        : ordersRes.data.events || [];

      const formattedData = eventsData.map((item) => {
        // 後端回傳的時間已經是台北時區的本地時間（無時區標記）
        const { date: dateStr, time: timeStr } = formatApiDateTimeToTaipei(
          item.start,
        );

          // 後端回傳 "YYYY-MM-DD HH:MM:SS"（空格）或 "YYYY-MM-DDTHH:MM:SS"（T）

        const passengerName = item.passenger_name || "未知乘客";

        // 判斷是否為待接單（已排程但尚未確認接單）
        const isPendingAccept =
          item.status === "pending" && !item.assigned_driver_at;
        const statusKey = isPendingAccept
          ? "pending_accept"
          : STATUS_CONFIG[item.status]
            ? item.status
            : "scheduled";

        return {
          id: `ORD-${item.id}`,
          originalId: item.id,
          date: dateStr,
          time: timeStr,
          passengerName: passengerName,
          phone: item.passenger_phone || "無電話資料",
          pickup: item.pickup,
          pickupDescription: item.pickup_description,
          dropoff: item.dropoff,
          dropoffDescription: item.dropoff_description,
          serviceType: purposeMap[item.ride_purpose] || "一般",
          ridePurpose: item.ride_purpose,
          note: item.note,
          needStair: item.need_stair,
          companionId: item.companion_id,
          companionName: item.companion_name,
          companionPhone: item.companion_phone,
          isSubsidized: item.is_subsidized,
          isPendingAccept: isPendingAccept,
          createdAt: item.created_at || null,
          rideType: item.ride_type || null,
          tripTypeText:
            (TRIP_TYPE_CONFIG[item.ride_type] || TRIP_TYPE_CONFIG.default).text,
          tripTypeShortText:
            (TRIP_TYPE_CONFIG[item.ride_type] || TRIP_TYPE_CONFIG.default)
              .shortText,
          tripTypeClass:
            (TRIP_TYPE_CONFIG[item.ride_type] || TRIP_TYPE_CONFIG.default)
              .className,

          status: statusKey,
          statusText: STATUS_CONFIG[statusKey].text,
          statusColor: STATUS_CONFIG[statusKey].color,
          nextAction: STATUS_CONFIG[statusKey].nextAction,
          nextStatus: STATUS_CONFIG[statusKey].nextStatus,
        };
      });

      // 照訂單成立時間排序（舊到新）
      formattedData.sort((a, b) => {
        if (!a.createdAt && !b.createdAt) return 0;
        if (!a.createdAt) return 1;
        if (!b.createdAt) return -1;
        return new Date(a.createdAt) - new Date(b.createdAt);
      });

      setBookings(formattedData);
    } catch (err) {
      console.error("Fetch error:", err);
      setError("無法載入訂單");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authLoading) return;
    fetchOrders();
  }, [authLoading, currentDriverId]);

  // Auto-refresh when rides table changes in Supabase Realtime
  useRidesRealtime(() => {
    if (!authLoading && currentDriverId) {
      fetchOrders();
    }
  });

  // 處理狀態更新按鈕
  const handleUpdateStatus = async (bookingId, newStatus) => {
    const actionText = STATUS_CONFIG[newStatus]?.text || "新狀態";
    let confirmMessage = `確定更新狀態為「${actionText}」嗎？`;
    if (newStatus === "completed") {
      confirmMessage = "確定已抵達目的地並完成訂單嗎？";
    } else if (newStatus === "arrived") {
      confirmMessage = "確定已抵達上車點嗎？";
    } else if (newStatus === "in_progress") {
      confirmMessage = "確定開始行程嗎？（乘客已上車）";
    }

    if (!window.confirm(confirmMessage)) return;

    try {
      await axios.patch(`http://127.0.0.1:8000/api/rides/${bookingId}/`, {
        status: newStatus,
      });
      alert("✅ 狀態更新成功");
      fetchOrders();
    } catch (err) {
      console.error("Update failed", err);
      alert("❌ 更新失敗，請稍後再試");
    }
  };

  // §3.3 處理接單
  const handleAccept = async (bookingId) => {
    if (!currentDriverId) {
      alert("找不到目前登入司機的資料。");
      return;
    }

    if (!window.confirm("確定要接受此訂單嗎？")) return;

    setActionLoading(bookingId);
    try {
      await axios.post(`http://127.0.0.1:8000/api/rides/${bookingId}/accept/`, {
        driver_id: currentDriverId,
      });
      alert("✅ 接單成功");
      fetchOrders();
    } catch (err) {
      console.error("Accept failed", err);
      alert("❌ 接單失敗，請稍後再試");
    } finally {
      setActionLoading(null);
    }
  };

  // §3.3 處理拒單 (開啟 modal)
  const handleRejectClick = (bookingId) => {
    setRejectTargetId(bookingId);
    setRejectionReason("");
    setOtherReason("");
    setRejectModalOpen(true);
  };

  // 送出轉讓原因
  const handleSubmitReject = async () => {
    if (!currentDriverId) {
      alert("找不到目前登入司機的資料。");
      return;
    }

    const finalReason =
      rejectionReason === "其他" ? otherReason.trim() : rejectionReason.trim();

    if (!finalReason) {
      alert("請填寫或選擇轉讓原因");
      return;
    }

    setActionLoading(rejectTargetId);
    try {
      await axios.post(
        `http://127.0.0.1:8000/api/rides/${rejectTargetId}/reject/`,
        {
          driver_id: currentDriverId,
          rejection_reason: finalReason,
        },
      );
      alert("✅ 已轉讓訂單，已通知組長");
      setRejectModalOpen(false);
      fetchOrders();
    } catch (err) {
      console.error("Reject failed", err);
      alert("❌ 操作失敗，請稍後再試");
    } finally {
      setActionLoading(null);
      setRejectTargetId(null);
    }
  };

  // 篩選邏輯
  const filteredBookings = useMemo(() => {
    let result = bookings;
    if (filterStatus !== "all") {
      if (filterStatus === "active") {
        result = result.filter((b) =>
          [
            "scheduled",
            "en_route",
            "arrived",
            "in_progress",
          ].includes(b.status),
        );
      } else if (filterStatus === "pending_accept") {
        result = result.filter((b) => b.status === "pending_accept");
      } else {
        result = result.filter((b) => b.status === filterStatus);
      }
    }
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      result = result.filter(
        (b) =>
          b.id.toLowerCase().includes(query) ||
          b.passengerName.toLowerCase().includes(query) ||
          b.pickup.toLowerCase().includes(query),
      );
    }
    return result;
  }, [searchQuery, filterStatus, bookings]);

  // 統計數據
  const stats = useMemo(() => {
    return {
      total: bookings.length,
      completed: bookings.filter((b) => b.status === "completed").length,
      active: bookings.filter((b) =>
        [
          "scheduled",
          "en_route",
          "arrived",
          "in_progress",
        ].includes(b.status),
      ).length,
      pendingAccept: bookings.filter((b) => b.status === "pending_accept")
        .length,
    };
  }, [bookings]);

  // 分頁邏輯計算
  const totalPages = Math.ceil(filteredBookings.length / itemsPerPage);
  const paginatedBookings = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredBookings.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredBookings, currentPage, itemsPerPage]);

  return (
    <div className="min-h-dvh bg-slate-50 p-6">
      <div className="mx-auto max-w-5xl">
        <h1 className="text-2xl font-bold text-slate-900 mb-6">我的接單紀錄</h1>

        {/* 統計卡片 */}
        <div className="grid grid-cols-4 gap-4 mb-6">
          <div className="bg-white p-4 rounded-xl border border-slate-200">
            <div className="text-xs text-slate-500">總訂單</div>
            <div className="text-2xl font-bold text-slate-900">
              {stats.total}
            </div>
          </div>
          <div className="bg-green-50 p-4 rounded-xl border border-green-200">
            <div className="text-xs text-green-700">已完成</div>
            <div className="text-2xl font-bold text-green-700">
              {stats.completed}
            </div>
          </div>
          <div className="bg-blue-50 p-4 rounded-xl border border-blue-200">
            <div className="text-xs text-blue-700">進行中</div>
            <div className="text-2xl font-bold text-blue-700">
              {stats.active}
            </div>
          </div>
          <div className="bg-yellow-50 p-4 rounded-xl border border-yellow-200">
            <div className="text-xs text-yellow-700">待接單</div>
            <div className="text-2xl font-bold text-yellow-700">
              {stats.pendingAccept}
            </div>
          </div>
        </div>

        {/* 搜尋與篩選 */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 mb-6 flex flex-col sm:flex-row gap-4 justify-between items-center">
          <input
            type="text"
            placeholder="搜尋訂單編號、乘客姓名、地點..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full sm:w-96 rounded-lg border border-slate-300 px-4 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
          />
          <div className="flex gap-2">
            {[
              { id: "all", label: "全部" },
              { id: "pending_accept", label: "待接" },
              { id: "active", label: "進行中" },
              { id: "completed", label: "已完成" },
            ].map((btn) => (
              <button
                key={btn.id}
                onClick={() => {
                  setFilterStatus(btn.id);
                  setCurrentPage(1);
                }}
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                  filterStatus === btn.id
                    ? "bg-slate-800 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>

        {/* 訂單列表 */}
        <div className="space-y-4">
          {paginatedBookings.length === 0 ? (
            <div className="bg-white p-8 rounded-xl border border-slate-200 text-center text-slate-500">
              沒有符合條件的訂單
            </div>
          ) : (
            paginatedBookings.map((b) => {
              // 解析狀態顏色以獲取主色調 (例如 blue, green)
              const colorMatch = b.statusColor.match(/text-(\w+)-700/);
              const colorName = colorMatch ? colorMatch[1] : "slate";
              const borderColorClass = `border-${colorName}-200`;
              const accentColorClass = `bg-${colorName}-500`;

              return (
                <div
                  key={b.id}
                  className={`group relative bg-white rounded-2xl border ${borderColorClass} shadow-md hover:shadow-lg transition-all duration-300 overflow-hidden`}
                >
                  <div
                    className={`absolute left-0 top-0 bottom-0 w-2 ${accentColorClass}`}
                  />

                  {/* ─ 常駐摘要列 ─ */}
                  <div
                    onClick={() => toggleExpand(b.id)}
                    className="flex flex-col gap-3 p-4 pl-8 cursor-pointer hover:bg-slate-50/50 transition-colors sm:flex-row sm:items-start sm:justify-between"
                  >
                    <div className="min-w-0 flex-1 space-y-3 pr-0 sm:pr-2">
                      <div className="flex flex-wrap items-center gap-2.5 gap-y-2">
                        <span className="text-slate-900 font-bold font-mono text-base">
                        {b.id.replace("ORD-", "#")}
                        </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-bold shadow-sm whitespace-nowrap ${b.tripTypeClass}`}
                      >
                        <MapPin className="h-3.5 w-3.5" />
                        <span className="sm:hidden">{b.tripTypeShortText}</span>
                        <span className="hidden sm:inline">{b.tripTypeText}</span>
                      </span>
                      <span
                        className={`px-2.5 py-1 rounded border shadow-sm text-xs font-bold whitespace-nowrap ${b.statusColor.replace("bg-", "border-").replace("100", "200")} ${b.statusColor}`}
                      >
                        {b.statusText}
                      </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-base">
                        <div className="flex items-center gap-1.5 whitespace-nowrap">
                        <User className="w-4 h-4 text-slate-500" />
                        <span className="font-semibold text-slate-700">
                          {b.passengerName}
                        </span>
                        </div>

                      {/* Date */}
                      <div className="flex items-center gap-1.5 whitespace-nowrap">
                        <Calendar className="w-4 h-4 text-slate-500" />
                        <span className="text-slate-900 font-bold">
                          預約日期
                        </span>
                        <span className="font-bold text-slate-900">
                          {b.date}
                        </span>
                      </div>

                      {/* Time */}
                      <div className="flex items-center gap-1.5 whitespace-nowrap">
                        <Clock className="w-4 h-4 text-slate-500" />
                        <span className="text-slate-900 font-bold">
                          預約時間
                        </span>
                        <span className="font-bold text-slate-800">
                          {b.time}
                        </span>
                      </div>

                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
                        🕐
                        <span className="text-slate-900 font-bold">
                          訂單成立時間
                        </span>
                        <span className="font-bold text-slate-800">
                          {formatCreatedAtTaipei(b.createdAt)}
                        </span>
                      </div>
                    </div>

                    {/* Right side: 長照/自費 + expand */}
                    <div className="flex items-center justify-end gap-3 shrink-0 self-end sm:self-start">
                      {b.isSubsidized ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-sm whitespace-nowrap">
                          <Shield className="w-3.5 h-3.5 text-emerald-500" />
                          長照
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-600 border border-slate-200 shadow-sm whitespace-nowrap">
                          自費
                        </span>
                      )}
                      <ChevronDown
                        className={`w-5 h-5 text-slate-400 transition-transform ${expandedOrders[b.id] ? "rotate-180" : ""}`}
                      />
                    </div>
                  </div>

                  {/* ─ 展開的詳細資訊 ─ */}
                  {expandedOrders[b.id] && (
                    <div className="flex flex-col lg:flex-row lg:items-stretch gap-8 p-6 pl-8 border-t border-slate-100 bg-slate-50/30">
                      {/* ─ 左側：訂單資訊 ─ */}
                      <div className="flex-1">
                        {/* Info Grid - 欄位名稱更清楚 */}
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 gap-4 mb-4">
                          <div className="space-y-1">
                            <div className="text-xs text-slate-500 font-bold uppercase tracking-wider flex items-center gap-1">
                              <User className="w-3.5 h-3.5" /> 乘客姓名
                            </div>
                            <div className="text-base font-bold text-slate-900">
                              {b.passengerName}
                            </div>
                          </div>

                          <div className="space-y-1">
                            <div className="text-xs text-slate-500 font-bold uppercase tracking-wider flex items-center gap-1">
                              📞 聯絡電話
                            </div>
                            <div className="text-base font-bold text-slate-900">
                              {b.phone}
                            </div>
                          </div>

                          <div className="space-y-1">
                            <div className="text-xs text-slate-500 font-bold uppercase tracking-wider flex items-center gap-1">
                              <Stethoscope className="w-3.5 h-3.5" /> 乘車用途
                            </div>
                            <div className="text-base font-bold text-slate-900">
                              {b.serviceType}
                            </div>
                          </div>

                          <div className="space-y-1">
                            <div className="text-xs text-slate-500 font-bold uppercase tracking-wider flex items-center gap-1">
                              🕐 訂單成立時間
                            </div>
                            <div className="text-base font-bold text-slate-900">
                              {formatCreatedAtTaipei(b.createdAt)}
                            </div>
                          </div>

                          <div className="space-y-1">
                            <div className="text-xs text-slate-500 font-bold uppercase tracking-wider flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5" /> 預約日期
                            </div>
                            <div className="text-base font-bold text-slate-900">
                              {b.date}
                            </div>
                          </div>

                          <div className="space-y-1">
                            <div className="text-xs text-slate-500 font-bold uppercase tracking-wider flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5" /> 預約時間
                            </div>
                            <div className="text-base font-bold text-slate-900">
                              {b.time}
                            </div>
                          </div>

                          <div className="space-y-1">
                            <div className="text-xs text-slate-500 font-bold uppercase tracking-wider flex items-center gap-1">
                              <Users className="w-3.5 h-3.5" /> 陪同者 / 聯絡電話
                            </div>
                            <div className="text-base font-bold text-slate-900">
                              {(b.companionName ||
                                (b.companionId
                                  ? `陪同者 #${b.companionId}`
                                  : "無")) +
                                " / " +
                                (b.companionPhone || "無")}
                            </div>
                          </div>

                          <div className="space-y-1">
                            <div className="text-xs text-slate-500 font-bold uppercase tracking-wider flex items-center gap-1">
                              <AlertTriangle className="w-3.5 h-3.5" /> {"\u5176\u4ed6\u5099\u8a3b"}
                            </div>
                            <div className="text-base font-bold text-slate-900">
                              {b.note || "\u7121"}
                            </div>
                          </div>

                          <div className="space-y-1">
                            <div className="text-xs text-slate-500 font-bold uppercase tracking-wider flex items-center gap-1">
                              <Car className="w-3.5 h-3.5" /> {"\u722c\u68af\u6a5f\u670d\u52d9"}
                            </div>
                            <div className="text-base font-bold text-slate-900">
                              {b.needStair === null || b.needStair === undefined
                                ? "\u672a\u586b\u5beb"
                                : b.needStair
                                  ? "\u9700\u8981"
                                  : "\u4e0d\u9700\u8981"}
                            </div>
                          </div>
                        </div>

                        {/* Route Section - 強調地點顯示 */}
                        <div className="relative pl-2 pb-2 mb-2">
                          {/* Timeline Line */}
                          <div className="absolute left-[15px] top-6 bottom-12 w-0.5 bg-slate-300" />

                          {/* Pickup */}
                          <div className="relative flex items-start gap-4 mb-4">
                            <div className="relative z-10 w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center border-2 border-blue-500 mt-1 flex-shrink-0">
                              <span className="text-blue-700 font-bold text-xs">
                                上
                              </span>
                            </div>
                            <div className="flex-1 bg-slate-50 rounded-xl p-4 border border-slate-200 hover:border-blue-300 transition-colors">
                              <p className="text-sm font-bold text-blue-600 mb-1 flex items-center gap-1">
                                上車地點
                              </p>
                              <p className="text-lg font-bold text-slate-900 leading-snug">
                                {b.pickup}
                              </p>
                              {b.pickupDescription && (
                                <div className="text-slate-500 mt-1 text-sm font-medium bg-white inline-block px-2 py-0.5 rounded border border-slate-100 shadow-sm">
                                  📍 {b.pickupDescription}
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Dropoff */}
                          <div className="relative flex items-start gap-4">
                            <div className="relative z-10 w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center border-2 border-orange-500 mt-1 flex-shrink-0">
                              <span className="text-orange-700 font-bold text-xs">
                                下
                              </span>
                            </div>
                            <div className="flex-1 bg-slate-50 rounded-xl p-4 border border-slate-200 hover:border-orange-300 transition-colors">
                              <p className="text-sm font-bold text-orange-600 mb-1 flex items-center gap-1">
                                下車地點
                              </p>
                              <p className="text-lg font-bold text-slate-900 leading-snug">
                                {b.dropoff}
                              </p>
                              {b.dropoffDescription && (
                                <div className="text-slate-500 mt-1 text-sm font-medium bg-white inline-block px-2 py-0.5 rounded border border-slate-100 shadow-sm">
                                  📍 {b.dropoffDescription}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* ─ 右側：操作面板 ─ */}
                      {(b.isPendingAccept || b.nextAction) && (
                        <div className="lg:w-72 shrink-0 flex flex-col justify-center">
                          <div className="bg-slate-50/80 p-5 rounded-2xl border border-slate-100/80 shadow-inner h-full flex flex-col justify-center space-y-4">
                            {b.isPendingAccept && (
                              <>
                                <button
                                  onClick={() => handleAccept(b.originalId)}
                                  disabled={actionLoading === b.originalId}
                                  className="group relative w-full overflow-hidden rounded-xl font-bold text-white shadow-lg transition-all duration-300 bg-gradient-to-r from-emerald-500 to-teal-500 hover:shadow-emerald-500/30 hover:-translate-y-0.5 disabled:opacity-50 disabled:shadow-none disabled:hover:translate-y-0"
                                >
                                  <div className="absolute inset-0 w-full h-full bg-white/20 translate-y-full transition-transform duration-300 ease-out group-hover:translate-y-0"></div>
                                  <div className="relative py-3.5 px-4 flex items-center justify-center gap-2">
                                    {actionLoading === b.originalId ? (
                                      <>
                                        <svg
                                          className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
                                          xmlns="http://www.w3.org/2000/svg"
                                          fill="none"
                                          viewBox="0 0 24 24"
                                        >
                                          <circle
                                            className="opacity-25"
                                            cx="12"
                                            cy="12"
                                            r="10"
                                            stroke="currentColor"
                                            strokeWidth="4"
                                          ></circle>
                                          <path
                                            className="opacity-75"
                                            fill="currentColor"
                                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                                          ></path>
                                        </svg>
                                        處理中...
                                      </>
                                    ) : (
                                      <>
                                        <CheckCircle className="w-5 h-5 group-hover:animate-bounce" />
                                        我要接單
                                      </>
                                    )}
                                  </div>
                                </button>

                                <div className="relative flex items-center py-1">
                                  <div className="flex-grow border-t border-slate-200"></div>
                                  <span className="flex-shrink-0 mx-3 text-xs font-bold text-slate-400 uppercase tracking-widest">
                                    OR
                                  </span>
                                  <div className="flex-grow border-t border-slate-200"></div>
                                </div>

                                <button
                                  onClick={() =>
                                    handleRejectClick(b.originalId)
                                  }
                                  disabled={actionLoading === b.originalId}
                                  className="w-full py-2.5 rounded-xl text-sm font-bold transition-all border border-rose-200 text-rose-600 bg-white shadow-sm hover:bg-rose-50 hover:border-rose-300 flex items-center justify-center gap-2 disabled:opacity-50 group"
                                >
                                  <XCircle className="w-4 h-4 transition-transform group-hover:-rotate-90 duration-300" />
                                  轉讓訂單
                                </button>
                              </>
                            )}

                            {!b.isPendingAccept && b.nextAction && (
                              <button
                                onClick={() =>
                                  handleUpdateStatus(b.originalId, b.nextStatus)
                                }
                                className={`group relative w-full overflow-hidden rounded-xl font-bold text-white shadow-lg transition-all duration-300 hover:-translate-y-0.5 ${
                                  b.nextStatus === "completed"
                                    ? "bg-gradient-to-r from-emerald-600 to-teal-600 hover:shadow-emerald-500/30"
                                    : "bg-gradient-to-r from-blue-600 to-indigo-600 hover:shadow-blue-500/30"
                                }`}
                              >
                                <div className="absolute inset-0 w-full h-full bg-white/20 translate-y-full transition-transform duration-300 ease-out group-hover:translate-y-0"></div>
                                <div className="relative py-3.5 px-4 flex items-center justify-center gap-2">
                                  <Navigation className="w-5 h-5" />
                                  <span>{b.nextAction}</span>
                                  <ChevronRight className="w-5 h-5 opacity-80" />
                                </div>
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* 分頁控制 */}
        {totalPages > 1 && (
          <div className="flex justify-center items-center gap-2 mt-8">
            <button
              onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 font-medium hover:bg-slate-50 disabled:opacity-50 disabled:hover:bg-white transition-colors"
            >
              上一頁
            </button>
            <div className="text-sm font-medium text-slate-600 px-4">
              第 {currentPage} 頁，共 {totalPages} 頁
            </div>
            <button
              onClick={() =>
                setCurrentPage((prev) => Math.min(prev + 1, totalPages))
              }
              disabled={currentPage === totalPages}
              className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 font-medium hover:bg-slate-50 disabled:opacity-50 disabled:hover:bg-white transition-colors"
            >
              下一頁
            </button>
          </div>
        )}
      </div>

      {/* 轉讓原因 Modal */}
      {rejectModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
            onClick={() => setRejectModalOpen(false)}
          />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md">
            <div className="px-6 py-4 flex items-center justify-between rounded-t-2xl bg-red-600">
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <XCircle size={22} />
                填寫轉讓原因
              </h2>
              <button
                onClick={() => setRejectModalOpen(false)}
                className="text-white/80 hover:text-white transition-colors"
              >
                <XCircle size={24} />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  請選擇或填寫轉讓原因 *
                </label>

                {/* 常用原因快速按鈕 */}
                <div className="flex flex-wrap gap-2 mb-3">
                  {[
                    "行程已滿",
                    "時間衝突",
                    "車輛故障",
                    "身體不適",
                    "距離過遠",
                    "其他",
                  ].map((reason) => (
                    <button
                      key={reason}
                      type="button"
                      onClick={() => {
                        setRejectionReason(reason);
                        if (reason !== "其他") setOtherReason("");
                      }}
                      className={`px-3 py-1.5 text-sm rounded-lg border transition-colors ${
                        rejectionReason === reason
                          ? "bg-red-50 text-red-700 border-red-300 font-bold"
                          : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
                      }`}
                    >
                      {reason}
                    </button>
                  ))}
                </div>

                {rejectionReason === "其他" && (
                  <textarea
                    required
                    value={otherReason}
                    onChange={(e) => setOtherReason(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none resize-none text-sm animate-in fade-in slide-in-from-top-2"
                    rows="3"
                    placeholder="請在此輸入其他轉讓原因..."
                  />
                )}
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setRejectModalOpen(false)}
                  className="flex-1 py-3 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200 transition-colors"
                >
                  取消
                </button>
                <button
                  onClick={handleSubmitReject}
                  disabled={
                    (rejectionReason === "其他"
                      ? !otherReason.trim()
                      : !rejectionReason.trim()) ||
                    actionLoading === rejectTargetId
                  }
                  className="flex-1 flex items-center justify-center gap-2 py-3 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 transition-colors disabled:opacity-50"
                >
                  {actionLoading === rejectTargetId ? "處理中..." : "確認轉讓"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
