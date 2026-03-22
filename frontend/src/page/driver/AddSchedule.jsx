import React, { useState } from "react";
import axios from "axios";
import {
  Calendar,
  Clock3,
  Phone,
  User,
  ArrowUpDown,
  Plus,
  X,
} from "lucide-react";

const purposeOptions = [
  { value: "medical", label: "醫療", icon: "🏥" },
  { value: "non_medical", label: "非醫療", icon: "🚗" },
];

const locationTypeOptions = [
  { value: "home", label: "住家", icon: "🏠" },
  { value: "medical", label: "醫療院所", icon: "🏥" },
];

function SectionTitle({ title, action }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <h3 className="text-lg font-bold text-slate-800">{title}</h3>
      {action}
    </div>
  );
}

function SoftInput({ icon: Icon, className = "", ...props }) {
  return (
    <div
      className={`flex items-center gap-3 rounded-2xl border border-slate-200 bg-sky-50/70 px-4 py-4 shadow-sm shadow-sky-100/30 ${className}`}
    >
      {Icon ? <Icon className="h-5 w-5 text-slate-300" /> : null}
      <input
        {...props}
        className="w-full bg-transparent text-lg font-semibold text-slate-800 outline-none placeholder:font-medium placeholder:text-slate-300"
      />
    </div>
  );
}

