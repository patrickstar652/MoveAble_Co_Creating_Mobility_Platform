import React, { useMemo, useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import axios from "axios";
import {
  Calendar,
  Clock,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  ListChecks,
  MapPin,
  Phone,
  ArrowRight,
  Search,
  X,
  User,
  Users,
  Shield,
  Stethoscope,
  TriangleAlert,
  ChevronDown,
  ShieldCheck,
  Car,
} from "lucide-react";
import AddSchedule from "./AddSchedule";
import AddPassengerForm from "./AddPassengerForm";
import EditSchedule from "./EditSchedule";
import DriverRouteMap from "../../component/DriverRouteMap";
import { useResponsiveView } from "../../hooks/useResponsiveView";
import { useAuth } from "../../context/AuthContext";
import { useRidesRealtime } from "../../hooks/useRidesRealtime";
import { getWeekDates } from "../../utils/scheduleHelpers";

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
          <p className="text-sm text-slate-500">服務趟數追蹤</p>
        </div>
      </div>

      <div className="grid gap-4">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-slate-700">本日趟數</span>
            <span className="text-sm font-bold text-blue-600">0 / 13</span>
          </div>
          <div className="h-3 w-full bg-slate-200 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500 bg-blue-500"
              style={{ width: `0%` }}
            />
          </div>
          <div className="mt-1 text-xs text-slate-500 text-right">0%</div>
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
          className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${serviceConfig.color}`}
        >
          {serviceConfig.name}
        </span>
      </div>

      <div className="space-y-3">
        <div className="rounded-xl bg-white/80 p-3 ring-1 ring-slate-200/80">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            上車地點
          </div>
          <div className="mt-1 text-sm leading-6 text-slate-800">
            {booking.pickup || "未設定"}
          </div>
        </div>

        <div className="rounded-xl bg-white/80 p-3 ring-1 ring-slate-200/80">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            下車地點
          </div>
          <div className="mt-1 text-sm leading-6 text-slate-800">
            {booking.dropoff || "未設定"}
          </div>
        </div>

        <div className="grid gap-3 grid-cols-2">
          <div className="rounded-xl bg-white/80 p-3 ring-1 ring-slate-200/80">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              聯絡電話
            </div>
            <div className="mt-1 text-sm font-medium text-slate-800 truncate">
              {booking.phone || "無"}
            </div>
          </div>

          <div className="rounded-xl bg-white/80 p-3 ring-1 ring-slate-200/80">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              用途
            </div>
            <div className="mt-1 text-sm font-medium text-slate-800">
              {purposeConfig.name}
            </div>
          </div>
        </div>

        {booking.note && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-slate-800">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              其他備註
            </div>
            <div className="mt-1 whitespace-pre-wrap text-sm leading-6">
              {booking.note}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function RideCard({ booking, isHistory, onHide, onDetail, variant = "default" }) {
  const purposeConfig = getRidePurposeConfig(booking.ride_purpose);
  const now = new Date();
  const isExpired = booking.fullDateTime && booking.fullDateTime < now;
  const isCancelled =
    booking.status === "已取消" || booking.status === "cancelled";
  const canRemove = isExpired || isCancelled;
  const isUpcomingHighlight = variant === "upcoming";

  if (isUpcomingHighlight) {
    const isPendingAction =
      booking.status === "已接受" ||
      booking.status === "pending" ||
      booking.status === "scheduled";
    return (
      <div
        onClick={() => onDetail?.(booking)}
        className={`cursor-pointer rounded-2xl border-2 p-4 shadow-sm transition-colors hover:shadow-md ${isPendingAction ? "border-red-500 bg-red-50/10" : "border-slate-200 bg-white"}`}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-slate-900">
              <Clock className="h-4 w-4 text-blue-500" />
              <span className="text-xl font-bold">{booking.time}</span>
              <span className="text-sm font-bold text-black">{booking.date}</span>
            </div>
            <div className="mt-3 text-lg font-semibold text-slate-900">
              {booking.passenger}
            </div>
            <div className="mt-1 flex items-center gap-2 text-sm font-bold text-black">
              <Phone className="h-4 w-4 text-slate-500" />
              <span>{booking.phone || "未提供電話"}</span>
            </div>
          </div>
          <div
            className={`rounded-full px-2.5 py-1 text-xs font-medium ${purposeConfig.color}`}
          >
            {purposeConfig.name}
          </div>
        </div>

        <div className="mt-4 grid gap-2">
          <div className="flex items-start gap-2 rounded-xl bg-slate-100 px-3 py-2.5">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
            <div className="min-w-0">
              <div className="text-xs font-bold text-black">上車地點</div>
              <div className="truncate text-sm font-bold text-black" title={booking.pickup}>
                {booking.pickup || "未設定"}
              </div>
            </div>
          </div>
          <div className="flex items-start gap-2 rounded-xl bg-slate-100 px-3 py-2.5">
            <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
            <div className="min-w-0">
              <div className="text-xs font-bold text-black">下車地點</div>
              <div className="truncate text-sm font-bold text-black" title={booking.dropoff}>
                {booking.dropoff || "未設定"}
              </div>
            </div>
          </div>
        </div>

        {canRemove && (
          <div className="mt-4 border-t border-slate-100 pt-3">
            <button
              onClick={(e) => {
                e.stopPropagation();
                onHide(booking.originalId);
              }}
              className="w-full rounded-xl border border-slate-200 bg-white py-2 text-sm font-medium text-slate-700 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600"
            >
              移除
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      onClick={() => onDetail?.(booking)}
      className={`relative cursor-pointer overflow-hidden rounded-2xl border p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg ${isHistory
          ? "bg-slate-50 border-slate-200"
          : "bg-white border-slate-200 hover:border-blue-200"
        }`}
    >
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-blue-500" />
          <span className="text-3xl font-bold leading-none text-slate-900">
            {booking.time}
          </span>
          <span className="text-sm font-medium text-slate-500">{booking.date}</span>
        </div>
        <div className="flex items-center gap-2">
          {booking.is_subsidized && (
            <span className="px-2 py-0.5 rounded-md text-xs font-medium bg-green-100 text-green-700 border border-green-300">
              補助
            </span>
          )}
          <span
            className={`px-2 py-0.5 rounded-md text-xs font-medium ${purposeConfig.color}`}
          >
            {purposeConfig.name}
          </span>
          {isHistory && (
            <span
              className={`px-2 py-0.5 rounded-md text-xs font-medium ${booking.status === "已完成"
                  ? "bg-emerald-100 text-emerald-700"
                  : booking.status === "已取消"
                    ? "bg-red-100 text-red-700"
                    : "bg-slate-200 text-slate-600"
                }`}
            >
              {booking.status}
            </span>
          )}
        </div>
      </div>

      <div className="mb-3 rounded-xl bg-slate-50 px-3 py-2.5">
        <div className="font-semibold text-slate-900 mb-0.5">
          {booking.passenger}
        </div>
        {booking.phone && (
          <div className="text-sm text-slate-500">{booking.phone}</div>
        )}
      </div>

      <div className="space-y-2 text-sm">
        <div className="flex items-start gap-2 rounded-lg border border-slate-100 bg-slate-50/70 px-2.5 py-2">
          <div className="w-2 h-2 rounded-full bg-emerald-500 mt-1.5 flex-shrink-0" />
          <div className="text-slate-600 line-clamp-1" title={booking.pickup}>
            {booking.pickup || "未設定"}
          </div>
        </div>
        <div className="flex items-start gap-2 rounded-lg border border-slate-100 bg-slate-50/70 px-2.5 py-2">
          <div className="w-2 h-2 rounded-full bg-red-500 mt-1.5 flex-shrink-0" />
          <div className="text-slate-600 line-clamp-1" title={booking.dropoff}>
            {booking.dropoff || "未設定"}
          </div>
        </div>
      </div>

      {booking.need_stair !== null && booking.need_stair !== undefined && (
        <div className="mt-3 pt-3 border-t border-slate-100">
          <div className="text-xs text-amber-700 bg-amber-50 rounded-md p-2.5 line-clamp-2">
            爬梯機服務：{booking.need_stair ? "需要" : "不需要"}
          </div>
        </div>
      )}

      {booking.note && (
        <div className="mt-2">
          <div className="text-xs text-slate-500 bg-slate-50 rounded-md p-2.5 line-clamp-2">
            {booking.note}
          </div>
        </div>
      )}

      {!isHistory && (
        <div className="pt-3 mt-3 border-t border-slate-200">
          {canRemove && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onHide(booking.originalId);
              }}
              className="w-full text-center rounded-lg border border-slate-300 bg-white py-2 text-sm font-medium text-slate-500 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600"
            >
              移除
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// 共用行程資料轉換（使用本機時區，修復月曆日期錯位問題）
const parseRideItem = (item) => {
  // 後端回傳 "YYYY-MM-DD HH:MM:SS"（空格分隔），需換成 T 才符合 ISO 8601
  // 否則部分瀏覽器會回傳 Invalid Date
  const normalized = item.start ? String(item.start).replace(" ", "T") : "";
  let dateObj = normalized ? new Date(normalized) : new Date();
  if (isNaN(dateObj.getTime())) {
    dateObj = new Date();
  }
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getDate()).padStart(2, "0");
  const hh = String(dateObj.getHours()).padStart(2, "0");
  const mm = String(dateObj.getMinutes()).padStart(2, "0");
  const dateStr = `${y}-${m}-${d}`;
  const timeStr = `${hh}:${mm}`;
  const passengerName =
    item.passenger_name ||
    (item.title ? item.title.split(" - ")[0] : "未知乘客");
  return {
    id: `ORD-${item.id}`,
    originalId: item.id,
    date: dateStr,
    time: timeStr,
    rideType: item.ride_type || "go", // 新增去回程類型
    fullDateTime: dateObj,
    passenger: passengerName,
    phone: item.passenger_phone || null,
    pickup: item.pickup,
    dropoff: item.dropoff,
    serviceType: "standard",
    note: item.note || "",
    need_stair: item.need_stair,
    ride_purpose: item.ride_purpose,
    is_subsidized: item.is_subsidized,
    status:
      item.status === "completed"
        ? "已完成"
        : item.status === "cancelled"
          ? "已取消"
          : "已接受",
    // -- Rich Data Fields --
    created_at: item.created_at,
    pickup_description: item.pickup_description,
    dropoff_description: item.dropoff_description,
    companion_name: item.companion_name,
    companion_phone: item.companion_phone,
    go_trip_driver_id: item.go_trip_driver_id,
    go_trip_driver_name: item.go_trip_driver_name,
    verificationCode: item.verification_code,
    driverPlate: item.driver_plate,
  };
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

                {/* Ride Authentication Details */}
                <div className="space-y-1.5 bg-red-50 p-4 rounded-2xl border border-red-100">
                  <div className="text-[11px] font-black text-red-400 uppercase tracking-widest flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5" /> 行程認證碼
                  </div>
                  <div className="text-2xl font-black text-red-600 tracking-[0.2em] animate-pulse">
                    {booking.verificationCode || "生成中..."}
                  </div>
                </div>

                <div className="space-y-1.5 bg-slate-100 p-4 rounded-2xl border border-slate-200">
                  <div className="text-[11px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                    <Car className="w-3.5 h-3.5" /> 執行車牌
                  </div>
                  <div className="text-xl font-black text-slate-900">
                    {booking.driverPlate || "未設定"}
                  </div>
                </div>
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

export default function Schedule() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [searchParams] = useSearchParams();
  const rideIdFromUrl = searchParams.get("ride_id");
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [pickerMonth, setPickerMonth] = useState(
    new Date(new Date().getFullYear(), new Date().getMonth(), 1)
  );

  const [kpi, setKpi] = useState(null);
  const [upcomingRides, setUpcomingRides] = useState([]);
  const [tabLoading, setTabLoading] = useState(false);

  const [showAddSchedule, setShowAddSchedule] = useState(false);
  const [showAddPassengerForm, setShowAddPassengerForm] = useState(false);
  const [editingBooking, setEditingBooking] = useState(null);
  const [selectedBookingForDetail, setSelectedBookingForDetail] = useState(null);
  const [showRouteMap, setShowRouteMap] = useState(false);
  const { isMobile, daysToShow } = useResponsiveView();

  const { user, isLoggedIn } = useAuth();
  const currentDriverId = isLoggedIn
    ? user?.driver_id || user?.driver_profile_id || 1
    : 1;
  const currentDriverName = isLoggedIn && user?.name ? user.name : "司機";

  // [NEW] 當 URL 中的 ride_id 改變時，自動尋找並開啟行程面板
  useEffect(() => {
    if (rideIdFromUrl && (bookings.length > 0 || upcomingRides.length > 0)) {
      const rid = `ORD-${rideIdFromUrl}`;
      const found = [...bookings, ...upcomingRides].find(b => b.id === rid || b.originalId === Number(rideIdFromUrl));
      if (found) {
        setSelectedBookingForDetail(found);
        
        // 如果行程在特定日期，也選中該日期
        if (found.date) {
          const [y, m, d] = found.date.split("-").map(Number);
          // 如果月份不同，切換到該月份
          if (m - 1 !== currentDate.getMonth() || y !== currentDate.getFullYear()) {
            setCurrentDate(new Date(y, m - 1, 1));
          }
          setSelectedDate(d);
        }
      }
    }
  }, [rideIdFromUrl, bookings, upcomingRides]);



  const fetchDriverOrders = async () => {
    try {
      setLoading(true);

      const ordersResponse = await axios.get(
        `http://127.0.0.1:8000/api/driver-orders/?driver_id=${currentDriverId}`,
      );

      const responseData = ordersResponse.data;
      const eventsData = Array.isArray(responseData)
        ? responseData
        : responseData.events || [];
      const kpiData = responseData.kpi || null;

      setKpi(kpiData);

      const formattedData = eventsData.map(parseRideItem);

      setBookings(formattedData);
    } catch (error) {
      console.error("無法取得行程:", error);
      alert("載入失敗，請確認後端伺服器是否已啟動");
    } finally {
      setLoading(false);
    }
  };

  const fetchTabData = async (tab) => {
    try {
      setTabLoading(true);
      const response = await axios.get(
        `http://127.0.0.1:8000/api/driver-orders/?driver_id=${currentDriverId}&tab=${tab}`,
      );

      const responseData = response.data;
      const eventsData = Array.isArray(responseData)
        ? responseData
        : responseData.events || [];

      if (responseData.kpi) {
        setKpi(responseData.kpi);
      }

      const formattedData = eventsData.map(parseRideItem);

      setUpcomingRides(formattedData);
    } catch (error) {
      console.error(`載入 ${tab} 行程失敗:`, error);
    } finally {
      setTabLoading(false);
    }
  };

  useEffect(() => {
    fetchDriverOrders();
    fetchTabData("upcoming");
  }, []);

  const handleHideBooking = async (originalId) => {
    if (
      !window.confirm(
        "確定要將此行程從列表中移除嗎？\n(注意：資料不會被刪除，僅從您的行事曆隱藏)",
      )
    ) {
      return;
    }

    try {
      await axios.patch(
        `http://127.0.0.1:8000/api/reservations/${originalId}/`,
        { is_driver_hidden: true },
      );
      setBookings((prev) => prev.filter((b) => b.originalId !== originalId));
      setUpcomingRides((prev) =>
        prev.filter((b) => b.originalId !== originalId),
      );
    } catch (err) {
      console.error("移除失敗", err);
      alert("移除失敗，請稍後再試");
    }
  };

  const handleRefreshAll = () => {
    fetchDriverOrders();
    fetchTabData("upcoming");
  };

  // Auto-refresh when rides table changes in Supabase Realtime
  useRidesRealtime(handleRefreshAll);

  const daysInMonth = new Date(
    currentDate.getFullYear(),
    currentDate.getMonth() + 1,
    0,
  ).getDate();

  const firstDayOfMonth = new Date(
    currentDate.getFullYear(),
    currentDate.getMonth(),
    1,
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
    const dateStr = `${currentDate.getFullYear()}-${String(
      currentDate.getMonth() + 1,
    ).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    return bookings.filter((b) => b.date === dateStr);
  };

  const filteredSearchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase();
    return bookings
      .filter(
        (b) =>
          b.passenger?.toLowerCase().includes(q) ||
          b.pickup?.toLowerCase().includes(q) ||
          b.dropoff?.toLowerCase().includes(q) ||
          b.originalId?.toString().includes(q)
      )
      .sort((a, b) => b.fullDateTime - a.fullDateTime);
  }, [bookings, searchQuery]);

  const goToPrevMonth = () =>
    setCurrentDate(
      new Date(currentDate.getFullYear(), currentDate.getMonth() - 1),
    );

  const goToNextMonth = () =>
    setCurrentDate(
      new Date(currentDate.getFullYear(), currentDate.getMonth() + 1),
    );

  const selectedDateBookings = selectedDate
    ? getBookingsForDate(selectedDate)
    : [];

  const todayBookings = useMemo(() => {
    const today = new Date();
    const dateStr = `${today.getFullYear()}-${String(
      today.getMonth() + 1,
    ).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    return bookings
      .filter((b) => b.date === dateStr)
      .sort((a, b) => a.time.localeCompare(b.time));
  }, [bookings]);  // 即將到來：只顯示明日或後天的行程
  const nearestUpcomingRides = useMemo(() => {
    if (upcomingRides.length === 0) return [];
    
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const dayAfter = new Date(now);
    dayAfter.setDate(dayAfter.getDate() + 2);
    
    const fmt = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const tStr = fmt(tomorrow);
    const datStr = fmt(dayAfter);
    
    const tRides = upcomingRides.filter(r => r.date === tStr);
    const datRides = upcomingRides.filter(r => r.date === datStr);
    return [...tRides, ...datRides];
  }, [upcomingRides]);

  const upcomingTitle = useMemo(() => {
    if (nearestUpcomingRides.length === 0) return "近期無行程";
    
    // Group dates to show (MM/DD) concisely
    const uniqueDates = [...new Set(nearestUpcomingRides.map(r => r.date))];
    const formattedDates = uniqueDates.map(dateStr => {
      const [y, m, d] = dateStr.split('-');
      return `${m}/${d}`;
    }).join('、');
    
    return `近期行程 (${formattedDates})`;
  }, [nearestUpcomingRides]);

  // 進入網站彈窗通知（司機：已被指派訂單）
  useEffect(() => {
    if (upcomingRides.length > 0 && !loading) {
      const pendingCount = upcomingRides.filter(r => r.status === "已接受" || r.status === "scheduled").length;
      if (pendingCount > 0) {
        const timer = setTimeout(() => {
          alert(`🔔 您好 ${currentDriverName}，您有已被指派 ${pendingCount} 筆訂單，請儘速確認！`);
        }, 800);
        return () => clearTimeout(timer);
      }
    }
  }, [upcomingRides, loading, currentDriverName]);

  return (
    <div className="min-h-dvh bg-linear-to-b from-slate-50 to-white">
      <main className="mx-auto max-w-7xl px-6 py-10">


        <KpiProgressBar kpi={kpi} />

        <div className="mb-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-slate-200 bg-slate-50 px-6 py-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-blue-700 shadow-sm w-fit">
                <ListChecks className="w-4 h-4" />
                即將到來
                {nearestUpcomingRides.length > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 text-xs font-bold">
                    {nearestUpcomingRides.length}
                  </span>
                )}
              </div>
              <h2 className="mt-3 text-xl font-bold text-slate-900">{upcomingTitle}</h2>
              {nearestUpcomingRides.length > 0 && (
                <p className="mt-1 text-sm font-bold text-black">
                  共 {nearestUpcomingRides.length} 筆
                </p>
              )}
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
              <button
                onClick={() => setShowRouteMap(true)}
                className="rounded-xl border border-blue-600 bg-white px-4 py-2.5 text-sm font-semibold text-blue-600 shadow-sm transition-colors hover:bg-blue-50"
              >
                📍 本日行車路徑
              </button>
              <button
                onClick={() => setShowAddSchedule(true)}
                className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700"
              >
                + 新增行程
              </button>
            </div>
          </div>

          <div className="p-6">
            {tabLoading ? (
              <div className="py-12 text-center text-slate-500">載入中...</div>
            ) : nearestUpcomingRides.length === 0 ? (
              <div className="py-12 text-center">
                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-slate-100 flex items-center justify-center">
                  <Calendar className="w-8 h-8 text-slate-400" />
                </div>
                <p className="text-slate-500">目前沒有即將到來的行程</p>
                <p className="text-sm text-slate-400 mt-1">
                  新行程會自動出現在這裡
                </p>
              </div>
            ) : (
              <div className="grid gap-3 lg:grid-cols-2">
                {nearestUpcomingRides.map((booking) => (
                  <RideCard
                    key={booking.id}
                    booking={booking}
                    isHistory={false}
                    onHide={handleHideBooking}
                    onDetail={setSelectedBookingForDetail}
                    variant="upcoming"
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="mb-6">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            時程管理
          </h1>
          <p className="mt-2 text-slate-600">查看您的排班行程</p>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-xl font-semibold text-slate-900">
                {monthName}
              </h2>
              <div className="flex gap-2">
                <button
                  onClick={goToPrevMonth}
                  className="p-2 rounded-lg hover:bg-slate-100 text-slate-500 transition-colors"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <div className="relative">
                  <button
                    onClick={() => setShowDatePicker((prev) => !prev)}
                    className="p-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-600 transition-colors shadow-sm"
                    title="選擇日期"
                  >
                    <Calendar className="w-5 h-5" />
                  </button>

                  {/* Date Picker Popup (Moved here) */}
                  {showDatePicker && (
                    <>
                      <div
                        className="fixed inset-0 z-40"
                        onClick={() => setShowDatePicker(false)}
                      />
                      <div className="absolute right-0 top-full mt-2 z-50 bg-white rounded-2xl shadow-2xl border border-slate-200 p-5 w-80">
                        {/* Month / Year header with dropdowns */}
                        <div className="flex items-center justify-between mb-4">
                          <button
                            onClick={() =>
                              setPickerMonth(
                                new Date(
                                  pickerMonth.getFullYear(),
                                  pickerMonth.getMonth() - 1,
                                  1
                                )
                              )
                            }
                            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
                          >
                            <ChevronLeft className="w-4 h-4" />
                          </button>
                          <div className="flex items-center gap-1">
                            <select
                              value={pickerMonth.getFullYear()}
                              onChange={(e) =>
                                setPickerMonth(
                                  new Date(
                                    Number(e.target.value),
                                    pickerMonth.getMonth(),
                                    1
                                  )
                                )
                              }
                              className="appearance-none bg-transparent text-sm font-bold text-slate-800 cursor-pointer hover:text-blue-600 pr-1 focus:outline-none"
                            >
                              {Array.from({ length: 11 }, (_, i) => new Date().getFullYear() - 5 + i).map((y) => (
                                <option key={y} value={y}>{y}年</option>
                              ))}
                            </select>
                            <select
                              value={pickerMonth.getMonth()}
                              onChange={(e) =>
                                setPickerMonth(
                                  new Date(
                                    pickerMonth.getFullYear(),
                                    Number(e.target.value),
                                    1
                                  )
                                )
                              }
                              className="appearance-none bg-transparent text-sm font-bold text-slate-800 cursor-pointer hover:text-blue-600 pr-1 focus:outline-none"
                            >
                              {Array.from({ length: 12 }, (_, i) => (
                                <option key={i} value={i}>{i + 1}月</option>
                              ))}
                            </select>
                          </div>
                          <button
                            onClick={() =>
                              setPickerMonth(
                                new Date(
                                  pickerMonth.getFullYear(),
                                  pickerMonth.getMonth() + 1,
                                  1
                                )
                              )
                            }
                            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </div>

                        {/* Weekday headers */}
                        <div className="grid grid-cols-7 text-center text-xs font-semibold text-slate-400 mb-2">
                          {["日", "一", "二", "三", "四", "五", "六"].map((d) => (
                            <div key={d} className="py-1">
                              {d}
                            </div>
                          ))}
                        </div>

                        {/* Day cells */}
                        <div className="grid grid-cols-7 gap-0.5">
                          {(() => {
                            const year = pickerMonth.getFullYear();
                            const month = pickerMonth.getMonth();
                            const firstDay = new Date(year, month, 1).getDay();
                            const daysCount = new Date(year, month + 1, 0).getDate();
                            const today = new Date();
                            const cells = [];
                            for (let i = 0; i < firstDay; i++)
                              cells.push(<div key={`e-${i}`} className="h-9" />);
                            for (let d = 1; d <= daysCount; d++) {
                              const cellDate = new Date(year, month, d);
                              const isToday =
                                cellDate.getFullYear() === today.getFullYear() &&
                                cellDate.getMonth() === today.getMonth() &&
                                cellDate.getDate() === today.getDate();
                              const isSelected =
                                cellDate.getFullYear() ===
                                  currentDate.getFullYear() &&
                                cellDate.getMonth() === currentDate.getMonth() &&
                                cellDate.getDate() === selectedDate;
                              const hasBk = bookings.some(
                                (b) =>
                                  b.date ===
                                  `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
                              );
                              cells.push(
                                <button
                                  key={d}
                                  onClick={() => {
                                    setCurrentDate(
                                      new Date(
                                        cellDate.getFullYear(),
                                        cellDate.getMonth(),
                                        1,
                                      ),
                                    );
                                    setSelectedDate(cellDate.getDate());
                                    setShowDatePicker(false);
                                  }}
                                  className={[
                                    "h-9 w-9 mx-auto rounded-full text-sm font-medium transition-colors relative flex items-center justify-center",
                                    isSelected
                                      ? "bg-blue-600 text-white font-bold ring-2 ring-blue-300"
                                      : isToday
                                        ? "bg-blue-100 text-blue-700 font-bold"
                                        : "text-slate-700 hover:bg-blue-50",
                                  ].join(" ")}
                                >
                                  {d}
                                  {hasBk && !isToday && !isSelected && (
                                    <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-blue-500" />
                                  )}
                                </button>,
                              );
                            }
                            return cells;
                          })()}
                        </div>

                        {/* 快捷：回到今天 */}
                        <button
                          onClick={() => {
                            const today = new Date();
                            setCurrentDate(
                              new Date(today.getFullYear(), today.getMonth(), 1),
                            );
                            setSelectedDate(today.getDate());
                            setPickerMonth(
                              new Date(today.getFullYear(), today.getMonth(), 1),
                            );
                            setShowDatePicker(false);
                          }}
                          className="mt-3 w-full py-2 text-sm font-bold text-blue-700 bg-blue-50 rounded-xl hover:bg-blue-100 transition-colors"
                        >
                          回到今天
                        </button>
                      </div>
                    </>
                  )}
                </div>
                <button
                  onClick={goToNextMonth}
                  className="p-2 rounded-lg hover:bg-slate-100 text-slate-500 transition-colors"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="mb-2 grid grid-cols-7 text-center text-sm font-medium text-slate-500">
              {["日", "一", "二", "三", "四", "五", "六"].map((day) => (
                <div key={day} className="py-2">
                  {day}
                </div>
              ))}
            </div>

            {loading ? (
              <div className="py-10 text-center text-slate-500">
                行程載入中...
              </div>
            ) : (
              <div className="grid grid-cols-7 gap-1">
                {calendarDays.map((day, idx) => {
                  const dayBookings = getBookingsForDate(day);
                  const isSelected = selectedDate === day;
                  const isToday =
                    day !== null &&
                    new Date().getDate() === day &&
                    new Date().getMonth() === currentDate.getMonth() &&
                    new Date().getFullYear() === currentDate.getFullYear();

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
                          <span
                            className={[
                              "font-semibold mb-1",
                              isToday
                                ? "bg-blue-600 text-white w-6 h-6 rounded-full flex items-center justify-center text-[11px]"
                                : "text-slate-900",
                            ].join(" ")}
                          >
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
                                {booking.rideType === "return" ? "(回)" : "(去)"}{" "}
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

          {/* 右側搜尋與詳情面板 */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm h-fit">
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-slate-900 mb-4">行程查詢與詳情</h3>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="搜尋乘客姓名或地點..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                />
              </div>
            </div>

            <div className="space-y-4">
              {searchQuery.trim() ? (
                /* 搜尋模式 */
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-wider">
                    <span>搜尋結果 ({filteredSearchResults.length})</span>
                    <button 
                      onClick={() => setSearchQuery("")}
                      className="text-blue-600 hover:text-blue-700"
                    >
                      清除
                    </button>
                  </div>
                  {filteredSearchResults.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-500">
                      找不到符合「{searchQuery}」的行程
                    </div>
                  ) : (
                    filteredSearchResults.map((booking) => (
                      <DetailRideCard 
                        key={booking.id} 
                        booking={booking} 
                        onDetail={setSelectedBookingForDetail}
                      />
                    ))
                  )}
                </div>
              ) : selectedDate ? (
                /* 日期詳情模式 */
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-wider">
                    <span>
                      {currentDate.getFullYear()}-{String(currentDate.getMonth() + 1).padStart(2, "0")}-{String(selectedDate).padStart(2, "0")} 行程
                    </span>
                  </div>
                  {selectedDateBookings.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-500">
                      此日無任務
                    </div>
                  ) : (
                    selectedDateBookings.map((booking) => (
                      <DetailRideCard 
                        key={booking.id} 
                        booking={booking} 
                        onDetail={setSelectedBookingForDetail}
                      />
                    ))
                  )}
                  

                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-10 text-center text-sm text-slate-500">
                  <Calendar className="w-8 h-8 mx-auto mb-3 text-slate-300" />
                  請點擊左側日期查看詳情，或使用搜尋功能。
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {showAddSchedule && (
        <AddSchedule
          selectedDate={selectedDate}
          currentDate={currentDate}
          driverId={currentDriverId}
          onClose={() => setShowAddSchedule(false)}
          onSuccess={handleRefreshAll}
        />
      )}

      {showAddPassengerForm && (
        <AddPassengerForm
          driverId={currentDriverId}
          onClose={() => setShowAddPassengerForm(false)}
          onSuccess={handleRefreshAll}
        />
      )}

      {editingBooking && (
        <EditSchedule
          booking={editingBooking}
          onClose={() => setEditingBooking(null)}
          onSuccess={handleRefreshAll}
        />
      )}
      {selectedBookingForDetail && (
        <RideDetailModal
          booking={selectedBookingForDetail}
          onClose={() => setSelectedBookingForDetail(null)}
        />
      )}
      {showRouteMap && (
        <DriverRouteMap
          rides={todayBookings}
          driverName={currentDriverName}
          onClose={() => setShowRouteMap(false)}
        />
      )}
    </div>
  );
}
