import React, { useEffect, useState } from "react";
import axios from "axios";
import { useAuth } from "../../context/AuthContext";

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
        label: "就醫",
        color: "bg-rose-50 text-rose-600 ring-1 ring-rose-500/30",
      };
    case "non_medical":
      return {
        label: "非就醫",
        color: "bg-indigo-50 text-indigo-600 ring-1 ring-indigo-500/30",
      };
    default:
      return {
        label: purpose || "未分類",
        color: "bg-gray-50 text-gray-600 ring-1 ring-gray-500/30",
      };
  }
};

// ─── 訂單卡片元件 ────────────────────────────────────────────
function OrderCard({
  order,
  members,
  grabbing,
  onGrab,
  onRelease,
  currentDriverId,
}) {
  const purpose = getPurposeTag(order.ride_purpose);
  const isGrabbing = grabbing === order.id;
  const rejectedCount = (order.assignment_logs || []).filter(
    (l) => l.status === "rejected",
  ).length;
  const isReassign = order.order_type === "team_assist";

  return (
    <div
      className={`relative overflow-hidden bg-white p-6 rounded-2xl shadow-sm border transition-all duration-300 hover:shadow-xl hover:-translate-y-1 ${
        isReassign
          ? "border-orange-100 ring-1 ring-orange-400/20 before:absolute before:inset-y-0 before:left-0 before:w-1.5 before:bg-gradient-to-b before:from-orange-400 before:to-amber-500"
          : "border-slate-100 before:absolute before:inset-y-0 before:left-0 before:w-1.5 before:bg-gradient-to-b before:from-blue-500 before:to-indigo-500"
      }`}
    >
      <div className="flex flex-col lg:flex-row lg:items-stretch gap-8 pl-2">
        {/* ─ 左側：訂單資訊 ─ */}
        <div className="flex-1 space-y-5">
          {/* 頂部標籤列 */}
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="bg-slate-100 text-slate-600 text-[11px] font-bold px-2.5 py-1 rounded-full uppercase tracking-widest">
              RIDE-{order.id}
            </span>
            {isReassign ? (
              <span className="bg-orange-50 text-orange-600 text-xs font-bold px-3 py-1 rounded-full ring-1 ring-orange-500/30 flex items-center gap-1.5 shadow-sm">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-orange-500"></span>
                </span>
                待重新指派
              </span>
            ) : (
              <span className="bg-blue-50 text-blue-600 text-xs font-bold px-3 py-1 rounded-full ring-1 ring-blue-500/30 flex items-center gap-1.5 shadow-sm">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
                </span>
                新媒合
              </span>
            )}
            <span
              className={`text-xs font-bold px-3 py-1 rounded-full shadow-sm ${purpose.color}`}
            >
              {purpose.label}
            </span>
            {order.is_subsidized && (
              <span className="bg-amber-50 text-amber-600 text-xs font-bold px-3 py-1 rounded-full ring-1 ring-amber-500/30 shadow-sm">
                💰 補助案
              </span>
            )}
            {rejectedCount > 0 && (
              <span className="bg-rose-50 text-rose-600 text-xs font-bold px-3 py-1 rounded-full ring-1 ring-rose-500/30 shadow-sm flex items-center gap-1">
                ⚠️ 已被拒 {rejectedCount} 次
              </span>
            )}
          </div>

          {/* 主要資訊區塊 */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            {/* 乘客資訊 */}
            <div>
              <div className="flex items-baseline gap-3">
                <h3 className="text-2xl font-black text-slate-800 tracking-tight">
                  {order.passenger}
                </h3>
                {order.passenger_phone && (
                  <span className="text-sm font-medium text-slate-500 flex items-center gap-1 bg-slate-50 px-2 py-0.5 rounded-md">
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
                        d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                      ></path>
                    </svg>
                    {order.passenger_phone}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-3 text-slate-500 text-sm mt-2.5 font-medium">
                <div className="flex items-center gap-1.5 bg-slate-50 px-2.5 py-1 rounded-lg">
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
                      d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                    ></path>
                  </svg>
                  {order.date}
                </div>
                <div className="flex items-center gap-1.5 bg-slate-50 px-2.5 py-1 rounded-lg">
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
                      d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                    ></path>
                  </svg>
                  {order.time}
                </div>
              </div>
            </div>

            {/* 原指定司機警告（僅 team_assist 顯示） */}
            {isReassign && order.preferred_driver_name && (
              <div className="bg-orange-50/80 border border-orange-200/60 rounded-xl p-3 text-sm text-orange-800 shadow-sm max-w-sm shrink-0">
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
                  <span className="text-orange-900/40 text-xs ml-1">
                    (ID: {order.preferred_driver_id})
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* 地址路線 */}
          <div className="bg-slate-50/50 rounded-xl p-4 border border-slate-100/50">
            <div className="relative pl-6 space-y-5">
              {/* 連接線 */}
              <div className="absolute left-2.5 top-2.5 bottom-2 w-0.5 bg-gradient-to-b from-emerald-400 via-slate-200 to-rose-400 rounded-full"></div>

              <div className="relative">
                <div className="absolute -left-6 top-1 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-4 ring-emerald-50"></div>
                <div>
                  <div className="font-bold text-slate-800 text-base leading-snug">
                    {order.pickup}
                  </div>
                  {order.pickup_description && (
                    <div className="text-slate-500 mt-1 text-sm font-medium bg-white inline-block px-2 py-0.5 rounded border border-slate-100 shadow-sm">
                      📍 {order.pickup_description}
                    </div>
                  )}
                </div>
              </div>

              <div className="relative">
                <div className="absolute -left-6 top-1 w-2.5 h-2.5 rounded-full bg-rose-500 ring-4 ring-rose-50"></div>
                <div>
                  <div className="font-bold text-slate-800 text-base leading-snug">
                    {order.dropoff}
                  </div>
                  {order.dropoff_description && (
                    <div className="text-slate-500 mt-1 text-sm font-medium bg-white inline-block px-2 py-0.5 rounded border border-slate-100 shadow-sm">
                      📍 {order.dropoff_description}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* 特殊需求 */}
          {order.special_demand && (
            <div className="flex items-start gap-2.5 bg-amber-50/80 border border-amber-200/60 rounded-xl p-3.5 text-sm text-amber-800 shadow-sm">
              <svg
                className="w-5 h-5 text-amber-500 shrink-0 mt-0.5"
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
              <div>
                <span className="font-bold block mb-0.5">特殊需求</span>
                <span className="text-amber-700">{order.special_demand}</span>
              </div>
            </div>
          )}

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
        </div>

        {/* ─ 右側：搶單 / 派單操作 ─ */}
        <div className="lg:w-72 shrink-0 flex flex-col justify-center">
          <div className="bg-slate-50/80 p-5 rounded-2xl border border-slate-100/80 shadow-inner h-full flex flex-col justify-center space-y-5">
            {/* 快速搶單（指派給自己） */}
            <div>
              <button
                onClick={() => {
                  const actionText = isReassign
                    ? "重新指派給自己"
                    : "搶下這筆訂單";
                  if (
                    window.confirm(
                      `確定要${actionText}嗎？\n(指派給自己 ID:${currentDriverId})`,
                    )
                  ) {
                    onGrab(order.id, currentDriverId);
                  }
                }}
                disabled={isGrabbing}
                className={`group relative w-full overflow-hidden rounded-xl font-bold text-white shadow-lg transition-all duration-300 ${
                  isGrabbing
                    ? "bg-slate-300 shadow-none cursor-not-allowed"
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
                  ) : isReassign ? (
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
                      自己扛！指派給我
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
                      我要搶單
                    </>
                  )}
                </div>
              </button>
            </div>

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
                {isReassign ? "重新指派給組員" : "指派給其他組員"}
              </label>
              <div className="relative">
                <select
                  className="w-full appearance-none bg-white border border-slate-200/80 rounded-xl px-4 py-3 text-sm font-medium text-slate-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all cursor-pointer"
                  defaultValue=""
                  disabled={isGrabbing}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val) {
                      const targetMember = members.find(
                        (m) => m.id === parseInt(val),
                      );
                      const statusHint = targetMember
                        ? `(目前狀態: ${getDriverStatusText(targetMember.status)})`
                        : "";

                      if (
                        window.confirm(
                          `確定要將這筆訂單指派給【${targetMember?.raw_name || targetMember?.name}】嗎？\n${statusHint}`,
                        )
                      ) {
                        onGrab(order.id, val);
                      } else {
                        e.target.value = "";
                      }
                    }
                  }}
                >
                  <option value="" disabled>
                    -- 選擇指派對象 --
                  </option>
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.status === "online" ? "🟢" : "⚪"} {m.name}
                    </option>
                  ))}
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-slate-400">
                  <svg
                    className="h-4 w-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M19 9l-7 7-7-7"
                    ></path>
                  </svg>
                </div>
              </div>
            </div>

            {/* 釋出訂單（搶到單但沒有司機可派時使用） */}
            {order.current_driver_id && (
              <div className="pt-2">
                <button
                  onClick={() => {
                    if (
                      window.confirm(
                        "確定要釋出此訂單嗎？\n釋出後其他小組可搶單。",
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
    </div>
  );
}

// ─── 主元件 ─────────────────────────────────────────────────
export default function Dispatch() {
  const [grabOrders, setGrabOrders] = useState([]);
  const [reassignOrders, setReassignOrders] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [grabbing, setGrabbing] = useState(null);
  const [activeTab, setActiveTab] = useState("grab");

  const { user, isLoggedIn } = useAuth();
  const CURRENT_DRIVER_ID =
    isLoggedIn && user?.driver_profile_id ? user.driver_profile_id : null;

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

  // ─── 搶單 / 派單 ─────────────────────────────────────────
  const handleGrab = async (rideId, targetDriverId) => {
    try {
      setGrabbing(rideId);
      await axios.patch("http://127.0.0.1:8000/api/team-dispatch/assign/", {
        ride_id: rideId,
        driver_id: targetDriverId,
        leader_id: CURRENT_DRIVER_ID,
      });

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

  const currentOrders = activeTab === "grab" ? grabOrders : reassignOrders;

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
              搶單中心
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
            搶單 (新媒合)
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
            待重新指派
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
                ? "目前沒有待搶的訂單"
                : "目前沒有待重新指派的訂單"}
            </h3>
            <p className="text-slate-500 text-sm mt-1">
              請稍後再回來查看，或點擊上方同步按鈕更新列表。
            </p>
          </div>
        ) : (
          <div className="grid gap-6">
            {currentOrders.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                members={members}
                grabbing={grabbing}
                onGrab={handleGrab}
                onRelease={handleRelease}
                currentDriverId={CURRENT_DRIVER_ID}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
