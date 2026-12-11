import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import {
  BarChart3,
  Crown,
  CalendarDays,
  ChevronDown
} from "lucide-react";
import AdminLayout from "../../component/AdminLayout";

const API_URL = "http://127.0.0.1:8000/api/admin/drivers/";
// KAWAN: Aku ubah tingginya dari 320 ke 500 biar penuh sampai bawah!
const PLOT_HEIGHT = 500;

const YEARS = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i);
const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);

export default function Drivers() {
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);

  useEffect(() => {
    let ignore = false;

    async function load() {
      try {
        setLoading(true);
        const response = await axios.get(API_URL, {
          params: {
            year: selectedYear,
            month: selectedMonth,
            _t: new Date().getTime()
          }
        });

        if (ignore) return;

        const normalized = Array.isArray(response.data)
          ? response.data.map((item, index) => ({
            driver_id: item.driver_id ?? index + 1,
            driver_name: item.driver_name ?? `司機 ${index + 1}`,
            kpi_completed: Number(item.kpi_completed ?? 0),
          }))
          : [];

        setDrivers(normalized);
      } catch (error) {
        if (!ignore) {
          console.error("Fetch error:", error);
          setDrivers([]);
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    load();
    return () => { ignore = true; };
  }, [selectedYear, selectedMonth]);

  const rankedDrivers = useMemo(() => {
    return [...drivers]
      .sort((a, b) => {
        if (b.kpi_completed !== a.kpi_completed) return b.kpi_completed - a.kpi_completed;
        return String(a.driver_name).localeCompare(String(b.driver_name), "zh-Hant");
      })
      .slice(0, 10)
      .map((driver, index) => ({ ...driver, rank: index + 1 }));
  }, [drivers]);

  const chartMax = useMemo(() => {
    const realMax = rankedDrivers.reduce((max, d) => Math.max(max, d.kpi_completed), 0);
    return realMax === 0 ? 5 : realMax;
  }, [rankedDrivers]);

  const chartTicks = useMemo(() => {
    const safeMax = Math.ceil(chartMax);
    const ticks = [];
    for (let i = 0; i <= 5; i++) {
      ticks.push(Math.round((safeMax / 5) * (5 - i)));
    }
    return ticks;
  }, [chartMax]);

  return (
    <AdminLayout title="司機趨勢分析">
      <div className="flex flex-col gap-6 pt-4 min-h-screen">

        {/* --- 1. Filter Selector --- */}
        <div className="flex flex-wrap items-center gap-4 rounded-[24px] border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 text-slate-500">
            <CalendarDays size={20} />
            <span className="font-bold text-lg">查詢時段設定</span>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative">
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="appearance-none rounded-xl border border-slate-200 bg-slate-50 pl-4 pr-10 py-2.5 font-bold text-slate-700 outline-none focus:ring-2 focus:ring-blue-500 transition-all cursor-pointer"
              >
                {YEARS.map(y => <option key={y} value={y}>{y} 年</option>)}
              </select>
              <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>

            <div className="relative">
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(Number(e.target.value))}
                className="appearance-none rounded-xl border border-slate-200 bg-slate-50 pl-4 pr-10 py-2.5 font-bold text-slate-700 outline-none focus:ring-2 focus:ring-blue-500 transition-all cursor-pointer"
              >
                {MONTHS.map(m => <option key={m} value={m}>{m} 月</option>)}
              </select>
              <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* KAWAN: Tambahkan items-stretch agar tinggi kiri dan kanan selalu seimbang */}
        <div className="grid w-full gap-6 xl:grid-cols-[380px_minmax(0,1fr)] items-stretch">

          {/* --- 2. 榮譽榜 (List) --- */}
          <section className="rounded-[30px] border border-slate-200 bg-white px-6 py-6 shadow-sm flex flex-col">
            <div className="mb-7 flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-500">
                <Crown size={24} />
              </div>
              <div>
                <h2 className="text-[1.8rem] font-black tracking-tight text-slate-800 leading-none">榮譽榜</h2>
                <p className="text-slate-400 font-bold mt-1">{selectedYear} 年 {selectedMonth} 月</p>
              </div>
            </div>

            {loading ? (
              <div className="space-y-4 flex-1">
                {Array.from({ length: 10 }).map((_, i) => (
                  <div key={i} className="h-12 animate-pulse rounded-2xl bg-slate-100" />
                ))}
              </div>
            ) : drivers.length > 0 ? (
              <div className="space-y-4 flex-1">
                {rankedDrivers.map((driver) => (
                  <div key={driver.driver_id} className="grid grid-cols-[32px_minmax(0,1fr)_60px] items-center gap-3 p-1">
                    <div className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold ${getRankBadgeClass(driver.rank)}`}>
                      {driver.rank}
                    </div>
                    <p className="truncate text-[1.15rem] font-bold text-slate-700">{driver.driver_name}</p>
                    <p className="text-right text-[1.05rem] font-bold text-blue-600">{driver.kpi_completed} 趟</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex-1 flex items-center justify-center text-slate-300 font-bold">目前無司機資料</div>
            )}
          </section>

          {/* --- 3. 趟次分析 (Chart) --- */}
          <section className="rounded-[30px] border border-slate-200 bg-white px-7 py-6 shadow-sm overflow-hidden flex flex-col">
            <div className="mb-8 flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-500">
                <BarChart3 size={24} />
              </div>
              <h2 className="text-[1.8rem] font-black tracking-tight text-slate-800">司機趟次分佈</h2>
            </div>

            {loading ? (
              <div className="flex-1 min-h-[500px] animate-pulse rounded-[24px] bg-slate-50" />
            ) : drivers.length > 0 ? (
              <div className="grid grid-cols-[45px_minmax(0,1fr)] gap-5 flex-1">
                {/* Y-Axis */}
                <div className="relative" style={{ height: `${PLOT_HEIGHT}px` }}>
                  {chartTicks.map((tick, index) => (
                    <span
                      key={index}
                      className="absolute right-2 -translate-y-1/2 text-xs font-bold text-slate-400"
                      style={{ top: `${(index / 5) * PLOT_HEIGHT}px` }}
                    >
                      {tick}
                    </span>
                  ))}
                </div>

                {/* Chart Area */}
                <div className="overflow-x-auto pb-4">
                  <div className="min-w-[700px]">
                    <div className="relative" style={{ height: `${PLOT_HEIGHT}px` }}>
                      {/* Grid Lines */}
                      {chartTicks.map((_, index) => (
                        <div
                          key={index}
                          className="absolute left-0 right-0 border-t border-slate-100"
                          style={{ top: `${(index / 5) * PLOT_HEIGHT}px` }}
                        />
                      ))}

                      {/* Bars */}
                      <div className="absolute inset-0 flex items-end justify-around px-4">
                        {rankedDrivers.map((driver) => {
                          const barHeight = (driver.kpi_completed / chartMax) * PLOT_HEIGHT;
                          return (
                            <div key={driver.driver_id} className="group relative flex flex-col items-center flex-1">
                              <div className="absolute -top-10 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-800 text-white text-xs py-1 px-2 rounded-lg pointer-events-none whitespace-nowrap z-10">
                                {driver.kpi_completed} 趟
                              </div>
                              <div
                                className={`w-10 rounded-t-xl transition-all duration-500 ${driver.kpi_completed > 0 ? "bg-blue-500 shadow-blue-100" : "bg-slate-100"}`}
                                style={{ height: `${Math.max(barHeight, 4)}px` }}
                              />
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* X-Axis Labels */}
                    <div className="mt-4 flex justify-around px-4">
                      {rankedDrivers.map((driver) => (
                        <div key={driver.driver_id} className="flex-1 text-center">
                          <p className="truncate text-xs font-bold text-slate-500 px-1">{driver.driver_name}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-1 items-center justify-center rounded-[24px] bg-slate-50 text-slate-300 font-bold min-h-[500px]">
                查無數據
              </div>
            )}
          </section>
        </div>
      </div>
    </AdminLayout>
  );
}

function getRankBadgeClass(rank) {
  if (rank === 1) return "bg-amber-400 text-white";
  if (rank === 2) return "bg-slate-400 text-white";
  if (rank === 3) return "bg-orange-400 text-white";
  return "bg-slate-100 text-slate-500";
}