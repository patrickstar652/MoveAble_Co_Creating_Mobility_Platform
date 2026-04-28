import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import {
  AlertCircle,
  Loader2,
  MapPin,
  Search,
} from "lucide-react";
import AdminLayout from "../../component/AdminLayout";

// --- 1. API Configuration ---
const API_URL = "http://127.0.0.1:8000/api/admin/analysis/destinations/";

export default function Destinations() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  // --- 2. Data Fetching ---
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
          }))
          : [];
        setRows(normalized);
      } catch (err) {
        if (ignore) return;
        const status = err.response?.status;
        setError(status ? `API Error: ${status}` : err.message || "Failed to load data");
        setRows([]);
      } finally {
        if (!ignore) setLoading(false);
      }
    }
    load();
    return () => { ignore = true; };
  }, []);

  // --- 3. Search Filtering Logic ---
  const filteredRows = useMemo(() => {
    return rows.filter((row) =>
      row.location.toLowerCase().includes(search.trim().toLowerCase())
    );
  }, [rows, search]);

  // --- 4. Statistics Calculation ---
  const totalTrips = useMemo(() => {
    return rows.reduce((acc, row) => acc + row.trips, 0);
  }, [rows]);

  return (
    <AdminLayout title="目的地分析">
      {/* --- 5. Header Section: Combined Statistics & Search Bar --- */}
      <div className="flex flex-col md:flex-row items-end gap-4">
        {/* Statistics Card */}
        <div className="w-full md:w-1/3 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition-all cursor-default">
          <p className="text-sm font-semibold text-slate-500 uppercase tracking-wider">總趟次量</p>
          <p className="mt-2 text-3xl font-black text-slate-900">{totalTrips}</p>
        </div>

        {/* Search Bar aligned to the right of the card */}
        <div className="w-full md:flex-1">
          <label className="relative block w-full max-w-md">
            <Search
              size={18}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="搜尋目的地..."
              className="w-full rounded-xl border border-slate-200 bg-white py-4 pl-10 pr-4 outline-none transition focus:border-blue-500 shadow-sm"
            />
          </label>
        </div>
      </div>

      {/* --- 6. Main Analysis Table --- */}
      <div className="mt-8 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <div className="flex items-center justify-center gap-3 px-6 py-20 text-slate-500">
            <Loader2 size={20} className="animate-spin" />
            <span className="font-medium">Loading analysis...</span>
          </div>
        ) : error ? (
          <div className="flex items-center justify-center gap-3 px-6 py-20 text-red-600">
            <AlertCircle size={20} />
            <span className="font-medium">{error}</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-400">
                <tr>
                  <th className="px-6 py-4 font-bold uppercase tracking-widest text-xs">目的地</th>
                  <th className="px-6 py-4 font-bold uppercase tracking-widest text-xs text-right">趟次</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRows.length ? (
                  filteredRows.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50 transition-colors group">
                      <td className="px-6 py-4 font-bold text-slate-700">
                        <div className="flex items-center gap-3">
                          <MapPin size={16} className="text-blue-500" />
                          <span>{row.location}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 font-black text-slate-900 text-right text-lg">
                        {row.trips}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="2" className="px-6 py-20 text-center text-slate-400">
                      目前沒有相關的目的地資料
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