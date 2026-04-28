import { useEffect, useMemo, useState } from "react";
import {
  Download,
  Shield,
  ShieldCheck,
  Users,
  AlertTriangle,
  Search
} from "lucide-react";
import AdminLayout from "../../component/AdminLayout";
import { supabase, warnMissingSupabaseConfig } from "../../lib/supabaseClient";

// --- 1. Konstanta & Meta ---
const SUBSIDY_LABELS = {
  general: "一般身分",
  low_income: "低收入戶",
  middle_low_income: "中低收入戶",
  none: "無補助",
};

const LEVEL_COLOR_MAP = {
  "1": { bg: "bg-blue-50", text: "text-blue-600", hex: "#3b82f6" },
  "2": { bg: "bg-cyan-50", text: "text-cyan-600", hex: "#06b6d4" },
  "3": { bg: "bg-teal-50", text: "text-teal-600", hex: "#14b8a6" },
  "4": { bg: "bg-emerald-50", text: "text-emerald-600", hex: "#10b981" },
  "5": { bg: "bg-green-50", text: "text-green-600", hex: "#22c55e" },
  "6": { bg: "bg-yellow-50", text: "text-yellow-600", hex: "#eab308" },
  "7": { bg: "bg-orange-50", text: "text-orange-600", hex: "#f97316" },
  "8": { bg: "bg-rose-50", text: "text-rose-600", hex: "#f43f5e" },
};

const LEVEL_META = Object.keys(LEVEL_COLOR_MAP).map(lv => ({
  key: lv,
  label: `第 ${lv} 級`,
  color: LEVEL_COLOR_MAP[lv].hex
}));

const IDENTITY_META = [
  { key: "general", label: "一般身分", color: "bg-red-500" },
  { key: "middle_low_income", label: "中低收入戶", color: "bg-amber-500" },
  { key: "low_income", label: "低收入戶", color: "bg-emerald-500" },
  { key: "none", label: "無補助", color: "bg-violet-500" },
];

// --- 2. Helper Functions ---
function maskName(name) {
  if (!name) return "";
  const len = name.length;
  if (len <= 1) return name;
  if (len === 2) return name[0] + "O";
  return `${name[0]}O${name[len - 1]}`;
}

/**
 * 核心修正：精確對應資料庫中的各種身分別名稱
 */
function normalizePassenger(item, index) {
  const rawName = item.passenger_name ?? `乘客 ${index + 1}`;

  // 取得原始身分別資料並去除空白
  let rawSubsidy = item.ltc_subsidy_type ? String(item.ltc_subsidy_type).trim() : "";
  let finalSubsidy = "none";

  // 1. 低收入戶判斷
  if (rawSubsidy === "low_income" || rawSubsidy === "低收入戶") {
    finalSubsidy = "low_income";
  }
  // 2. 中低收入戶判斷
  else if (rawSubsidy === "middle_low_income" || rawSubsidy === "中低收入戶") {
    finalSubsidy = "middle_low_income";
  }
  // 3. 一般身分判斷 (包含 "一般"、"一般戶"、"一般身分" 等多種可能)
  else if (
    rawSubsidy === "general" ||
    rawSubsidy === "一般身分" ||
    rawSubsidy === "一般" ||
    rawSubsidy === "一般戶"
  ) {
    finalSubsidy = "general";
  }
  // 4. 無補助或其他情況 (包含 None, NULL, 或是空白)
  else {
    finalSubsidy = "none";
  }

  // 處理長照等級 (NULL 或空值預設為第 1 級)
  const rawLevel = item.care_level ? String(item.care_level).trim() : "";
  const finalLevel = (rawLevel === "" || rawLevel === "null" || rawLevel === "undefined") ? "1" : rawLevel;

  return {
    passenger_id: item.passenger_id ?? index + 1,
    passenger_name: rawName,
    masked_name: maskName(rawName),
    care_level: finalLevel,
    ltc_subsidy_type: finalSubsidy,
    need_stair: Boolean(item.need_stair),
  };
}

