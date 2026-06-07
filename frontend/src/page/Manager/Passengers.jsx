import { useEffect, useMemo, useState } from "react";
import {
  Download,
  Search,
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

const IDENTITY_META = [
  { key: "general", label: "一般身分", color: "bg-blue-500" },
  { key: "low_income", label: "低收入戶", color: "bg-rose-500" },
  { key: "middle_low_income", label: "中低收入戶", color: "bg-amber-500" },
  { key: "none", label: "無補助", color: "bg-slate-400" },
];

const LEVEL_META = Array.from({ length: 8 }, (_, index) => ({
  key: String(index + 1),
  label: `${index + 1}級`,
}));

const LEVEL_COLOR_MAP = {
  1: { bg: "bg-slate-100", text: "text-slate-600" },
  2: { bg: "bg-cyan-100", text: "text-cyan-700" },
  3: { bg: "bg-blue-100", text: "text-blue-700" },
  4: { bg: "bg-indigo-100", text: "text-indigo-700" },
  5: { bg: "bg-violet-100", text: "text-violet-700" },
  6: { bg: "bg-fuchsia-100", text: "text-fuchsia-700" },
  7: { bg: "bg-orange-100", text: "text-orange-700" },
  8: { bg: "bg-rose-100", text: "text-rose-700" },
};

function maskName(name) {
  if (!name) return "未命名";
  const len = name.length;
  if (len <= 1) return `${name[0]}O`;
  if (len === 2) return `${name[0]}O`;
  return `${name[0]}O${name[len - 1]}`;
}

function normalizeSubsidy(value) {
  const raw = value ? String(value).trim() : "";
  if (raw === "low_income" || raw === "低收入戶") return "low_income";
  if (raw === "middle_low_income" || raw === "中低收入戶") return "middle_low_income";
  if (["general", "一般身分", "一般", "一般戶"].includes(raw)) return "general";
  return "none";
}

function normalizePassenger(item, index) {
  const rawName = item.passenger_name ?? `乘客 ${index + 1}`;
  const rawLevel = item.care_level ? String(item.care_level).trim() : "";
  return {
    passenger_id: item.passenger_id ?? index,
    passenger_name: rawName,
    masked_name: maskName(rawName),
    care_level: rawLevel && rawLevel !== "null" && rawLevel !== "undefined" ? rawLevel : "1",
    ltc_subsidy_type: normalizeSubsidy(item.ltc_subsidy_type),
    need_stair: Boolean(item.need_stair),
  };
}

function downloadCSV(data) {
  const headers = ["姓名,等級,身分別,是否需爬梯機"];
  const rows = data.map((passenger) =>
    `${passenger.passenger_name},第 ${passenger.care_level} 級,${SUBSIDY_LABELS[passenger.ltc_subsidy_type]},${passenger.need_stair ? "是" : "否"}`
  );
  const blob = new Blob(["\uFEFF" + headers.concat(rows).join("\n")], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "passenger_analysis.csv";
  link.click();
  URL.revokeObjectURL(url);
}

function getDonutBackground(data, total) {
  if (!total) return "conic-gradient(#e2e8f0 0 100%)";
  const colors = ["#94a3b8", "#06b6d4", "#3b82f6", "#6366f1", "#8b5cf6", "#d946ef", "#f97316", "#e11d48"];
  let cursor = 0;
  const segments = data.map((item, index) => {
    const start = cursor;
    const end = cursor + (item.value / total) * 100;
    cursor = end;
    return `${colors[index]} ${start}% ${end}%`;
  });
  return `conic-gradient(${segments.join(", ")})`;
}

export default function Passengers() {
  const [passengers, setPassengers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    let ignore = false;

    async function load() {
      if (!supabase) {
        warnMissingSupabaseConfig();
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const { data, error } = await supabase
          .from("passengers")
          .select("passenger_id, passenger_name, care_level, ltc_subsidy_type, need_stair");
        if (error) throw error;
        if (!ignore) setPassengers(data || []);
      } catch (error) {
        console.error("Load passengers failed:", error);
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    load();
    return () => {
      ignore = true;
    };
  }, []);

  const normalizedPassengers = useMemo(
    () => passengers.map(normalizePassenger),
    [passengers]
  );

  const filteredPassengers = useMemo(() => {
    const keyword = searchQuery.trim().toLowerCase();
    return normalizedPassengers.filter((passenger) =>
      passenger.passenger_name.toLowerCase().includes(keyword)
    );
  }, [normalizedPassengers, searchQuery]);

  const categorizedLists = useMemo(() => {
    const lists = { level1: [], level23: [], level46: [], level78: [] };
    filteredPassengers.forEach((passenger) => {
      const level = Number(passenger.care_level);
      if (level === 1) lists.level1.push(passenger);
      else if (level >= 2 && level <= 3) lists.level23.push(passenger);
      else if (level >= 4 && level <= 6) lists.level46.push(passenger);
      else lists.level78.push(passenger);
    });
    return lists;
  }, [filteredPassengers]);

  const stats = useMemo(
    () => ({
      total: normalizedPassengers.length,
      needStair: normalizedPassengers.filter((item) => item.need_stair).length,
    }),
    [normalizedPassengers]
  );

  const levelLegendData = useMemo(() => {
    const counts = normalizedPassengers.reduce((acc, passenger) => {
      acc[passenger.care_level] = (acc[passenger.care_level] || 0) + 1;
      return acc;
    }, {});
    return LEVEL_META.map((meta) => ({ ...meta, value: counts[meta.key] || 0 }));
  }, [normalizedPassengers]);

  const identityDistribution = useMemo(() => {
    const counts = { general: 0, low_income: 0, middle_low_income: 0, none: 0 };
    normalizedPassengers.forEach((passenger) => {
      counts[passenger.ltc_subsidy_type] += 1;
    });
    return IDENTITY_META.map((meta) => ({ ...meta, value: counts[meta.key] }));
  }, [normalizedPassengers]);

  const donutBackground = useMemo(
    () => getDonutBackground(levelLegendData, stats.total),
    [levelLegendData, stats.total]
  );

  const handleExport = () => {
    if (normalizedPassengers.length === 0) {
      alert("目前沒有資料可以匯出");
      return;
    }
    downloadCSV(normalizedPassengers);
  };

  return (
    <AdminLayout title="乘客客群分析">
      <div className="space-y-6 pb-6">
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="flex h-full flex-col items-center justify-between rounded-[32px] border border-slate-200 bg-white p-8 shadow-sm transition hover:shadow-lg">
            <div className="mb-6 flex w-full items-center gap-3">
              <div className="rounded-xl bg-blue-50 p-2 text-blue-500">
                <Users size={18} />
              </div>
              <h2 className="text-2xl font-black tracking-tight text-slate-800">
                長照等級分佈
              </h2>
            </div>

            <div className="relative my-4 h-64 w-64">
              <div className="h-full w-full rounded-full shadow-lg" style={{ background: donutBackground }} />
              <div className="absolute inset-6 flex flex-col items-center justify-center rounded-full bg-white">
                <span className="text-4xl font-black text-slate-800">{stats.total}</span>
                <span className="text-sm font-bold uppercase tracking-widest text-slate-400">總計</span>
              </div>
            </div>

            <div className="mt-6 grid w-full grid-cols-4 gap-2">
              {levelLegendData.map((item) => {
                const colorStyle = LEVEL_COLOR_MAP[item.key];
                return (
                  <div key={item.key} className={`${colorStyle.bg} rounded-2xl border border-white p-2.5 text-center transition hover:scale-105`}>
                    <p className={`${colorStyle.text} text-xs font-black uppercase`}>{item.label}</p>
                    <p className="text-xl font-black text-slate-800">{item.value}</p>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="flex flex-col gap-6">
            <div className="grid grid-cols-2 gap-4">
              <StatCard icon={ShieldCheck} iconClassName="bg-emerald-50 text-emerald-500" label="需爬梯機" value={stats.needStair} />
              <button
                onClick={handleExport}
                className="flex h-[112px] flex-col items-center justify-center rounded-[26px] bg-slate-800 text-white shadow-sm transition hover:bg-slate-900 hover:shadow-xl active:scale-95"
              >
                <Download size={22} className="mb-1" />
                <span className="text-sm font-bold">匯出完整報表</span>
              </button>
            </div>

            <div className="flex-1 rounded-[32px] border border-slate-200 bg-white p-8 shadow-sm transition hover:shadow-md">
              <div className="mb-6 flex items-center gap-3">
                <div className="rounded-xl bg-emerald-50 p-2 text-emerald-500">
                  <Shield size={18} />
                </div>
                <h2 className="text-2xl font-black tracking-tight text-slate-800">
                  社會身分別統計
                </h2>
              </div>

              {identityDistribution.map((item) => (
                <div key={item.key} className="group mb-4">
                  <div className="mb-2 flex justify-between">
                    <span className="font-bold text-slate-500">{item.label}</span>
                    <span className="font-black text-slate-800">{item.value} 位</span>
                  </div>
                  <div className="h-4 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`${item.color} h-full transition-all duration-500`}
                      style={{ width: `${stats.total > 0 ? (item.value / stats.total) * 100 : 0}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <label className="relative block w-full">
          <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
          <input
            className="w-full rounded-[22px] border-2 border-slate-100 bg-white py-4 pl-14 pr-6 text-lg font-medium shadow-sm outline-none transition focus:border-blue-400 focus:shadow-md"
            placeholder="搜尋乘客姓名..."
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
          />
        </label>

        {loading ? (
          <div className="rounded-[28px] border border-slate-200 bg-white px-8 py-20 text-center font-black text-slate-300">
            載入中...
          </div>
        ) : (
          <>
            <PassengerTable list={categorizedLists.level78} title="高需求關注名單 (第 7-8 級)" />
            <PassengerTable list={categorizedLists.level46} title="中高需求名單 (第 4-6 級)" />
            <PassengerTable list={categorizedLists.level23} title="一般需求名單 (第 2-3 級)" />
            <PassengerTable list={categorizedLists.level1} title="基礎需求名單 (第 1 級)" />
          </>
        )}
      </div>
    </AdminLayout>
  );
}

function PassengerTable({ list, title }) {
  return (
    <section className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm transition hover:shadow-lg">
      <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/50 px-8 py-5">
        <h2 className="text-2xl font-black tracking-tight text-slate-800">{title}</h2>
        <span className="rounded-full bg-slate-500 px-3 py-1 text-sm font-bold text-white">
          共 {list.length} 位
        </span>
      </div>

      <div className="max-h-[350px] overflow-auto">
        <table className="w-full text-left">
          <thead className="sticky top-0 z-10 border-b border-slate-100 bg-white/95 text-slate-400 backdrop-blur-sm">
            <tr>
              <th className="px-8 py-4 text-sm font-bold uppercase tracking-widest">姓名</th>
              <th className="px-8 py-4 text-sm font-bold uppercase tracking-widest">等級</th>
              <th className="px-8 py-4 text-sm font-bold uppercase tracking-widest">身分</th>
              <th className="px-8 py-4 text-sm font-bold uppercase tracking-widest">爬梯機</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {list.map((passenger) => {
              const colorStyle = LEVEL_COLOR_MAP[passenger.care_level] || LEVEL_COLOR_MAP[1];
              return (
                <tr key={passenger.passenger_id} className="transition hover:bg-blue-50/40">
                  <td className="px-8 py-4 text-lg font-bold text-slate-700">{passenger.masked_name}</td>
                  <td className="px-8 py-4">
                    <span className={`${colorStyle.bg} ${colorStyle.text} rounded-full px-4 py-1.5 text-sm font-black`}>
                      第 {passenger.care_level} 級
                    </span>
                  </td>
                  <td className="px-8 py-4 text-lg text-slate-500">{SUBSIDY_LABELS[passenger.ltc_subsidy_type]}</td>
                  <td className="px-8 py-4">
                    <span className={`text-lg font-black ${passenger.need_stair ? "text-rose-500" : "text-slate-300"}`}>
                      {passenger.need_stair ? "需要" : "不需要"}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function StatCard({ icon: Icon, iconClassName, label, value }) {
  return (
    <div className="h-[112px] rounded-[26px] border border-slate-200 bg-white p-6 shadow-sm transition hover:scale-[1.02] hover:shadow-lg">
      <div className="flex items-center gap-4">
        <div className={`rounded-xl p-3 ${iconClassName}`}>
          <Icon size={18} />
        </div>
        <div>
          <p className="text-sm font-bold uppercase text-slate-400">{label}</p>
          <span className="text-3xl font-black">{value} 位</span>
        </div>
      </div>
    </div>
  );
}
