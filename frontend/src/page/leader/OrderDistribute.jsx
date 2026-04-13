import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import axios from "axios";
import { useAuth } from "../../context/AuthContext";
import { useRidesRealtime } from "../../hooks/useRidesRealtime";
import {
  supabase,
  isSupabaseConfigured,
  warnMissingSupabaseConfig,
} from "../../lib/supabaseClient";
import {
  User,
  Clock,
  Calendar,
  Stethoscope,
  Users,
  AlertTriangle,
  Shield,
  ChevronDown,
  MapPin,
} from "lucide-react";

//
const getDriverStatusColor = (status) => {
  switch (status) {
    case "online":
      return "bg-emerald-50 text-emerald-600 border-emerald-200 ring-1 ring-emerald-500/20";
    case "offline":
      return "bg-slate-50 text-slate-500 border-slate-200 ring-1 ring-slate-400/20";
    default:
      return "bg-gray-50 text-gray-500 border-gray-200 ring-1 ring-gray-400/20";
  }
};

const getDriverStatusText = (status) => {
  switch (status) {
    case "online":
      return "上線";
    case "offline":
      return "離線";
    default:
      return "未知";
  }
};

const getPurposeTag = (purpose) => {
  switch (purpose) {
    case "medical":
      return {
        label: "醫療",
        color: "bg-rose-100 text-rose-800 border border-rose-200",
      };
    case "non_medical":
      return {
        label: "非醫療",
        color: "bg-indigo-100 text-indigo-800 border border-indigo-200",
      };
    default:
      return {
        label: `其他用途 ${purpose || "未填寫"}`,
        color: "bg-gray-100 text-gray-800 border border-gray-200",
      };
  }
};

const formatCreatedAt = (value) => {
  if (!value) return "\u7121";
  const normalized = String(value).replace(" ", "T");
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${year}-${month}-${day} ${hours}:${minutes}`;
};

const parseTime = (value) => {
  if (!value) return 0;
  const [hours, minutes] = String(value).split(":").map(Number);
  return (hours || 0) * 60 + (minutes || 0);
};

const formatTime = (totalMinutes) => {
  if (!Number.isFinite(totalMinutes)) return "00:00";
  const normalized = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const hours = Math.floor(normalized / 60);
  const minutes = normalized % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(
    2,
    "0",
  )}`;
};

const RETURN_DRIVER_COLUMNS =
  "driver_id, driver_name, team_id, has_stair_climber, notes, is_team_leader";

const normalizeDriverId = (value) => {
  if (value === null || value === undefined || value === "") {
    return null;
  }
  return String(value);
};

const buildDriverStatusMap = (rows) => {
  const statusMap = new Map();
  rows.forEach((row) => {
    const driverId = normalizeDriverId(row.driver_id);
    if (!driverId) {
      return;
    }
    statusMap.set(driverId, row.is_online ? "online" : "offline");
  });
  return statusMap;
};

const dedupeDriversById = (drivers) => {
  const seen = new Set();
  return drivers.filter((driver) => {
    const driverId = normalizeDriverId(driver.id);
    if (!driverId || seen.has(driverId)) {
      return false;
    }
    seen.add(driverId);
    return true;
  });
};

const buildReturnDriverCandidate = ({
  driver,
  member,
  statusMap,
  districtName = null,
  distanceMeters = null,
}) => {
  const driverId = normalizeDriverId(driver?.driver_id ?? driver?.id ?? member?.id);
  const numericDistance = Number(distanceMeters);
  return {
    id: driverId,
    name:
      driver?.driver_name ||
      driver?.raw_name ||
      member?.raw_name ||
      member?.name ||
      (driverId ? `司機 #${driverId}` : "未命名司機"),
    raw_name:
      driver?.driver_name ||
      driver?.raw_name ||
      member?.raw_name ||
      member?.name ||
      (driverId ? `司機 #${driverId}` : "未命名司機"),
    team_id: driver?.team_id ?? member?.team_id ?? null,
    status:
      statusMap.get(driverId) ||
      member?.status ||
      (driver?.status ?? "unknown"),
    notes: member?.notes ?? driver?.notes ?? "",
    has_stair_climber:
      driver?.has_stair_climber ?? member?.has_stair_climber ?? false,
    is_team_leader: Boolean(driver?.is_team_leader ?? member?.is_leader),
    today_rides: member?.today_rides || [],
    today_trip_count: member?.today_trip_count ?? 0,
    has_schedule_data: Boolean(member),
    district_name: districtName,
    distance_meters: Number.isFinite(numericDistance)
      ? Math.round(numericDistance)
      : null,
  };
};

const hasStairClimberCapability = (driver) => {
  const value = driver?.has_stair_climber;
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value === 1;
  if (typeof value === "string") {
    return ["1", "true", "t", "yes", "y"].includes(
      value.trim().toLowerCase(),
    );
  }
  return false;
};

const getOrderTimeValue = (order) => {
  const orderTime = order?.time ? order.time.substring(0, 5) : "12:00";
  return parseTime(orderTime);
};

const getMemberScheduleConflict = (member, order) => {
  const orderTimeValue = getOrderTimeValue(order);
  const windowStart = orderTimeValue - 60;
  const windowEnd = orderTimeValue + 60;

  let conflictRide = null;
  const scheduleItems = (member?.today_rides || []).map((ride) => {
    const start = parseTime(ride.time);
    const end = ride.end_time ? parseTime(ride.end_time) : start + 60;
    return { ...ride, timeVal: start, endTimeVal: end };
  });

  scheduleItems.forEach((item) => {
    if (Math.max(windowStart, item.timeVal) < Math.min(windowEnd, item.endTimeVal)) {
      conflictRide = item;
    }
  });

  return {
    conflictRide,
    orderTimeValue,
    windowStart,
    windowEnd,
  };
};

