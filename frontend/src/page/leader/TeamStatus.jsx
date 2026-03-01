import React, { useEffect, useState } from "react";
import axios from "axios";
import { useAuth } from "../../context/AuthContext";

// 狀態顏色 Helper
const getDriverStatusColor = (status) => {
  switch (status) {
    case "available":
      return "bg-emerald-100 text-emerald-700 border-emerald-200"; // 空閒 (綠)
    case "busy":
      return "bg-amber-100 text-amber-700 border-amber-200"; // 載客 (橘)
    default:
      return "bg-slate-100 text-slate-500 border-slate-200"; // 未知/離線 (灰)
  }
};

const getDriverStatusText = (status) => {
  switch (status) {
    case "available":
      return "空閒中";
    case "busy":
      return "載客中";
    default:
      return "離線/未知";
  }
};

const getOrderStatusText = (status) => {
  const statusMap = {
    pending: "預約中",
    confirmed: "預約成功",
    completed: "已完成",
    cancelled: "已取消",
  };
  return statusMap[status] || status;
};

export default function Dispatch() {
  const [orders, setOrders] = useState([]);
  const [members, setMembers] = useState([]); // 這裡現在包含了 status
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // 使用 AuthContext 取得登入用戶的 driver_profile_id
  const { user, isLoggedIn } = useAuth();
  const CURRENT_DRIVER_ID =
    isLoggedIn && user?.driver_profile_id ? user.driver_profile_id : null;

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
      setOrders(res.data.orders);
      setMembers(res.data.members);
    } catch (err) {
      console.error(err);
      if (err.response && err.response.status === 403) {
        setError("權限不足：您不是組長。");
      } else {
        setError("無法載入資料");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [CURRENT_DRIVER_ID]);

  const handleAssign = async (reservationId, targetDriverId) => {
    try {
      await axios.patch("http://127.0.0.1:8000/api/team-dispatch/assign/", {
        reservation_id: reservationId,
        driver_id: targetDriverId,
      });
      alert("✅ 派單成功！");
      fetchData();
    } catch (err) {
      alert("❌ 派單失敗");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-8">
      <div className="max-w-5xl mx-auto">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">調度中心</h1>
            <p className="text-slate-600 text-sm mt-1">
              Team ID: {members.length > 0 ? "1" : "-"} | 目前身分：組長
            </p>
          </div>
          <button
            onClick={fetchData}
            className="text-blue-600 hover:text-blue-800 text-sm font-medium"
          >
            重新整理
          </button>
        </div>

        {error && (
          <div className="bg-red-50 text-red-700 p-4 rounded-lg mb-6">
            {error}
          </div>
        )}

        {/* 🔥 新增：組員狀態儀表板 */}
        {!loading && members.length > 0 && (
          <div className="mb-8">
            <h3 className="text-sm font-semibold text-slate-500 mb-3 uppercase tracking-wider">
              團隊狀態
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {members.map((member) => (
                <div
                  key={member.id}
                  className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between"
                >
                  <div>
                    <div className="font-semibold text-slate-900">
                      {member.name}
                    </div>
                    <div className="text-xs text-slate-500">
                      ID: {member.id}
                    </div>
                  </div>
                  <span
                    className={`text-xs px-2 py-1 rounded-full font-medium border ${getDriverStatusColor(member.status)}`}
                  >
                    {getDriverStatusText(member.status)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 下方待分配訂單區塊 */}
        <h3 className="text-sm font-semibold text-slate-500 mb-3 uppercase tracking-wider">
          待處理訂單列表 ({orders.length})
        </h3>

        {loading ? (
          <div className="text-center py-10 text-slate-500">載入中...</div>
        ) : orders.length === 0 ? (
          <div className="bg-white p-12 rounded-xl shadow-sm border border-slate-200 text-center">
            <div className="text-slate-300 text-5xl mb-4">🎉</div>
            <h3 className="text-lg font-medium text-slate-900">
              目前沒有待分配的訂單
            </h3>
          </div>
        ) : (
          <div className="grid gap-4">
            {orders.map((order) => (
              <div
                key={order.id}
                className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 transition hover:shadow-md"
              >
                <div className="flex flex-col md:flex-row md:items-center gap-6">
                  {/* 訂單資訊 (維持原樣) */}
                  <div className="flex-1 space-y-3">
                    <div className="flex items-center gap-3">
                      <span className="bg-blue-100 text-blue-700 text-xs font-bold px-2 py-1 rounded">
                        RES-{order.id}
                      </span>
                      <span className="text-xs text-slate-500 bg-slate-100 px-2 py-1 rounded">
                        {getOrderStatusText(order.status)}
                      </span>
                    </div>
                    <div>
                      <div className="font-bold text-lg text-slate-900">
                        {order.passenger}
                      </div>
                      <div className="flex items-center gap-2 text-slate-600 text-sm mt-1">
                        <span>📅 {order.date}</span>
                        <span>⏰ {order.time}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <span className="font-medium text-slate-900">
                        {order.pickup}
                      </span>
                      <span className="text-slate-400">➝</span>
                      <span className="font-medium text-slate-900">
                        {order.dropoff}
                      </span>
                    </div>
                  </div>

                  {/* 派單操作 (下拉選單加上狀態提示) */}
                  <div className="md:w-64 bg-slate-50 p-4 rounded-lg border border-slate-100">
                    <label className="block text-xs font-semibold text-slate-500 mb-2 uppercase tracking-wider">
                      指派給組員
                    </label>
                    <select
                      className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                      defaultValue=""
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val) {
                          const targetMember = members.find(
                            (m) => m.id === parseInt(val),
                          );
                          // 提示訊息加入該司機的狀態
                          const statusHint = targetMember
                            ? `(目前狀態: ${getDriverStatusText(targetMember.status)})`
                            : "";

                          if (
                            window.confirm(
                              `確定要將這筆訂單指派給【${targetMember?.name}】嗎？\n${statusHint}`,
                            )
                          ) {
                            handleAssign(order.id, val);
                          } else {
                            e.target.value = "";
                          }
                        }
                      }}
                    >
                      <option value="" disabled>
                        -- 選擇司機 --
                      </option>
                      {members.map((m) => (
                        <option key={m.id} value={m.id}>
                          {/* 下拉選單也顯示狀態燈號 */}
                          {m.status === "available"
                            ? "🟢"
                            : m.status === "busy"
                              ? "🟠"
                              : "⚪"}{" "}
                          {m.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
