import React, { useMemo, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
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
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";

// 1. 定義狀態對應的顯示文字與顏色
// 狀態流程: pending_accept -> confirmed -> heading -> arrived -> onboard -> completed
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
    nextStatus: "heading",
  },
  confirmed: {
    text: "預約成功",
    color: "bg-blue-100 text-blue-700",
    nextAction: "前往載客中",
    nextStatus: "heading",
  },
  heading: {
    text: "前往載客中",
    color: "bg-indigo-100 text-indigo-700",
    nextAction: "已抵達",
    nextStatus: "arrived",
  },
  arrived: {
    text: "已抵達",
    color: "bg-amber-100 text-amber-700",
    nextAction: "去程進行中",
    nextStatus: "onboard",
  },
  onboard: {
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

export default function Order() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionLoading, setActionLoading] = useState(null); // 追蹤哪個訂單正在操作

  // 🔥 使用 AuthContext 取得登入用戶資訊
  const { user, isLoggedIn } = useAuth();

  // 🔥 使用 driver_profile_id（Drivers 表的 PK）而非 user.id
  const currentDriverId =
    isLoggedIn && user?.driver_profile_id ? user.driver_profile_id : 4;
  const currentDriverName = isLoggedIn && user?.name ? user.name : "司機";

  // 用途對照表
  const purposeMap = {
    medical: "就醫",
    non_medical: "非就醫",
  };

  // 抓取訂單資料
  const fetchOrders = async () => {
    try {
      setLoading(true);

      const ordersRes = await axios.get(
        `http://127.0.0.1:8000/api/driver-orders/?driver_id=${currentDriverId}`,
      );

      const formattedData = ordersRes.data.map((item) => {
        // 後端回傳的時間已經是台北時區的本地時間（無時區標記）
        let dateStr = "";
        let timeStr = "";

        if (item.start) {
          const [datePart, timePart] = item.start.split("T");
          dateStr = datePart;
          timeStr = timePart ? timePart.slice(0, 5) : "";
        }

        const passengerName = item.passenger_name || "未知乘客";

        // 判斷是否為待接單（已排程但尚未確認接單）
        const isPendingAccept =
          item.status === "scheduled" && !item.assigned_driver_at;
        const statusKey = isPendingAccept
          ? "pending_accept"
          : STATUS_CONFIG[item.status]
            ? item.status
            : "confirmed";

        return {
          id: `ORD-${item.id}`,
          originalId: item.id,
          date: dateStr,
          time: timeStr,
          passengerName: passengerName,
          phone: item.passenger_phone || "無電話資料",
          pickup: item.pickup,
          dropoff: item.dropoff,
          serviceType: purposeMap[item.ride_purpose] || "一般",
          ridePurpose: item.ride_purpose,
          specialDemand: item.special_demand,
          isSubsidized: item.is_subsidized,
          isPendingAccept: isPendingAccept,

          status: statusKey,
          statusText: STATUS_CONFIG[statusKey].text,
          statusColor: STATUS_CONFIG[statusKey].color,
          nextAction: STATUS_CONFIG[statusKey].nextAction,
          nextStatus: STATUS_CONFIG[statusKey].nextStatus,
        };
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
    fetchOrders();
  }, []);

  // 處理狀態更新按鈕
  const handleUpdateStatus = async (bookingId, newStatus) => {
    const actionText = STATUS_CONFIG[newStatus]?.text || "新狀態";
    let confirmMessage = `確定更新狀態為「${actionText}」嗎？`;
    if (newStatus === "completed") {
      confirmMessage = "確定已抵達目的地並完成訂單嗎？";
    } else if (newStatus === "arrived") {
      confirmMessage = "確定已抵達上車點嗎？";
    } else if (newStatus === "onboard") {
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

  // §3.3 處理拒單
  const handleReject = async (bookingId) => {
    if (!window.confirm("確定要拒絕此訂單嗎？將通知組長重新分配。")) return;

    setActionLoading(bookingId);
    try {
      await axios.post(`http://127.0.0.1:8000/api/rides/${bookingId}/reject/`, {
        driver_id: currentDriverId,
      });
      alert("✅ 已拒絕接單，已通知組長");
      fetchOrders();
    } catch (err) {
      console.error("Reject failed", err);
      alert("❌ 操作失敗，請稍後再試");
    } finally {
      setActionLoading(null);
    }
  };

  // 篩選邏輯
  const filteredBookings = useMemo(() => {
    let result = bookings;
    if (filterStatus !== "all") {
      if (filterStatus === "active") {
        result = result.filter((b) =>
          [
            "confirmed",
            "scheduled",
            "heading",
            "arrived",
            "onboard",
            "ongoing",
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
          "confirmed",
          "scheduled",
          "heading",
          "arrived",
          "onboard",
          "ongoing",
        ].includes(b.status),
      ).length,
      pendingAccept: bookings.filter((b) => b.status === "pending_accept")
        .length,
    };
  }, [bookings]);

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
            onChange={(e) => setSearchQuery(e.target.value)}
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
                onClick={() => setFilterStatus(btn.id)}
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
          {filteredBookings.map((b) => {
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
                {/* 左側狀態條 */}
                <div
                  className={`absolute left-0 top-0 bottom-0 w-2 ${accentColorClass}`}
                />

                <div className="p-6 pl-8">
                  {/* Header: ID & Status */}
                  <div className="flex flex-wrap justify-between items-center gap-4 mb-6 pb-4 border-b border-slate-100">
                    <div className="flex items-center gap-3">
                      <span className="text-slate-500 font-bold text-sm">
                        訂單編號
                      </span>
                      <span className="bg-slate-800 text-white px-3 py-1 rounded-lg text-lg font-mono font-bold tracking-tight">
                        {b.id.replace("ORD-", "#")}
                      </span>
                    </div>
                    <span
                      className={`px-4 py-1.5 rounded-full text-sm font-bold border flex items-center gap-2 shadow-sm ${b.statusColor
                        .replace("bg-", "border-")
                        .replace("100", "200")} ${b.statusColor}`}
                    >
                      <div
                        className={`w-2 h-2 rounded-full bg-current opacity-60`}
                      />
                      {b.statusText}
                    </span>
                  </div>

                  {/* Info Grid - 欄位名稱更清楚 */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mb-4">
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
                  </div>

                  {/* 標籤列：補助/自費 + 特殊需求 */}
                  <div className="flex flex-wrap items-center gap-3 mb-5">
                    {b.isSubsidized && (
                      <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-sm font-black bg-emerald-50 text-emerald-700 border-2 border-emerald-400 shadow-sm transform hover:-translate-y-0.5 transition-transform">
                        <Shield className="w-4 h-4 text-emerald-500" />
                        長照補助
                      </span>
                    )}
                    {!b.isSubsidized && (
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-bold bg-slate-50 text-slate-500 border border-slate-300">
                        自費
                      </span>
                    )}
                    {b.specialDemand && (
                      <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-sm font-black bg-orange-50 text-orange-700 border-2 border-orange-400 shadow-sm transform hover:-translate-y-0.5 transition-transform">
                        <AlertTriangle className="w-4 h-4 text-orange-500" />
                        ⚠️ 特殊需求：{b.specialDemand}
                      </span>
                    )}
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
                      </div>
                    </div>
                  </div>

                  {/* Footer / Actions */}
                  {/* §3.3 接單/不接按鈕（待接單訂單） */}
                  {b.isPendingAccept && (
                    <div className="mt-6 pt-5 border-t border-slate-100 flex justify-end gap-3">
                      <button
                        onClick={() => handleReject(b.originalId)}
                        disabled={actionLoading === b.originalId}
                        className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-red-700 font-bold border-2 border-red-300 bg-red-50 hover:bg-red-100 shadow-sm hover:shadow-md transition-all active:scale-95 disabled:opacity-50"
                      >
                        <XCircle className="w-4 h-4" />
                        <span>不接</span>
                      </button>
                      <button
                        onClick={() => handleAccept(b.originalId)}
                        disabled={actionLoading === b.originalId}
                        className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-white font-bold bg-emerald-600 hover:bg-emerald-700 shadow-sm hover:shadow-md transition-all active:scale-95 disabled:opacity-50"
                      >
                        <CheckCircle className="w-4 h-4" />
                        <span>接單</span>
                      </button>
                    </div>
                  )}

                  {/* 狀態流程按鈕（已接單訂單） */}
                  {!b.isPendingAccept && b.nextAction && (
                    <div className="mt-6 pt-5 border-t border-slate-100 flex justify-end">
                      <button
                        onClick={() =>
                          handleUpdateStatus(b.originalId, b.nextStatus)
                        }
                        className={`inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-white font-bold shadow-sm hover:shadow-md transition-all active:scale-95 ${
                          b.nextStatus === "completed"
                            ? "bg-emerald-600 hover:bg-emerald-700"
                            : "bg-blue-600 hover:bg-blue-700"
                        }`}
                      >
                        <Navigation className="w-4 h-4" />
                        <span>{b.nextAction}</span>
                        <ChevronRight className="w-4 h-4 opacity-80" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
