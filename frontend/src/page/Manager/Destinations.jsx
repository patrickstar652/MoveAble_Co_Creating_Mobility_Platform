import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import {
  AlertCircle,
  Loader2,
  MapPin,
  Search,
  Stethoscope,
  Store,
} from "lucide-react";
import AdminLayout from "../../component/AdminLayout";

const API_URL = "http://127.0.0.1:8000/api/admin/analysis/destinations/";

function inferPurpose(location = "") {
  const text = String(location).toLowerCase();
  const medicalKeywords = ["醫院", "診所", "hospital", "clinic", "medical"];
  return medicalKeywords.some((keyword) => text.includes(keyword))
    ? "medical"
    : "non_medical";
}

export default function Destinations() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    let ignore = false;

    async function load() {
      try {
        setLoading(true);
        setError("");

        const response = await axios.get(API_URL);
        if (ignore) return;

        const normalized = Array.isArray(response.data)
          ? response.data.map((item, index) => ({
              id: item.id ?? `${item.location ?? "location"}-${index}`,
              location: item.location ?? "未提供目的地",
              trips: Number(item.trips ?? item.total_orders ?? 0),
              purpose: item.purpose ?? inferPurpose(item.location),
            }))
          : [];

        setRows(normalized);
      } catch (err) {
        if (ignore) return;
        const status = err.response?.status;
        setError(status ? `API ${status}` : err.message || "資料載入失敗");
        setRows([]);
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

  const filteredRows = useMemo(() => {
    return rows.filter((row) => {
      const matchesSearch = row.location
        .toLowerCase()
        .includes(search.trim().toLowerCase());
      const matchesFilter = filter === "all" || row.purpose === filter;
      return matchesSearch && matchesFilter;
    });
  }, [filter, rows, search]);

  const totals = useMemo(() => {
    return rows.reduce(
      (acc, row) => {
        if (row.purpose === "medical") {
          acc.medical += row.trips;
        } else {
          acc.nonMedical += row.trips;
        }
        acc.all += row.trips;
        return acc;
      },
      { all: 0, medical: 0, nonMedical: 0 },
    );
  }, [rows]);

  return (
    <AdminLayout title="目的地分析">
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">總趟次</p>
          <p className="mt-2 text-3xl font-black text-slate-900">{totals.all}</p>
        </div>
        <div className="rounded-2xl border border-blue-200 bg-blue-50 p-5 shadow-sm">
          <div className="flex items-center gap-2 text-blue-700">
            <Stethoscope size={18} />
            <p className="text-sm font-semibold">就醫用途</p>
          </div>
          <p className="mt-2 text-3xl font-black text-blue-900">
            {totals.medical}
          </p>
        </div>
        <div className="rounded-2xl border border-orange-200 bg-orange-50 p-5 shadow-sm">
          <div className="flex items-center gap-2 text-orange-700">
            <Store size={18} />
            <p className="text-sm font-semibold">非就醫用途</p>
          </div>
          <p className="mt-2 text-3xl font-black text-orange-900">
            {totals.nonMedical}
          </p>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-4">
        <label className="relative min-w-[260px] flex-1">
          <Search
            size={18}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="搜尋目的地"
            className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4 outline-none transition focus:border-blue-500"
          />
        </label>

        <select
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-4 py-3 font-medium outline-none transition focus:border-blue-500"
        >
          <option value="all">全部用途</option>
          <option value="medical">就醫用途</option>
          <option value="non_medical">非就醫用途</option>
        </select>
      </div>

      <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <div className="flex items-center justify-center gap-3 px-6 py-20 text-slate-500">
            <Loader2 size={20} className="animate-spin" />
            <span className="font-medium">載入目的地分析中</span>
          </div>
        ) : error ? (
          <div className="flex items-center justify-center gap-3 px-6 py-20 text-red-600">
            <AlertCircle size={20} />
            <span className="font-medium">{error}</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-6 py-4 font-semibold">目的地</th>
                  <th className="px-6 py-4 font-semibold">用途</th>
                  <th className="px-6 py-4 font-semibold">趟次</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRows.length ? (
                  filteredRows.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50">
                      <td className="px-6 py-4 font-semibold text-slate-800">
                        <div className="flex items-center gap-3">
                          <MapPin size={16} className="text-blue-500" />
                          <span>{row.location}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-bold ${
                            row.purpose === "medical"
                              ? "bg-blue-100 text-blue-700"
                              : "bg-orange-100 text-orange-700"
                          }`}
                        >
                          {row.purpose === "medical" ? "就醫" : "非就醫"}
                        </span>
                      </td>
                      <td className="px-6 py-4 font-black text-slate-900">
                        {row.trips}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="3" className="px-6 py-20 text-center text-slate-400">
                      目前沒有符合條件的分析資料
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