//
const DriverTimelineCard = ({ driver, order, isGrabbing, onGrab }) => {
  const [isOpen, setIsOpen] = useState(false);

  const oTimeStr = order.time ? order.time.substring(0, 5) : "12:00";
  const oTimeVal = getOrderTimeValue(order);

  //
  const windowStartMins = Math.floor(oTimeVal / 60) * 60 - 120;
  const windowEndMins = windowStartMins + 300; // 5 hours width, 6 ticks

  const ticks = [0, 1, 2, 3, 4, 5].map((i) => {
    const h = Math.floor(windowStartMins / 60) + i;
    //
    const displayH = h % 24;
    return `${String(displayH).padStart(2, "0")}:00`;
  });

  //
  let scheduleItems = (driver.today_rides || []).map((r) => {
    const s = parseTime(r.time);
    const e = parseTime(r.end_time);
    return {
      id: r.id,
      timeStr: `${r.time} - ${r.end_time}`,
      timeVal: s,
      endTimeVal: e,
      isConflict: false,
    };
  });

  let hasConflict = false;

  //
  scheduleItems.forEach((ev) => {
    if (ev.timeVal <= oTimeVal && oTimeVal < ev.endTimeVal) {
      ev.isConflict = true;
      hasConflict = true;
    }
  });

  const tripCount = driver.today_trip_count || 0;

  //
  const getLeftPct = (mins) => {
    return Math.max(0, Math.min(100, ((mins - windowStartMins) / 300) * 100));
  };
  const getWidthPct = (start, end) => {
    const s = Math.max(windowStartMins, start);
    const e = Math.min(windowEndMins, end);
    return Math.max(0, ((e - s) / 300) * 100);
  };

  return (
    <div
      className={`border rounded-xl overflow-hidden bg-white ${hasConflict ? "border-rose-300" : "border-slate-200"
        } shadow-sm transition-all mb-2 flex flex-col`}
    >
      {/* */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full flex justify-between items-center p-3 transition-colors ${isOpen ? "bg-slate-50 border-b border-slate-100" : "hover:bg-slate-50"
          } ${hasConflict && !isOpen ? "bg-rose-50/40" : ""}`}
      >
        <div className="flex items-center gap-2">
          <span className="text-sm">
            {driver.status === "online" ? "🟢" : "⚪"}
          </span>
          <span className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
            {driver.name}
            {hasConflict && !isOpen && (
              <span className="text-rose-600 text-[10px] px-2 py-0.5 border border-rose-200 bg-rose-50 rounded-md font-bold shadow-sm">
                ⚠️ 時間重疊
              </span>
            )}
          </span>
        </div>
        <div className="flex items-center gap-3 text-xs tracking-wide text-slate-500 font-medium">
          <span className="bg-slate-200/60 text-slate-600 px-2 py-0.5 rounded-md font-medium shrink-0">
            今日 {tripCount} 趟
          </span>
          <svg
            className={`w-4 h-4 text-slate-400 transition-transform ${isOpen ? "rotate-180" : ""
              }`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 9l-7 7-7-7"
            />
          </svg>
        </div>
      </button>

      {/* */}
      {isOpen && (
        <div className="absolute top-[calc(100%+12px)] right-0 w-[640px] z-[110] p-5 bg-white border border-slate-200 shadow-[0_20px_60px_-10px_rgba(0,0,0,0.15)] rounded-3xl flex flex-col gap-4">
          <div className="bg-white rounded-xl flex flex-col gap-4 font-mono relative">
            {/* */}
            <div className="flex-1 flex flex-col justify-between">
              {/* */}
              <div className="relative w-full h-[70px] mt-2 mb-2 shrink-0">
                {/* */}
                <div className="absolute top-[30px] left-0 w-full h-[2px] bg-slate-200 rounded-full"></div>

                {/* */}
                {ticks.map((t, i) => (
                  <div key={`tick-${i}`}>
                    {/* */}
                    <div
                      className="absolute top-[-6px] transform -translate-x-1/2 text-[13px] font-bold text-slate-400 select-none"
                      style={{ left: `${i * 20}%` }}
                    >
                      {t}
                    </div>
                    {/* */}
                    <div
                      className="absolute top-[26px] w-[2px] h-[10px] bg-slate-300 transform -translate-x-1/2 rounded-full"
                      style={{ left: `${i * 20}%` }}
                    ></div>
                  </div>
                ))}

                {/* */}
                {scheduleItems.map((ev, i) => {
                  if (
                    ev.endTimeVal < windowStartMins ||
                    ev.timeVal > windowEndMins
                  )
                    return null;
                  const left = getLeftPct(ev.timeVal);
                  const width = getWidthPct(ev.timeVal, ev.endTimeVal);

                  return (
                    <div
                      key={i}
                      className={`absolute top-[42px] h-[24px] text-[12px] flex items-center justify-center font-bold tracking-widest whitespace-nowrap shadow-sm border rounded transition-all z-10 ${ev.isConflict
                        ? "bg-rose-100/90 text-rose-700 border-rose-300"
                        : "bg-slate-200/90 text-slate-700 border-slate-300"
                        }`}
                      style={{ left: `${left}%`, width: `${width}%` }}
                      title={`已排程: ${ev.timeStr}`}
                    >
                      {width > 12 && (
                        <span>
                          [ {ev.isConflict ? "有行程" : "無行程"} ]
                        </span>
                      )}
                    </div>
                  );
                })}

                {/* */}
                {(() => {
                  const oLeft = getLeftPct(oTimeVal);
                  const oWidth = getWidthPct(oTimeVal, oTimeVal + 45); // 假設時間 45 分鐘
                  if (
                    oTimeVal >= windowStartMins &&
                    oTimeVal <= windowEndMins
                  ) {
                    return (
                      <div
                        className="absolute top-[42px] h-[24px] bg-[repeating-linear-gradient(45deg,transparent,transparent_2px,rgba(0,0,0,0.03)_2px,rgba(0,0,0,0.03)_4px)] border-2 border-dashed border-slate-400 text-slate-800 flex items-center justify-center text-[12px] tracking-widest whitespace-nowrap z-20 font-black rounded sm"
                        style={{ left: `${oLeft}%`, width: `${oWidth}%` }}
                        title={`待派單: ${oTimeStr}`}
                      >
                        <span className="bg-white/95 px-2 py-0.5 shadow-sm rounded backdrop-blur-sm">
                          [ 此單 ]
                        </span>
                      </div>
                    );
                  }
                  return null;
                })()}
              </div>

              {/* */}
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-5">
                <div className="text-[14px] flex items-center gap-2.5 font-bold tracking-wide">
                  狀態：
                  {hasConflict ? (
                    <span className="text-rose-600 flex items-center gap-1.5 bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-200">
                      <span>✕</span> 有行程
                    </span>
                  ) : (
                    <span className="text-emerald-600 flex items-center gap-1.5 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                      <span>✓</span> 時段充裕
                    </span>
                  )}
                </div>

                {/* */}
                <div className="w-[140px] shrink-0">
                  <button
                    disabled={isGrabbing || hasConflict}
                    onClick={(e) => {
                      if (hasConflict) return;
                      e.stopPropagation();
                      if (
                        window.confirm(
                          `確定要將這筆訂單指派給 ${driver.raw_name || driver.name
                          } 嗎？\n${hasConflict ? "注意：這位司機目前有時間衝突。\n\n" : ""
                          }`,
                        )
                      ) {
                        onGrab(order.id, driver.id);
                        setIsOpen(false);
                      }
                    }}
                    className={`w-full py-2.5 rounded-xl text-sm font-bold tracking-widest shadow-sm transition-all flex items-center justify-center gap-2 ${hasConflict
                      ? "bg-slate-100 text-slate-400 border border-slate-200 disabled:opacity-100 cursor-not-allowed"
                      : "bg-slate-800 text-white border border-transparent hover:bg-slate-700 disabled:opacity-50 hover:-translate-y-0.5 active:translate-y-0"
                      }`}
                  >
                    {isGrabbing ? (
                      <svg
                        className="animate-spin h-5 w-5 text-current"
                        viewBox="0 0 24 24"
                        fill="none"
                      >
                        <circle
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                          className="opacity-25"
                        ></circle>
                        <path
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                          className="opacity-75"
                        ></path>
                      </svg>
                    ) : (
                      hasConflict ? "無法指派" : "指派給他"
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

function ReturnAssignmentSection({
  title,
  description,
  emptyText,
  children,
}) {
  const hasContent = React.Children.toArray(children).length > 0;

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-100 px-4 py-3 sm:px-5">
        {title}
      </div>
      {description ? (
        <p className="px-4 pb-3 pt-2 text-xs leading-6 text-slate-500 sm:px-5">
          {description}
        </p>
      ) : null}
      {hasContent ? (
        <div className={description ? "" : "border-t border-slate-100"}>
          {children}
        </div>
      ) : (
        <div className="border-t border-dashed border-slate-200 px-4 py-5 text-sm text-slate-400 sm:px-5">
          {emptyText}
        </div>
      )}
    </section>
  );
}

function ReturnDriverCard({
  driver,
  order,
  isGrabbing,
  onAssign,
  showConflictInfo = false,
  showNearbyMeta = false,
}) {
  const scheduleState = showConflictInfo && driver.has_schedule_data
    ? getMemberScheduleConflict(driver, order)
    : null;
  const hasConflict = Boolean(scheduleState?.conflictRide);
  const hasStairClimber = hasStairClimberCapability(driver);
  const distanceLabel =
    showNearbyMeta && driver.district_name && driver.distance_meters !== null
      ? `${driver.district_name} ${driver.distance_meters}m`
      : null;
  const scheduleText = driver.has_schedule_data
    ? `${formatTime(scheduleState?.orderTimeValue || getOrderTimeValue(order))} ${hasConflict ? "有行程" : "無行程"
    }`
    : `${formatTime(getOrderTimeValue(order))} 無行程`;
  const statusDotClass =
    driver.status === "online"
      ? "bg-emerald-400 shadow-[0_0_12px_rgba(74,222,128,0.55)]"
      : driver.status === "offline"
        ? "bg-slate-500"
        : "bg-amber-400";

  return (
    <div className="border-b border-white/10 last:border-b-0">
      <div className="grid gap-3 px-5 py-4 md:grid-cols-[minmax(0,1.75fr)_112px_minmax(0,1.3fr)_92px] md:items-center">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <span
              className={`h-3 w-3 shrink-0 rounded-full ${statusDotClass}`}
              aria-hidden="true"
            />
            <span className="truncate text-[15px] font-semibold text-slate-100">
              {driver.raw_name || driver.name}
            </span>
            {driver.is_team_leader ? (
              <span className="rounded-full border border-indigo-400/30 bg-indigo-500/10 px-2 py-0.5 text-[11px] font-semibold text-indigo-200">
                組長
              </span>
            ) : null}
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1">
              ID {driver.id}
            </span>
            <span
              className={`rounded-full px-2.5 py-1 ${hasStairClimber
                ? "border border-emerald-400/25 bg-emerald-500/10 text-emerald-200"
                : "border border-white/10 bg-white/5 text-slate-400"
                }`}
            >
              {hasStairClimber ? "有" : "無"}
            </span>
            {driver.notes ? (
              <span className="max-w-full truncate rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-slate-300">
                {driver.notes}
              </span>
            ) : null}
          </div>
        </div>

        <div className="text-sm font-semibold text-slate-200 md:text-center">
          {driver.today_trip_count || 0} 趟
        </div>

        <div className="flex flex-wrap items-center gap-2 text-sm text-slate-200 md:justify-start">
          {distanceLabel ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-fuchsia-400/25 bg-fuchsia-500/10 px-2.5 py-1 text-xs font-semibold text-fuchsia-200">
              <MapPin className="h-3.5 w-3.5" />
              {distanceLabel}
            </span>
          ) : null}
          <span
            className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${hasConflict
              ? "border-amber-400/30 bg-amber-500/10 text-amber-200"
              : "border-emerald-400/25 bg-emerald-500/10 text-emerald-200"
              }`}
          >
            [ {scheduleText} ]
          </span>
        </div>

        <div className="md:justify-self-end">
          <button
            type="button"
            disabled={isGrabbing || hasConflict}
            onClick={() => onAssign(driver, hasConflict)}
            className={`w-full rounded-lg border px-4 py-2 text-sm font-bold tracking-wide transition-colors md:w-[84px] ${isGrabbing || hasConflict
              ? "cursor-not-allowed border-white/10 bg-white/5 text-slate-500"
              : "border-slate-500 bg-white/5 text-slate-100 hover:border-slate-300 hover:bg-white/10"
              }`}
          >
            [指派]
          </button>
        </div>
      </div>
    </div>
  );
}

