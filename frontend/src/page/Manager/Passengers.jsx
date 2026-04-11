import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  Download,
  Shield,
  ShieldCheck,
  Users,
} from "lucide-react";
import AdminLayout from "../../component/AdminLayout";
import { supabase, warnMissingSupabaseConfig } from "../../lib/supabaseClient";

const SUBSIDY_LABELS = {
  general: "一般身分",
  low_income: "低收入戶",
  middle_low_income: "中低收入戶",
  none: "無補助",
};

const LEVEL_META = [
  { key: "1", label: "第 1 級", color: "#3b82f6" },
  { key: "2", label: "第 2 級", color: "#22c55e" },
  { key: "3", label: "第 3 級", color: "#f59e0b" },
];

const IDENTITY_META = [
  { key: "general", label: "一般身分", color: "bg-red-500" },
  { key: "middle_low_income", label: "中低收入戶", color: "bg-amber-500" },
  { key: "low_income", label: "低收入戶", color: "bg-emerald-500" },
  { key: "none", label: "無補助", color: "bg-violet-500" },
];

const MOCK_PASSENGERS = [
  { passenger_id: 1, passenger_name: "白想於", care_level: "2", ltc_subsidy_type: "general", need_stair: true },
  { passenger_id: 2, passenger_name: "李媽媽", care_level: "3", ltc_subsidy_type: "general", need_stair: true },
  { passenger_id: 3, passenger_name: "王大明", care_level: "1", ltc_subsidy_type: "general", need_stair: false },
  { passenger_id: 4, passenger_name: "陳林阿嬤", care_level: "1", ltc_subsidy_type: "general", need_stair: false },
  { passenger_id: 5, passenger_name: "李大同", care_level: "1", ltc_subsidy_type: "general", need_stair: true },
  { passenger_id: 6, passenger_name: "黃大謙", care_level: "1", ltc_subsidy_type: "general", need_stair: true },
  { passenger_id: 7, passenger_name: "林秀英", care_level: "2", ltc_subsidy_type: "general", need_stair: true },
  { passenger_id: 8, passenger_name: "陳小姐", care_level: "3", ltc_subsidy_type: "none", need_stair: true },
  { passenger_id: 9, passenger_name: "郭先生", care_level: "1", ltc_subsidy_type: "general", need_stair: true },
  { passenger_id: 10, passenger_name: "張奶奶", care_level: "1", ltc_subsidy_type: "none", need_stair: true },
];

function normalizePassenger(item, index) {
  return {
    passenger_id: item.passenger_id ?? index + 1,
    passenger_name: item.passenger_name ?? `乘客 ${index + 1}`,
    care_level: String(item.care_level ?? "1"),
    ltc_subsidy_type: item.ltc_subsidy_type ?? "general",
    need_stair: Boolean(item.need_stair),
  };
}

function getDonutBackground(levelData) {
  const total = levelData.reduce((sum, item) => sum + item.value, 0);

  if (!total) {
    return "conic-gradient(#e2e8f0 0deg 360deg)";
  }

  let current = 0;
  const segments = levelData.map((item) => {
    const start = current;
    const angle = (item.value / total) * 360;
    current += angle;
    return `${item.color} ${start}deg ${current}deg`;
  });

  return `conic-gradient(${segments.join(", ")})`;
}

function StatusBadge() {
  return (
    <span className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-500">
      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
      服務中
    </span>
  );
}