function TogglePillGroup({ options, value, onChange }) {
  return (
    <div className="grid grid-cols-2 gap-2 rounded-3xl bg-slate-100 p-1.5">
      {options.map((option) => {
        const isActive = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            className={`rounded-[22px] px-4 py-4 text-lg font-bold transition-all ${
              isActive
                ? "bg-white text-blue-700 shadow-sm ring-1 ring-blue-100"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            <span className="mr-2">{option.icon}</span>
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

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
      ? `${currentDate.getFullYear()}-${String(
          currentDate.getMonth() + 1,
        ).padStart(2, "0")}-${String(selectedDate).padStart(2, "0")}`
      : "",
    time: "",
    phone: "",
    passenger_name: "",
    pickup: "",
    dropoff: "",
    pickup_description: "",
    dropoff_description: "",
    ride_purpose: "medical",
    need_stair: "false",
    note: "",
    pickup_type: "home",
    dropoff_type: "medical",
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleFieldChange = (name, value) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSwapLocations = () => {
    setFormData((prev) => ({
      ...prev,
      pickup: prev.dropoff,
      dropoff: prev.pickup,
      pickup_description: prev.dropoff_description,
      dropoff_description: prev.pickup_description,
      pickup_type: prev.dropoff_type,
      dropoff_type: prev.pickup_type,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (
      !formData.date ||
      !formData.time ||
      !formData.pickup ||
      !formData.dropoff
    ) {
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
        payload,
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
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-100/95 backdrop-blur-sm">
      <div className="min-h-full px-4 py-6 sm:px-6 sm:py-8">
        <div className="mx-auto w-full max-w-4xl overflow-hidden rounded-[32px] border border-slate-200 bg-white shadow-[0_30px_80px_rgba(15,23,42,0.16)]">
          <div className="flex items-start justify-between gap-4 border-b border-slate-100 bg-white px-6 py-5 sm:px-8">
            <div>
              <div className="text-sm font-bold uppercase tracking-[0.28em] text-sky-500">
                新增行程
              </div>
              <h2 className="mt-2 text-3xl font-black tracking-tight text-slate-900">
                乘車表單
              </h2>
              <p className="mt-2 text-sm font-medium text-slate-400">
                建立乘客行程後，系統會通知組長確認
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              aria-label="關閉"
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          <form
            id="add-schedule-form"
            onSubmit={handleSubmit}
            className="space-y-8 bg-gradient-to-b from-sky-50/50 via-white to-white px-6 py-6 sm:px-8 sm:py-8"
          >
            {error ? (
              <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-600">
                {error}
              </div>
            ) : null}

            <section className="rounded-[28px] border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
              <SectionTitle title="乘客資料" />
              <div className="grid gap-4 md:grid-cols-2">
                <SoftInput
                  icon={User}
                  type="text"
                  name="passenger_name"
                  placeholder="請輸入乘客姓名"
                  value={formData.passenger_name}
                  onChange={handleChange}
                />
                <SoftInput
                  icon={Phone}
                  type="tel"
                  name="phone"
                  placeholder="請輸入聯絡電話"
                  value={formData.phone}
                  onChange={handleChange}
                />
              </div>
            </section>

            <section className="rounded-[28px] border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
              <SectionTitle title="乘車用途" />
              <TogglePillGroup
                options={purposeOptions}
                value={formData.ride_purpose}
                onChange={(value) => handleFieldChange("ride_purpose", value)}
              />

              <div className="mt-6 grid gap-4 md:grid-cols-2">
                <div>
                  <div className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-400">
                    <span>乘車日期</span>
                    <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs text-blue-600">
                      需 24 小時前預約
                    </span>
                  </div>
                  <SoftInput
                    icon={Calendar}
                    type="date"
                    name="date"
                    value={formData.date}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div>
                  <div className="mb-2 text-sm font-bold text-slate-400">
                    乘車時間
                  </div>
                  <SoftInput
                    icon={Clock3}
                    type="time"
                    name="time"
                    value={formData.time}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>
            </section>

            <section className="rounded-[28px] border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
              <SectionTitle
                title="上車地點"
                action={
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-sm font-bold text-blue-600">
                    常用地點
                  </span>
                }
              />

              <div className="mb-3 text-sm font-bold text-slate-400">
                地點類別（必填）
              </div>
              <TogglePillGroup
                options={locationTypeOptions}
                value={formData.pickup_type}
                onChange={(value) => handleFieldChange("pickup_type", value)}
              />

              <div className="mt-5 rounded-2xl border border-slate-100 bg-sky-50/70 px-4 py-4">
                <div className="mb-2 flex items-center gap-3 text-base font-bold text-slate-400">
                  <span className="h-3 w-3 rounded-full bg-emerald-400" />
                  從哪裡出發？
                </div>
                <input
                  type="text"
                  name="pickup"
                  placeholder="請輸入上車地點"
                  value={formData.pickup}
                  onChange={handleChange}
                  className="w-full bg-transparent text-lg font-semibold text-slate-800 outline-none placeholder:text-slate-300"
                  required
                />
              </div>

              <div className="mt-4">
                <div className="mb-2 text-sm font-bold text-slate-400">
                  地點描述（如：大門口、巷口）
                </div>
                <input
                  type="text"
                  name="pickup_description"
                  placeholder="請輸入具體位置描述"
                  value={formData.pickup_description}
                  onChange={handleChange}
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-4 text-base font-medium text-slate-800 outline-none transition focus:border-blue-300 focus:ring-4 focus:ring-blue-50"
                />
              </div>
            </section>

            <div className="flex justify-center">
              <button
                type="button"
                onClick={handleSwapLocations}
                className="inline-flex h-14 w-14 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-400 shadow-lg shadow-slate-200/60 transition hover:-translate-y-0.5 hover:text-slate-600"
                aria-label="交換上下車地點"
              >
                <ArrowUpDown className="h-5 w-5" />
              </button>
            </div>

            <section className="rounded-[28px] border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
              <SectionTitle
                title="下車地點"
                action={
                  <span className="rounded-full bg-rose-50 px-3 py-1 text-sm font-bold text-rose-600">
                    常用地點
                  </span>
                }
              />

              <div className="mb-3 text-sm font-bold text-slate-400">
                地點類別（必填）
              </div>
              <TogglePillGroup
                options={locationTypeOptions}
                value={formData.dropoff_type}
                onChange={(value) => handleFieldChange("dropoff_type", value)}
              />

              <div className="mt-5 rounded-2xl border border-slate-100 bg-sky-50/70 px-4 py-4">
                <div className="mb-2 flex items-center gap-3 text-base font-bold text-slate-400">
                  <span className="h-3 w-3 rounded-full bg-rose-400" />
                  要去哪裡？
                </div>
                <input
                  type="text"
                  name="dropoff"
                  placeholder="請輸入下車地點"
                  value={formData.dropoff}
                  onChange={handleChange}
                  className="w-full bg-transparent text-lg font-semibold text-slate-800 outline-none placeholder:text-slate-300"
                  required
                />
              </div>

              <div className="mt-4">
                <div className="mb-2 text-sm font-bold text-slate-400">
                  目的描述（如：急診入口、後棟三樓）
                </div>
                <input
                  type="text"
                  name="dropoff_description"
                  placeholder="請輸入具體目的地描述"
                  value={formData.dropoff_description}
                  onChange={handleChange}
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-4 text-base font-medium text-slate-800 outline-none transition focus:border-blue-300 focus:ring-4 focus:ring-blue-50"
                />
              </div>
            </section>

            <section className="rounded-[28px] border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
              <SectionTitle title="特殊資訊 / 身體狀況" />

              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => handleFieldChange("need_stair", "true")}
                  className={`rounded-2xl border px-4 py-4 text-left text-base font-bold transition ${
                    formData.need_stair === "true"
                      ? "border-amber-300 bg-amber-50 text-amber-800"
                      : "border-slate-200 bg-white text-slate-500"
                  }`}
                >
                  需要爬梯機
                </button>
                <button
                  type="button"
                  onClick={() => handleFieldChange("need_stair", "false")}
                  className={`rounded-2xl border px-4 py-4 text-left text-base font-bold transition ${
                    formData.need_stair === "false"
                      ? "border-blue-300 bg-blue-50 text-blue-700"
                      : "border-slate-200 bg-white text-slate-500"
                  }`}
                >
                  不需要爬梯機
                </button>
              </div>

              <div className="mt-5">
                <div className="mb-2 text-sm font-bold text-slate-400">
                  備註
                </div>
                <textarea
                  name="note"
                  rows={5}
                  placeholder="如有其他特殊需求，請在此備註說明..."
                  value={formData.note}
                  onChange={handleChange}
                  className="w-full rounded-3xl border border-slate-200 bg-sky-50/70 px-5 py-5 text-lg font-medium text-slate-800 outline-none transition focus:border-blue-300 focus:ring-4 focus:ring-blue-50 resize-none placeholder:text-slate-300"
                />
              </div>
            </section>

            <section className="rounded-[28px] border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
              <SectionTitle title="陪同者" />
              <button
                type="button"
                className="flex w-full items-center justify-center gap-3 rounded-[28px] border-2 border-dashed border-slate-200 px-5 py-8 text-2xl font-bold text-slate-500 transition hover:border-slate-300 hover:bg-slate-50"
              >
                <Plus className="h-7 w-7" />
                新增陪同者
              </button>
              <p className="mt-4 text-lg font-bold text-slate-400">
                最多可加 3 位陪同者
              </p>
            </section>
          </form>

          <div className="flex flex-col gap-3 border-t border-slate-100 bg-white px-6 py-5 sm:flex-row sm:justify-end sm:px-8">
            <button
              type="button"
              onClick={onClose}
              className="rounded-2xl border border-slate-300 bg-white px-6 py-3 text-base font-bold text-slate-600 transition hover:bg-slate-50"
            >
              取消
            </button>
            <button
              type="submit"
              form="add-schedule-form"
              disabled={loading}
              className="rounded-2xl bg-blue-600 px-6 py-3 text-base font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "建立中..." : "確認建立"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