function ReturnDriverTableRow({
  driver,
  order,
  isGrabbing,
  onAssign,
  showConflictInfo = false,
  showNearbyMeta = false,
}) {
  const scheduleState = showConflictInfo && driver.has_schedule_data
    ? getMemberScheduleConflict(driver, order)
    : null;
  const hasConflict = Boolean(scheduleState?.conflictRide);
  const hasStairClimber = hasStairClimberCapability(driver);
  const distanceLabel =
    showNearbyMeta && driver.district_name && driver.distance_meters !== null
      ? `${driver.district_name} ${driver.distance_meters}m`
      : null;
  const scheduleText = driver.has_schedule_data
    ? `${formatTime(scheduleState?.orderTimeValue || getOrderTimeValue(order))} ${hasConflict ? "有行程" : "無行程"
    }`
    : `${formatTime(getOrderTimeValue(order))} 無行程`;
  const statusDotClass =
    driver.status === "online"
      ? "bg-emerald-400 shadow-[0_0_12px_rgba(74,222,128,0.55)]"
      : driver.status === "offline"
        ? "bg-slate-400"
        : "bg-amber-400";

  return (
    <tr className="border-b border-slate-100 last:border-b-0">
      <td className="px-4 py-4 text-left align-top">
        <div className="flex items-start gap-3">
          <span
            className={`mt-2 h-3 w-3 shrink-0 rounded-full ${statusDotClass}`}
            aria-hidden="true"
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="break-words text-[15px] font-bold text-slate-800">
                {driver.raw_name || driver.name}
              </span>
              {driver.is_team_leader ? (
                <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-600">
                  組長
                </span>
              ) : null}
            </div>
            <div className="mt-1 text-xs text-slate-400">ID: {driver.id}</div>
          </div>
        </div>
      </td>
      <td className="px-3 py-4 text-center align-top">
        <span className="inline-flex items-center justify-center rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-500">
          {driver.today_trip_count || 0} 趟
        </span>
      </td>
      <td className="px-3 py-4 text-center align-top">
        <span
          className={`inline-flex min-h-[44px] min-w-[112px] items-center justify-center rounded-xl px-3 py-2 text-[13px] font-bold whitespace-normal break-words ${hasConflict
            ? "border border-orange-200 bg-orange-50 text-orange-700"
            : "border border-emerald-200 bg-emerald-50 text-emerald-700"
            }`}
        >
          {scheduleText}
        </span>
      </td>
      <td className="px-4 py-4 text-left align-top">
        {distanceLabel ? (
          <div className="mb-2 inline-flex items-center gap-1 rounded-full border border-fuchsia-200 bg-fuchsia-50 px-2.5 py-1 text-[11px] font-semibold text-fuchsia-700">
            <MapPin className="h-3.5 w-3.5" />
            {distanceLabel}
          </div>
        ) : null}
        {driver.notes ? (
          <div className="text-[12px] leading-6 text-slate-600 whitespace-normal break-words">
            {driver.notes}
          </div>
        ) : (
          <span className="text-xs text-slate-400">-</span>
        )}
      </td>
      <td className="px-3 py-4 text-center align-top">
        <span
          className={`inline-flex max-w-full items-center justify-center rounded-full border px-2.5 py-1 text-[11px] font-bold whitespace-normal break-words ${hasStairClimber
            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
            : "border-rose-200 bg-rose-50 text-rose-700"
            }`}
        >
          {hasStairClimber ? "有" : "無"}
        </span>
      </td>
      <td className="px-3 py-4 align-top">
        <button
          type="button"
          disabled={isGrabbing || hasConflict}
          onClick={() => onAssign(driver, hasConflict)}
          className={`w-full rounded-xl px-3 py-2.5 text-sm font-bold transition-colors ${isGrabbing || hasConflict
            ? "cursor-not-allowed border border-slate-200 bg-slate-100 text-slate-400"
            : "border border-slate-800 bg-slate-800 text-white hover:bg-slate-700"
            }`}
        >
          指派
        </button>
      </td>
    </tr>
  );
}

function ReturnAssignmentTable({ children }) {
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full table-fixed text-sm">
        <colgroup>
          <col className="w-[28%]" />
          <col className="w-[12%]" />
          <col className="w-[18%]" />
          <col className="w-[22%]" />
          <col className="w-[10%]" />
          <col className="w-[10%]" />
        </colgroup>
        <thead className="bg-slate-50 text-[13px] text-slate-500">
          <tr>
            <th className="px-4 py-3 text-left font-semibold">司機</th>
            <th className="px-3 py-3 text-center font-semibold">今日趟數</th>
            <th className="px-3 py-3 text-center font-semibold">時段狀態</th>
            <th className="px-4 py-3 text-left font-semibold">備註</th>
            <th className="px-3 py-3 text-center font-semibold">爬梯機</th>
            <th className="px-3 py-3 text-center font-semibold">操作</th>
          </tr>
        </thead>
        <tbody className="bg-white">{children}</tbody>
      </table>
    </div>
  );
}
function ReturnAssignmentPanel({
  order,
  members,
  currentDriverId,
  isGrabbing,
  onAssign,
  onClose,
}) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [priorityDriver, setPriorityDriver] = useState(null);
  const [sameTeamDrivers, setSameTeamDrivers] = useState([]);
  const [nearbyDrivers, setNearbyDrivers] = useState([]);
  const [nearbyMessage, setNearbyMessage] = useState("");

  useEffect(() => {
    let isActive = true;

    const loadReturnCandidates = async () => {
      setLoading(true);
      setError("");
      setPriorityDriver(null);
      setSameTeamDrivers([]);
      setNearbyDrivers([]);
      setNearbyMessage("");

      const memberMap = new Map(
        (members || []).map((member) => [normalizeDriverId(member.id), member]),
      );
      const goDriverId = normalizeDriverId(order.go_trip_driver_id);
      const fallbackPriorityDriver = goDriverId
        ? buildReturnDriverCandidate({
          driver: {
            driver_id: goDriverId,
            driver_name: order.go_trip_driver_name,
          },
          member: memberMap.get(goDriverId),
          statusMap: new Map(),
        })
        : null;

      if (!isSupabaseConfigured || !supabase) {
        warnMissingSupabaseConfig();
        if (!isActive) {
          return;
        }
        setPriorityDriver(fallbackPriorityDriver);
        setError("尚未設定 Supabase，無法載入回程候選司機。");
        setNearbyMessage("尚未偵測到可支援的跨區司機。");
        setLoading(false);
        return;
      }

      try {
        let goDriverRecord = null;
        if (goDriverId) {
          const { data, error: goDriverError } = await supabase
            .from("drivers")
            .select(RETURN_DRIVER_COLUMNS)
            .eq("driver_id", goDriverId)
            .maybeSingle();

          if (goDriverError) {
            throw goDriverError;
          }

          goDriverRecord = data;
        }

        const { data: rideLocation, error: rideLocationError } = await supabase
          .from("rides")
          .select("dropoff_lng, dropoff_lat")
          .eq("ride_id", order.id)
          .maybeSingle();

        if (rideLocationError) {
          throw rideLocationError;
        }

        let sameTeamRows = [];
        if (goDriverRecord?.team_id) {
          const { data: sameTeamData, error: sameTeamError } = await supabase
            .from("drivers")
            .select(RETURN_DRIVER_COLUMNS)
            .eq("team_id", goDriverRecord.team_id);

          if (sameTeamError) {
            throw sameTeamError;
          }

          sameTeamRows = sameTeamData || [];
        }

        const dropoffLng = Number(rideLocation?.dropoff_lng);
        const dropoffLat = Number(rideLocation?.dropoff_lat);
        const hasDropoffCoordinates =
          Number.isFinite(dropoffLng) && Number.isFinite(dropoffLat);

        const nearbyTeamMeta = new Map();
        const nearbyTeamIds = new Set();
        let nextNearbyMessage = "";
        let nearbyRows = [];
        if (hasDropoffCoordinates) {
          const { data: nearbyTeams, error: nearbyTeamsError } = await supabase.rpc(
            "get_teams_in_donut_radius",
            {
              dropoff_lng: dropoffLng,
              dropoff_lat: dropoffLat,
            },
          );

          if (nearbyTeamsError) {
            nextNearbyMessage = "尚未偵測到可支援的跨區司機。";
          } else {
            (nearbyTeams || []).forEach((team) => {
              const teamId = team?.team_id;
              if (
                teamId === null ||
                teamId === undefined ||
                teamId === goDriverRecord?.team_id
              ) {
                return;
              }
              nearbyTeamIds.add(teamId);
              nearbyTeamMeta.set(String(teamId), {
                district_name: team.district_name,
                distance_meters: team.distance_meters,
              });
            });

            const nearbyTeamIdList = Array.from(nearbyTeamIds);
            if (nearbyTeamIdList.length > 0) {
              const { data: nearbyDriversData, error: nearbyDriversError } =
                await supabase
                  .from("drivers")
                  .select(RETURN_DRIVER_COLUMNS)
                  .in("team_id", nearbyTeamIdList);

              if (nearbyDriversError) {
                nextNearbyMessage = "尚未偵測到可支援的跨區司機。";
              } else {
                nearbyRows = nearbyDriversData || [];
              }
            }
          }
        } else {
          nextNearbyMessage = "缺少下車地點座標，無法搜尋附近小組。";
        }

        const driverIds = Array.from(
          new Set(
            [goDriverRecord?.driver_id, goDriverId]
              .concat(sameTeamRows.map((driver) => driver.driver_id))
              .concat(nearbyRows.map((driver) => driver.driver_id))
              .map(normalizeDriverId)
              .filter(Boolean),
          ),
        );

        let statusMap = new Map();
        if (driverIds.length > 0) {
          const { data: statusRows, error: statusError } = await supabase
            .from("driver_status")
            .select("driver_id, is_online")
            .in("driver_id", driverIds);

          if (!statusError) {
            statusMap = buildDriverStatusMap(statusRows || []);
          }
        }

        const priorityCandidate = goDriverRecord
          ? buildReturnDriverCandidate({
            driver: goDriverRecord,
            member: memberMap.get(goDriverId),
            statusMap,
          })
          : fallbackPriorityDriver;

        const sameTeamCandidates = dedupeDriversById(
          sameTeamRows
            .filter(
              (driver) => normalizeDriverId(driver.driver_id) !== goDriverId,
            )
            .map((driver) =>
              buildReturnDriverCandidate({
                driver,
                member: memberMap.get(normalizeDriverId(driver.driver_id)),
                statusMap,
              }),
            ),
        );

        const excludedDriverIds = new Set(
          [goDriverId]
            .concat(sameTeamCandidates.map((driver) => driver.id))
            .filter(Boolean),
        );

        const nearbyCandidates = dedupeDriversById(
          nearbyRows
            .filter((driver) => {
              const driverId = normalizeDriverId(driver.driver_id);
              return driverId && !excludedDriverIds.has(driverId);
            })
            .map((driver) => {
              const teamMeta = nearbyTeamMeta.get(String(driver.team_id)) || {};
              return buildReturnDriverCandidate({
                driver,
                member: memberMap.get(normalizeDriverId(driver.driver_id)),
                statusMap,
                districtName: teamMeta.district_name || null,
                distanceMeters: teamMeta.distance_meters ?? null,
              });
            })
            .sort((left, right) => {
              const leftDistance = Number.isFinite(left.distance_meters)
                ? left.distance_meters
                : Number.MAX_SAFE_INTEGER;
              const rightDistance = Number.isFinite(right.distance_meters)
                ? right.distance_meters
                : Number.MAX_SAFE_INTEGER;
              return leftDistance - rightDistance;
            }),
        );

        if (!isActive) {
          return;
        }

        setPriorityDriver(priorityCandidate);
        setSameTeamDrivers(sameTeamCandidates);
        setNearbyDrivers(nearbyCandidates);
        setNearbyMessage(
          nextNearbyMessage ||
          (nearbyCandidates.length ? "" : "目前沒有附近司機可指派。"),
        );
      } catch (loadError) {
        console.error("[ReturnAssignmentPanel] load failed", loadError);
        if (!isActive) {
          return;
        }
        setPriorityDriver(fallbackPriorityDriver);
        setError("回程候選司機載入失敗，請稍後再試。");
        setNearbyMessage("尚未偵測到可支援的跨區司機。");
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    };

    loadReturnCandidates();

    return () => {
      isActive = false;
    };
  }, [
    members,
    order.go_trip_driver_id,
    order.go_trip_driver_name,
    order.id,
  ]);

  const handleAssign = (driver, hasConflict) => {
    const targetDriverId = normalizeDriverId(driver.id);
    if (!targetDriverId) {
      return;
    }

    const driverName = driver.raw_name || driver.name || `司機 #${targetDriverId}`;
    const warningText = hasConflict
      ? "\n注意：這位司機目前有時間衝突。"
      : "";
    const action =
      normalizeDriverId(currentDriverId) === targetDriverId
        ? "self_assign"
        : "assign";

    if (
      window.confirm(
        `確定要將回程訂單指派給 ${driverName} 嗎？${warningText}`,
      )
    ) {
      onAssign(order.id, targetDriverId, action);
      onClose();
    }
  };

  return (
    <div className="space-y-5">
      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-6 text-sm text-slate-500">
          載入回程指派資訊中...
        </div>
      ) : null}

      {error ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
          {error}
        </div>
      ) : null}
      <div className="space-y-4 rounded-[28px] border border-slate-200 bg-white p-4 shadow-[0_24px_60px_-36px_rgba(15,23,42,0.35)] sm:p-5">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <Users className="h-4 w-4 text-slate-500" />
            <span>回程指派名單</span>
            總覽
          </div>
        </div>

        <div className="hidden border-b border-white/10 px-5 py-3 text-xs font-semibold tracking-[0.2em] text-slate-400 md:grid md:grid-cols-[minmax(0,1.75fr)_112px_minmax(0,1.3fr)_92px]">
          <div>司機</div>
          <div className="text-center">今日趟次</div>
          <div>時段狀態</div>
          <div className="text-right">操作</div>
        </div>

        <ReturnAssignmentSection
          title={
            <div className="flex items-center gap-2 text-[15px] font-semibold tracking-wide text-slate-100">
              <span className="text-amber-300">去</span>
              <span>原去程司機</span>
            </div>
          }
          description="若原去程司機可接回程，會優先顯示在這裡。"
          emptyText="目前沒有原去程司機資料。"
        >
          {priorityDriver ? (
            <ReturnDriverCard
              driver={priorityDriver}
              order={order}
              isGrabbing={isGrabbing}
              onAssign={handleAssign}
              showConflictInfo
            />
          ) : null}
        </ReturnAssignmentSection>

        <ReturnAssignmentSection
          title={
            <div className="flex items-center gap-2 text-[15px] font-semibold tracking-wide text-slate-100">
              <Users className="h-4 w-4 text-violet-300" />
              <span>同隊候選司機</span>
            </div>
          }
          description="優先顯示與去程司機同隊的可支援司機，方便就近接手。"
          emptyText="目前沒有同隊候選司機。"
        >
          {sameTeamDrivers.map((driver) => (
            <ReturnDriverCard
              key={driver.id}
              driver={driver}
              order={order}
              isGrabbing={isGrabbing}
              onAssign={handleAssign}
              showConflictInfo
            />
          ))}
        </ReturnAssignmentSection>

        <ReturnAssignmentSection
          title={
            <div className="flex items-center gap-2 text-[15px] font-semibold tracking-wide text-slate-100">
              <MapPin className="h-4 w-4 text-fuchsia-300" />
              <span>跨行政區鄰近車隊（約 300-500m）</span>
            </div>
          }
          description="依回程下車地點附近隊伍排序，協助快速找到可支援司機。"
          emptyText={nearbyMessage || "目前沒有附近司機可指派。"}
        >
          {nearbyDrivers.map((driver) => (
            <ReturnDriverCard
              key={driver.id}
              driver={driver}
              order={order}
              isGrabbing={isGrabbing}
              onAssign={handleAssign}
              showNearbyMeta
            />
          ))}
        </ReturnAssignmentSection>
      </div>
    </div>
  );
}

