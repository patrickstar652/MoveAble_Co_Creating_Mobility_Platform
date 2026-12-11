import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import {
  BarChart3,
  LayoutGrid,
  RefreshCw,
  Search,
  Trophy,
} from "lucide-react";
import AdminLayout from "../../component/AdminLayout";

const API_URL = "http://127.0.0.1:8000/api/team-analytics/";

export default function Regions() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedTeam, setSelectedTeam] = useState("all");
  const [selectedYear, setSelectedYear] = useState("all");
  const [selectedMonth, setSelectedMonth] = useState("all");

  const fetchTeamsData = async () => {
    try {
      setLoading(true);
      const response = await axios.get(API_URL, {
        params: {
          year: selectedYear,
          month: selectedMonth,
        },
      });
      setRows(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.error("Failed to fetch team analytics:", error);
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTeamsData();
  }, [selectedYear, selectedMonth]);

  const teamList = useMemo(() => rows.map((row) => row.team_code), [rows]);

  const allDriversData = useMemo(() => {
    return rows
      .flatMap((team) =>
        (team.drivers ?? []).map((driver) => ({
          id: driver.driver_id,
          code: driver.driver_name,
          total: Number(driver.total_orders || 0),
        }))
      )
      .sort((a, b) => b.total - a.total);
  }, [rows]);

  const analyzedRows = useMemo(() => {
    const keyword = searchTerm.trim().toLowerCase();

    if (selectedTeam === "all") {
      return rows
        .map((team) => ({
          id: team.team_id,
          code: team.team_code,
          total: Number(team.total_orders || 0),
          completed: Number(team.completed_orders || 0),
          rejected: Number(team.rejected_orders || 0),
          load: Number(team.avg_load ?? 0).toFixed(1),
          rate: Number(team.completion_rate ?? 0).toFixed(1),
        }))
        .filter((row) => row.code?.toLowerCase().includes(keyword))
        .sort((a, b) => b.total - a.total);
    }

    const team = rows.find((row) => row.team_code === selectedTeam);
    return (team?.drivers ?? [])
      .map((driver) => {
        const total = Number(driver.total_orders || 0);
        const completed = Number(driver.completed_orders || 0);
        return {
          id: driver.driver_id,
          code: driver.driver_name,
          total,
          completed,
          rejected: Number(driver.rejected_orders || 0),
          load: "-",
          rate: total > 0 ? ((completed / total) * 100).toFixed(1) : "0.0",
          gender: driver.gender,
          hasStairClimber: Boolean(driver.has_stair_climber),
          isLeader: Boolean(driver.is_team_leader),
        };
      })
      .filter((row) => row.code?.toLowerCase().includes(keyword))
      .sort((a, b) => b.total - a.total);
  }, [rows, searchTerm, selectedTeam]);

  const overallStats = useMemo(() => {
    const total = analyzedRows.reduce((sum, row) => sum + row.total, 0);
    const completed = analyzedRows.reduce((sum, row) => sum + row.completed, 0);
    const rejected = analyzedRows.reduce((sum, row) => sum + row.rejected, 0);
    return {
      total,
      completed,
      rejected,
      rate: total > 0 ? Math.round((completed / total) * 100) : 0,
    };
  }, [analyzedRows]);

  const maxOrder = useMemo(() => {
    return Math.max(...analyzedRows.map((row) => row.total), 1);
  }, [analyzedRows]);

  const maxDriverOrder = useMemo(() => {
    return Math.max(...allDriversData.map((driver) => driver.total), 1);
  }, [allDriversData]);

  return (
    <AdminLayout title="小組訂單分析">
      <div className="space-y-6">
        <div className="grid gap-6 md:grid-cols-2">
          <StatCard
            icon={Trophy}
            label={selectedTeam === "all" ? "最高派單量小組" : "該組最高派單司機"}
            value={analyzedRows[0]?.code || "-"}
            color="text-amber-600 bg-amber-50"
          />
          <StatCard
            icon={LayoutGrid}
            label={selectedTeam === "all" ? "營運中小組總數" : "該組司機數"}
            value={`${analyzedRows.length} ${selectedTeam === "all" ? "組" : "人"}`}
            color="text-blue-600 bg-blue-50"
          />
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <section className="rounded-[32px] border border-slate-200 bg-white p-8 shadow-sm lg:col-span-2">
            <div className="mb-10 flex items-center justify-between">
              <h3 className="text-lg font-black text-slate-800">
                {selectedTeam === "all" ? "各小組派單量對比" : "各司機派單量對比"}
              </h3>
              <div className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-slate-400">
                <span className="h-2 w-2 rounded-full bg-blue-500" />
                總派單量
              </div>
            </div>
            <div className="flex h-56 items-end justify-around gap-4 border-b border-slate-100 px-2 pb-2">
              {loading ? (
                <div className="font-black text-slate-300">載入中...</div>
              ) : (
                analyzedRows.map((row) => (
                  <div key={`bar-${row.id}`} className="group relative flex h-full flex-1 flex-col items-center justify-end">
                    <div
                      className="relative w-full max-w-[45px] cursor-pointer rounded-t-xl bg-blue-600 transition-all duration-500 group-hover:bg-slate-800"
                      style={{ height: `${(row.total / maxOrder) * 100}%` }}
                    >
                      <div className="absolute -top-10 left-1/2 z-10 -translate-x-1/2 rounded-lg bg-slate-800 px-3 py-1.5 text-[10px] font-black text-white opacity-0 shadow-xl transition-all group-hover:-top-12 group-hover:opacity-100">
                        {row.total} 單
                      </div>
                    </div>
                    <span className="mt-4 w-full truncate text-center text-[10px] font-black uppercase text-slate-500">
                      {row.code}
                    </span>
                  </div>
                ))
              )}
            </div>
          </section>

          <section className="flex flex-col items-center justify-between rounded-[32px] border border-slate-200 bg-white p-8 shadow-sm">
            <h3 className="mb-4 w-full text-lg font-black text-slate-800">總體達成率</h3>
            <div className="relative flex h-36 w-36 items-center justify-center">
              <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90">
                <circle cx="18" cy="18" r="16" fill="none" className="stroke-slate-100" strokeWidth="3.5" />
                <circle
                  cx="18"
                  cy="18"
                  r="16"
                  fill="none"
                  strokeWidth="3.5"
                  strokeDasharray={`${overallStats.rate}, 100`}
                  strokeLinecap="round"
                  className="stroke-blue-600 transition-all duration-1000"
                />
              </svg>
              <div className="absolute flex flex-col items-center">
                <span className="text-2xl font-black text-slate-800">{overallStats.rate}%</span>
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">平均值</span>
              </div>
            </div>
            <div className="mt-4 w-full space-y-2 border-t border-slate-50 pt-4 text-sm font-bold text-slate-400">
              <div className="flex justify-between">
                <span>已完成</span>
                <span className="text-slate-800">{overallStats.completed} 單</span>
              </div>
              <div className="flex justify-between">
                <span>拒單數</span>
                <span className="text-red-500">{overallStats.rejected} 單</span>
              </div>
            </div>
          </section>
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-4">
          <label className="relative min-w-[260px] flex-1">
            <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
            <input
              type="text"
              placeholder={selectedTeam === "all" ? "搜尋小組代碼..." : "搜尋司機姓名..."}
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              className="w-full rounded-3xl bg-white py-4 pl-14 pr-6 font-bold shadow-sm outline-none focus:ring-2 focus:ring-blue-500"
            />
          </label>

          <select
            value={selectedYear}
            onChange={(event) => {
              setSelectedYear(event.target.value);
              if (event.target.value === "all") setSelectedMonth("all");
            }}
            className="rounded-3xl border border-slate-200 bg-white px-4 py-4 font-black text-slate-600 shadow-sm outline-none"
          >
            <option value="all">全部年份</option>
            {[2025, 2026, 2027].map((year) => (
              <option key={year} value={year}>{year} 年</option>
            ))}
          </select>

          <select
            value={selectedMonth}
            disabled={selectedYear === "all"}
            onChange={(event) => setSelectedMonth(event.target.value)}
            className="rounded-3xl border border-slate-200 bg-white px-4 py-4 font-black text-slate-600 shadow-sm outline-none disabled:opacity-50"
          >
            <option value="all">全部月份</option>
            {Array.from({ length: 12 }, (_, index) => index + 1).map((month) => (
              <option key={month} value={month}>{month} 月</option>
            ))}
          </select>

          <select
            value={selectedTeam}
            onChange={(event) => {
              setSelectedTeam(event.target.value);
              setSearchTerm("");
            }}
            className="min-w-[180px] flex-1 rounded-3xl bg-white px-6 py-4 font-bold shadow-sm outline-none"
          >
            <option value="all">所有小組</option>
            {teamList.map((code) => (
              <option key={code} value={code}>{code}</option>
            ))}
          </select>

          <button
            onClick={fetchTeamsData}
            className="rounded-3xl bg-white px-6 py-4 font-black text-slate-600 shadow-sm transition hover:text-blue-600"
          >
            <RefreshCw size={20} className={loading ? "animate-spin" : ""} />
          </button>
        </div>

        <section className="overflow-hidden rounded-[32px] border border-slate-200 bg-white shadow-sm">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/50">
                <th className="px-8 py-5 text-xs font-black uppercase tracking-widest text-slate-400">
                  {selectedTeam === "all" ? "小組代碼" : "司機名稱"}
                </th>
                {selectedTeam !== "all" && (
                  <>
                    <th className="px-4 py-5 text-center text-xs font-black uppercase tracking-widest text-slate-400">性別</th>
                    <th className="px-4 py-5 text-center text-xs font-black uppercase tracking-widest text-slate-400">爬梯機</th>
                  </>
                )}
                <th className="px-8 py-5 text-center text-xs font-black uppercase tracking-widest text-slate-400">總派單</th>
                <th className="px-8 py-5 text-center text-xs font-black uppercase tracking-widest text-slate-400">拒單數</th>
                <th className="px-8 py-5 text-center text-xs font-black uppercase tracking-widest text-slate-400">已完成</th>
                <th className="px-8 py-5 text-center text-xs font-black uppercase tracking-widest text-slate-400">平均負荷</th>
                <th className="px-8 py-5 text-xs font-black uppercase tracking-widest text-slate-400">達成進度</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {analyzedRows.map((row) => (
                <tr key={`row-${row.id}`} className="transition hover:bg-blue-50/50">
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-4">
                      <span className="h-2.5 w-2.5 rounded-full bg-blue-600" />
                      <div className="flex flex-col">
                        <span className="text-[17px] font-black tracking-tight text-slate-700">{row.code}</span>
                        {row.isLeader && <span className="mt-1 w-fit rounded-md border border-amber-100 bg-amber-50 px-2 py-0.5 text-xs font-black text-amber-500">組長</span>}
                      </div>
                    </div>
                  </td>
                  {selectedTeam !== "all" && (
                    <>
                      <td className="px-4 py-6 text-center">
                        <span className="rounded-lg bg-slate-100 px-3 py-1 text-sm font-black text-slate-600">
                          {String(row.gender || "").includes("女") ? "女" : "男"}
                        </span>
                      </td>
                      <td className="px-4 py-6 text-center">
                        <span className={row.hasStairClimber ? "font-black text-green-600" : "font-bold text-slate-300"}>
                          {row.hasStairClimber ? "有" : "-"}
                        </span>
                      </td>
                    </>
                  )}
                  <td className="px-8 py-6 text-center text-[19px] font-black text-slate-600">{row.total}</td>
                  <td className="px-8 py-6 text-center text-[19px] font-black text-red-500">{row.rejected}</td>
                  <td className="px-8 py-6 text-center text-[19px] font-black text-emerald-500">{row.completed}</td>
                  <td className="px-8 py-6 text-center text-[19px] font-black italic text-slate-800">{row.load}</td>
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-4">
                      <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-100 shadow-inner">
                        <div className="h-full bg-blue-600 transition-all duration-500" style={{ width: `${row.rate}%` }} />
                      </div>
                      <span className="min-w-[60px] text-right text-[16px] font-black text-slate-800">{row.rate}%</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <div className="grid gap-6 xl:grid-cols-[380px_minmax(0,1fr)]">
          <section className="rounded-[32px] border border-slate-200 bg-white p-8 shadow-sm">
            <div className="mb-8 flex items-center gap-4">
              <div className="rounded-2xl bg-amber-50 p-3 text-amber-600"><Trophy size={24} /></div>
              <h3 className="text-xl font-black">司機派單排行</h3>
            </div>
            <div className="space-y-4">
              {allDriversData.slice(0, 10).map((driver, index) => (
                <div key={`top-${driver.id}`} className="grid grid-cols-[32px_minmax(0,1fr)_80px] items-center gap-3 rounded-xl p-2 hover:bg-slate-50">
                  <div className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-black ${index === 0 ? "bg-amber-400 text-white" : "bg-slate-100 text-slate-600"}`}>
                    {index + 1}
                  </div>
                  <span className="truncate font-bold">{driver.code}</span>
                  <span className="text-right font-black text-blue-600">{driver.total} 趟</span>
                </div>
              ))}
            </div>
          </section>

          <section className="flex flex-col rounded-[32px] border border-slate-200 bg-white p-8 shadow-sm">
            <div className="mb-8 flex items-center gap-4">
              <div className="rounded-2xl bg-blue-50 p-3 text-blue-600"><BarChart3 size={24} /></div>
              <h3 className="text-xl font-black">司機總派單量趨勢</h3>
            </div>
            <div className="flex min-h-[300px] flex-grow items-end justify-around gap-2 px-4">
              {allDriversData.slice(0, 15).map((driver) => (
                <div key={`chart-${driver.id}`} className="group relative flex h-full flex-1 flex-col items-center justify-end">
                  <div
                    className="w-full cursor-pointer rounded-t-lg bg-blue-500 transition hover:bg-blue-600"
                    style={{ height: `${(driver.total / maxDriverOrder) * 100}%` }}
                  />
                  <span className="mt-2 w-full truncate px-1 text-center text-[10px] font-black text-slate-400">{driver.code}</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </AdminLayout>
  );
}

function StatCard({ icon: Icon, label, value, color }) {
  return (
    <div className="flex items-center gap-6 rounded-[32px] border border-slate-200 bg-white p-8 shadow-sm transition hover:shadow-xl">
      <div className={`flex h-16 w-16 items-center justify-center rounded-2xl ${color}`}>
        <Icon size={32} />
      </div>
      <div>
        <p className="mb-1 text-xs font-black uppercase tracking-widest text-slate-400">{label}</p>
        <p className="text-[28px] font-black text-slate-800">{value}</p>
      </div>
    </div>
  );
}
