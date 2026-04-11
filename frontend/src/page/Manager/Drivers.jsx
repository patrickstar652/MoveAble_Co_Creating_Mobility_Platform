import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { BarChart3, Crown } from "lucide-react";
import AdminLayout from "../../component/AdminLayout";

const API_URL = "http://127.0.0.1:8000/api/admin/drivers/";
const PLOT_HEIGHT = 320;

const MOCK_DRIVERS = [
  { driver_id: 1, driver_name: "黃師傅", kpi_completed: 3 },
  { driver_id: 2, driver_name: "張志堅", kpi_completed: 2 },
  { driver_id: 3, driver_name: "趙敏", kpi_completed: 2 },
  { driver_id: 4, driver_name: "李大勇", kpi_completed: 1 },
  { driver_id: 5, driver_name: "陳小華", kpi_completed: 1 },
  { driver_id: 6, driver_name: "王大明", kpi_completed: 0 },
  { driver_id: 7, driver_name: "李順利", kpi_completed: 0 },
  { driver_id: 8, driver_name: "林志明", kpi_completed: 0 },
  { driver_id: 9, driver_name: "林美秀", kpi_completed: 0 },
  { driver_id: 10, driver_name: "張順凱", kpi_completed: 0 },
];

function getRankBadgeClass(rank) {
  if (rank === 1) {
    return "bg-amber-400 text-white shadow-[0_8px_18px_-10px_rgba(251,191,36,0.95)]";
  }

  if (rank === 2) {
    return "bg-orange-400 text-white shadow-[0_8px_18px_-10px_rgba(251,146,60,0.95)]";
  }

  if (rank === 3) {
    return "bg-orange-500 text-white shadow-[0_8px_18px_-10px_rgba(249,115,22,0.95)]";
  }

  return "bg-slate-100 text-slate-500";
}

function getChartTicks(maxValue) {
  const safeMax = Math.max(1, Math.ceil(maxValue));
  const ticks = [];

  for (let value = safeMax; value >= 0; value -= 1) {
    ticks.push(value);
  }

  return ticks;
}

