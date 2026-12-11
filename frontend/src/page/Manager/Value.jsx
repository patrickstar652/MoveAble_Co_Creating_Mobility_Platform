import { useEffect, useState } from "react";
import axios from "axios";
import {
  ChevronRight,
  Clock,
  DollarSign,
  Heart,
  Loader2,
  PackageCheck,
  PieChart,
  RefreshCw,
  ShoppingBag,
  Target,
  Truck,
  Users,
  XCircle,
} from "lucide-react";
import AdminLayout from "../../component/AdminLayout";

const API_URL = "http://127.0.0.1:8000/api/admin/value-added-stats/";

export default function ValueAdded() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);
        setError(null);
        const response = await axios.get(API_URL);
        setData(response.data);
      } catch (err) {
        console.error("Error fetching value-added analytics:", err);
        setError("無法從伺服器獲取數據，請檢查後端連線。");
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, []);

  if (loading) {
    return (
      <AdminLayout title="加值服務分析">
        <div className="flex h-96 items-center justify-center">
          <Loader2 className="h-10 w-10 animate-spin text-blue-500" />
          <span className="ml-3 font-bold text-slate-600">數據處理中...</span>
        </div>
      </AdminLayout>
    );
  }

  if (error) {
    return (
      <AdminLayout title="加值服務分析">
        <div className="rounded-3xl border border-red-100 bg-red-50 p-10 text-center text-red-600">
          <p className="text-xl font-black">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 rounded-full bg-red-600 px-6 py-2 font-bold text-white transition hover:bg-red-700"
          >
            重新嘗試
          </button>
        </div>
      </AdminLayout>
    );
  }

  const stats = data?.stats ?? {};
  const topProducts = data?.topProducts ?? [];
  const topWishes = data?.topWishes ?? [];
  const shippingStatus = data?.shippingStatus ?? [];
  const passengerStats = data?.passengerStats ?? [];
  const missingOpportunities = data?.missingOpportunities ?? [];
  const topRepurchased = data?.topRepurchased ?? [];

  const statusCount = (statuses) =>
    shippingStatus.reduce((total, item) => {
      const status = String(item.order_status || "").toLowerCase();
      return statuses.includes(status) ? total + Number(item.count || 0) : total;
    }, 0);

  const pendingCount = statusCount(["confirmed", "待確認"]);
  const fulfilledCount = statusCount(["shipped", "completed", "待出貨", "已出貨", "已完成"]);
  const failedCount = statusCount(["failed", "cancelled", "canceled", "失敗", "已取消"]);

  return (
    <AdminLayout title="加值服務分析">
      <div className="space-y-6 pb-6">
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="rounded-[32px] border border-slate-200 bg-white p-8 shadow-sm lg:col-span-6">
            <h3 className="mb-8 flex items-center gap-3 text-2xl font-black tracking-tight text-slate-800">
              <div className="rounded-xl bg-emerald-50 p-2 text-emerald-500">
                <PackageCheck size={20} />
              </div>
              熱銷商品排行
            </h3>
            <div className="divide-y divide-slate-100">
              {topProducts.map((product, index) => (
                <RankingRow
                  key={`${product.product_name}-${index}`}
                  index={index}
                  title={product.product_name}
                  subtitle={`銷量: ${product.total_sold || 0} 單位`}
                  color="emerald"
                />
              ))}
            </div>
          </section>

          <section className="grid gap-4 lg:col-span-6 lg:grid-cols-2">
            <div className="lg:col-span-2">
              <StatCard
                icon={DollarSign}
                label="總營收"
                value={`NT$ ${Number(stats.totalRevenue || 0).toLocaleString()}`}
                color="text-emerald-600"
                bg="bg-emerald-50"
              />
            </div>
            <StatCard icon={ShoppingBag} label="總訂單數" value={`${stats.orderCount || 0}`} color="text-blue-600" bg="bg-blue-50" />
            <StatCard icon={Truck} label="訂單履約率" value={`${stats.fulfillmentRate || 0}%`} color="text-amber-600" bg="bg-amber-50" />
            <StatCard icon={Clock} label="待處理" value={`${pendingCount}`} color="text-indigo-600" bg="bg-indigo-50" />
            <StatCard icon={PackageCheck} label="已處理/物流中" value={`${fulfilledCount}`} color="text-teal-600" bg="bg-teal-50" />
            <StatCard icon={XCircle} label="取消/失敗" value={`${failedCount}`} color="text-red-700" bg="bg-red-50" />
            <StatCard icon={Heart} label="熱門許願項目" value={`${stats.pendingWishes || 0} 項`} color="text-rose-600" bg="bg-rose-50" />
          </section>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-6">
            <PassengerPOV passengerStats={passengerStats} />
            <MissingOpportunity opportunities={missingOpportunities} />
          </div>
          <WishlistOrderPercentage stats={stats} />
        </div>

        <RepurchaseAnalysis topRepurchased={topRepurchased} />

        <section className="rounded-[32px] border border-slate-200 bg-white p-8 shadow-sm">
          <h3 className="mb-8 flex items-center gap-3 text-2xl font-black tracking-tight text-slate-800">
            <div className="rounded-xl bg-rose-50 p-2 text-rose-500">
              <Heart size={20} />
            </div>
            許願池熱門趨勢
          </h3>
          <div className="grid gap-6 md:grid-cols-3">
            {topWishes.map((wish, index) => (
              <WishCard key={`${wish.wish_name}-${index}`} name={wish.wish_name} count={wish.wish_count} />
            ))}
          </div>
        </section>
      </div>
    </AdminLayout>
  );
}