function downloadCSV(data) {
  const headers = ["姓名,等級,身分別,是否需爬梯機"];
  const rows = data.map(p =>
    `${p.passenger_name},第 ${p.care_level} 級,${SUBSIDY_LABELS[p.ltc_subsidy_type]},${p.need_stair ? "是" : "否"}`
  );

  const csvContent = "\uFEFF" + headers.concat(rows).join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", `乘客客群分析報表_${new Date().toLocaleDateString()}.csv`);
  link.style.visibility = "hidden";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function getDonutBackground(levelData, total) {
  if (!total) return "conic-gradient(#e2e8f0 0deg 360deg)";
  let current = 0;
  const segments = LEVEL_META.map((meta) => {
    const dataItem = levelData.find(d => d.key === meta.key);
    const value = dataItem ? dataItem.value : 0;
    const start = current;
    const angle = (value / total) * 360;
    current += angle;
    return `${meta.color} ${start}deg ${current}deg`;
  });
  return `conic-gradient(${segments.join(", ")})`;
}

// --- 3. Main Component ---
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
      } catch (err) {
        console.error("載入失敗:", err);
      } finally {
        if (!ignore) setLoading(false);
      }
    }
    load();
    return () => { ignore = true; };
  }, []);

  const normalizedPassengers = useMemo(() => passengers.map(normalizePassenger), [passengers]);

  const filteredPassengers = useMemo(() => {
    return normalizedPassengers.filter(p =>
      p.passenger_name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [normalizedPassengers, searchQuery]);

  const stats = useMemo(() => ({
    total: normalizedPassengers.length,
    needStair: normalizedPassengers.filter(item => item.need_stair).length,
  }), [normalizedPassengers]);

  const highNeedList = useMemo(() => {
    return filteredPassengers.filter(p => Number(p.care_level) >= 7)
      .sort((a, b) => Number(b.care_level) - Number(a.care_level));
  }, [filteredPassengers]);

  const generalList = useMemo(() => {
    return filteredPassengers.filter(p => Number(p.care_level) < 7)
      .sort((a, b) => {
        if (Number(b.need_stair) !== Number(a.need_stair)) return Number(b.need_stair) - Number(a.need_stair);
        return a.masked_name.localeCompare(b.masked_name, "zh-Hant");
      });
  }, [filteredPassengers]);

  const levelLegendData = useMemo(() => {
    const counts = normalizedPassengers.reduce((acc, p) => {
      acc[p.care_level] = (acc[p.care_level] || 0) + 1;
      return acc;
    }, {});
    return LEVEL_META.map(m => ({ ...m, value: counts[m.key] || 0 }));
  }, [normalizedPassengers]);

  const identityDistribution = useMemo(() => {
    const counts = { general: 0, low_income: 0, middle_low_income: 0, none: 0 };
    normalizedPassengers.forEach(p => {
      if (counts.hasOwnProperty(p.ltc_subsidy_type)) counts[p.ltc_subsidy_type]++;
      else counts.none++;
    });
    return IDENTITY_META.map(m => ({ ...m, value: counts[m.key] }));
  }, [normalizedPassengers]);

  const donutBackground = useMemo(() => getDonutBackground(levelLegendData, stats.total), [levelLegendData, stats.total]);

  const handleExport = () => {
    if (normalizedPassengers.length === 0) return alert("目前沒有資料可以匯出");
    downloadCSV(normalizedPassengers);
  };

  return (
    <AdminLayout title="乘客客群分析">
      <div className="space-y-6 pb-6">

        <div className="grid gap-6 lg:grid-cols-2">
          {/* LEFT: 長照等級分佈 */}
          <div className="rounded-[32px] border border-slate-200 bg-white p-8 shadow-sm flex flex-col items-center justify-between h-full">
            <div className="w-full mb-6 flex items-center gap-3">
              <div className="rounded-xl bg-blue-50 p-2 text-blue-500"><Users size={18} /></div>
              <h2 className="text-2xl font-black text-slate-800 tracking-tighter">長照等級分佈 (1-8級)</h2>
            </div>

            <div className="relative my-4 h-64 w-64 flex-shrink-0">
              <div className="h-full w-full rounded-full shadow-lg" style={{ background: donutBackground }} />
              <div className="absolute inset-6 flex flex-col items-center justify-center rounded-full bg-white">
                <span className="text-4xl font-black text-slate-800">{stats.total}</span>
                <span className="text-sm font-bold text-slate-400 uppercase tracking-widest">總計</span>
              </div>
            </div>

            <div className="w-full grid grid-cols-4 gap-2 mt-6">
              {levelLegendData.map((item) => {
                const colorStyle = LEVEL_COLOR_MAP[item.key];
                return (
                  <div key={item.key} className={`text-center ${colorStyle.bg} p-2.5 rounded-2xl border border-white hover:border-slate-200 transition`}>
                    <p className={`text-xs font-black ${colorStyle.text} uppercase`}>{item.label}</p>
                    <p className="text-xl font-black text-slate-800 leading-none mt-0.5">{item.value}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* RIGHT: Stat Cards + Identity Statistics */}
          <div className="flex flex-col gap-6">
            <div className="grid grid-cols-2 gap-4">
              <StatCard icon={ShieldCheck} iconClassName="bg-emerald-50 text-emerald-500" label="需爬梯機" value={stats.needStair} />
              <button
                onClick={handleExport}
                className="flex h-[112px] flex-col items-center justify-center gap-1 rounded-[26px] bg-slate-800 p-4 text-white shadow-sm hover:bg-slate-700 active:scale-95 transition-all"
              >
                <Download size={22} />
                <span className="text-sm font-bold">匯出完整報表</span>
              </button>
            </div>

            <div className="rounded-[32px] border border-slate-200 bg-white p-8 shadow-sm flex-1">
              <div className="mb-8 flex items-center gap-3">
                <div className="rounded-xl bg-emerald-50 p-2 text-emerald-500"><Shield size={18} /></div>
                <h2 className="text-2xl font-black text-slate-800 tracking-tighter">社會身分別統計</h2>
              </div>
              <div className="space-y-6">
                {identityDistribution.map((item) => (
                  <div key={item.key}>
                    <div className="mb-2 flex justify-between">
                      <span className="text-lg font-bold text-slate-500">{item.label}</span>
                      <span className="text-lg font-black text-slate-800">{item.value} 位</span>
                    </div>
                    <div className="h-4 w-full overflow-hidden rounded-full bg-slate-100 p-1">
                      <div
                        className={`h-full rounded-full transition-all duration-1000 ${item.color}`}
                        style={{ width: `${stats.total > 0 ? (item.value / stats.total) * 100 : 0}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* SEARCH BAR */}
        <div className="relative w-full">
          <div className="absolute inset-y-0 left-0 pl-6 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-slate-400" />
          </div>
          <input
            type="text"
            className="block w-full pl-14 pr-6 py-4 bg-white border border-slate-200 rounded-[22px] shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-lg font-medium placeholder-slate-400 transition-all"
            placeholder="搜尋乘客姓名..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {/* ROW 2: High Need List */}
        <section className="overflow-hidden rounded-[28px] border border-orange-200 bg-white shadow-sm">
          <div className="px-8 py-5 bg-orange-50/50 border-b border-orange-100 flex justify-between items-center">
            <div className="flex items-center gap-2">
              <AlertTriangle size={20} className="text-orange-500" />
              <h2 className="text-2xl font-black text-slate-800">高需求關注名單 (第 7-8 級)</h2>
            </div>
            <span className="bg-orange-500 text-white px-3 py-1 rounded-full text-sm font-bold shadow-inner">
              共找到 {highNeedList.length} 位
            </span>
          </div>
          <div className="max-h-[350px] overflow-auto">
            <table className="w-full text-left">
              <thead className="sticky top-0 bg-white/95 backdrop-blur-sm z-10 text-slate-400 font-bold border-b border-slate-100">
                <tr>
                  <th className="px-8 py-4 uppercase text-sm tracking-widest">姓名</th>
                  <th className="px-8 py-4 uppercase text-sm tracking-widest">等級</th>
                  <th className="px-8 py-4 uppercase text-sm tracking-widest">身分</th>
                  <th className="px-8 py-4 uppercase text-sm tracking-widest">爬梯機</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {highNeedList.map(p => {
                  const colorStyle = LEVEL_COLOR_MAP[p.care_level] || LEVEL_COLOR_MAP["8"];
                  return (
                    <tr key={p.passenger_id} className="hover:bg-slate-50 transition">
                      <td className="px-8 py-4 font-bold text-lg text-slate-700">{p.masked_name}</td>
                      <td className="px-8 py-4">
                        <span className={`${colorStyle.bg} ${colorStyle.text} px-4 py-1.5 rounded-full text-sm font-black shadow-sm`}>
                          第 {p.care_level} 級
                        </span>
                      </td>
                      <td className="px-8 py-4 text-lg text-slate-500">{SUBSIDY_LABELS[p.ltc_subsidy_type]}</td>
                      <td className="px-8 py-4">
                        <span className={`inline-flex items-center gap-1.5 font-black text-lg ${p.need_stair ? "text-rose-600 bg-rose-50 px-3 py-1 rounded-lg" : "text-slate-300"}`}>
                          {p.need_stair ? "需要" : "不需要"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* ROW 3: Full List Table */}
        <section className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm">
          <div className="px-8 py-5 bg-slate-50/50 border-b border-slate-100 flex justify-between items-center">
            <h2 className="text-2xl font-black text-slate-800 uppercase tracking-tighter">完整乘客名單表 (第 1-6 級)</h2>
            <span className="bg-slate-500 text-white px-3 py-1 rounded-full text-sm font-bold shadow-inner">
              共找到 {generalList.length} 位
            </span>
          </div>
          <div className="max-h-[500px] overflow-auto">
            <table className="w-full text-left">
              <thead className="sticky top-0 bg-white border-b border-slate-100 z-10 text-slate-400 font-bold">
                <tr>
                  <th className="px-8 py-4 uppercase text-sm tracking-widest">姓名</th>
                  <th className="px-8 py-4 uppercase text-sm tracking-widest">等級</th>
                  <th className="px-8 py-4 uppercase text-sm tracking-widest">身分</th>
                  <th className="px-8 py-4 uppercase text-sm tracking-widest">爬梯機</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {generalList.map(p => {
                  const colorStyle = LEVEL_COLOR_MAP[p.care_level] || LEVEL_COLOR_MAP["1"];
                  return (
                    <tr key={p.passenger_id} className="hover:bg-slate-50/70 transition">
                      <td className="px-8 py-4 font-bold text-lg text-slate-700">{p.masked_name}</td>
                      <td className="px-8 py-4">
                        <span className={`${colorStyle.bg} ${colorStyle.text} px-2.5 py-1 rounded-md text-sm font-bold whitespace-nowrap border border-current/10`}>
                          第 {p.care_level} 級
                        </span>
                      </td>
                      <td className="px-8 py-4 text-lg text-slate-500">{SUBSIDY_LABELS[p.ltc_subsidy_type]}</td>
                      <td className="px-8 py-4"><span className={`font-black text-lg ${p.need_stair ? "text-rose-500" : "text-slate-300"}`}>{p.need_stair ? "需要" : "不需要"}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </AdminLayout>
  );
}

// --- STAT CARD COMPONENT ---
function StatCard({ icon: Icon, iconClassName, label, value }) {
  return (
    <div className="rounded-[26px] border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition h-[112px]">
      <div className="flex items-center gap-4">
        <div className={`rounded-xl p-3 ${iconClassName}`}><Icon size={18} /></div>
        <div>
          <p className="text-sm font-bold text-slate-400 uppercase tracking-tight">{label}</p>
          <div className="mt-0.5 flex items-end gap-1">
            <span className="text-3xl font-black tracking-tight text-slate-900 leading-none">{value}</span>
            <span className="pb-0.5 text-sm font-bold text-slate-300">位</span>
          </div>
        </div>
      </div>
    </div>
  );
}