export default function Drivers() {
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let ignore = false;

    async function load() {
      try {
        setLoading(true);
        const response = await axios.get(API_URL);

        if (ignore) {
          return;
        }

        const normalized = Array.isArray(response.data)
          ? response.data.map((item, index) => ({
              driver_id: item.driver_id ?? index + 1,
              driver_name: item.driver_name ?? `司機 ${index + 1}`,
              kpi_completed: Number(item.kpi_completed ?? 0),
            }))
          : [];

        setDrivers(normalized.length ? normalized : MOCK_DRIVERS);
      } catch (error) {
        if (!ignore) {
          console.warn("Falling back to mock driver analysis:", error);
          setDrivers(MOCK_DRIVERS);
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    load();

    return () => {
      ignore = true;
    };
  }, []);

  const rankedDrivers = useMemo(() => {
    return [...drivers]
      .sort((a, b) => {
        if (b.kpi_completed !== a.kpi_completed) {
          return b.kpi_completed - a.kpi_completed;
        }

        return String(a.driver_name).localeCompare(
          String(b.driver_name),
          "zh-Hant",
        );
      })
      .slice(0, 10)
      .map((driver, index) => ({
        ...driver,
        rank: index + 1,
      }));
  }, [drivers]);

  const chartMax = useMemo(() => {
    return Math.max(
      1,
      rankedDrivers.reduce(
        (maxValue, driver) => Math.max(maxValue, driver.kpi_completed),
        0,
      ),
    );
  }, [rankedDrivers]);

  const chartTicks = useMemo(() => getChartTicks(chartMax), [chartMax]);

  return (
    <AdminLayout title="司機趨勢分析">
      <div className="flex min-h-[calc(100vh-180px)] items-start pt-4">
        <div className="grid w-full gap-6 xl:grid-cols-[360px_minmax(0,1fr)]">
          <section className="rounded-[30px] border border-slate-200 bg-white px-6 py-6 shadow-[0_10px_30px_-20px_rgba(15,23,42,0.22)]">
            <div className="mb-7 flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-500">
                <Crown size={22} />
              </div>

              <h2 className="text-[2rem] font-black tracking-tight text-slate-800">
                本月榮譽榜
              </h2>
            </div>

            {loading ? (
              <div className="space-y-4">
                {Array.from({ length: 10 }).map((_, index) => (
                  <div
                    key={`rank-skeleton-${index + 1}`}
                    className="h-10 animate-pulse rounded-2xl bg-slate-100"
                  />
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                {rankedDrivers.map((driver) => (
                  <div
                    key={driver.driver_id}
                    className="grid grid-cols-[28px_minmax(0,1fr)_56px] items-center gap-3"
                  >
                    <div
                      className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold ${getRankBadgeClass(driver.rank)}`}
                    >
                      {driver.rank}
                    </div>

                    <p className="truncate text-[1.15rem] font-bold text-slate-700">
                      {driver.driver_name}
                    </p>

                    <p className="text-right text-[1.05rem] font-bold text-blue-600">
                      {driver.kpi_completed} 趟
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-[30px] border border-slate-200 bg-white px-7 py-6 shadow-[0_10px_30px_-20px_rgba(15,23,42,0.22)]">
            <div className="mb-8 flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-500">
                <BarChart3 size={22} />
              </div>

              <h2 className="text-[2rem] font-black tracking-tight text-slate-800">
                趟次分析
              </h2>
            </div>

            {loading ? (
              <div className="h-[400px] animate-pulse rounded-[24px] bg-slate-50" />
            ) : (
              <div className="grid grid-cols-[58px_minmax(0,1fr)] gap-5">
                <div className="relative" style={{ height: `${PLOT_HEIGHT + 48}px` }}>
                  {chartTicks.map((tick, index) => {
                    const denominator = chartTicks.length - 1 || 1;
                    const top = (index / denominator) * PLOT_HEIGHT;

                    return (
                      <span
                        key={`tick-${tick}`}
                        className="absolute -translate-y-1/2 text-[1.05rem] font-medium text-slate-500"
                        style={{ top: `${top}px` }}
                      >
                        {tick}
                      </span>
                    );
                  })}
                </div>

                <div className="overflow-x-auto overflow-y-hidden">
                  <div className="min-w-[980px] pr-3">
                    <div
                      className="relative"
                      style={{ height: `${PLOT_HEIGHT}px` }}
                    >
                      {chartTicks.map((_, index) => {
                        const denominator = chartTicks.length - 1 || 1;
                        const top = (index / denominator) * PLOT_HEIGHT;

                        return (
                          <div
                            key={`line-${index + 1}`}
                            className="absolute left-0 right-0 border-t border-slate-100"
                            style={{ top: `${top}px` }}
                          />
                        );
                      })}

                      <div className="absolute inset-0 flex items-end justify-between gap-5">
                        {rankedDrivers.map((driver, index) => {
                          const barHeight =
                            (driver.kpi_completed / chartMax) * PLOT_HEIGHT;
                          const isTop = index === 0;

                          return (
                            <div
                              key={`bar-${driver.driver_id}`}
                              className="flex min-w-[72px] flex-1 items-end justify-center"
                            >
                              <div
                                className={`w-10 rounded-t-[14px] transition-all ${
                                  isTop
                                    ? "bg-blue-500 shadow-[0_12px_24px_-14px_rgba(37,99,235,0.9)]"
                                    : "bg-slate-200"
                                }`}
                                style={{ height: `${Math.max(barHeight, 0)}px` }}
                              />
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="mt-5 flex items-start justify-between gap-5">
                      {rankedDrivers.map((driver) => (
                        <div
                          key={`label-${driver.driver_id}`}
                          className="min-w-[72px] flex-1"
                        >
                          <p className="w-full whitespace-nowrap text-center text-[1.02rem] font-semibold text-slate-500">
                            {driver.driver_name}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </AdminLayout>
  );
}