function StatCard({ icon: Icon, label, value, color, bg }) {
  return (
    <div className="flex h-full items-center justify-between gap-4 rounded-[24px] border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
      <div className="flex items-center gap-4">
        <div className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${bg} ${color}`}>
          <Icon size={28} />
        </div>
        <p className="text-lg font-black uppercase leading-tight tracking-wide text-slate-500">{label}</p>
      </div>
      <p className={`shrink-0 text-right text-3xl font-black tracking-tight ${color}`}>{value}</p>
    </div>
  );
}

function RankingRow({ index, title, subtitle, color }) {
  const colorClass = color === "emerald" ? "group-hover:text-emerald-600 group-hover:bg-emerald-500" : "group-hover:text-orange-600 group-hover:bg-orange-500";
  return (
    <div className="group -mx-4 flex cursor-pointer items-center justify-between rounded-2xl px-4 py-6 transition hover:bg-slate-50 hover:pl-6">
      <div className="flex items-center gap-5">
        <div className={`flex h-12 w-12 items-center justify-center rounded-xl bg-slate-800 text-base font-black text-white transition-colors ${colorClass}`}>
          {index + 1}
        </div>
        <div>
          <p className={`mb-1 text-2xl font-black text-slate-700 transition-colors ${color === "emerald" ? "group-hover:text-emerald-600" : "group-hover:text-orange-600"}`}>
            {title}
          </p>
          <p className="text-base font-extrabold text-slate-400">{subtitle}</p>
        </div>
      </div>
      <ChevronRight size={24} className="text-slate-300 transition group-hover:translate-x-1" />
    </div>
  );
}

function PassengerPOV({ passengerStats }) {
  return (
    <section className="rounded-[32px] border border-slate-200 bg-white p-8 shadow-sm">
      <h3 className="mb-6 flex items-center gap-3 text-2xl font-black tracking-tight text-slate-800">
        <div className="rounded-xl bg-purple-50 p-2 text-purple-500">
          <Users size={20} />
        </div>
        乘客類型分析
      </h3>
      <div className="grid gap-4">
        {passengerStats.length ? (
          passengerStats.map((item) => (
            <div key={item.type} className="rounded-[24px] border border-transparent bg-slate-50 p-6 transition hover:border-purple-200 hover:bg-white hover:shadow-md">
              <div className="mb-3 flex items-center justify-between">
                <p className="text-2xl font-black uppercase text-slate-700">{item.type}</p>
                <span className="rounded-full bg-purple-50 px-3 py-1 text-sm font-black text-purple-600">
                  {item.count} 位
                </span>
              </div>
              <p className="text-lg font-extrabold text-slate-600">
                最常購買商品:
                <span className="ml-2 rounded-xl bg-purple-50 px-3 py-1 font-black text-purple-600">
                  {item.top_product}
                </span>
              </p>
            </div>
          ))
        ) : (
          <p className="py-10 text-center text-xl font-bold text-slate-400">目前尚無乘客分析數據</p>
        )}
      </div>
    </section>
  );
}

function MissingOpportunity({ opportunities }) {
  return (
    <section className="rounded-[32px] border border-slate-200 bg-white p-8 shadow-sm">
      <h3 className="mb-6 flex items-center gap-3 text-2xl font-black tracking-tight text-slate-800">
        <div className="rounded-xl bg-orange-50 p-2 text-orange-500">
          <Target size={20} />
        </div>
        潛在商機分析
      </h3>
      <div className="space-y-4">
        {opportunities.length ? (
          opportunities.map((item, index) => (
            <RankingRow
              key={`${item.name}-${index}`}
              index={index}
              title={item.name}
              subtitle={`需求頻率: ${item.wish_count || 0} 次`}
              color="orange"
            />
          ))
        ) : (
          <p className="py-10 text-center text-xl font-bold text-slate-400">目前尚無潛在商機數據</p>
        )}
      </div>
    </section>
  );
}

function WishlistOrderPercentage({ stats }) {
  const totalOrders = Number(stats.orderCount || 0);
  const totalWishes = Number(stats.pendingWishes || 0);
  const total = totalOrders + totalWishes;
  const orderPercentage = total > 0 ? (totalOrders / total) * 100 : 0;
  const wishPercentage = total > 0 ? (totalWishes / total) * 100 : 0;
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const orderDashoffset = circumference - (orderPercentage / 100) * circumference;

  return (
    <section className="flex h-full flex-col items-center justify-between rounded-[32px] border border-slate-200 bg-white p-10 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
      <h3 className="mb-6 flex w-full items-center justify-center gap-4 text-2xl font-black tracking-tight text-slate-800">
        <div className="rounded-xl bg-rose-50 p-2.5 text-rose-500">
          <PieChart size={24} />
        </div>
        需求與訂單比例分析
      </h3>

      <div className="relative mb-8 flex h-60 w-60 shrink-0 items-center justify-center">
        <svg className="h-full w-full -rotate-90" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r={radius} className="stroke-slate-100" strokeWidth="14" fill="transparent" />
          <circle cx="50" cy="50" r={radius} className="stroke-rose-500" strokeWidth="14" fill="transparent" strokeDasharray={circumference} strokeDashoffset={0} />
          <circle cx="50" cy="50" r={radius} className="stroke-blue-500 transition-all duration-1000" strokeWidth="14" fill="transparent" strokeDasharray={circumference} strokeDashoffset={orderDashoffset} />
        </svg>
        <div className="absolute rounded-full bg-white/70 p-3 text-center backdrop-blur-sm">
          <span className="mb-1 block text-6xl font-black leading-none tracking-tight text-slate-800">{total}</span>
          <span className="text-sm font-black uppercase tracking-widest text-slate-400">總互動數</span>
        </div>
      </div>

      <div className="grid w-full grid-cols-2 gap-4">
        <RatioCard label="實質訂單" percent={orderPercentage} count={`${totalOrders} 筆`} color="blue" />
        <RatioCard label="許願池需求" percent={wishPercentage} count={`${totalWishes} 項`} color="rose" />
      </div>
    </section>
  );
}

function RatioCard({ label, percent, count, color }) {
  const colorClasses = color === "blue"
    ? "bg-blue-50 border-blue-100 text-blue-600"
    : "bg-rose-50 border-rose-100 text-rose-600";
  return (
    <div className={`flex cursor-default flex-col items-center rounded-2xl border p-4 text-center shadow-inner transition hover:scale-105 ${colorClasses}`}>
      <p className="mb-1 text-lg font-black text-slate-700">{label}</p>
      <span className="text-3xl font-black tracking-tight">{percent.toFixed(1)}%</span>
      <span className="text-xs font-bold text-slate-500">{count}</span>
    </div>
  );
}

function RepurchaseAnalysis({ topRepurchased }) {
  return (
    <section className="rounded-[32px] border border-slate-200 bg-white p-8 shadow-sm">
      <h3 className="mb-8 flex items-center gap-3 text-2xl font-black tracking-tight text-slate-800">
        <div className="rounded-xl bg-blue-50 p-2 text-blue-500">
          <RefreshCw size={20} />
        </div>
        商品回購分析
      </h3>
      <div className="grid gap-6 md:grid-cols-3">
        {topRepurchased.length ? (
          topRepurchased.map((item, index) => (
            <div key={`${item.product_name}-${index}`} className="rounded-[24px] border border-transparent bg-slate-50 p-6 transition hover:border-blue-100 hover:bg-white hover:shadow-xl">
              <p className="mb-5 min-h-[40px] text-2xl font-black text-slate-700">{item.product_name}</p>
              <div className="flex items-center justify-between border-t border-slate-100 pt-4">
                <span className="text-sm font-black uppercase tracking-wider text-slate-400">回購率</span>
                <span className="rounded-full bg-blue-600 px-5 py-2 text-lg font-black text-white shadow-md">
                  {item.rate}%
                </span>
              </div>
              {Number(item.avg_cycle) > 0 && (
                <div className="mt-4 flex justify-end gap-1 text-xs font-black italic text-slate-400">
                  <Clock size={12} />
                  平均回購週期: <span className="text-blue-600">{item.avg_cycle}</span> 天
                </div>
              )}
            </div>
          ))
        ) : (
          <p className="col-span-3 py-10 text-center text-xl font-bold text-slate-400">目前尚無回購分析數據</p>
        )}
      </div>
    </section>
  );
}

function WishCard({ name, count }) {
  return (
    <div className="group rounded-[24px] border border-transparent bg-slate-50 p-6 transition hover:border-rose-200 hover:bg-white hover:shadow-lg">
      <p className="mb-6 min-h-[40px] text-2xl font-black text-slate-700 transition group-hover:text-rose-600">{name}</p>
      <div className="flex items-center justify-between border-t border-slate-100 pt-4">
        <span className="text-sm font-black uppercase tracking-wider text-slate-400">需求熱度</span>
        <span className="rounded-full border border-rose-100 bg-white px-5 py-2 text-base font-black text-rose-600 transition group-hover:bg-rose-600 group-hover:text-white">
          {count} 票
        </span>
      </div>
    </div>
  );
}
