import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import {
  AlertCircle,
  Loader2,
  MapPin,
  Search,
} from "lucide-react";
import AdminLayout from "../../component/AdminLayout";

const API_URL = "http://127.0.0.1:8000/api/admin/analysis/destinations/";
const API_FREQ_URL = "http://127.0.0.1:8000/api/admin/analysis/frequent/";

export default function Destinations() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    let ignore = false;

    async function load() {
      try {
        setLoading(true);
        setError("");

        const [destinationResponse, frequentResponse] = await Promise.all([
          axios.get(API_URL).catch(() => ({ data: [] })),
          axios.get(API_FREQ_URL).catch(() => ({
            data: { frequent_pickups: [] },
          })),
        ]);

        if (ignore) return;

        const destinationRows = Array.isArray(destinationResponse.data)
          ? destinationResponse.data
          : [
              ...(destinationResponse.data?.pickup_data ?? []),
              ...(destinationResponse.data?.dropoff_data ?? []),
            ];
        const frequentRows = frequentResponse.data?.frequent_pickups ?? [];

        const normalized = [...destinationRows, ...frequentRows].map(
          (item, index) => ({
            id: item.id ?? `${item.location ?? item.address ?? item.name ?? "location"}-${index}`,
            location: item.location ?? item.address ?? item.name ?? "N/A",
            trips: Number(item.trips ?? item.total_orders ?? 0),
          })
        );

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
    return () => {
      ignore = true;
    };
  }, []);

  const filteredRows = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return rows.filter((row) => row.location.toLowerCase().includes(keyword));
  }, [rows, search]);

  const totalTrips = useMemo(() => {
    return rows.reduce((acc, row) => acc + row.trips, 0);
  }, [rows]);

  return (
    <AdminLayout title="目的地分析">
      <div className="flex flex-col items-end gap-4 md:flex-row">
        <div className="w-full cursor-default rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:shadow-md md:w-1/3">
          <p className="text-sm font-semibold uppercase tracking-wider text-slate-500">
            總趟次
          </p>
          <p className="mt-2 text-3xl font-black text-slate-900">{totalTrips}</p>
        </div>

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
              className="w-full rounded-xl border border-slate-200 bg-white py-4 pl-10 pr-4 shadow-sm outline-none transition focus:border-blue-500"
            />
          </label>
        </div>
      </div>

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
                  <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest">
                    目的地
                  </th>
                  <th className="px-6 py-4 text-right text-xs font-bold uppercase tracking-widest">
                    趟次
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRows.length ? (
                  filteredRows.map((row) => (
                    <tr key={row.id} className="group transition-colors hover:bg-slate-50">
                      <td className="px-6 py-4 font-bold text-slate-700">
                        <div className="flex items-center gap-3">
                          <MapPin size={16} className="text-blue-500" />
                          <span>{row.location}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right text-lg font-black text-slate-900">
                        {row.trips}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="2" className="px-6 py-20 text-center text-slate-400">
                      沒有符合條件的目的地資料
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
