import React, { useEffect, useState } from "react";
import { ChevronLeft, Phone, Lock, UserPlus, Plus } from "lucide-react";

const relationshipOptions = ["本人", "配偶", "子女", "家屬", "照顧者", "其他"];

const initialForm = {
  contactName: "",
  relationship: "本人",
  contactPhone: "",
  sameAsContact: false,
  passengerName: "",
  passengerPhone: "",
  address: "",
  saveFrequentContact: false,
  isLtcEligible: false,
  needStairService: false,
  notes: "",
  driverPhone: "",
  password: "",
  confirmPassword: "",
};

function SectionBadge({ number, tone }) {
  const toneClassMap = {
    blue: "bg-blue-600",
    teal: "bg-teal-500",
    amber: "bg-amber-500",
    orange: "bg-orange-500",
    purple: "bg-violet-500",
    pink: "bg-pink-500",
    indigo: "bg-indigo-500",
  };

  return (
    <div
      className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold text-white ${
        toneClassMap[tone] || toneClassMap.blue
      }`}
    >
      {number}
    </div>
  );
}

function SectionCard({ badge, tone, title, subtitle, action, children }) {
  return (
    <section className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-[0_18px_50px_rgba(15,23,42,0.06)] sm:p-8">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <SectionBadge number={badge} tone={tone} />
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-1 text-sm font-medium text-slate-400">
                {subtitle}
              </p>
            )}
          </div>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function InputGroup({
  label,
  required = false,
  hint,
  icon,
  className = "",
  ...props
}) {
  const Icon = icon;

  return (
    <label className={`block ${className}`}>
      <div className="mb-2 flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-700">
        <span>
          {label}
          {required && <span className="ml-1 text-rose-500">*</span>}
        </span>
        {hint && <span className="text-xs font-medium text-slate-400">{hint}</span>}
      </div>
      <div className="relative">
        {Icon && (
          <Icon className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-300" />
        )}
        <input
          {...props}
          className={`w-full rounded-2xl border border-slate-200 bg-white px-4 py-4 text-lg text-slate-900 outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-100 ${
            Icon ? "pl-12" : ""
          }`}
        />
      </div>
    </label>
  );
}

export default function AddPassengerForm({ onClose }) {
  const [form, setForm] = useState(initialForm);

  useEffect(() => {
    if (!form.sameAsContact) return;
    setForm((prev) => ({
      ...prev,
      passengerName: prev.contactName,
      passengerPhone: prev.contactPhone,
    }));
  }, [form.sameAsContact, form.contactName, form.contactPhone]);

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-100/95 backdrop-blur-sm">
      <div className="flex h-full flex-col">
        <header className="border-b border-slate-200 bg-white/95 px-5 py-5 shadow-sm">
          <div className="mx-auto flex w-full max-w-6xl items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              <button
                onClick={onClose}
                className="rounded-full p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
                aria-label="返回"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <div className="flex items-start gap-3">
                <div className="mt-1 rounded-2xl bg-blue-50 p-3 text-blue-600">
                  <UserPlus className="h-6 w-6" />
                </div>
                <div>
                  <h1 className="text-3xl font-black tracking-tight text-slate-900">
                    我要加入
                  </h1>
                  <p className="mt-1 text-base font-medium text-slate-400">
                    填寫基本資料
                  </p>
                </div>
              </div>
            </div>

            <div className="hidden items-center gap-2 pt-2 sm:flex">
              <span className="h-3 w-12 rounded-full bg-blue-600" />
              <span className="h-3 w-3 rounded-full bg-slate-200" />
              <span className="h-3 w-3 rounded-full bg-slate-200" />
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-5 py-8">
            <SectionCard
              badge="1"
              tone="blue"
              title="聯絡人資訊"
              subtitle="用於接收"
            >
              <div className="grid gap-5 md:grid-cols-2">
                <InputGroup
                  label="姓名"
                  required
                  placeholder="請輸入姓名"
                  value={form.contactName}
                  onChange={(e) => updateField("contactName", e.target.value)}
                />

                <label className="block">
                  <div className="mb-2 text-sm font-semibold text-slate-700">
                    關係<span className="ml-1 text-rose-500">*</span>
                  </div>
                  <select
                    value={form.relationship}
                    onChange={(e) => updateField("relationship", e.target.value)}
                    className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-4 text-lg text-slate-900 outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
                  >
                    {relationshipOptions.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="mt-5">
                <InputGroup
                  label="手機號碼"
                  required
                  hint="此號碼將用於帳號登入及接收驗證碼"
                  icon={Phone}
                  placeholder="0912345678"
                  value={form.contactPhone}
                  onChange={(e) => updateField("contactPhone", e.target.value)}
                />
              </div>
            </SectionCard>

            <SectionCard
              badge="2"
              tone="teal"
              title="使用人（乘客）資訊"
              action={
                <label className="inline-flex items-center gap-2 text-lg font-semibold text-slate-500">
                  <input
                    type="checkbox"
                    checked={form.sameAsContact}
                    onChange={(e) => updateField("sameAsContact", e.target.checked)}
                    className="h-6 w-6 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  同聯絡人資料
                </label>
              }
            >
              <div className="grid gap-5 md:grid-cols-2">
                <InputGroup
                  label="乘客姓名"
                  required
                  placeholder="請輸入乘客姓名"
                  value={form.passengerName}
                  onChange={(e) => updateField("passengerName", e.target.value)}
                />
                <InputGroup
                  label="乘客電話"
                  placeholder="選填"
                  value={form.passengerPhone}
                  onChange={(e) => updateField("passengerPhone", e.target.value)}
                />
              </div>

              <div className="mt-5">
                <InputGroup
                  label="地址"
                  required
                  placeholder="請輸入住家地址"
                  value={form.address}
                  onChange={(e) => updateField("address", e.target.value)}
                />
              </div>

              <label className="mt-5 flex items-center gap-3 text-lg font-semibold text-slate-600">
                <input
                  type="checkbox"
                  checked={form.saveFrequentContact}
                  onChange={(e) =>
                    updateField("saveFrequentContact", e.target.checked)
                  }
                  className="h-6 w-6 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                加入到常用聯絡資訊（自動帶入常用地點）
              </label>

              <label className="mt-5 flex items-center gap-3 rounded-2xl border border-slate-200 px-5 py-5 text-xl font-bold text-slate-700">
                <input
                  type="checkbox"
                  checked={form.isLtcEligible}
                  onChange={(e) => updateField("isLtcEligible", e.target.checked)}
                  className="h-7 w-7 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                具有長照補助資格
              </label>
            </SectionCard>

            <SectionCard badge="3" tone="amber" title="額外需求">
              <label className="flex items-center gap-3 rounded-2xl border border-slate-200 px-5 py-5 text-xl font-bold text-slate-700">
                <input
                  type="checkbox"
                  checked={form.needStairService}
                  onChange={(e) =>
                    updateField("needStairService", e.target.checked)
                  }
                  className="h-7 w-7 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                需要爬梯機服務
              </label>

              <label className="mt-6 block">
                <div className="mb-2 text-sm font-semibold text-slate-700">
                  其他備註
                </div>
                <textarea
                  rows={4}
                  value={form.notes}
                  onChange={(e) => updateField("notes", e.target.value)}
                  placeholder="例如：需協助搬運行李、對某些氣味過敏..."
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-4 text-lg text-slate-900 outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
                />
              </label>
            </SectionCard>

            <SectionCard
              badge="4"
              tone="orange"
              title="常用地點"
              subtitle="預約時可快速帶入"
              action={
                <button
                  type="button"
                  className="inline-flex items-center gap-2 rounded-2xl bg-orange-50 px-4 py-2 text-base font-bold text-orange-600"
                >
                  <Plus className="h-4 w-4" />
                  新增地點
                </button>
              }
            />

            <SectionCard
              badge="5"
              tone="purple"
              title="常用陪同者"
              subtitle="選填"
              action={
                <button
                  type="button"
                  className="inline-flex items-center gap-2 rounded-2xl bg-blue-50 px-4 py-2 text-base font-bold text-blue-600"
                >
                  <Plus className="h-4 w-4" />
                  新增
                </button>
              }
            />

            <SectionCard badge="6" tone="pink" title="指定司機" subtitle="選填">
              <div className="grid gap-4 md:grid-cols-[1fr_auto] md:items-end">
                <InputGroup
                  label="司機手機號碼"
                  placeholder="輸入手機號碼查詢司機"
                  value={form.driverPhone}
                  onChange={(e) => updateField("driverPhone", e.target.value)}
                />
                <button
                  type="button"
                  className="h-[58px] rounded-2xl bg-slate-100 px-6 text-lg font-bold text-slate-600 transition hover:bg-slate-200"
                >
                  查詢司機
                </button>
              </div>
            </SectionCard>

            <SectionCard badge="7" tone="indigo" title="設定登入密碼">
              <div className="grid gap-5 md:grid-cols-2">
                <InputGroup
                  label="密碼"
                  hint="至少 6 位，留空則預設為手機末 6 碼"
                  icon={Lock}
                  type="password"
                  placeholder="請輸入密碼"
                  value={form.password}
                  onChange={(e) => updateField("password", e.target.value)}
                />
                <InputGroup
                  label="確認密碼"
                  icon={Lock}
                  type="password"
                  placeholder="請再次輸入密碼"
                  value={form.confirmPassword}
                  onChange={(e) => updateField("confirmPassword", e.target.value)}
                />
              </div>
            </SectionCard>

            <div className="sticky bottom-0 z-10 -mx-5 border-t border-slate-200 bg-white/95 px-5 py-4 backdrop-blur-sm">
              <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-2xl border border-slate-300 px-6 py-3 text-base font-bold text-slate-600 transition hover:bg-slate-50"
                >
                  取消
                </button>
                <button
                  type="button"
                  className="rounded-2xl bg-blue-600 px-6 py-3 text-base font-bold text-white transition hover:bg-blue-700"
                >
                  下一步
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
