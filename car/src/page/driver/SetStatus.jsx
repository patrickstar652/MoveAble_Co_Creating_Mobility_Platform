import React, { useState } from "react";

const STATUS_OPTIONS = [
  {
    id: "available",
    label: "空閒中",
    description: "準備接受新的訂單",
    icon: "✓",
    color: "bg-emerald-50 border-emerald-200 text-emerald-700",
    badgeColor: "bg-emerald-100 text-emerald-700",
    activeColor: "bg-emerald-600 text-white",
  },
  {
    id: "loading",
    label: "載客中",
    description: "正在服務乘客",
    icon: "🚗",
    color: "bg-blue-50 border-blue-200 text-blue-700",
    badgeColor: "bg-blue-100 text-blue-700",
    activeColor: "bg-blue-600 text-white",
  },
];

export default function SetStatus() {
  const [currentStatus, setCurrentStatus] = useState("available");
  const [lastUpdated, setLastUpdated] = useState(null);
  const [showConfirm, setShowConfirm] = useState(false);
  const [pendingStatus, setPendingStatus] = useState(null);

  const activeStatus = STATUS_OPTIONS.find((s) => s.id === currentStatus);
  //   const stats = {
  //     todayTrips: 5,
  //     totalEarnings: '¥2,450',
  //     averageRating: 4.9,
  //   }

  function handleStatusChange(statusId) {
    setPendingStatus(statusId);
    setShowConfirm(true);
  }

  function confirmStatusChange() {
    setCurrentStatus(pendingStatus);
    setLastUpdated(new Date());
    setShowConfirm(false);
    setPendingStatus(null);
  }

  const getTimeAgo = (date) => {
    if (!date) return "未設定";
    const now = new Date();
    const diff = Math.floor((now - date) / 1000);
    if (diff < 60) return "剛才";
    if (diff < 3600) return `${Math.floor(diff / 60)} 分鐘前`;
    if (diff < 86400) return `${Math.floor(diff / 3600)} 小時前`;
    return `${Math.floor(diff / 86400)} 天前`;
  };

  return (
    <div className="min-h-dvh bg-linear-to-b from-slate-50 to-white">
      <main className="mx-auto max-w-3xl px-6 py-10">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            設置服務狀態
          </h1>
          <p className="mt-2 text-slate-600">
            選擇您目前的狀態，讓乘客和系統知道您是否可接受新訂單。
          </p>
        </div>

        {/* 當前狀態顯示 */}
        <div
          className={`mb-8 rounded-2xl border-2 p-6 shadow-sm transition ${activeStatus.color}`}
        >
          <div className="flex items-center gap-4">
            <div
              className={`grid size-16 place-items-center rounded-full text-3xl ${activeStatus.badgeColor}`}
            >
              {activeStatus.icon}
            </div>
            <div className="flex-1">
              <h2 className="text-2xl font-bold">
                目前狀態：{activeStatus.label}
              </h2>
              <p className="mt-1 text-sm opacity-90">
                {activeStatus.description}
              </p>
              <p className="mt-2 text-xs opacity-75">
                最後更新：{getTimeAgo(lastUpdated)}
              </p>
            </div>
          </div>
        </div>

        {/* 狀態選擇 */}
        <section className="mb-8">
          <h3 className="mb-4 text-lg font-semibold text-slate-900">
            切換狀態
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            {STATUS_OPTIONS.map((status) => (
              <button
                key={status.id}
                onClick={() => handleStatusChange(status.id)}
                disabled={currentStatus === status.id}
                className={[
                  "group relative rounded-2xl border-2 p-5 text-left transition",
                  "hover:shadow-md focus:outline-none focus:ring-2 focus:ring-offset-2",
                  currentStatus === status.id
                    ? `${status.activeColor} border-current shadow-md`
                    : `bg-white border-slate-200 hover:border-slate-300 disabled:opacity-50`,
                ].join(" ")}
              >
                <div className="flex items-start gap-3">
                  <div className={`text-2xl mt-1`}>{status.icon}</div>
                  <div className="flex-1">
                    <h4 className="font-semibold">{status.label}</h4>
                    <p className="mt-1 text-sm opacity-75">
                      {status.description}
                    </p>
                    {currentStatus === status.id && (
                      <div className="mt-3 inline-flex items-center gap-1 rounded-md bg-white/20 px-2 py-1 text-xs font-semibold">
                        ✓ 目前狀態
                      </div>
                    )}
                  </div>
                </div>
                <div className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-black/5 group-hover:ring-black/10" />
              </button>
            ))}
          </div>
        </section>

        {/* 今日統計
        <section className="mb-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="mb-4 text-lg font-semibold text-slate-900">今日統計</h3>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-md bg-slate-50 p-4 text-center">
              <div className="text-2xl font-bold text-slate-900">{stats.todayTrips}</div>
              <p className="mt-1 text-sm text-slate-600">趟次</p>
            </div>
            <div className="rounded-md bg-slate-50 p-4 text-center">
              <div className="text-2xl font-bold text-emerald-600">{stats.totalEarnings}</div>
              <p className="mt-1 text-sm text-slate-600">收入</p>
            </div>
            <div className="rounded-md bg-slate-50 p-4 text-center">
              <div className="flex items-center justify-center gap-1">
                <div className="text-2xl font-bold text-amber-600">{stats.averageRating}</div>
                <svg className="size-5 text-amber-500" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.803 2.036a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118L10.5 13.348a1 1 0 00-1.175 0l-2.934 2.155c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.755 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.294-3.292z" />
                </svg>
              </div>
              <p className="mt-1 text-sm text-slate-600">評分</p>
            </div>
          </div>
        </section> */}

        {/* 提示 */}
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <div className="flex gap-3">
            <div className="shrink-0 text-amber-600 text-lg">ⓘ</div>
            <div className="text-sm text-amber-900">
              <p className="font-medium mb-1">溫馨提示</p>
              <ul className="list-inside list-disc space-y-1">
                <li>設置「空閒中」時，系統會自動向您推送新的訂單請求</li>
                <li>設置「載客中」時，新訂單請求會被暫停</li>
                <li>您可以隨時切換狀態，無需特殊確認</li>
              </ul>
            </div>
          </div>
        </div>
      </main>

      {/* 確認對話框 */}
      {showConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-lg">
            <h3 className="text-lg font-semibold text-slate-900">
              確認狀態變更
            </h3>
            <p className="mt-2 text-slate-600">
              確定要切換至「
              {STATUS_OPTIONS.find((s) => s.id === pendingStatus)?.label}」嗎？
            </p>
            <div className="mt-6 flex gap-3">
              <button
                onClick={() => setShowConfirm(false)}
                className="flex-1 rounded-md border border-slate-300 bg-white px-4 py-2 text-slate-700 hover:bg-slate-50 font-medium"
              >
                取消
              </button>
              <button
                onClick={confirmStatusChange}
                className="flex-1 rounded-md bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 font-medium"
              >
                確認
              </button>
            </div>
          </div>
        </div>
      )}

      <footer className="mt-12 border-t py-6 text-center text-sm text-slate-500">
        © {new Date().getFullYear()} CarGo. All rights reserved.
      </footer>
    </div>
  );
}
