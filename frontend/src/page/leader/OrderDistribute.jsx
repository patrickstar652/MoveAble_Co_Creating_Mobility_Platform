import React, { useEffect, useState } from "react";
import axios from "axios";
import { useAuth } from "../../context/AuthContext";
import { useRidesRealtime } from "../../hooks/useRidesRealtime";
import {
  User,
  Clock,
  Calendar,
  Stethoscope,
  Users,
  AlertTriangle,
  Shield,
  ChevronDown,
} from "lucide-react";

// ─── 狀態 Helper ────────────────────────────────────────────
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
      return "上線中";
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
        label: "🏥 醫療",
        color: "bg-rose-100 text-rose-800 border border-rose-200",
      };
    case "non_medical":
      return {
        label: "🚶 非醫療",
        color: "bg-indigo-100 text-indigo-800 border border-indigo-200",
      };
    default:
      return {
        label: `🏷️ ${purpose || "未分類"}`,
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

// ─── 司機水平時間軸卡片 (Accordion + Light Timeline) ───────────────────────────
const DriverTimelineCard = ({ driver, order, isGrabbing, onGrab }) => {
  const [isOpen, setIsOpen] = useState(false);

  // 時間解析 helper (回傳分鐘數)
  const parseTime = (str) => {
    if (!str) return 0;
    const [h, m] = str.split(":").map(Number);
    return h * 60 + (m || 0);
  };

  const oTimeStr = order.time ? order.time.substring(0, 5) : "12:00";
  const oTimeVal = parseTime(oTimeStr);

  // 定義時間軸區間：以訂單時間往前推 2 小時，總共顯示 6 個小時 (例如 15:00 ~ 20:00)
  const windowStartMins = Math.floor(oTimeVal / 60) * 60 - 120;
  const windowEndMins = windowStartMins + 300; // 5 hours width, 6 ticks

  const ticks = [0, 1, 2, 3, 4, 5].map((i) => {
    const h = Math.floor(windowStartMins / 60) + i;
    // 支援跨夜顯示
    const displayH = h % 24;
    return `${String(displayH).padStart(2, "0")}:00`;
  });

  // 將所有事件統一整理成陣列以便渲染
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

  // 衝突檢測：判斷此待派訂單時間是否落在任何一個既有行程的時段內
  scheduleItems.forEach((ev) => {
    if (ev.timeVal <= oTimeVal && oTimeVal < ev.endTimeVal) {
      ev.isConflict = true;
      hasConflict = true;
    }
  });

  const tripCount = driver.today_trip_count || 0;

  // 計算座標的 helper (百分比)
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
      className={`border rounded-xl overflow-hidden bg-white ${
        hasConflict ? "border-rose-300" : "border-slate-200"
      } shadow-sm transition-all mb-2 flex flex-col`}
    >
      {/* 司機標頭 (點擊可展開折疊) */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full flex justify-between items-center p-3 transition-colors ${
          isOpen ? "bg-slate-50 border-b border-slate-100" : "hover:bg-slate-50"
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
            className={`w-4 h-4 text-slate-400 transition-transform ${
              isOpen ? "rotate-180" : ""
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

      {/* 展開後的內容：亮色系水平時間軸 + 指派按鈕 */}
      {isOpen && (
        <div className="absolute top-[calc(100%+12px)] right-0 w-[640px] z-[110] p-5 bg-white border border-slate-200 shadow-[0_20px_60px_-10px_rgba(0,0,0,0.15)] rounded-3xl flex flex-col gap-4">
          <div className="bg-white rounded-xl flex flex-col gap-4 font-mono relative">
            {/* 左側：時間軸本體 */}
            <div className="flex-1 flex flex-col justify-between">
              {/* 時間軸繪製區 */}
              <div className="relative w-full h-[70px] mt-2 mb-2 shrink-0">
                {/* 橫向主軸線 */}
                <div className="absolute top-[30px] left-0 w-full h-[2px] bg-slate-200 rounded-full"></div>

                {/* 刻度標籤與短線 */}
                {ticks.map((t, i) => (
                  <div key={`tick-${i}`}>
                    {/* 標籤 */}
                    <div
                      className="absolute top-[-6px] transform -translate-x-1/2 text-[13px] font-bold text-slate-400 select-none"
                      style={{ left: `${i * 20}%` }}
                    >
                      {t}
                    </div>
                    {/* 短線 */}
                    <div
                      className="absolute top-[26px] w-[2px] h-[10px] bg-slate-300 transform -translate-x-1/2 rounded-full"
                      style={{ left: `${i * 20}%` }}
                    ></div>
                  </div>
                ))}

                {/* 既有排程區塊 */}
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
                      className={`absolute top-[42px] h-[24px] text-[12px] flex items-center justify-center font-bold tracking-widest whitespace-nowrap shadow-sm border rounded transition-all z-10 ${
                        ev.isConflict
                          ? "bg-rose-100/90 text-rose-700 border-rose-300"
                          : "bg-slate-200/90 text-slate-700 border-slate-300"
                      }`}
                      style={{ left: `${left}%`, width: `${width}%` }}
                      title={`已排程: ${ev.timeStr}`}
                    >
                      {width > 12 && (
                        <span>
                          [ {ev.isConflict ? "❗ 已排程" : "已排程"} ]
                        </span>
                      )}
                    </div>
                  );
                })}

                {/* 待派單位置指示標記 (固定一段寬度表示) */}
                {(() => {
                  const oLeft = getLeftPct(oTimeVal);
                  const oWidth = getWidthPct(oTimeVal, oTimeVal + 45); // 視覺佔幅 45 分鐘作為對比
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

              {/* 狀態列 與 操作按鈕 (並排) */}
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-5">
                <div className="text-[14px] flex items-center gap-2.5 font-bold tracking-wide">
                  狀態：
                  {hasConflict ? (
                    <span className="text-rose-600 flex items-center gap-1.5 bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-200">
                      <span>✕</span> 時段重疊
                    </span>
                  ) : (
                    <span className="text-emerald-600 flex items-center gap-1.5 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                      <span>✓</span> 時段充裕
                    </span>
                  )}
                </div>

                {/* 右側：指派按鈕 */}
                <div className="w-[140px] shrink-0">
                  <button
                    disabled={isGrabbing}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (
                        window.confirm(
                          `確定要將這筆訂單指派給【${
                            driver.raw_name || driver.name
                          }】嗎？\n${
                            hasConflict ? "⚠️ 警告：此司機時段有重疊！\n\n" : ""
                          }`,
                        )
                      ) {
                        onGrab(order.id, driver.id);
                        setIsOpen(false);
                      }
                    }}
                    className={`w-full py-2.5 rounded-xl text-sm font-bold tracking-widest shadow-sm transition-all flex items-center justify-center gap-2 ${
                      hasConflict
                        ? "bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-100 disabled:opacity-50"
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
                      "指派給他"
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

// ─── 訂單卡片元件 ────────────────────────────────────────────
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
  const releaseProgressText =
    order.order_type === "new_match" && order.district_team_count
      ? `已釋出 ${order.released_team_count || 0}/${order.district_team_count} 個小組`
      : null;

  return (
    <div
      className={`group relative bg-white rounded-2xl shadow-md border transition-all duration-300 hover:shadow-lg overflow-hidden ${
        isReturn
          ? "border-teal-200 ring-1 ring-teal-400/20 before:absolute before:inset-y-0 before:left-0 before:w-2 before:bg-gradient-to-b before:from-teal-400 before:to-emerald-500"
          : isReassign
            ? "border-orange-200 ring-1 ring-orange-400/20 before:absolute before:inset-y-0 before:left-0 before:w-2 before:bg-gradient-to-b before:from-orange-400 before:to-amber-500"
            : "border-slate-200 before:absolute before:inset-y-0 before:left-0 before:w-2 before:bg-gradient-to-b before:from-blue-500 before:to-indigo-500"
      }`}
      style={{ zIndex }}
    >
      {/* ─ 常駐摘要列 ─ */}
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

        {/* Right side: 長照/自費 + expand */}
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
            className={`w-5 h-5 text-slate-400 transition-transform ${
              isExpanded ? "rotate-180" : ""
            }`}
          />
        </div>
      </div>

      {/* ─ 展開的詳細資訊 ─ */}
      {isExpanded && (
        <div className="flex flex-col lg:flex-row lg:items-stretch gap-8 p-6 pl-8 border-t border-slate-100 bg-slate-50/30">
          <div className="flex-1 space-y-5">
            {/* 主要資訊區塊 Info Grid */}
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
                  📞 聯絡電話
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
                  <Users className="w-3.5 h-3.5" /> 陪同者 / 聯絡電話
                </div>
                <div className="text-base font-bold text-slate-900">
                  {(order.companion_name ||
                    (order.companion_id
                      ? `陪同者 #${order.companion_id}`
                      : "無")) +
                    " / " +
                    (order.companion_phone || "無")}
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
                    <User className="w-3.5 h-3.5" /> 去程負責司機
                  </div>
                  <div className="text-base font-bold text-slate-900">
                    {order.go_trip_driver_name
                      ? `${order.go_trip_driver_name} (ID: ${order.go_trip_driver_id})`
                      : "未指派"}
                  </div>
                </div>
              )}
            </div>

          {/* Route Section - 強調地點顯示 */}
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
                    📍 {order.pickup_description}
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
                    📍 {order.dropoff_description}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 司機拒單紀錄 */}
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
                過往拒單紀錄 ({rejectedCount} 次)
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
                原指定司機拒絕
              </div>
              <div className="pl-6 text-orange-700/80">
                {order.preferred_driver_name}{" "}
                <span className="text-orange-900/40 text-xs ml-1 font-normal">
                  (ID: {order.preferred_driver_id})
                </span>
              </div>
            </div>
          ) : null}

          {/* 詳細指派狀態 */}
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

        {/* ─ 右側：搶單 / 派單操作 ─ */}
        <div className="lg:w-72 shrink-0 flex flex-col justify-center">
          <div className="bg-slate-50/80 p-5 rounded-2xl border border-slate-100/80 shadow-inner h-full flex flex-col justify-center space-y-5">
            {isClaimStage && (
              <div className="rounded-xl border border-blue-100 bg-blue-50/80 p-4 text-sm text-blue-900">
                <p className="font-bold">這筆訂單還沒被任何小組拿下。</p>
                <p className="mt-1 text-blue-700">
                  請先由組長拿單，拿下後才能決定分配給組員或自己接單。
                </p>
              </div>
            )}
            {/* 快速搶單（指派給自己） */}
            <div>
              <button
                onClick={() => {
                  const actionText = isClaimStage
                    ? "由本組先拿下這筆訂單"
                    : isReassign || isReturn
                      ? "重新指派給自己"
                      : "由組長自己接單";
                  if (
                    window.confirm(
                      isClaimStage
                        ? "確定要由本組先拿下這筆訂單嗎？\n拿下後其他小組將暫時看不到這筆訂單。"
                        : `確定要${actionText}嗎？\n(司機 ID:${currentDriverId})`,
                    )
                  ) {
                    onGrab(
                      order.id,
                      currentDriverId,
                      isClaimStage ? "claim" : "self_assign",
                    );
                  }
                }}
                disabled={isGrabbing}
                className={`group relative w-full overflow-hidden rounded-xl font-bold text-white shadow-lg transition-all duration-300 ${
                  isGrabbing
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

                {/* 或指派給組員 */}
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
                {isReassign || isReturn ? "重新指派給組員" : "指派給其他組員"}
              </label>

              <div className="border border-slate-100 rounded-xl overflow-hidden bg-white mt-3 shadow-sm">
                <div className="overflow-x-auto overflow-y-auto max-h-[280px]">
                  <table className="w-full text-sm text-center whitespace-nowrap">
                    <thead className="text-slate-500 bg-white border-b border-slate-100 text-[13px] sticky top-0 z-10">
                      <tr>
                        <th className="px-4 py-3 font-normal text-left">
                          司機
                        </th>
                        <th className="px-4 py-3 font-normal">今日趟數</th>
                        <th className="px-4 py-3 font-normal">時段狀態</th>
                        <th className="px-4 py-3 font-normal text-center">
                          操作
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {members
                        .filter((m) => m.id !== currentDriverId) // 過濾掉組長自己
                        .map((m) => {
                          const parseTime = (str) => {
                            if (!str) return 0;
                            const [h, min] = str.split(":").map(Number);
                            return h * 60 + (min || 0);
                          };

                          const formatTime = (mins) => {
                            let h = Math.floor(mins / 60) % 24;
                            if (h < 0) h += 24;
                            const min = ((mins % 60) + 60) % 60;
                            return `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
                          };

                          const oTimeStr = order.time
                            ? order.time.substring(0, 5)
                            : "12:00";
                          const oTimeVal = parseTime(oTimeStr);

                          const windowStart = oTimeVal - 60;
                          const windowEnd = oTimeVal + 60;

                          let conflictEv = null;
                          const scheduleItems = (m.today_rides || []).map(
                            (r) => {
                              const s = parseTime(r.time);
                              const e = r.end_time
                                ? parseTime(r.end_time)
                                : s + 60;
                              return { ...r, timeVal: s, endTimeVal: e };
                            },
                          );

                          scheduleItems.forEach((ev) => {
                            if (
                              Math.max(windowStart, ev.timeVal) <
                              Math.min(windowEnd, ev.endTimeVal)
                            ) {
                              conflictEv = ev;
                            }
                          });

                          const tripCount = m.today_trip_count || 0;

                          return (
                            <tr
                              key={m.id}
                              className="hover:bg-slate-50/50 transition-colors"
                            >
                              <td className="px-4 py-3 text-left">
                                <div className="flex items-center gap-2">
                                  <div
                                    className={`w-2 h-2 rounded-full ${
                                      m.status === "online"
                                        ? "bg-emerald-400 shadow-[0_0_4px_rgba(52,211,153,0.6)]"
                                        : "bg-slate-300"
                                    }`}
                                  ></div>
                                  <span className="font-bold text-slate-800">
                                    {m.name}
                                  </span>
                                </div>
                              </td>
                              <td className="px-4 py-3">
                                <span className="bg-slate-100 text-slate-500 px-3 py-1 rounded-[8px] text-xs font-bold">
                                  {tripCount} 趟
                                </span>
                              </td>
                              <td className="px-4 py-3">
                                {conflictEv ? (
                                  <span className="inline-flex items-center justify-center px-3 py-1.5 rounded-md text-[13px] font-bold bg-orange-50 border border-orange-200 text-orange-700 min-w-[140px] shadow-sm">
                                    {formatTime(windowStart)}~
                                    {formatTime(windowEnd)} 有行程
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center justify-center px-3 py-1.5 rounded-md text-[13px] font-bold bg-emerald-50 border border-emerald-200 text-emerald-700 min-w-[140px] shadow-sm">
                                    {formatTime(windowStart)}~
                                    {formatTime(windowEnd)} 無行程
                                  </span>
                                )}
                              </td>
                              <td className="px-4 py-3 text-center">
                                {conflictEv ? (
                                  <button
                                    disabled={isGrabbing}
                                    onClick={() => {
                                      if (
                                        window.confirm(
                                          `確定要將這筆訂單指派給【${m.raw_name || m.name}】嗎？\n⚠️ 警告：此司機時段有重疊！\n\n`,
                                        )
                                      ) {
                                        onGrab(order.id, m.id, "assign");
                                      }
                                    }}
                                    className="w-[60px] py-1.5 rounded-lg text-[13px] font-bold bg-orange-50 text-orange-700 border border-orange-200 hover:bg-orange-100 transition-colors shadow-sm disabled:opacity-50"
                                  >
                                    指派
                                  </button>
                                ) : (
                                  <button
                                    disabled={isGrabbing}
                                    onClick={() => {
                                      if (
                                        window.confirm(
                                          `確定要將這筆訂單指派給【${m.raw_name || m.name}】嗎？`,
                                        )
                                      ) {
                                        onGrab(order.id, m.id, "assign");
                                      }
                                    }}
                                    className="w-[60px] py-1.5 rounded-lg text-[13px] font-bold bg-[#1e293b] text-white border border-[#1e293b] hover:bg-[#0f172a] transition-colors shadow-sm disabled:opacity-50"
                                  >
                                    指派
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              </div>
                </div>
              </>
            )}

            {/* 釋出訂單（組長已拿單但決定釋出時使用） */}
            {canRelease && (
              <div className="pt-2">
                <button
                  onClick={() => {
                    if (
                      window.confirm(
                        "確定要釋出此訂單嗎？\n釋出後其他尚未釋出的同行政區小組可繼續搶單。",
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

// ─── 主元件 ─────────────────────────────────────────────────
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

  // ─── 載入資料 ─────────────────────────────────────────────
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
        setError("無法載入資料，請確認後端伺服器是否啟動。");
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

  // ─── 搶單 / 派單 ─────────────────────────────────────────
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

      // alert("✅ 操作成功！");
      fetchData();
    } catch (err) {
      console.error(err);
      if (err.response && err.response.status === 409) {
        alert("⚠️ 此訂單已被其他組搶走或發生衝突！");
        fetchData();
      } else {
        alert("❌ 操作失敗：" + (err.response?.data?.error || "未知錯誤"));
      }
    } finally {
      setGrabbing(null);
    }
  };

  // ─── 釋出訂單 ─────────────────────────────────────────────
  const handleRelease = async (rideId) => {
    try {
      await axios.post("http://127.0.0.1:8000/api/team-dispatch/release/", {
        ride_id: rideId,
        leader_id: CURRENT_DRIVER_ID,
      });
      // alert("✅ 已釋出訂單，其他小組可搶單");
      fetchData();
    } catch (err) {
      console.error(err);
      alert("❌ 釋出失敗：" + (err.response?.data?.error || "未知錯誤"));
    }
  };

  const currentOrders = activeTab === "grab" ? grabOrders : activeTab === "return" ? returnOrders : reassignOrders;

  // ─── 渲染 ─────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-8">
      <div className="max-w-5xl mx-auto">
        {/* ===== 標題列 ===== */}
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
              接單中心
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

        {/* ===== 錯誤訊息 ===== */}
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

        {/* ===== 組員狀態儀表板 ===== */}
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

        {/* ===== Tab 切換 ===== */}
        <div className="flex items-center gap-1 mb-6 bg-white p-1 rounded-lg border border-slate-200 w-fit">
          <button
            onClick={() => setActiveTab("grab")}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-md text-sm font-semibold transition-colors ${
              activeTab === "grab"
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
            媒合服務
            <span
              className={`ml-1 px-1.5 py-0.5 rounded-full text-xs font-bold ${
                activeTab === "grab"
                  ? "bg-blue-500 text-white"
                  : "bg-slate-200 text-slate-600"
              }`}
            >
              {grabOrders.length}
            </span>
          </button>
          <button
            onClick={() => setActiveTab("reassign")}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-md text-sm font-semibold transition-colors ${
              activeTab === "reassign"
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
            小組互助
            <span
              className={`ml-1 px-1.5 py-0.5 rounded-full text-xs font-bold ${
                activeTab === "reassign"
                  ? "bg-orange-400 text-white"
                  : "bg-slate-200 text-slate-600"
              }`}
            >
              {reassignOrders.length}
            </span>
          </button>
          <button
            onClick={() => setActiveTab("return")}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-md text-sm font-semibold transition-colors ${
              activeTab === "return"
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
              className={`ml-1 px-1.5 py-0.5 rounded-full text-xs font-bold ${
                activeTab === "return"
                  ? "bg-teal-500 text-white"
                  : "bg-slate-200 text-slate-600"
              }`}
            >
              {returnOrders.length}
            </span>
          </button>
        </div>

        {/* ===== 訂單列表 ===== */}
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