//
function ReturnAssignmentInlinePanel({
  order,
  members,
  currentDriverId,
  isGrabbing,
  onAssign,
  onClose,
}) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [priorityDriver, setPriorityDriver] = useState(null);
  const [sameTeamDrivers, setSameTeamDrivers] = useState([]);
  const [nearbyDrivers, setNearbyDrivers] = useState([]);
  const [nearbyMessage, setNearbyMessage] = useState("");

  useEffect(() => {
    let isActive = true;

    const loadReturnCandidates = async () => {
      setLoading(true);
      setError("");
      setPriorityDriver(null);
      setSameTeamDrivers([]);
      setNearbyDrivers([]);
      setNearbyMessage("");

      const memberMap = new Map(
        (members || []).map((member) => [normalizeDriverId(member.id), member]),
      );
      const goDriverId = normalizeDriverId(order.go_trip_driver_id);
      const fallbackPriorityDriver = goDriverId
        ? buildReturnDriverCandidate({
          driver: {
            driver_id: goDriverId,
            driver_name: order.go_trip_driver_name,
          },
          member: memberMap.get(goDriverId),
          statusMap: new Map(),
        })
        : null;

      if (!isSupabaseConfigured || !supabase) {
        warnMissingSupabaseConfig();
        if (!isActive) return;
        setPriorityDriver(fallbackPriorityDriver);
        setError("尚未設定 Supabase，無法載入附近候選司機。");
        setNearbyMessage("目前沒有同隊司機可指派。");
        setLoading(false);
        return;
      }

      try {
        let goDriverRecord = null;
        if (goDriverId) {
          const { data, error: goDriverError } = await supabase
            .from("drivers")
            .select(RETURN_DRIVER_COLUMNS)
            .eq("driver_id", goDriverId)
            .maybeSingle();
          if (goDriverError) throw goDriverError;
          goDriverRecord = data;
        }

        const { data: rideLocation, error: rideLocationError } = await supabase
          .from("rides")
          .select("dropoff_lng, dropoff_lat")
          .eq("ride_id", order.id)
          .maybeSingle();
        if (rideLocationError) throw rideLocationError;

        let sameTeamRows = [];
        if (goDriverRecord?.team_id) {
          const { data: sameTeamData, error: sameTeamError } = await supabase
            .from("drivers")
            .select(RETURN_DRIVER_COLUMNS)
            .eq("team_id", goDriverRecord.team_id);
          if (sameTeamError) throw sameTeamError;
          sameTeamRows = sameTeamData || [];
        }

        const dropoffLng = Number(rideLocation?.dropoff_lng);
        const dropoffLat = Number(rideLocation?.dropoff_lat);
        const hasDropoffCoordinates =
          Number.isFinite(dropoffLng) && Number.isFinite(dropoffLat);

        const nearbyTeamMeta = new Map();
        const nearbyTeamIds = new Set();
        let nextNearbyMessage = "";
        let nearbyRows = [];

        if (hasDropoffCoordinates) {
          const { data: nearbyTeams, error: nearbyTeamsError } = await supabase.rpc(
            "get_teams_in_donut_radius",
            { dropoff_lng: dropoffLng, dropoff_lat: dropoffLat },
          );

          if (nearbyTeamsError) {
            nextNearbyMessage = "目前沒有同隊司機可指派。";
          } else {
            (nearbyTeams || []).forEach((team) => {
              const teamId = team?.team_id;
              if (
                teamId === null ||
                teamId === undefined ||
                teamId === goDriverRecord?.team_id
              ) {
                return;
              }
              nearbyTeamIds.add(teamId);
              nearbyTeamMeta.set(String(teamId), {
                district_name: team.district_name,
                distance_meters: team.distance_meters,
              });
            });

            const nearbyTeamIdList = Array.from(nearbyTeamIds);
            if (nearbyTeamIdList.length > 0) {
              const { data: nearbyDriversData, error: nearbyDriversError } =
                await supabase
                  .from("drivers")
                  .select(RETURN_DRIVER_COLUMNS)
                  .in("team_id", nearbyTeamIdList);
              if (nearbyDriversError) {
                nextNearbyMessage = "目前沒有同隊司機可指派。";
              } else {
                nearbyRows = nearbyDriversData || [];
              }
            }
          }
        } else {
          nextNearbyMessage = "缺少回程地點座標，無法計算附近組員。";
        }

        const driverIds = Array.from(
          new Set(
            [goDriverRecord?.driver_id, goDriverId]
              .concat(sameTeamRows.map((driver) => driver.driver_id))
              .concat(nearbyRows.map((driver) => driver.driver_id))
              .map(normalizeDriverId)
              .filter(Boolean),
          ),
        );

        let statusMap = new Map();
        if (driverIds.length > 0) {
          const { data: statusRows, error: statusError } = await supabase
            .from("driver_status")
            .select("driver_id, is_online")
            .in("driver_id", driverIds);
          if (!statusError) {
            statusMap = buildDriverStatusMap(statusRows || []);
          }
        }

        const priorityCandidate = goDriverRecord
          ? buildReturnDriverCandidate({
            driver: goDriverRecord,
            member: memberMap.get(goDriverId),
            statusMap,
          })
          : fallbackPriorityDriver;

        const sameTeamCandidates = dedupeDriversById(
          sameTeamRows
            .filter(
              (driver) => normalizeDriverId(driver.driver_id) !== goDriverId,
            )
            .map((driver) =>
              buildReturnDriverCandidate({
                driver,
                member: memberMap.get(normalizeDriverId(driver.driver_id)),
                statusMap,
              }),
            ),
        );

        const excludedDriverIds = new Set(
          [goDriverId]
            .concat(sameTeamCandidates.map((driver) => driver.id))
            .filter(Boolean),
        );

        const nearbyCandidates = dedupeDriversById(
          nearbyRows
            .filter((driver) => {
              const driverId = normalizeDriverId(driver.driver_id);
              return driverId && !excludedDriverIds.has(driverId);
            })
            .map((driver) => {
              const teamMeta = nearbyTeamMeta.get(String(driver.team_id)) || {};
              return buildReturnDriverCandidate({
                driver,
                member: memberMap.get(normalizeDriverId(driver.driver_id)),
                statusMap,
                districtName: teamMeta.district_name || null,
                distanceMeters: teamMeta.distance_meters ?? null,
              });
            })
            .sort((left, right) => {
              const leftDistance = Number.isFinite(left.distance_meters)
                ? left.distance_meters
                : Number.MAX_SAFE_INTEGER;
              const rightDistance = Number.isFinite(right.distance_meters)
                ? right.distance_meters
                : Number.MAX_SAFE_INTEGER;
              return leftDistance - rightDistance;
            }),
        );

        if (!isActive) return;
        setPriorityDriver(priorityCandidate);
        setSameTeamDrivers(sameTeamCandidates);
        setNearbyDrivers(nearbyCandidates);
        setNearbyMessage(
          nextNearbyMessage ||
          (nearbyCandidates.length ? "" : "目前沒有附近組員可指派"),
        );
      } catch (loadError) {
        console.error("[ReturnAssignmentInlinePanel] load failed", loadError);
        if (!isActive) return;
        setPriorityDriver(fallbackPriorityDriver);
        setError("回程候選司機載入失敗，請稍後再試。");
        setNearbyMessage("目前無法載入附近組員");
      } finally {
        if (isActive) setLoading(false);
      }
    };

    loadReturnCandidates();
    return () => {
      isActive = false;
    };
  }, [members, order.go_trip_driver_id, order.go_trip_driver_name, order.id]);

  const handleAssign = (driver, hasConflict) => {
    const targetDriverId = normalizeDriverId(driver.id);
    if (!targetDriverId) return;

    const driverName = driver.raw_name || driver.name || `司機 #${targetDriverId}`;
    const warningText = hasConflict ? "\n注意：這位司機目前有時間衝突。" : "";
    const action =
      normalizeDriverId(currentDriverId) === targetDriverId
        ? "self_assign"
        : "assign";

    if (
      window.confirm(`確定要把回程訂單指派給 ${driverName} 嗎？${warningText}`)
    ) {
      onAssign(order.id, targetDriverId, action);
      onClose();
    }
  };

  return (
    <div className="space-y-4 rounded-[28px] border border-slate-200 bg-white p-4 shadow-[0_24px_60px_-36px_rgba(15,23,42,0.35)] sm:p-5">
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2 text-lg font-bold text-slate-900">
          <Users className="h-4 w-4 text-slate-500" />
          <span>重新指派回程司機</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50"
        >
          關閉
        </button>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-6 text-sm text-slate-500">
          載入回程指派資訊中...
        </div>
      ) : null}

      {error ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
          {error}
        </div>
      ) : null}

      <ReturnAssignmentSection
        title={
          <div className="flex items-center gap-2 text-[15px] font-semibold tracking-wide text-slate-800">
            <span className="text-amber-500">去</span>
            <span>原去程司機</span>
          </div>
        }
        description="若原去程司機可接回程，會優先顯示在這裡。"
        emptyText="目前暫無可優先指派司機。"
      >
        {priorityDriver ? (
          <ReturnAssignmentTable>
            <ReturnDriverTableRow
              driver={priorityDriver}
              order={order}
              isGrabbing={isGrabbing}
              onAssign={handleAssign}
              showConflictInfo
            />
          </ReturnAssignmentTable>
        ) : null}
      </ReturnAssignmentSection>

      <ReturnAssignmentSection
        title={
          <div className="flex items-center gap-2 text-[15px] font-semibold tracking-wide text-slate-800">
            <Users className="h-4 w-4 text-slate-500" />
            <span>同隊組員</span>
          </div>
        }
        description="先列出同隊可支援的組員，方便由原隊伍優先承接。"
        emptyText="目前沒有同隊組員可指派。"
      >
        {sameTeamDrivers.length ? (
          <ReturnAssignmentTable>
            {sameTeamDrivers.map((driver) => (
              <ReturnDriverTableRow
                key={driver.id}
                driver={driver}
                order={order}
                isGrabbing={isGrabbing}
                onAssign={handleAssign}
                showConflictInfo
              />
            ))}
          </ReturnAssignmentTable>
        ) : null}
      </ReturnAssignmentSection>

      <ReturnAssignmentSection
        title={
          <div className="flex items-center gap-2 text-[15px] font-semibold tracking-wide text-slate-800">
            <MapPin className="h-4 w-4 text-fuchsia-500" />
            <span>附近組員</span>
          </div>
        }
        description="依回程下車地點周邊隊伍排序，補位時可快速查看。"
        emptyText={nearbyMessage || "目前沒有附近組員可指派"}
      >
        {nearbyDrivers.length ? (
          <ReturnAssignmentTable>
            {nearbyDrivers.map((driver) => (
              <ReturnDriverTableRow
                key={driver.id}
                driver={driver}
                order={order}
                isGrabbing={isGrabbing}
                onAssign={handleAssign}
                showNearbyMeta
              />
            ))}
          </ReturnAssignmentTable>
        ) : null}
      </ReturnAssignmentSection>
    </div>
  );
}

