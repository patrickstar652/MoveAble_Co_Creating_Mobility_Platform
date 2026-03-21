import React, { useState } from "react";
import axios from "axios";

export default function AddSchedule({
  selectedDate,
  currentDate,
  driverId,
  onClose,
  onSuccess,
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [formData, setFormData] = useState({
    date: selectedDate
      ? `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, "0")}-${String(selectedDate).padStart(2, "0")}`
      : "",
    time: "",
    phone: "",
    passenger_name: "",
    pickup: "",
    dropoff: "",
    pickup_description: "",
    dropoff_description: "",
    ride_purpose: "non_medical",
    need_stair: "",
    note: "",
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.date || !formData.time || !formData.pickup || !formData.dropoff) {
      setError("請填寫必填欄位（日期、時間、上車地點、下車地點）");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const payload = {
        driver_id: driverId,
        date: formData.date,
        time: formData.time,
        phone: formData.phone,
        passenger_name: formData.passenger_name,
        pickup: formData.pickup,
        dropoff: formData.dropoff,
        pickup_description: formData.pickup_description || "",
        dropoff_description: formData.dropoff_description || "",
        ride_purpose: formData.ride_purpose,
        need_stair:
          formData.need_stair === ""
            ? null
            : formData.need_stair === "true",
        note: formData.note || "",
      };

      const response = await axios.post(
        "http://127.0.0.1:8000/api/driver-rides/create/",
        payload
      );

      if (response.status === 201) {
        setError(null);
        alert("✅ 自拉客行程已建立！\n已通知組長確認。");
        onSuccess();
        onClose();
      }
    } catch (err) {
      console.error("Error adding self-sourced ride:", err);
      if (err.response?.data) {
        const errorMsg =
          typeof err.response.data === "object"
            ? Object.values(err.response.data).join(", ")
            : JSON.stringify(err.response.data);
        setError(`建立失敗：${errorMsg}`);
      } else {
        setError("建立失敗，請確認伺服器狀態");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-xl rounded-xl border border-slate-100 bg-white shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="border-b border-slate-100 bg-slate-50/50 px-6 py-4 flex justify-between items-center">
          <div>
            <h2 className="text-lg font-bold text-slate-800">自拉客 - 新增行程</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              新增乘客行程，系統將通知組長確認
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          >
            <svg
              className="size-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        <div className="overflow-y-auto p-6">
          <form
            id="add-schedule-form"
            onSubmit={handleSubmit}
            className="space-y-5"
          >
            {error && (
              <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600 flex items-center gap-2 border border-red-100">
                <svg
                  className="size-4 shrink-0"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                >
                  <path
                    fillRule="evenodd"
                    d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                    clipRule="evenodd"
                  />
                </svg>
                {error}
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  乘客電話
                </label>
                <div className="relative">
                  <input
                    type="tel"
                    name="phone"
                    placeholder="09xx-xxx-xxx"
                    value={formData.phone}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  />
                  <svg
                    className="absolute left-3 top-2.5 size-4 text-slate-400"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                    />
                  </svg>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  乘客姓名
                </label>
                <input
                  type="text"
                  name="passenger_name"
                  placeholder="請輸入姓名"
                  value={formData.passenger_name}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-slate-300 py-2 px-3 text-sm text-slate-900 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>

            <hr className="border-slate-100" />

            <div className="grid grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  預約日期 <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  name="date"
                  value={formData.date}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  預約時間 <span className="text-red-500">*</span>
                </label>
                <input
                  type="time"
                  name="time"
                  value={formData.time}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                乘車用途
              </label>
              <select
                name="ride_purpose"
                value={formData.ride_purpose}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
              >
                <option value="non_medical">非就醫</option>
                <option value="medical">就醫</option>
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  上車地點 <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    name="pickup"
                    placeholder="請輸入地點"
                    value={formData.pickup}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                    required
                  />
                  <div className="absolute left-3 top-2.5 size-2.5 rounded-full bg-emerald-500 ring-2 ring-emerald-100"></div>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  下車地點 <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    name="dropoff"
                    placeholder="請輸入地點"
                    value={formData.dropoff}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                    required
                  />
                  <div className="absolute left-3 top-2.5 size-2.5 rounded-full bg-orange-500 ring-2 ring-orange-100"></div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  上車地點描述
                </label>
                <input
                  type="text"
                  name="pickup_description"
                  placeholder="如：門口有樓梯"
                  value={formData.pickup_description}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  下車地點描述
                </label>
                <input
                  type="text"
                  name="dropoff_description"
                  placeholder="如：醫院大門"
                  value={formData.dropoff_description}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                爬梯機服務
              </label>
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
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                其他備註
              </label>
              <textarea
                name="note"
                rows={2}
                placeholder="其他補充說明..."
                value={formData.note}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 resize-none"
              />
            </div>
          </form>
        </div>

        <div className="border-t border-slate-100 bg-slate-50/50 px-6 py-4 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
          >
            取消
          </button>
          <button
            type="submit"
            form="add-schedule-form"
            disabled={loading}
            className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-1 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? "建立中..." : "確認建立"}
          </button>
        </div>
      </div>
    </div>
  );
}
