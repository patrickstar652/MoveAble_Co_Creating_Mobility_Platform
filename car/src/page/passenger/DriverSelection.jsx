import React, { useMemo, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";

const DRIVERS = [
  {
    id: "d1",
    name: "張先生",
    vehicle: "福斯 Caddy 無障礙",
    color: "bg-emerald-50 border-emerald-200",
    badge: "text-emerald-700 bg-emerald-100",
    slots: ["09:00", "10:30", "13:00", "15:30", "18:00"],
  },
  {
    id: "d2",
    name: "李小姐",
    vehicle: "Toyota Sienta",
    color: "bg-blue-50 border-blue-200",
    badge: "text-blue-700 bg-blue-100",
    slots: ["08:30", "11:00", "14:00", "16:30", "19:00"],
  },
  {
    id: "d3",
    name: "王先生",
    vehicle: "Benz V-Class",
    color: "bg-amber-50 border-amber-200",
    badge: "text-amber-800 bg-amber-100",
    slots: ["09:45", "12:15", "13:45", "17:15", "20:00"],
  },
];

export default function DriverSelection() {
  const navigate = useNavigate();
  const location = useLocation();
  const { formData } = location.state || {};
  const requestedTime = formData?.time || "16:40";

  const [selectedDriver, setSelectedDriver] = useState(null);
  const [selectedTime, setSelectedTime] = useState(null);

  // 為每位司機計算實際可用時間
  const driverAvailability = useMemo(() => {
    return DRIVERS.map((driver) => {
      // 根據司機 ID 模擬不同的時間衝突
      let availableTime = requestedTime;
      let note = "";

      if (driver.id === "d1") {
        // 司機1可以在請求時間接受
        availableTime = requestedTime;
        note = "可在此時間接受";
      } else if (driver.id === "d2") {
        // 司機2需要延後到17:00
        availableTime = "17:00";
        note = "現有行程，可於17:00出發";
      } else if (driver.id === "d3") {
        // 司機3需要延後到17:20
        availableTime = "17:20";
        note = "現有行程，可於17:20出發";
      }

      return {
        ...driver,
        requestedTime,
        availableTime,
        note,
        isExactMatch: availableTime === requestedTime,
      };
    });
  }, [requestedTime]);

  const canConfirm = useMemo(
    () => Boolean(selectedDriver && selectedTime),
    [selectedDriver, selectedTime]
  );

  function handleConfirm() {
    if (!canConfirm) return;
    const driver = driverAvailability.find((d) => d.id === selectedDriver);
    const booking = {
      serviceType: formData?.serviceType || "復康",
      date: formData?.date,
      requestedTime: formData?.time,
      confirmedTime: selectedTime,
      driver: driver?.name,
      vehicle: driver?.vehicle,
      pickup: formData?.pickup,
      dropoff: formData?.dropoff,
    };
    navigate("/history", { state: { booking } });
  }

  return (
    <div className="min-h-dvh bg-linear-to-b from-slate-50 to-white">
      <main className="mx-auto max-w-4xl px-6 py-10">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            選擇可預約的司機
          </h1>
          <p className="mt-2 text-slate-600">
            您申請的預約時間為{" "}
            <span className="font-semibold text-blue-600">{requestedTime}</span>
            ，以下司機的實際出發時間可能有所不同。
          </p>
        </div>

        <section aria-label="司機清單" className="flex flex-col gap-4">
          {driverAvailability.map((d) => (
            <div
              key={d.id}
              className={[
                "group relative w-full rounded-2xl border p-5 transition cursor-pointer",
                selectedDriver === d.id
                  ? `${d.color} shadow-md ring-2 ring-blue-500`
                  : "bg-white border-slate-200 hover:border-slate-300",
              ].join(" ")}
              onClick={() => setSelectedDriver(d.id)}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-4 flex-1">
                  <div className="grid size-12 place-items-center rounded-full bg-slate-100 text-slate-700 text-lg font-semibold shrink-0">
                    {d.name.slice(0, 1)}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`inline-flex items-center rounded-md px-3 py-1 text-lg sm:text-2xl font-extrabold leading-none ${d.badge}`}
                      >
                        {d.name}
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-slate-600">{d.vehicle}</p>
                  </div>
                </div>
              </div>

              {/* 可用時間區塊 */}
              <div className="mt-4 rounded-lg bg-white/50 p-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-medium text-slate-600 mb-1">
                      您申請的時間
                    </div>
                    <div className="text-sm font-semibold text-slate-900">
                      {d.requestedTime}
                    </div>
                  </div>
                  <div className="text-slate-400">→</div>
                  <div>
                    <div className="flex items-center gap-1 mb-1">
                      <div className="text-xs font-medium text-slate-600">
                        司機實際可用時間
                      </div>
                      {d.isExactMatch && (
                        <span className="inline-flex items-center rounded-full bg-emerald-100 px-1.5 py-0.5 text-xs font-bold text-emerald-700">
                          ✓ 準時
                        </span>
                      )}
                      {!d.isExactMatch && (
                        <span className="inline-flex items-center rounded-full bg-amber-100 px-1.5 py-0.5 text-xs font-bold text-amber-700">
                          延後{" "}
                          {Math.floor(
                            (parseInt(d.availableTime.split(":")[0]) * 60 +
                              parseInt(d.availableTime.split(":")[1]) -
                              parseInt(d.requestedTime.split(":")[0]) * 60 -
                              parseInt(d.requestedTime.split(":")[1])) /
                              60
                          )}{" "}
                          分
                        </span>
                      )}
                    </div>
                    <div className="text-sm font-semibold text-slate-900">
                      {d.availableTime}
                    </div>
                  </div>
                </div>
                <p className="mt-2 text-xs text-slate-600">{d.note}</p>
              </div>

              {/* 選擇按鈕 */}
              <div className="mt-4">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedDriver(d.id);
                    setSelectedTime(d.availableTime);
                  }}
                  className={[
                    "w-full rounded-md px-3 py-2 text-sm font-medium shadow-sm transition",
                    selectedDriver === d.id && selectedTime === d.availableTime
                      ? "bg-blue-600 text-white hover:bg-blue-700"
                      : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50",
                  ].join(" ")}
                >
                  {selectedDriver === d.id && selectedTime === d.availableTime
                    ? "✓ 已選擇"
                    : "選擇此司機"}
                </button>
              </div>

              <div className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-black/5 group-hover:ring-black/10" />
            </div>
          ))}
        </section>

        <div className="mt-8 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center justify-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-2 text-slate-700 shadow-sm hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            返回上一頁
          </button>
          <button
            type="button"
            disabled={!canConfirm}
            onClick={handleConfirm}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-blue-600 px-5 py-2.5 text-white shadow hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
          >
            確認預約
          </button>
        </div>
      </main>

      <footer className="mt-12 border-t py-6 text-center text-sm text-slate-500">
        © {new Date().getFullYear()} CarGo. All rights reserved.
      </footer>
    </div>
  );
}