function AssignmentModal({
  isOpen,
  onClose,
  title,
  children,
  maxWidthClass = "max-w-6xl",
}) {
  useEffect(() => {
    if (!isOpen) return undefined;

    const originalOverflow = document.body.style.overflow;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-[220] flex items-center justify-center p-4 sm:p-6">
      <button
        type="button"
        aria-label="Close assignment modal"
        className="absolute inset-0 bg-slate-950/45 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <div
        className={`relative z-[221] flex max-h-[88vh] w-full ${maxWidthClass} flex-col overflow-hidden rounded-[28px] border border-slate-200/80 bg-white shadow-[0_35px_90px_-25px_rgba(15,23,42,0.35)] ring-1 ring-slate-100`}
      >
        <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-6">
          <div>
            <h3 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <Users className="h-4 w-4 text-slate-500" />
              {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50"
          >
            關閉
          </button>
        </div>

        <div className="overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">
          {children}
        </div>
      </div>
    </div>,
    document.body,
  );
}

function OrderCard({
  order,
  members,
  grabbing,
  onGrab,
  onRelease,
  currentDriverId,
  zIndex = 1,
}) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isAssignPanelOpen, setIsAssignPanelOpen] = useState(false);
  const purpose = getPurposeTag(order.ride_purpose);
  const isGrabbing = grabbing === order.id;
  const rejectedCount = (order.assignment_logs || []).filter(
    (l) => l.status === "rejected",
  ).length;
  const isReassign = order.order_type === "team_assist";
  const isReturn = order.order_type === "return_trip";
  const showRejectionInfo = isReassign || isReturn;
  const isClaimed = Boolean(order.is_claimed_by_current_team);
  const canClaim = Boolean(order.can_claim);
  const canAssign = Boolean(order.can_assign);
  const canRelease = Boolean(order.can_release);
  const isClaimStage =
    order.order_type === "new_match" && canClaim && !canAssign;
  const currentLeader = members.find((member) => member.id === currentDriverId);
  const leaderScheduleStatus = currentLeader
    ? getMemberScheduleConflict(currentLeader, order)
    : null;
  const leaderHasConflict =
    !isClaimStage && Boolean(leaderScheduleStatus?.conflictRide);
  const releaseProgressText =
    order.order_type === "new_match" && order.district_team_count
      ? `已釋出 ${order.released_team_count || 0}/${order.district_team_count} 個小組`
      : null;

  return (
    <div
      className={`group relative bg-white rounded-2xl shadow-md border transition-all duration-300 hover:shadow-lg ${isReturn
        ? "border-teal-200 ring-1 ring-teal-400/20 before:absolute before:inset-y-0 before:left-0 before:w-2 before:bg-gradient-to-b before:from-teal-400 before:to-emerald-500"
        : isReassign
          ? "border-orange-200 ring-1 ring-orange-400/20 before:absolute before:inset-y-0 before:left-0 before:w-2 before:bg-gradient-to-b before:from-orange-400 before:to-amber-500"
          : "border-slate-200 before:absolute before:inset-y-0 before:left-0 before:w-2 before:bg-gradient-to-b before:from-blue-500 before:to-indigo-500"
        }`}
      style={{ zIndex }}
    >
      {/* */}
      <div
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex justify-between items-center gap-4 p-4 pl-8 cursor-pointer hover:bg-slate-50/50 transition-colors"
      >
        <div className="flex items-center gap-5 flex-nowrap flex-1 min-w-0 overflow-x-auto">
          {/* ID & Status */}
          <span className="text-slate-900 font-bold font-mono text-base">
            #{order.id}
          </span>
          {isReturn ? (
            <span className="px-2.5 py-1 rounded border shadow-sm text-xs font-bold border-teal-200 bg-teal-100 text-teal-800 flex items-center gap-1.5 whitespace-nowrap">
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-teal-600"></span>
              </span>
              回程
            </span>
          ) : isReassign ? (
            <span className="px-2.5 py-1 rounded border shadow-sm text-xs font-bold border-orange-200 bg-orange-100 text-orange-800 flex items-center gap-1.5 whitespace-nowrap">
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-orange-600"></span>
              </span>
              待重新指派
            </span>
          ) : (
            <span className="px-2.5 py-1 rounded border shadow-sm text-xs font-bold border-blue-200 bg-blue-100 text-blue-800 flex items-center gap-1.5 whitespace-nowrap">
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-600"></span>
              </span>
              新媒合
            </span>
          )}
          {showRejectionInfo && rejectedCount > 0 && (
            <span className="px-2.5 py-1 rounded border shadow-sm text-xs font-bold border-rose-200 bg-rose-100 text-rose-800 flex items-center gap-1 whitespace-nowrap shrink-0">
              ⚠️ 已被拒 {rejectedCount} 次
            </span>
          )}
          {isClaimed && (
            <span className="px-2.5 py-1 rounded border shadow-sm text-xs font-bold border-indigo-200 bg-indigo-100 text-indigo-800 whitespace-nowrap shrink-0">
              本組已拿單
            </span>
          )}

          {/* Passenger */}
          <div className="flex items-center gap-1.5 text-base whitespace-nowrap">
            <User className="w-4 h-4 text-slate-500 shrink-0" />
            <span className="text-slate-900 font-bold">
              {order.passenger}
            </span>
          </div>

          {/* Date */}
          <div className="flex items-center gap-1.5 text-base whitespace-nowrap">
            <Calendar className="w-4 h-4 text-slate-500 shrink-0" />
            <span className="text-slate-900 font-bold">預約日期</span>
            <span className="font-bold text-slate-800">{order.date}</span>
          </div>

          {/* Time */}
          <div className="flex items-center gap-1.5 text-base whitespace-nowrap">
            <Clock className="w-4 h-4 text-slate-500 shrink-0" />
            <span className="text-slate-900 font-bold">預約時間</span>
            <span className="font-bold text-slate-800">{order.time}</span>
          </div>
        </div>

        {/* */}
        <div className="flex items-center gap-3 shrink-0 pl-4">
          {order.is_subsidized ? (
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
            className={`w-5 h-5 text-slate-400 transition-transform ${isExpanded ? "rotate-180" : ""
              }`}
          />
        </div>
      </div>

      {/* */}
      {isExpanded && (
        <div className="flex flex-col lg:flex-row lg:items-stretch gap-8 p-6 pl-8 border-t border-slate-100 bg-slate-50/30">
          <div className="flex-1 space-y-5">
            {/* */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 gap-4 mb-4">
              <div className="space-y-1">
                <div className="text-xs text-slate-500 font-bold uppercase tracking-wider flex items-center gap-1">
                  <User className="w-3.5 h-3.5" /> 乘客姓名
                </div>
                <div className="text-base font-bold text-slate-900">
                  {order.passenger}
                </div>
              </div>

              <div className="space-y-1">
                <div className="text-xs text-slate-500 font-bold uppercase tracking-wider flex items-center gap-1">
                  乘客電話
                </div>
                <div className="text-base font-bold text-slate-900">
                  {order.passenger_phone || "無"}
                </div>
              </div>

              <div className="space-y-1">
                <div className="text-xs text-slate-500 font-bold uppercase tracking-wider flex items-center gap-1">
                  <Stethoscope className="w-3.5 h-3.5" /> 乘車用途
                </div>
                <div className="text-base font-bold text-slate-900">
                  {purpose.label
                    .replace("🏥 ", "")
                    .replace("🚶 ", "")
                    .replace("🏷️ ", "")}
                </div>
              </div>
              <div className="space-y-1">
                <div className="text-xs text-slate-500 font-bold uppercase tracking-wider flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> {"\u8a02\u55ae\u6210\u7acb\u6642\u9593"}
                </div>
                <div className="text-base font-bold text-slate-900">
                  {formatCreatedAt(order.created_at)}
                </div>
              </div>


              <div className="space-y-1">
                <div className="text-xs text-slate-500 font-bold uppercase tracking-wider flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" /> 預約日期
                </div>
                <div className="text-base font-bold text-slate-900">
                  {order.date}
                </div>
              </div>

              <div className="space-y-1">
                <div className="text-xs text-slate-500 font-bold uppercase tracking-wider flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> 預約時間
                </div>
                <div className="text-base font-bold text-slate-900">
                  {order.time}
                </div>
              </div>

              <div className="space-y-1">
                <div className="text-xs text-slate-500 font-bold uppercase tracking-wider flex items-center gap-1">
                  <Users className="w-3.5 h-3.5" /> 陪同者/電話
                </div>
                <div className="text-base font-bold text-slate-900">
                  {`${order.companion_name || (order.companion_id ? `陪同者 #${order.companion_id}` : "無")} / ${order.companion_phone || "無"}`}
                </div>
              </div>

              <div className="space-y-1">
                <div className="text-xs text-slate-500 font-bold uppercase tracking-wider flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" /> {"\u5176\u4ed6\u5099\u8a3b"}
                </div>
                <div className="text-base font-bold text-slate-900">
                  {order.note || "\u7121"}
                </div>
              </div>

              <div className="space-y-1">
                <div className="text-xs text-slate-500 font-bold uppercase tracking-wider flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" /> {"\u722c\u68af\u6a5f\u670d\u52d9"}
                </div>
                <div className="text-base font-bold text-slate-900">
                  {order.need_stair === null || order.need_stair === undefined
                    ? "\u672a\u586b\u5beb"
                    : order.need_stair
                      ? "\u9700\u8981"
                      : "\u4e0d\u9700\u8981"}
                </div>
              </div>

              {isReturn && (
                <div className="space-y-1">
                  <div className="text-xs text-slate-500 font-bold uppercase tracking-wider flex items-center gap-1">
                    <User className="w-3.5 h-3.5" /> 去程司機
                  </div>
                  <div className="text-base font-bold text-slate-900">
                    {order.go_trip_driver_name
                      ? `${order.go_trip_driver_name} (ID: ${order.go_trip_driver_id})`
                      : "未指派"}
                  </div>
                </div>
              )}
            </div>

            {/* */}
            <div className="relative pl-2 pb-2 mb-2">
              {/* Timeline Line */}
              <div className="absolute left-[15px] top-6 bottom-12 w-0.5 bg-slate-300" />

              {/* Pickup */}
              <div className="relative flex items-start gap-4 mb-4">
                <div className="relative z-10 w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center border-2 border-blue-500 mt-1 flex-shrink-0">
                  <span className="text-blue-700 font-bold text-xs">上</span>
                </div>
                <div className="flex-1 bg-slate-50 rounded-xl p-4 border border-slate-200 hover:border-blue-300 transition-colors">
                  <p className="text-sm font-bold text-blue-600 mb-1 flex items-center gap-1">
                    上車地點
                  </p>
                  <p className="text-lg font-bold text-slate-900 leading-snug">
                    {order.pickup}
                  </p>
                  {order.pickup_description && (
                    <div className="text-slate-500 mt-1 text-sm font-medium bg-white inline-block px-2 py-0.5 rounded border border-slate-100 shadow-sm">
                      說明：{order.pickup_description}
                    </div>
                  )}
                </div>
              </div>

              {/* Dropoff */}
              <div className="relative flex items-start gap-4">
                <div className="relative z-10 w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center border-2 border-orange-500 mt-1 flex-shrink-0">
                  <span className="text-orange-700 font-bold text-xs">下</span>
                </div>
                <div className="flex-1 bg-slate-50 rounded-xl p-4 border border-slate-200 hover:border-orange-300 transition-colors">
                  <p className="text-sm font-bold text-orange-600 mb-1 flex items-center gap-1">
                    下車地點
                  </p>
                  <p className="text-lg font-bold text-slate-900 leading-snug">
                    {order.dropoff}
                  </p>
                  {order.dropoff_description && (
                    <div className="text-slate-500 mt-1 text-sm font-medium bg-white inline-block px-2 py-0.5 rounded border border-slate-100 shadow-sm">
                      說明：{order.dropoff_description}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* */}
            {showRejectionInfo && rejectedCount > 0 ? (
              <div className="bg-orange-50/80 border border-orange-200/60 rounded-xl p-3.5 text-sm text-orange-800 shadow-sm w-full shrink-0 mt-2">
                <div className="flex items-center gap-2 font-bold mb-2">
                  <svg
                    className="w-4 h-4 text-orange-500"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                      clipRule="evenodd"
                    ></path>
                  </svg>
                  司機拒單紀錄（{rejectedCount} 次）
                </div>
                <div className="pl-6 space-y-2.5 max-h-32 overflow-y-auto pr-1">
                  {(order.assignment_logs || [])
                    .filter((l) => l.status === "rejected")
                    .map((log) => (
                      <div
                        key={log.assignment_id}
                        className="text-orange-700/90 leading-snug"
                      >
                        <div className="font-semibold">
                          {log.driver__driver_name || "未知司機"}{" "}
                          <span className="text-orange-900/40 text-[10px] font-normal">
                            (ID: {log.driver_id})
                          </span>
                        </div>
                        {log.rejection_reason && (
                          <div className="text-orange-950 bg-white/70 px-3 py-2 rounded-lg mt-1.5 font-bold text-sm border border-orange-200/60 shadow-sm">
                            {log.rejection_reason}
                          </div>
                        )}
                      </div>
                    ))}
                </div>
              </div>
            ) : isReassign && order.preferred_driver_name ? (
              <div className="bg-orange-50/80 border border-orange-200/60 rounded-xl p-3.5 text-sm text-orange-800 shadow-sm w-full shrink-0 flex items-center justify-between mt-2">
                <div className="flex items-center gap-2 font-bold mb-1">
                  <svg
                    className="w-4 h-4 text-orange-500"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                      clipRule="evenodd"
                    ></path>
                  </svg>
                  原指定司機拒單
                </div>
                <div className="pl-6 text-orange-700/80">
                  {order.preferred_driver_name}{" "}
                  <span className="text-orange-900/40 text-xs ml-1 font-normal">
                    (ID: {order.preferred_driver_id})
                  </span>
                </div>
              </div>
            ) : null}

            {/* */}
            <div className="flex items-center gap-2 text-xs font-medium text-slate-400 bg-slate-50 px-3 py-2 rounded-lg w-fit">
              <svg
                className="w-4 h-4 text-slate-300"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                ></path>
              </svg>
              內部狀態：{order.assigned_to}
            </div>
            {releaseProgressText && (
              <div className="text-xs font-medium text-slate-500 bg-slate-100 px-3 py-2 rounded-lg w-fit">
                {releaseProgressText}
              </div>
            )}
          </div>

          {/* */}
          <div className="relative shrink-0 flex flex-col justify-center lg:w-72">
            <div className="bg-slate-50/80 p-5 rounded-2xl border border-slate-100/80 shadow-inner h-full flex flex-col justify-start space-y-5">
              {isClaimStage && (
                <div className="rounded-xl border border-blue-100 bg-blue-50/80 p-4 text-sm text-blue-900">
                  <p className="font-bold">這筆訂單還沒被任何小組拿下</p>
                  <p className="mt-1 text-blue-700">請先由組長拿單，拿下後才能決定</p>
                  <p className="text-blue-700">分配給組員或自己接單</p>
                </div>
              )}
              {/* */}
              <div
                className={`flex flex-col justify-center ${isClaimStage ? "" : "min-h-[220px]"
                  }`}
              >
                {!isClaimStage && leaderScheduleStatus && (
                  <div className="mb-3">
                    <span
                      className={`inline-flex min-h-[40px] w-full items-center justify-center rounded-xl px-3 py-2 text-[13px] font-bold whitespace-normal break-words shadow-sm ${leaderScheduleStatus.conflictRide
                        ? "border border-orange-200 bg-orange-50 text-orange-700"
                        : "border border-emerald-200 bg-emerald-50 text-emerald-700"
                        }`}
                    >
                      {formatTime(leaderScheduleStatus.orderTimeValue)}{" "}
                      {leaderScheduleStatus.conflictRide ? "有行程" : "無行程"}
                    </span>
                  </div>
                )}
                <button
                  onClick={() => {
                    if (leaderHasConflict) return;
                    const actionText = isClaimStage
                      ? "先搶下此單"
                      : isReassign || isReturn
                        ? "重新指派給組員"
                        : "我要接單";
                    if (
                      window.confirm(
                        isClaimStage
                          ? "確定要先搶下這筆訂單嗎？\n搶單成功後，之後仍可再指派給其他組員。"
                          : `確定要執行「${actionText}」嗎？\n(司機 ID: ${currentDriverId})`,
                      )
                    ) {
                      onGrab(
                        order.id,
                        currentDriverId,
                        isClaimStage ? "claim" : "self_assign",
                      );
                    }
                  }}
                  disabled={isGrabbing || leaderHasConflict}
                  className={`group relative w-full overflow-hidden rounded-xl font-bold text-white shadow-lg transition-all duration-300 ${isGrabbing || leaderHasConflict
                    ? "bg-slate-300 shadow-none cursor-not-allowed"
                    : isReturn
                      ? "bg-gradient-to-r from-teal-500 to-emerald-500 hover:shadow-teal-500/30 hover:-translate-y-0.5"
                      : isReassign
                        ? "bg-gradient-to-r from-orange-500 to-amber-500 hover:shadow-orange-500/30 hover:-translate-y-0.5"
                        : "bg-gradient-to-r from-blue-600 to-indigo-600 hover:shadow-indigo-500/30 hover:-translate-y-0.5"
                    }`}
                >
                  <div
                    className={`absolute inset-0 w-full h-full bg-white/20 translate-y-full transition-transform duration-300 ease-out group-hover:translate-y-0`}
                  ></div>
                  <div className="relative py-3.5 px-4 flex items-center justify-center gap-2">
                    {isGrabbing ? (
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
                    ) : isClaimStage ? (
                      <>
                        <svg
                          className="w-5 h-5 shrink-0 group-hover:animate-bounce"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2.5"
                            d="M13 10V3L4 14h7v7l9-11h-7z"
                          ></path>
                        </svg>
                        先拿下訂單
                      </>
                    ) : leaderHasConflict ? (
                      <>
                        <svg
                          className="w-5 h-5 shrink-0"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2.5"
                            d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                          ></path>
                        </svg>
                        該時段有行程
                      </>
                    ) : isReassign || isReturn ? (
                      <>
                        <svg
                          className="w-5 h-5 shrink-0"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2.5"
                            d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                          ></path>
                        </svg>
                        我要接單
                      </>
                    ) : (
                      <>
                        <svg
                          className="w-5 h-5 shrink-0 group-hover:animate-bounce"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2.5"
                            d="M13 10V3L4 14h7v7l9-11h-7z"
                          ></path>
                        </svg>
                        我要接單
                      </>
                    )}
                  </div>
                </button>
              </div>

              {!isClaimStage && (
                <>
                  <div className="relative flex items-center py-2">
                    <div className="flex-grow border-t border-slate-200"></div>
                    <span className="flex-shrink-0 mx-3 text-xs font-bold text-slate-400 uppercase tracking-widest bg-slate-50 px-2">
                      OR
                    </span>
                    <div className="flex-grow border-t border-slate-200"></div>
                  </div>

                  {/* */}
                  <div className="space-y-2">
                    <label className="flex items-center gap-1.5 text-xs font-bold text-slate-600">
                      <svg
                        className="w-4 h-4 text-slate-400"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2"
                          d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
                        ></path>
                      </svg>
                      重新指派給組員
                    </label>

                    <div className="relative mt-3">
                      <button
                        type="button"
                        onClick={() => setIsAssignPanelOpen(true)}
                        className="flex w-full items-center justify-between rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-bold text-slate-700 shadow-[0_10px_30px_-12px_rgba(15,23,42,0.25)] transition-all hover:bg-slate-50"
                      >
                        <span className="flex items-center gap-2">
                          <Users className="h-4 w-4 text-slate-500" />
                          指派給組員
                        </span>
                        <ChevronDown
                          className={`h-4 w-4 text-slate-400 transition-transform ${isAssignPanelOpen ? "rotate-180" : ""
                            }`}
                        />
                      </button>

                      {!isClaimStage && (
                        <AssignmentModal
                          isOpen={isAssignPanelOpen}
                          onClose={() => setIsAssignPanelOpen(false)}
                          title={
                            isReassign || isReturn
                              ? "重新指派給組員"
                              : "指派給組員"
                          }
                          maxWidthClass={isReturn ? "max-w-6xl" : "max-w-5xl"}
                        >
                          {isReturn ? (
                            <ReturnAssignmentInlinePanel
                              order={order}
                              members={members}
                              currentDriverId={currentDriverId}
                              isGrabbing={isGrabbing}
                              onAssign={onGrab}
                              onClose={() => setIsAssignPanelOpen(false)}
                            />
                          ) : (
                            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                              <table className="w-full table-fixed text-sm text-center">
                                <colgroup>
                                  <col className="w-[22%]" />
                                  <col className="w-[10%]" />
                                  <col className="w-[18%]" />
                                  <col className="w-[26%]" />
                                  <col className="w-[12%]" />
                                  <col className="w-[12%]" />
                                </colgroup>
                                <thead className="sticky top-0 z-10 border-b border-slate-100 bg-slate-50 text-[13px] text-slate-500">
                                  <tr>
                                    <th className="px-4 py-3 font-semibold text-left">司機</th>
                                    <th className="px-3 py-3 font-semibold">今日趟次</th>
                                    <th className="px-4 py-3 font-semibold">時段狀態</th>
                                    <th className="px-4 py-3 font-semibold">備註</th>
                                    <th className="px-3 py-3 font-semibold">爬梯機</th>
                                    <th className="px-3 py-3 font-semibold">操作</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 bg-white align-top">
                                  {members
                                    .filter((m) => m.id !== currentDriverId)
                                    .map((m) => {
                                      const { conflictRide, orderTimeValue } =
                                        getMemberScheduleConflict(m, order);
                                      const tripCount = m.today_trip_count || 0;
                                      const hasStairClimber = hasStairClimberCapability(m);

                                      return (
                                        <tr
                                          key={m.id}
                                          className="transition-colors hover:bg-slate-50/70"
                                        >
                                          <td className="px-4 py-4 text-left">
                                            <div className="flex items-center gap-2">
                                              <div
                                                className={`mt-1 h-2 w-2 shrink-0 rounded-full ${m.status === "online"
                                                  ? "bg-emerald-400 shadow-[0_0_4px_rgba(52,211,153,0.6)]"
                                                  : "bg-slate-300"
                                                  }`}
                                              ></div>
                                              <div className="min-w-0">
                                                <div className="break-words font-bold text-slate-800">
                                                  {m.name}
                                                </div>
                                                <div className="mt-1 text-xs text-slate-400">
                                                  {getDriverStatusText(m.status)}
                                                </div>
                                              </div>
                                            </div>
                                          </td>
                                          <td className="px-3 py-4">
                                            <span className="inline-flex items-center justify-center rounded-[8px] bg-slate-100 px-3 py-1 text-xs font-bold text-slate-500">
                                              {tripCount} 趟
                                            </span>
                                          </td>
                                          <td className="px-4 py-4">
                                            <span
                                              className={`inline-flex min-h-[44px] w-full items-center justify-center rounded-md px-3 py-2 text-[13px] font-bold whitespace-normal break-words ${conflictRide
                                                ? "border border-orange-200 bg-orange-50 text-orange-700"
                                                : "border border-emerald-200 bg-emerald-50 text-emerald-700"
                                                }`}
                                            >
                                              {formatTime(orderTimeValue)}{" "}
                                              {conflictRide ? "有行程" : "無行程"}
                                            </span>
                                          </td>
                                          <td className="px-4 py-4 text-left">
                                            {m.notes ? (
                                              <div
                                                className="text-[12px] leading-6 text-slate-600 whitespace-normal break-words"
                                                title={m.notes}
                                              >
                                                {m.notes}
                                              </div>
                                            ) : (
                                              <span className="text-xs text-slate-400">-</span>
                                            )}
                                          </td>
                                          <td className="px-3 py-4">
                                            <span
                                              className={`inline-flex max-w-full items-center justify-center rounded-full px-2.5 py-1 text-[11px] font-bold border whitespace-normal break-words ${hasStairClimber
                                                ? order.need_stair
                                                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                                  : "border-sky-200 bg-sky-50 text-sky-700"
                                                : order.need_stair
                                                  ? "border-rose-200 bg-rose-50 text-rose-700"
                                                  : "border-slate-200 bg-slate-50 text-slate-500"
                                                }`}
                                            >
                                              {hasStairClimber ? "有" : "無"}
                                            </span>
                                          </td>
                                          <td className="px-3 py-4">
                                            <button
                                              disabled={isGrabbing || Boolean(conflictRide)}
                                              onClick={() => {
                                                if (conflictRide) return;
                                                if (
                                                  window.confirm(
                                                    conflictRide
                                                      ? `確定要將這筆訂單指派給【${m.raw_name || m.name}】嗎？\n⚠️ 注意：這位司機目前有時間衝突。\n\n`
                                                      : `確定要將這筆訂單指派給【${m.raw_name || m.name}】嗎？`
                                                  )
                                                ) {
                                                  onGrab(order.id, m.id, "assign");
                                                  setIsAssignPanelOpen(false);
                                                }
                                              }}
                                              className={`w-full rounded-lg py-2 text-[13px] font-bold transition-colors shadow-sm disabled:opacity-50 ${conflictRide
                                                ? "border border-slate-200 bg-slate-100 text-slate-400"
                                                : "border border-[#1e293b] bg-[#1e293b] text-white hover:bg-[#0f172a]"
                                                }`}
                                            >
                                              {conflictRide ? "無法指派" : "指派"}
                                            </button>
                                          </td>
                                        </tr>
                                      );
                                    })}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </AssignmentModal>
                      )}
                    </div>
                  </div>
                </>
              )}

              {/* */}
              {canRelease && (
                <div className="pt-2">
                  <button
                    onClick={() => {
                      if (
                        window.confirm(
                          "確定要釋出這筆訂單嗎？\n釋出後其他尚未取得訂單的鄰近小組可繼續接單。",
                        )
                      ) {
                        onRelease(order.id);
                      }
                    }}
                    className="w-full py-2.5 rounded-xl text-sm font-bold transition-all border border-rose-200 text-rose-600 bg-white shadow-sm hover:bg-rose-50 hover:border-rose-300 flex items-center justify-center gap-2 group"
                  >
                    <svg
                      className="w-4 h-4 transition-transform group-hover:-rotate-180 duration-500"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                      ></path>
                    </svg>
                    釋出訂單
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

//
export default function Dispatch() {
  const [grabOrders, setGrabOrders] = useState([]);
  const [reassignOrders, setReassignOrders] = useState([]);
  const [returnOrders, setReturnOrders] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [grabbing, setGrabbing] = useState(null);
  const [activeTab, setActiveTab] = useState("grab");

  const { user, isLoggedIn } = useAuth();
  const CURRENT_DRIVER_ID = isLoggedIn
    ? user?.driver_id || user?.driver_profile_id
    : null;

  //
  const fetchData = async () => {
    if (!CURRENT_DRIVER_ID) {
      setError("請先登入組長帳號。");
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      setError(null);

      const res = await axios.get(
        `http://127.0.0.1:8000/api/team-dispatch/?driver_id=${CURRENT_DRIVER_ID}`,
      );

      setGrabOrders(res.data.grab_orders || []);
      setReassignOrders(res.data.reassign_orders || []);
      setReturnOrders(res.data.return_orders || []);
      setMembers(res.data.members);
    } catch (err) {
      console.error(err);
      if (err.response && err.response.status === 403) {
        setError(
          "權限不足：您 (ID: " +
          CURRENT_DRIVER_ID +
          ") 不是組長，無法檢視此頁面。",
        );
      } else {
        setError("無法載入資料，請確認後端服務是否正常啟動。");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [CURRENT_DRIVER_ID]);

  // Auto-refresh when rides table changes in Supabase Realtime
  useRidesRealtime(fetchData);

  //
  const handleGrab = async (rideId, targetDriverId, action = "assign") => {
    try {
      setGrabbing(rideId);
      const payload = {
        ride_id: rideId,
        leader_id: CURRENT_DRIVER_ID,
        action,
      };
      if (targetDriverId) {
        payload.driver_id = targetDriverId;
      }

      await axios.patch("http://127.0.0.1:8000/api/team-dispatch/assign/", payload);

      // alert("操作成功");
      fetchData();
    } catch (err) {
      console.error(err);
      if (err.response && err.response.status === 409) {
        alert(`⚠️ ${err.response?.data?.error || "此訂單已被其他組搶走或發生衝突！"}`);
        fetchData();
      } else {
        alert("操作失敗：" + (err.response?.data?.error || "未知錯誤"));
      }
    } finally {
      setGrabbing(null);
    }
  };

  //
  const handleRelease = async (rideId) => {
    try {
      await axios.post("http://127.0.0.1:8000/api/team-dispatch/release/", {
        ride_id: rideId,
        leader_id: CURRENT_DRIVER_ID,
      });
      // alert("已釋出訂單");
      fetchData();
    } catch (err) {
      console.error(err);
      alert("釋出失敗：" + (err.response?.data?.error || "未知錯誤"));
    }
  };

  const currentOrders = activeTab === "grab" ? grabOrders : activeTab === "return" ? returnOrders : reassignOrders;

  //
  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-8">
      <div className="max-w-5xl mx-auto">
        {/* */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <svg
                className="w-6 h-6 text-blue-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2.5"
                  d="M13 10V3L4 14h7v7l9-11h-7z"
                ></path>
              </svg>
              接單管理
            </h1>
            <p className="text-slate-600 text-sm mt-1.5 flex items-center gap-1.5">
              <svg
                className="w-4 h-4 text-slate-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M5.121 17.804A13.937 13.937 0 0112 16c2.5 0 4.847.655 6.879 1.804M15 10a3 3 0 11-6 0 3 3 0 016 0zm6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                ></path>
              </svg>
              目前身分：
              <span className="font-mono bg-white text-slate-600 border border-slate-200 px-2 py-0.5 rounded shadow-sm font-medium">
                Driver ID: {CURRENT_DRIVER_ID} (組長)
              </span>
            </p>
          </div>
          <button
            onClick={fetchData}
            className="flex items-center gap-1.5 bg-white hover:bg-slate-50 text-slate-600 border border-slate-200 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors shadow-sm"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
              ></path>
            </svg>
            同步資料
          </button>
        </div>

        {/* */}
        {error ? (
          <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-lg mb-6 flex items-start gap-3">
            <svg
              className="w-5 h-5 shrink-0 mt-0.5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              ></path>
            </svg>
            <div className="font-medium text-sm">{error}</div>
          </div>
        ) : null}

        {/* */}
        {!loading && members.length > 0 && (
          <div className="mb-6">
            <h3 className="text-[11px] font-bold text-slate-500 mb-3 uppercase tracking-wider flex items-center gap-1.5">
              <svg
                className="w-3.5 h-3.5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                ></path>
              </svg>
              團隊狀態
            </h3>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {members.map((member) => (
                <div
                  key={member.id}
                  className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm flex flex-col gap-2"
                >
                  <div className="flex justify-between items-start">
                    <div className="font-semibold text-slate-800 text-sm truncate pr-2">
                      {member.name}
                    </div>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-medium shrink-0 flex items-center gap-1 ${getDriverStatusColor(
                        member.status,
                      )}`}
                    >
                      {member.status === "online" && (
                        <span className="w-1 h-1 rounded-full bg-emerald-500"></span>
                      )}
                      {getDriverStatusText(member.status)}
                    </span>
                  </div>
                  <div className="text-xs font-mono text-slate-500 bg-slate-50 px-1.5 py-0.5 rounded w-fit">
                    ID: {member.id}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* */}
        <div className="flex items-center gap-1 mb-6 bg-white p-1 rounded-lg border border-slate-200 w-fit">
          <button
            onClick={() => setActiveTab("grab")}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-md text-sm font-semibold transition-colors ${activeTab === "grab"
              ? "bg-blue-600 text-white shadow-sm"
              : "text-slate-600 hover:bg-slate-100"
              }`}
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M13 10V3L4 14h7v7l9-11h-7z"
              ></path>
            </svg>
            媒合服務(無指定司機)
            <span
              className={`ml-1 px-1.5 py-0.5 rounded-full text-xs font-bold ${activeTab === "grab"
                ? "bg-blue-500 text-white"
                : "bg-slate-200 text-slate-600"
                }`}
            >
              {grabOrders.length}
            </span>
          </button>
          <button
            onClick={() => setActiveTab("reassign")}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-md text-sm font-semibold transition-colors ${activeTab === "reassign"
              ? "bg-orange-500 text-white shadow-sm"
              : "text-slate-600 hover:bg-slate-100"
              }`}
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
              ></path>
            </svg>
            小組互助(指定司機)
            <span
              className={`ml-1 px-1.5 py-0.5 rounded-full text-xs font-bold ${activeTab === "reassign"
                ? "bg-orange-400 text-white"
                : "bg-slate-200 text-slate-600"
                }`}
            >
              {reassignOrders.length}
            </span>
          </button>
          <button
            onClick={() => setActiveTab("return")}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-md text-sm font-semibold transition-colors ${activeTab === "return"
              ? "bg-teal-600 text-white shadow-sm"
              : "text-slate-600 hover:bg-slate-100"
              }`}
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6"
              ></path>
            </svg>
            回程訂單
            <span
              className={`ml-1 px-1.5 py-0.5 rounded-full text-xs font-bold ${activeTab === "return"
                ? "bg-teal-500 text-white"
                : "bg-slate-200 text-slate-600"
                }`}
            >
              {returnOrders.length}
            </span>
          </button>
        </div>

        {/* */}
        {loading ? (
          <div className="text-center py-10 text-slate-500 text-sm font-medium">
            同步資料中...
          </div>
        ) : currentOrders.length === 0 ? (
          <div className="bg-white p-12 rounded-xl shadow-sm border border-slate-200 text-center">
            <h3 className="text-lg font-medium text-slate-800">
              {activeTab === "grab"
                ? "目前沒有可拿單或待分配的媒合訂單"
                : activeTab === "return"
                  ? "目前沒有回程訂單"
                  : "目前沒有待重新指派的訂單"}
            </h3>
            <p className="text-slate-500 text-sm mt-1">
              請稍後再回來查看，或點擊上方同步按鈕更新列表。
            </p>
          </div>
        ) : (
          <div className="grid gap-6">
            {currentOrders.map((order, index) => (
              <OrderCard
                key={order.id}
                order={order}
                members={members}
                grabbing={grabbing}
                onGrab={handleGrab}
                onRelease={handleRelease}
                currentDriverId={CURRENT_DRIVER_ID}
                zIndex={100 - index}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

