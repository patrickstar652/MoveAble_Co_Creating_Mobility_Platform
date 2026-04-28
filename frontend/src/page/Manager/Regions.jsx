import { useEffect, useMemo, useState } from "react";
import {
  RefreshCw,
  Trophy,
  LayoutGrid,
  Search
} from "lucide-react";
import AdminLayout from "../../component/AdminLayout";
import axios from "axios";

export default function Regions() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState("volume");
  const [searchTerm, setSearchTerm] = useState("");

  const fetchTeamsData = async () => {
    try {
      setLoading(true);
      const response = await axios.get("http://127.0.0.1:8000/api/team-analytics/");
      setRows(response.data);
    } catch (error) {
      console.error("Gagal mengambil data tim:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTeamsData();
  }, []);

  const analyzedRows = useMemo(() => {
    const data = rows.map((dbRow) => {
      const total = Number(dbRow.total_orders || 0);
      const completed = Number(dbRow.completed_orders || 0);
      const drivers = Number(dbRow.driver_count || 0);
      return {
        id: dbRow.team_id,
        code: dbRow.team_code,
        total: total,
        completed: completed,
        load: drivers > 0 ? (total / drivers).toFixed(1) : "0.0",
        rate: total > 0 ? ((completed / total) * 100).toFixed(1) : "0.0"
      };
    });

    const filtered = data.filter(row =>
      row.code.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return [...filtered].sort((a, b) => {
      return sortBy === "rate" ? b.rate - a.rate : b.total - a.total;
    });
  }, [rows, sortBy, searchTerm]);

  const overallStats = useMemo(() => {
    const totalAll = analyzedRows.reduce((sum, r) => sum + r.total, 0);
    const totalDone = analyzedRows.reduce((sum, r) => sum + r.completed, 0);
    return {
      total: totalAll,
      completed: totalDone,
      pending: totalAll - totalDone,
      rate: totalAll > 0 ? Math.round((totalDone / totalAll) * 100) : 0
    };
  }, [analyzedRows]);

  const maxOrder = useMemo(() => {
    const values = analyzedRows.map(r => r.total);
    return values.length > 0 ? Math.max(...values) : 1;
  }, [analyzedRows]);

  return (
    <AdminLayout title="小組訂單分析">
      <div className="space-y-6">

        {/* STAT CARDS */}
        <div className="grid gap-6 md:grid-cols-2">
          <StatCard icon={Trophy} label="派單量最高小組" value={analyzedRows[0]?.code || "-"} color="text-amber-600 bg-amber-50" />
          <StatCard icon={LayoutGrid} label="營運中小組總數" value={`${analyzedRows.length} 組`} color="text-blue-600 bg-blue-50" />
        </div>

        {/* ANALYTICS VISUAL */}
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 p-8 bg-white rounded-[32px] border border-slate-200 shadow-sm">
            <div className="flex justify-between items-center mb-10">
              <h3 className="text-lg font-black text-slate-800">各小組派單量對比</h3>
              <div className="flex items-center gap-2 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                <span className="h-2 w-2 rounded-full bg-blue-500"></span> 總派單量
              </div>
            </div>
            <div className="h-56 flex items-end justify-around gap-4 px-2 border-b border-slate-100 pb-2">
              {loading ? <div className="font-black text-slate-300">LOADING...</div> : analyzedRows.map((row) => (
                <div key={`bar-${row.id}`} className="flex-1 flex flex-col items-center group relative h-full justify-end">
                  <div className="w-full max-w-[45px] bg-blue-600 rounded-t-xl transition-all duration-700 group-hover:bg-slate-800 relative cursor-pointer" style={{ height: `${(row.total / maxOrder) * 100}%` }}>
                    <div className="absolute -top-9 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-all bg-slate-800 text-white text-[10px] px-2 py-1 rounded-lg font-black z-10">{row.total} 單</div>
                  </div>
                  <span className="mt-4 text-[10px] font-black text-slate-500 uppercase">{row.code}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="p-8 bg-white rounded-[32px] border border-slate-200 shadow-sm flex flex-col items-center justify-between">
            <h3 className="text-lg font-black text-slate-800 w-full mb-4">總體達成率</h3>
            <div className="relative h-36 w-36 flex items-center justify-center">
              <svg viewBox="0 0 36 36" className="w-full h-full transform -rotate-90">
                <circle cx="18" cy="18" r="16" fill="none" className="stroke-slate-100" strokeWidth="3.5"></circle>
                <circle cx="18" cy="18" r="16" fill="none" strokeWidth="3.5" strokeDasharray={`${overallStats.rate}, 100`} strokeLinecap="round" className="stroke-blue-600 transition-all duration-1000"></circle>
              </svg>
              <div className="absolute flex flex-col items-center">
                <span className="text-2xl font-black text-slate-800">{overallStats.rate}%</span>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Average</span>
              </div>
            </div>
            <div className="w-full space-y-2 pt-4 border-t border-slate-50 mt-4 text-xs font-bold text-slate-400">
              <div className="flex justify-between"><span>已完成</span><span className="text-slate-800 italic">{overallStats.completed} 單</span></div>
              <div className="flex justify-between"><span>待處理</span><span className="text-slate-800 italic">{overallStats.pending} 單</span></div>
            </div>
          </div>
        </div>

        {/* SEARCH & FILTERS */}
        <div className="flex flex-wrap items-center gap-4 pt-4">
          <div className="flex bg-slate-100 p-1.5 rounded-2xl border border-slate-200 shadow-inner">
            <TabBtn active={sortBy === "volume"} onClick={() => setSortBy("volume")} label="依訂單量排序" />
            <TabBtn active={sortBy === "rate"} onClick={() => setSortBy("rate")} label="依達成率排序" />
          </div>

          <div className="flex-1 min-w-[300px] relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors" size={20} />
            <input
              type="text"
              placeholder="搜尋小組代號..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-6 py-3 bg-white border border-slate-200 rounded-2xl font-bold text-slate-700 focus:outline-none focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all shadow-sm"
            />
          </div>

          <button
            onClick={fetchTeamsData}
            disabled={loading}
            className="flex items-center gap-2 px-6 py-3 bg-white border border-slate-200 text-slate-700 rounded-2xl font-black hover:bg-slate-50 transition-all shadow-sm active:scale-95 disabled:opacity-50"
          >
            <RefreshCw size={18} className={loading ? "animate-spin" : ""} /> 刷新數據
          </button>
        </div>

        {/* TABLE SECTION - DISESUAIKAN DENGAN DESTINATION.JSX */}
        <div className="bg-white rounded-[32px] border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/50 border-b border-slate-100">
                  <th className="px-8 py-5 text-xs font-black text-slate-400 uppercase tracking-widest">小組代號</th>
                  <th className="px-8 py-5 text-xs font-black text-slate-400 uppercase tracking-widest text-center">總派單量</th>
                  <th className="px-8 py-5 text-xs font-black text-slate-400 uppercase tracking-widest text-center">平均司機負擔</th>
                  <th className="px-8 py-5 text-xs font-black text-slate-400 uppercase tracking-widest text-center">已完成訂單</th>
                  <th className="px-8 py-5 text-xs font-black text-slate-400 uppercase tracking-widest">小組達成進度</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {loading ? (
                  <tr><td colSpan="5" className="px-8 py-20 text-center font-black text-slate-300">FETCHING DATA...</td></tr>
                ) : analyzedRows.length > 0 ? (
                  analyzedRows.map((row) => (
                    <tr key={`row-${row.id}`} className="group hover:bg-blue-50/40 transition-all duration-300">
                      <td className="px-8 py-6">
                        <div className="flex items-center gap-4">
                          <div className="h-2.5 w-2.5 rounded-full bg-blue-600 shadow-[0_0_10px_rgba(37,99,235,0.6)]"></div>
                          <span className="text-[17px] font-black text-slate-700 tracking-tight">{row.code}</span>
                        </div>
                      </td>
                      <td className="px-8 py-6 text-center font-black text-[19px] text-slate-600">{row.total}</td>
                      <td className="px-8 py-6 text-center italic font-black text-[19px] text-slate-800">{row.load}</td>
                      <td className="px-8 py-6 text-center font-black text-[19px] text-emerald-500">{row.completed}</td>
                      <td className="px-8 py-6">
                        <div className="flex items-center gap-4">
                          <div className="h-3.5 w-40 bg-slate-100 rounded-full overflow-hidden flex-1 shadow-inner ring-1 ring-slate-200/50">
                            <div className="h-full bg-gradient-to-r from-blue-500 to-indigo-600 transition-all duration-1000" style={{ width: `${row.rate}%` }} />
                          </div>
                          <span className="font-black text-slate-800 text-[17px] min-w-[70px] text-right">{row.rate}%</span>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr><td colSpan="5" className="px-8 py-20 text-center font-black text-slate-300">未找到相關小組...</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}

// Sub-komponen tetap sama untuk menjaga konsistensi desain
function StatCard({ icon: Icon, label, value, color }) {
  return (
    <div className="p-8 bg-white rounded-[32px] border border-slate-200 flex items-center gap-6 group hover:shadow-md transition-all">
      <div className={`h-16 w-16 rounded-2xl flex items-center justify-center ${color}`}><Icon size={32} /></div>
      <div>
        <p className="text-[11px] font-black text-slate-400 uppercase tracking-[0.15em] mb-1">{label}</p>
        <p className="text-[28px] font-black text-slate-800 tracking-tighter leading-none">{value}</p>
      </div>
    </div>
  );
}

function TabBtn({ active, onClick, label }) {
  return (
    <button onClick={onClick} className={`px-8 py-2.5 rounded-xl text-sm font-black transition-all ${active ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-200" : "text-slate-400 hover:text-slate-600"}`}>
      {label}
    </button>
  );
}