export default function Passengers() {
  const [passengers, setPassengers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let ignore = false;

    async function load() {
      if (!supabase) {
        warnMissingSupabaseConfig();
        if (!ignore) {
          setPassengers(MOCK_PASSENGERS);
          setLoading(false);
        }
        return;
      }

      try {
        setLoading(true);
        const { data, error } = await supabase
          .from("passengers")
          .select(
            "passenger_id, passenger_name, care_level, ltc_subsidy_type, need_stair",
          );

        if (error) {
          throw error;
        }

        if (!ignore) {
          const normalized = Array.isArray(data)
            ? data.map(normalizePassenger)
            : [];
          setPassengers(normalized.length ? normalized : MOCK_PASSENGERS);
        }
      } catch (error) {
        if (!ignore) {
          console.error("Failed to load passengers:", error);
          setPassengers(MOCK_PASSENGERS);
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

  const normalizedPassengers = useMemo(() => {
    return passengers.map(normalizePassenger);
  }, [passengers]);

  const stats = useMemo(() => {
    return {
      total: normalizedPassengers.length,
      highNeed: normalizedPassengers.filter((item) => {
        const level = Number(item.care_level);
        return level >= 7 && level <= 8;
      }).length,
      needStair: normalizedPassengers.filter((item) => item.need_stair).length,
    };
  }, [normalizedPassengers]);

  const levelDistribution = useMemo(() => {
    return LEVEL_META.map((item) => ({
      ...item,
      value: normalizedPassengers.filter(
        (passenger) => String(passenger.care_level) === item.key,
      ).length,
    }));
  }, [normalizedPassengers]);

  const identityDistribution = useMemo(() => {
    return IDENTITY_META.map((item) => ({
      ...item,
      value: normalizedPassengers.filter(
        (passenger) => passenger.ltc_subsidy_type === item.key,
      ).length,
    })).filter((item) => item.value > 0);
  }, [normalizedPassengers]);

  const topPassengers = useMemo(() => {
    return [...normalizedPassengers]
      .sort((a, b) => {
        if (Number(b.need_stair) !== Number(a.need_stair)) {
          return Number(b.need_stair) - Number(a.need_stair);
        }

        if (Number(b.care_level) !== Number(a.care_level)) {
          return Number(b.care_level) - Number(a.care_level);
        }

        return a.passenger_name.localeCompare(b.passenger_name, "zh-Hant");
      })
      .slice(0, 10);
  }, [normalizedPassengers]);

  const identityMax = useMemo(() => {
    return Math.max(
      1,
      identityDistribution.reduce((max, item) => Math.max(max, item.value), 0),
    );
  }, [identityDistribution]);

  const handleExport = () => {
    const rows = topPassengers.map((passenger) =>
      [
        passenger.passenger_name,
        `第 ${passenger.care_level} 級`,
        SUBSIDY_LABELS[passenger.ltc_subsidy_type] ?? "一般身分",
        passenger.need_stair ? "需要" : "不需要",
        "服務中",
      ].join(","),
    );

    const csv = [
      "乘客姓名,長照等級,身分資格,爬梯機需求,狀態",
      ...rows,
    ].join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "passenger-analysis.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const donutBackground = useMemo(
    () => getDonutBackground(levelDistribution),
    [levelDistribution],
  );

  return (
    <AdminLayout title="乘客客群分析">
      <div className="space-y-6">
        <section className="grid gap-4 xl:grid-cols-[1fr_1fr_1fr_420px]">
          <StatCard
            icon={Users}
            iconClassName="bg-blue-50 text-blue-500"
            label="本月活躍乘客"
            value={stats.total}
            note="當月有實際訂單者"
          />
          <StatCard
            icon={Activity}
            iconClassName="bg-orange-50 text-orange-500"
            label="高需求 (7-8級)"
            value={stats.highNeed}
          />
          <StatCard
            icon={ShieldCheck}
            iconClassName="bg-emerald-50 text-emerald-500"
            label="需爬梯機服務"
            value={stats.needStair}
          />

          <button
            type="button"
            onClick={handleExport}
            className="flex min-h-[112px] flex-col items-center justify-center gap-3 rounded-[26px] bg-slate-800 px-6 py-6 text-white shadow-sm transition hover:bg-slate-700"
          >
            <Download size={24} />
            <span className="text-base font-bold">匯出數據報表</span>
          </button>
        </section>

        <section className="grid gap-4 xl:grid-cols-[1fr_1fr]">
          <div className="rounded-[28px] border border-slate-200 bg-white px-6 py-5 shadow-sm">
            <div className="mb-8 flex items-center gap-3">
              <div className="rounded-xl bg-blue-50 p-2 text-blue-500">
                <Users size={18} />
              </div>
              <h2 className="text-xl font-black text-slate-800">
                長照等級分佈
              </h2>
            </div>

            {loading ? (
              <div className="h-[290px] animate-pulse rounded-3xl bg-slate-50" />
            ) : (
              <div className="flex min-h-[290px] flex-col items-center justify-center">
                <div className="relative flex h-44 w-44 items-center justify-center">
                  <div
                    className="h-44 w-44 rounded-full"
                    style={{ background: donutBackground }}
                  />
                  <div className="absolute flex h-28 w-28 items-center justify-center rounded-full bg-white text-center shadow-inner">
                    <div>
                      <p className="text-sm font-medium text-slate-400">總人數</p>
                      <p className="text-3xl font-black text-slate-800">
                        {stats.total}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-10 flex flex-wrap items-center justify-center gap-6">
                  {levelDistribution.map((item) => (
                    <div
                      key={item.key}
                      className="flex items-center gap-2 text-sm font-semibold text-slate-500"
                    >
                      <span
                        className="h-3 w-3 rounded-sm"
                        style={{ backgroundColor: item.color }}
                      />
                      <span>{item.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="rounded-[28px] border border-slate-200 bg-white px-6 py-5 shadow-sm">
            <div className="mb-8 flex items-center gap-3">
              <div className="rounded-xl bg-emerald-50 p-2 text-emerald-500">
                <Shield size={18} />
              </div>
              <h2 className="text-xl font-black text-slate-800">
                身分資格統計
              </h2>
            </div>

            {loading ? (
              <div className="h-[290px] animate-pulse rounded-3xl bg-slate-50" />
            ) : (
              <div className="space-y-12 py-4">
                {identityDistribution.map((item) => (
                  <div
                    key={item.key}
                    className="grid grid-cols-[92px_minmax(0,1fr)] items-center gap-4"
                  >
                    <p className="text-base font-semibold text-slate-500">
                      {item.label}
                    </p>

                    <div className="h-7 rounded-full bg-slate-50">
                      <div
                        className={`h-full rounded-full ${item.color}`}
                        style={{
                          width: `${(item.value / identityMax) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-6 py-5">
            <h2 className="text-xl font-black text-slate-800">
              活躍乘客名單明細
            </h2>
          </div>

          {loading ? (
            <div className="px-6 py-24 text-center text-slate-400">
              正在整理乘客分析資料...
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-400">
                  <tr>
                    <th className="px-6 py-4 font-semibold">乘客姓名</th>
                    <th className="px-6 py-4 font-semibold">長照等級</th>
                    <th className="px-6 py-4 font-semibold">身分資格</th>
                    <th className="px-6 py-4 font-semibold">爬梯機需求</th>
                    <th className="px-6 py-4 font-semibold">狀態</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {topPassengers.map((passenger) => (
                    <tr
                      key={passenger.passenger_id}
                      className="transition hover:bg-slate-50/70"
                    >
                      <td className="px-6 py-4 font-semibold text-slate-700">
                        {passenger.passenger_name}
                      </td>

                      <td className="px-6 py-4">
                        <span className="inline-flex rounded-lg bg-blue-50 px-3 py-1 text-xs font-bold text-blue-600">
                          第 {passenger.care_level} 級
                        </span>
                      </td>

                      <td className="px-6 py-4 text-slate-500">
                        {SUBSIDY_LABELS[passenger.ltc_subsidy_type] ?? "一般身分"}
                      </td>

                      <td className="px-6 py-4">
                        <span
                          className={`text-sm font-bold ${
                            passenger.need_stair
                              ? "text-rose-500"
                              : "text-slate-300"
                          }`}
                        >
                          {passenger.need_stair ? "需要" : "不需要"}
                        </span>
                      </td>

                      <td className="px-6 py-4">
                        <StatusBadge />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </AdminLayout>
  );
}

function StatCard({ icon: Icon, iconClassName, label, value, note }) {
  return (
    <div className="rounded-[26px] border border-slate-200 bg-white px-5 py-5 shadow-sm">
      <div className="flex items-start gap-3">
        <div className={`rounded-xl p-2 ${iconClassName}`}>
          <Icon size={18} />
        </div>

        <div>
          <p className="text-sm font-semibold text-slate-500">{label}</p>
          <div className="mt-2 flex items-end gap-2">
            <span className="text-5xl font-black leading-none text-slate-900">
              {value}
            </span>
            <span className="pb-1 text-sm font-semibold text-slate-300">位</span>
          </div>
          {note ? <p className="mt-2 text-xs text-slate-300">{note}</p> : null}
        </div>
      </div>
    </div>
  );
}
