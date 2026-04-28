import { useState, useEffect } from "react";
import axios from "axios";
import {
    ShoppingBag,
    Truck,
    Heart,
    DollarSign,
    Package,
    ChevronRight,
    TrendingUp,
    Clock,
    Loader2
} from "lucide-react";
import AdminLayout from "../../component/AdminLayout";

export default function ValueAdded() {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true);
                const response = await axios.get("http://127.0.0.1:8000/api/admin/value-added-stats/");
                setData(response.data);
            } catch (err) {
                console.error("Error fetching analytics:", err);
                setError("無法從伺服器獲取數據，請檢查後端連線。");
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, []);

    if (loading) {
        return (
            <AdminLayout title="加值服務分析">
                <div className="flex h-96 items-center justify-center">
                    <Loader2 className="h-10 w-10 animate-spin text-blue-500" />
                    <span className="ml-3 font-bold text-slate-600">數據處理中，請稍候...</span>
                </div>
            </AdminLayout>
        );
    }

    if (error) {
        return (
            <AdminLayout title="加值服務分析">
                <div className="rounded-3xl bg-red-50 p-10 text-center text-red-600 border border-red-100">
                    <p className="font-black text-xl">{error}</p>
                    <button
                        onClick={() => window.location.reload()}
                        className="mt-4 px-6 py-2 bg-red-600 text-white rounded-full font-bold hover:bg-red-700 transition-colors"
                    >
                        重新嘗試
                    </button>
                </div>
            </AdminLayout>
        );
    }

    const { stats, topProducts, topWishes } = data;

    return (
        <AdminLayout title="加值服務分析">
            <div className="space-y-6 pb-6">

                {/* Main Content Grid: Top Sales Left, Stats Right */}
                <div className="grid gap-6 lg:grid-cols-12">

                    {/* LEFT SIDE: Top Selling Products Ranking (8 Columns) */}
                    <div className="lg:col-span-8 rounded-[32px] border border-slate-200 bg-white p-8 shadow-sm transition-all hover:shadow-md">
                        <h3 className="mb-8 flex items-center gap-3 text-2xl font-black text-slate-800 tracking-tighter">
                            <div className="rounded-xl bg-emerald-50 p-2 text-emerald-500"><TrendingUp size={20} /></div>
                            熱銷商品排行 (Top Sales)
                        </h3>
                        <div className="divide-y divide-slate-100">
                            {topProducts.map((product, i) => (
                                <div key={i} className="flex items-center justify-between py-5 group cursor-pointer hover:bg-slate-50 px-4 -mx-4 rounded-2xl transition-all">
                                    <div className="flex items-center gap-4">
                                        <div className="h-10 w-10 flex items-center justify-center rounded-lg bg-slate-800 text-white text-xs font-black">
                                            {i + 1}
                                        </div>
                                        <div>
                                            <p className="font-black text-slate-700 group-hover:text-blue-600">{product.product_name}</p>
                                            <p className="text-xs font-bold text-slate-400 uppercase">銷量: {product.total_sold || 0} 單位</p>
                                        </div>
                                    </div>
                                    <ChevronRight size={18} className="text-slate-300 group-hover:translate-x-1 transition-all" />
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* RIGHT SIDE: 3 Stat Cards (4 Columns) - Stacked Vertically */}
                    <div className="lg:col-span-4 flex flex-col gap-6">
                        <StatCard icon={ShoppingBag} label="總訂單數" value={stats.orderCount} color="text-blue-600" bg="bg-blue-50" />
                        <StatCard icon={Truck} label="訂單履約率" value={`${stats.fulfillmentRate}%`} color="text-amber-600" bg="bg-amber-50" />
                        <StatCard icon={Heart} label="熱門許願項目" value={stats.pendingWishes} color="text-rose-600" bg="bg-rose-50" />
                    </div>

                </div>

                {/* BOTTOM: Customer Wishlist Trends */}
                <div className="rounded-[32px] border border-slate-200 bg-white p-8 shadow-sm">
                    <div className="flex justify-between items-center mb-8">
                        <h3 className="flex items-center gap-3 text-2xl font-black text-slate-800 tracking-tighter">
                            <div className="rounded-xl bg-rose-50 p-2 text-rose-500"><Heart size={20} /></div>
                            許願池熱門趨勢
                        </h3>
                        <span className="text-sm font-bold text-slate-400 flex items-center gap-1">
                            <Clock size={14} /> 資料庫即時連線
                        </span>
                    </div>
                    <div className="grid gap-6 md:grid-cols-3">
                        {topWishes.map((wish, i) => (
                            <WishCard key={i} name={wish.wish_name} count={wish.wish_count} />
                        ))}
                    </div>
                </div>

            </div>
        </AdminLayout>
    );
}

function StatCard({ icon: Icon, label, value, color, bg }) {
    return (
        <div className="group flex-1 rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm transition-all hover:shadow-lg hover:-translate-y-1">
            <div className={`mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl transition-transform group-hover:scale-110 ${bg} ${color}`}>
                <Icon size={24} />
            </div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">{label}</p>
            <p className={`text-2xl font-black tracking-tighter ${color}`}>{value}</p>
        </div>
    );
}

function WishCard({ name, count }) {
    return (
        <div className="p-6 rounded-[24px] bg-slate-50 border border-transparent hover:border-rose-200 hover:bg-rose-50/30 transition-all group">
            <p className="font-black text-slate-700 text-lg mb-4 group-hover:text-rose-600 transition-colors">{name}</p>
            <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-slate-400 uppercase tracking-wider">需求熱度</span>
                <span className="px-4 py-1 bg-white text-rose-600 border border-rose-100 rounded-full text-sm font-black shadow-sm group-hover:bg-rose-500 group-hover:text-white transition-all">
                    {count} 票
                </span>
            </div>
        </div>
    );
}