import React, { useState, useEffect } from "react";
import axios from "axios";

export default function EditSchedule({ booking, onClose, onSuccess }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // 初始化表單資料
  const [formData, setFormData] = useState({
    date: "",
    time: "",
    pickup: "",
    dropoff: "",
    need_stair: "",
    note: "",
  });

  // 當元件載入時，把 booking 的資料填入表單
  useEffect(() => {
    if (booking) {
      // booking.date 格式假設是 "2025-11-24"
      // booking.time 格式假設是 "12:16"
      // 這裡直接使用 Schedule.js 傳進來的格式
      setFormData({
        date: booking.date, 
        time: booking.time,
        pickup: booking.pickup,
        dropoff: booking.dropoff,
        need_stair:
          booking.need_stair === null || booking.need_stair === undefined
            ? ""
            : String(booking.need_stair),
        note: booking.note || "",
      });
    }
  }, [booking]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      // 1. 組合新的時間（對應後端 Rides.ride_date）
      const isoDateTime = `${formData.date}T${formData.time}:00`;

      // 2. 準備要更新的欄位 (對應 RideSerializer 的欄位名稱)
      const payload = {
        pickup_address: formData.pickup,
        dropoff_address: formData.dropoff,
        ride_date: isoDateTime,
        need_stair:
          formData.need_stair === ""
            ? null
            : formData.need_stair === "true",
        note: formData.note,
      };

      // 3. 發送 PATCH 請求 (使用 originalId，對應 /api/rides/<ride_id>/)
      await axios.patch(
        `http://127.0.0.1:8000/api/rides/${booking.originalId}/`,
        payload
      );

      alert("✅ 行程修改成功！");
      onSuccess(); // 通知父元件重新抓資料
      onClose();   // 關閉視窗
    } catch (err) {
      console.error("Update failed:", err);
      setError("修改失敗，請確認伺服器狀態");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-lg rounded-xl border border-slate-100 bg-white shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* 標題 */}
        <div className="border-b border-slate-100 bg-slate-50/50 px-6 py-4 flex justify-between items-center">
          <div>
            <h2 className="text-lg font-bold text-slate-800">修改服務行程資訊</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              訂單編號: {booking.id} | 乘客: {booking.passenger}
            </p>
          </div>
          <button onClick={onClose} className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors">
            <svg className="size-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <div className="overflow-y-auto p-6">
          <form id="edit-schedule-form" onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600 border border-red-100">
                {error}
              </div>
            )}

            {/* 日期與時間 */}
            <div className="grid grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">日期</label>
                <input
                  type="date"
                  name="date"
                  value={formData.date}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">時間</label>
                <input
                  type="time"
                  name="time"
                  value={formData.time}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  required
                />
              </div>
            </div>

            {/* 地點 */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">上車地點</label>
              <input
                type="text"
                name="pickup"
                value={formData.pickup}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">下車地點</label>
              <input
                type="text"
                name="dropoff"
                value={formData.dropoff}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                required
              />
            </div>

            {/* 爬梯機服務 / 其他備註 */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">爬梯機服務</label>
              <div className="grid grid-cols-2 gap-3">
                <label className="flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700">
                  <input
                    type="radio"
                    name="need_stair"
                    value="true"
                    checked={formData.need_stair === "true"}
                    onChange={handleChange}
                  />
                  需要
                </label>
                <label className="flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700">
                  <input
                    type="radio"
                    name="need_stair"
                    value="false"
                    checked={formData.need_stair === "false"}
                    onChange={handleChange}
                  />
                  不需要
                </label>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">其他備註</label>
              <textarea
                name="note"
                value={formData.note}
                onChange={handleChange}
                rows={3}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 resize-none"
              />
            </div>
          </form>
        </div>

        {/* 按鈕區 */}
        <div className="border-t border-slate-100 bg-slate-50/50 px-6 py-4 flex justify-end gap-3">
          <button type="button" onClick={onClose} className="rounded-lg border border-slate-300 bg-white px-5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors">
            取消
          </button>
          <button
            type="submit"
            form="edit-schedule-form"
            disabled={loading}
            className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700 transition-colors disabled:opacity-50"
          >
            {loading ? "儲存中..." : "儲存修改"}
          </button>
        </div>
      </div>
    </div>
  );
}
