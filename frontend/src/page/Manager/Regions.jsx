import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import {
  AlertCircle,
  BarChart3,
  MapPin,
  RefreshCw,
  TrendingUp,
} from "lucide-react";
import AdminLayout from "../../component/AdminLayout";

const API_URL = "http://127.0.0.1:8000/api/admin/analysis/regional-orders/";

const MOCK_DATA = [
  {
    district_id: 1,
    district_name: "信義區",
    total_orders: 4,
    completed_orders: 1,
    canceled_orders: 0,
    pending_orders: 3,
  },
  {
    district_id: 2,
    district_name: "中正區",
    total_orders: 1,
    completed_orders: 0,
    canceled_orders: 0,
    pending_orders: 1,
  },
  {
    district_id: 3,
    district_name: "安樂區／安樂市區",
    total_orders: 1,
    completed_orders: 0,
    canceled_orders: 0,
    pending_orders: 1,
  },
];

const SORT_TABS = [
  { key: "volume", label: "依訂單總量排序" },
  { key: "rate", label: "依完成率排序" },
];

function formatRate(value) {
  return `${Number(value).toFixed(1)}%`;
}

export default function Regions() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [usingMock, setUsingMock] = useState(false);
  const [sortBy, setSortBy] = useState("volume");

  const load = async () => {
    try {
      setLoading(true);
      setUsingMock(false);

      const response = await axios.get(API_URL);
      setRows(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.warn("Falling back to mock regional data:", error);
      setRows(MOCK_DATA);
      setUsingMock(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const analyzedRows = useMemo(() => {
    const normalized = rows.map((row) => {
      const totalOrders = Number(row.total_orders ?? 0);
      const completedOrders = Number(row.completed_orders ?? 0);
      const pendingOrders = Number(row.pending_orders ?? 0);
      const canceledOrders = Number(row.canceled_orders ?? 0);
      const completionRate =
        totalOrders > 0
          ? Math.round((completedOrders / totalOrders) * 1000) / 10
          : 0;

      return {
        district_id: row.district_id ?? row.id ?? row.district_name,
        district_name: row.district_name ?? "未命名區域",
        total_orders: totalOrders,
        completed_orders: completedOrders,
        pending_orders: pendingOrders,
        canceled_orders: canceledOrders,
        completionRate,
      };
    });

    const sorted = [...normalized].sort((a, b) => {
      if (sortBy === "rate") {
        if (b.completionRate !== a.completionRate) {
          return b.completionRate - a.completionRate;
        }
      }

      if (b.total_orders !== a.total_orders) {
        return b.total_orders - a.total_orders;
      }

      return a.district_name.localeCompare(b.district_name, "zh-Hant");
    });

    return sorted.map((row, index) => ({
      ...row,
      rank: index + 1,
    }));
  }, [rows, sortBy]);

  const summary = useMemo(() => {
    const districtCount = analyzedRows.length;
    const avgRate =
      districtCount > 0
        ? Math.round(
            (analyzedRows.reduce((sum, row) => sum + row.completionRate, 0) /
              districtCount) *
              10,
          ) / 10
        : 0;

    return {
      districtCount,
      topDistrict: analyzedRows[0]?.district_name ?? "-",
      avgRate,
    };
  }, [analyzedRows]);

  return (
    <AdminLayout title="區域訂單分析">
      <div className="space-y-6">
        <section className="grid gap-4 xl:grid-cols-3">
          <SummaryCard
            icon={MapPin}
            iconClassName="bg-blue-50 text-blue-600"
            label="訂單量最高區域"
            value={summary.topDistrict}
          />
          <SummaryCard
            icon={TrendingUp}
            iconClassName="bg-emerald-50 text-emerald-600"
            label="平均達成率"
            value={formatRate(summary.avgRate)}
          />
          <SummaryCard
            icon={BarChart3}
            iconClassName="bg-amber-50 text-amber-600"
            label="分析總區域數"
            value={`${summary.districtCount} 區`}
          />
        </section>

        <section className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            {SORT_TABS.map((tab) => {
              const active = sortBy === tab.key;

              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setSortBy(tab.key)}
                  className={`rounded-xl border px-4 py-2 text-sm font-semibold transition ${
                    active
                      ? "border-blue-100 bg-blue-50 text-blue-600 shadow-sm"
                      : "border-transparent bg-transparent text-slate-500 hover:border-slate-200 hover:bg-white hover:text-slate-700"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-500">
              {usingMock
                ? "目前顯示模擬分析資料，後端恢復後會自動改用 API。"
                : "目前顯示即時 API 分析資料。"}
            </p>

            <button
              type="button"
              onClick={load}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50"
            >
              <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
              刷新數據分析
            </button>
          </div>
        </section>

        <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          {loading ? (
            <div className="flex items-center justify-center gap-3 px-6 py-24 text-slate-500">
              <RefreshCw size={18} className="animate-spin" />
              <span className="font-medium">正在整理區域分析資料...</span>
            </div>
          ) : analyzedRows.length ? (
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm text-slate-700">
                <thead className="border-b border-slate-200 bg-slate-50/90 text-slate-500">
                  <tr>
                    <th className="px-6 py-4 font-semibold">行政區域</th>
                    <th className="px-6 py-4 font-semibold">訂單總量 (Volume)</th>
                    <th className="px-6 py-4 font-semibold">完成件數</th>
                    <th className="px-6 py-4 font-semibold">達成率 (Rate)</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {analyzedRows.map((row) => (
                    <tr
                      key={row.district_id}
                      className="transition hover:bg-slate-50/80"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-6 w-6 items-center justify-center rounded-md bg-blue-600 text-xs font-bold text-white shadow-sm">
                            {row.rank}
                          </div>
                          <span className="font-semibold text-slate-800">
                            {row.district_name}
                          </span>
                        </div>
                      </td>

                      <td className="px-6 py-4 font-semibold text-slate-800">
                        <span>{row.total_orders}</span>
                        <span className="ml-2 text-xs font-medium text-slate-400">
                          單
                        </span>
                      </td>

                      <td className="px-6 py-4 font-semibold text-emerald-600">
                        {row.completed_orders}
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="h-2.5 w-32 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-amber-400 transition-all"
                              style={{
                                width: `${Math.min(
                                  Math.max(row.completionRate, 0),
                                  100,
                                )}%`,
                              }}
                            />
                          </div>
                          <span className="min-w-[52px] font-semibold text-slate-800">
                            {formatRate(row.completionRate)}
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="flex items-center justify-center gap-3 px-6 py-24 text-slate-500">
              <AlertCircle size={18} />
              <span className="font-medium">目前沒有可顯示的區域分析資料。</span>
            </div>
          )}
        </section>
      </div>
    </AdminLayout>
  );
}

function SummaryCard({ icon: Icon, iconClassName, label, value }) {
  return (
    <div className="rounded-3xl border border-slate-200 bg-white px-6 py-5 shadow-sm">
      <div className="flex items-center gap-4">
        <div
          className={`flex h-12 w-12 items-center justify-center rounded-2xl ${iconClassName}`}
        >
          <Icon size={22} />
        </div>

        <div>
          <p className="text-sm font-semibold text-slate-400">{label}</p>
          <p className="mt-1 text-[1.75rem] font-black leading-none text-slate-800">
            {value}
          </p>
        </div>
      </div>
    </div>
  );
}
