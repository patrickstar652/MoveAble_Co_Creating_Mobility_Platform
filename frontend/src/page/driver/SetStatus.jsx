import React, { useState, useEffect } from "react";
import axios from "axios"; // 記得匯入 axios

const STATUS_OPTIONS = [
  {
    id: "available", // 對應後端的 'available'
    label: "空閒中",
    description: "準備接受新的訂單",
    icon: "✓",
    color: "bg-emerald-50 border-emerald-200 text-emerald-700",
    badgeColor: "bg-emerald-100 text-emerald-700",
    activeColor: "bg-emerald-600 text-white",
  },
  {
    id: "busy", // 對應後端的 'busy' (原本叫 loading，建議改成 busy 對應後端)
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
  const [loading, setLoading] = useState(true); // 加入 loading 狀態

  // 🔥 動態讀取目前的 Driver ID (從 localStorage，配合 Navbar 角色切換)
  // 預設值：司機=4, 組長=5
  const savedRole = localStorage.getItem('currentRoleId');
  const DRIVER_ID = savedRole === '4' ? 5 : 4; // roleId=4 是組長，對應 driver_profile_id=5

  // 1. 載入時先抓取後端目前狀態
  useEffect(() => {
    const fetchStatus = async () => {
      try {
        setLoading(true);
        // 使用我們剛剛寫好的 DriverStatusUpdateView (GET)
        const response = await axios.get(`http://127.0.0.1:8000/api/driver-status/${DRIVER_ID}/`);

        // 如果後端是 null，預設給 'available'
        const statusFromBackend = response.data.status || 'available';
        setCurrentStatus(statusFromBackend);

        // 這裡可以設一個初始更新時間 (如果後端沒給，就設現在)
        setLastUpdated(new Date());
      } catch (err) {
        console.error("無法取得司機狀態", err);
        alert("無法連線到伺服器");
      } finally {
        setLoading(false);
      }
    };

    fetchStatus();
  }, []);

  const activeStatus = STATUS_OPTIONS.find((s) => s.id === currentStatus) || STATUS_OPTIONS[0];

  function handleStatusChange(statusId) {
    setPendingStatus(statusId);
    setShowConfirm(true);
  }

  // 2. 確認變更時，發送 API 請求
  async function confirmStatusChange() {
    try {
      // 發送 PATCH 請求更新資料庫
      await axios.patch(`http://127.0.0.1:8000/api/driver-status/${DRIVER_ID}/`, {
        status: pendingStatus
      });

      // 更新成功後，才改前端畫面
      setCurrentStatus(pendingStatus);
      setLastUpdated(new Date());
      setShowConfirm(false);
      setPendingStatus(null);

    } catch (err) {
      console.error(err);
      alert("狀態更新失敗，請稍後再試");
      setShowConfirm(false); // 失敗也要關閉視窗
    }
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

  if (loading) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-slate-50">
        <div className="text-slate-500">載入狀態中...</div>
      </div>
    );
  }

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