import React, { useMemo, useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import { useAuth } from "../../context/AuthContext";
import {
  Search,
  MapPin,
  Calendar,
  Clock,
  User,
  Car,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  X,
  RefreshCw,
  AlertCircle,
  FileText,
  Zap,
} from "lucide-react";

const API_BASE_URL = 'http://127.0.0.1:8000/api';

// ========== 狀態配置 ==========

const getStatusConfig = (status) => {
  switch (status?.toLowerCase()) {
    case "pending":
    case "預約中":
      return {
        label: "尋找司機中",
        color: "bg-amber-100 text-amber-700 border border-amber-200",
        dot: "bg-amber-500",
      };
    case "scheduled":
    case "confirmed":
    case "預約成功":
    case "預約完成":
      return {
        label: "預約成功",
        color: "bg-teal-100 text-teal-700 border border-teal-200",
        dot: "bg-teal-500",
      };
    case "en_route":
    case "heading":
    case "司機前往中":
      return {
        label: "司機前往中",
        color: "bg-indigo-100 text-indigo-700 border border-indigo-200",
        dot: "bg-indigo-500",
      };
    case "arrived":
    case "已抵達上車點":
      return {
        label: "抵達上車地點",
        color: "bg-orange-100 text-orange-700 border border-orange-200",
        dot: "bg-orange-500",
      };
    case "in_progress":
    case "onboard":
    case "行程進行中":
      return {
        label: "行程進行中",
        color: "bg-purple-100 text-purple-700 border border-purple-200",
        dot: "bg-purple-500",
      };
    case "completed":
    case "finished":
    case "已抵達目的地":
    case "已完成":
      return {
        label: "已完成",
        color: "bg-emerald-100 text-emerald-700 border border-emerald-200",
        dot: "bg-emerald-500",
      };
    case "cancelled":
    case "已取消":
      return {
        label: "已取消",
        color: "bg-red-100 text-red-700 border border-red-200",
        dot: "bg-red-500",
      };
    case "abandoned":
    case "無車可派":
      return {
        label: "無車可派",
        color: "bg-slate-100 text-slate-600 border border-slate-200",
        dot: "bg-slate-400",
      };
    default:
      return {
        label: status || "未知",
        color: "bg-slate-100 text-slate-600 border border-slate-200",
        dot: "bg-slate-400",
      };
  }
};

const getServiceLabel = (type) => {
  const t = String(type || "").toLowerCase();
  if (t === "longterm" || t === "長照") return { label: "長照", color: "bg-blue-50 text-blue-600 border border-blue-100" };
  if (t === "selfpay" || t === "自費") return { label: "自費", color: "bg-amber-50 text-amber-600 border border-amber-100" };
  return { label: "一般", color: "bg-slate-50 text-slate-500 border border-slate-100" };
};

// ========== 主元件 ==========

export default function ReservationHistory() {
  const navigate = useNavigate();
  const location = useLocation();

  // Tab 篩選 (支援從 BookingHome 傳入初始 tab)
  const [activeTab, setActiveTab] = useState(location.state?.tab || "all");
  const TABS = [
    { id: "all", label: "全部" },
    { id: "upcoming", label: "尚未出發" },
    { id: "history", label: "歷史紀錄" },
  ];

  // 狀態篩選
  const [statusFilter, setStatusFilter] = useState("");
  const STATUS_OPTIONS = {
    all: [
      { id: "pending", label: "尋找司機中" },
      { id: "scheduled", label: "預約成功" },
      { id: "en_route", label: "司機前往中" },
      { id: "arrived", label: "抵達上車地點" },
      { id: "in_progress", label: "進行中" },
      { id: "completed", label: "已完成" },
      { id: "cancelled", label: "已取消" },
      { id: "abandoned", label: "無車可派" },
    ],
    history: [
      { id: "completed", label: "已完成" },
      { id: "cancelled", label: "已取消" },
      { id: "abandoned", label: "無車可派" },
    ]
  };

  // 搜尋
  const [searchQuery, setSearchQuery] = useState("");

  // 資料
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);

  // 分頁 (1-indexed for DRF)
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10; // 與後端 PAGE_SIZE 一致

  // 取消預約 Modal
  const [cancelModal, setCancelModal] = useState({ isOpen: false, id: null, displayId: null });
  const [canceling, setCanceling] = useState(false);

  // 詳細資訊 Modal
  const [detailModal, setDetailModal] = useState({ isOpen: false, data: null });

  // 返程呼叫狀態
  const [returnTripStatus, setReturnTripStatus] = useState({});

  const { user } = useAuth();

  // ========== 資料載入 ==========
  const fetchData = async () => {
    if (!user?.user_id) return;
    try {
      setLoading(true);
      // 將分頁、Tab、搜尋全部交給後端處理
      const params = {
        user_id: user.user_id,
        page: currentPage,
        tab: activeTab === 'all' ? '' : activeTab,
        status: statusFilter || undefined,
      };

      const res = await axios.get(`${API_BASE_URL}/reservations/`, { params });

      // DRF 分頁格式：{ count, next, previous, results }
      const rawData = res.data.results || res.data;
      const count = res.data.count || rawData.length;

      setTotalCount(count);

      const formatted = rawData.map((item) => {
        const dateField = item.ride_date || item.datetime;
        const match = dateField?.match(/(\d{4})-(\d{2})-(\d{2})[T\s](\d{2}):(\d{2})/);
        let dateStr = "", timeStr = "";
        if (match) {
          const [, y, mo, d, hh, mm] = match;
          dateStr = `${y}/${parseInt(mo)}/${parseInt(d)}`;
          timeStr = `${hh}:${mm}`;
        }
        const itemId = item.ride_id || item.id;
        let mappedStatus = item.status;
        if (['completed'].includes(mappedStatus)) {
          const now = new Date();
          const completedTime = new Date(dateField);
          if (now - completedTime >= 12 * 60 * 60 * 1000) {
            mappedStatus = 'finished';
          }
        }

        return {
          id: `RES-${String(itemId).padStart(6, "0")}`,
          originalId: itemId,
          serviceType: item.ride_type || item.reserve_type || "longterm",
          date: dateStr,
          time: timeStr,
          pickup: item.pickup_address || item.pickup_location || "未知",
          dropoff: item.dropoff_address || item.dropoff_location || "未知",
          driver: item.driver_name || "待指派",
          rawStatus: mappedStatus,
          rawData: item,
        };
      });
      setBookings(formatted);
    } catch (err) {
      console.error('獲取預約資料失敗:', err);
      setBookings([]);
      setTotalCount(0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [user?.user_id, currentPage, activeTab, statusFilter]);

  // 當切換 Tab 時，重置篩選器與頁碼
  useEffect(() => {
    setStatusFilter("");
    setCurrentPage(1);
  }, [activeTab]);

  // 當搜尋字串改變時，延遲觸發（可視需求實作 debounce）
  useEffect(() => {
    const timer = setTimeout(() => {
      if (currentPage === 1) fetchData();
      else setCurrentPage(1); // 切換頁碼會觸發另一個 useEffect
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // ========== 篩選邏輯 (前端搜尋優化) ==========
  const filteredBookings = useMemo(() => {
    // 如果資料量不大，可以保留前端搜尋
    return bookings.filter((b) => {
      const q = searchQuery.toLowerCase();
      return (
        !q.trim() ||
        b.id.toLowerCase().includes(q) ||
        b.pickup.toLowerCase().includes(q) ||
        b.dropoff.toLowerCase().includes(q)
      );
    });
  }, [bookings, searchQuery]);

  // 分頁計數 (由後端 totalCount 決定)
  const totalPages = Math.ceil(totalCount / itemsPerPage);
  const paginated = filteredBookings; // 已經是由後端分頁過的資料

  // ========== 動作 ==========
  const openCancelModal = (originalId, displayId) => setCancelModal({ isOpen: true, id: originalId, displayId });
  const closeCancelModal = () => setCancelModal({ isOpen: false, id: null, displayId: null });

  const confirmCancel = async () => {
    try {
      setCanceling(true);
      await axios.patch(`${API_BASE_URL}/reservations/${cancelModal.id}/`, { status: "cancelled" });
    } catch { /* demo fallback */ }
    setBookings((prev) =>
      prev.map((b) =>
        b.originalId === cancelModal.id
          ? { ...b, rawStatus: "cancelled" }
          : b
      )
    );
    closeCancelModal();
    setCanceling(false);
  };

  const callReturnTrip = (originalId) => {
    const eta = Math.floor(Math.random() * 11) + 5;
    setReturnTripStatus((prev) => ({ ...prev, [originalId]: { called: true, eta } }));
  };

  const openDetailModal = (item) => {
    setDetailModal({ isOpen: true, data: item });
  };
  const closeDetailModal = () => {
    setDetailModal({ isOpen: false, data: null });
  };

  // ========== 渲染 ==========
  return (
    <div className="min-h-dvh bg-gradient-to-b from-slate-50 to-white">
      <div className="mx-auto max-w-3xl px-5 py-8">

        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <button onClick={() => navigate(-1)} className="p-2 rounded-xl hover:bg-slate-100 transition text-slate-400" aria-label="返回上一頁">
              <ChevronLeft size={20} />
            </button>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">行程管理</h1>
          </div>
          <p className="text-sm text-slate-400 font-medium ml-12">查看與管理您的所有行程紀錄</p>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 p-1 bg-slate-100 rounded-2xl mb-6">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all ${activeTab === tab.id
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-500 hover:text-slate-700"
                }`}
              aria-label={`篩選 ${tab.label}`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search & Filter */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
            <input
              type="text"
              placeholder="搜尋訂單編號或地點..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white border border-slate-100 rounded-2xl py-3.5 pl-12 pr-10 text-sm font-medium text-slate-800 outline-none focus:border-blue-200 focus:ring-2 focus:ring-blue-50 transition-all placeholder:text-slate-300 shadow-sm"
              aria-label="搜尋訂單"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 hover:text-slate-500 transition"
                aria-label="清除搜尋"
              >
                <X size={16} />
              </button>
            )}
          </div>

          {/* Status Filter Dropdown */}
          {activeTab !== 'upcoming' && (
            <div className="relative min-w-[140px]">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full bg-white border border-slate-100 rounded-2xl py-3.5 px-4 pr-10 text-sm font-bold text-slate-700 outline-none focus:border-blue-200 focus:ring-2 focus:ring-blue-50 shadow-sm appearance-none cursor-pointer hover:bg-slate-50 transition-colors"
              >
                <option value="">所有狀態</option>
                {(STATUS_OPTIONS[activeTab] || STATUS_OPTIONS['all']).map(opt => (
                  <option key={opt.id} value={opt.id}>{opt.label}</option>
                ))}
              </select>
              <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                <ChevronDown size={16} />
              </div>
            </div>
          )}
        </div>

        {/* Results count */}
        <div className="flex items-center justify-between mb-4 px-1">
          <span className="text-xs font-bold text-slate-400">
            共 {totalCount} 筆行程
          </span>
        </div>

        {/* Loading */}
        {loading && (
          <div className="flex flex-col items-center py-16 gap-3">
            <RefreshCw size={28} className="text-blue-400 animate-spin" />
            <span className="text-sm font-medium text-slate-400">載入中...</span>
          </div>
        )}

        {/* Empty State */}
        {!loading && filteredBookings.length === 0 && (
          <div className="flex flex-col items-center py-16 gap-4">
            <div className="w-20 h-20 bg-slate-100 rounded-3xl flex items-center justify-center">
              <FileText size={32} className="text-slate-300" />
            </div>
            <div className="text-center">
              <p className="text-slate-500 font-bold mb-1">目前尚無行程</p>
              <p className="text-xs text-slate-400">
                {activeTab === "upcoming" ? "您目前沒有待出發的行程" : activeTab === "history" ? "尚無歷史紀錄" : "尚無任何行程紀錄"}
              </p>
            </div>
            <button
              onClick={() => navigate("/booking/form")}
              className="mt-2 px-6 py-2.5 bg-blue-600 text-white text-sm font-bold rounded-xl shadow-lg shadow-blue-200 hover:bg-blue-700 transition-all"
              aria-label="前往預約新行程"
            >
              + 預約新行程
            </button>
          </div>
        )}

        {/* Trip Cards */}
        {!loading && (
          <div className="space-y-4">
            {paginated.map((b) => {
              const statusCfg = getStatusConfig(b.rawStatus);
              const serviceCfg = getServiceLabel(b.serviceType);
              const returnStatus = returnTripStatus[b.originalId];

              return (
                <div
                  key={b.id}
                  onClick={() => openDetailModal(b)}
                  className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden hover:shadow-md transition-shadow cursor-pointer"
                >
                  {/* Mobile: status badge at top */}
                  <div className="md:hidden px-5 pt-4 flex items-center justify-between">
                    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${statusCfg.color}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${statusCfg.dot}`}></span>
                      {statusCfg.label}
                    </span>
                    {b.rawData?.ride_type === "return" && (
                      <span className="px-1.5 py-0.5 bg-indigo-50 text-indigo-600 text-[10px] font-black rounded border border-indigo-100 uppercase tracking-tighter">
                        回程
                      </span>
                    )}
                  </div>

                  <div className="flex flex-col md:flex-row">
                    {/* LEFT: Trip Info */}
                    <div className="flex-1 p-5 md:pr-0">
                      {/* Header row */}
                      <div className="flex items-center justify-between mb-4">
                        <div>
                          <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-0.5">預約編號</div>
                          <div className="font-mono text-base font-bold text-slate-900">{b.id}</div>
                        </div>
                        <div className="text-right">
                          {b.rawData?.ride_type === "return" && (
                            <div className="mb-1">
                              <span className="px-1.5 py-0.5 bg-indigo-50 text-indigo-600 text-[10px] font-black rounded border border-indigo-100">
                                回程
                              </span>
                            </div>
                          )}
                          <div className="flex items-center gap-1.5 text-slate-500 justify-end">
                            <Calendar size={13} />
                            <span className="text-sm font-bold">{b.date}</span>
                            <span className="text-slate-300 mx-0.5">|</span>
                            <Clock size={13} />
                            <span className="text-sm font-bold">{b.time}</span>
                          </div>
                        </div>
                      </div>

                      {/* Route */}
                      <div className="relative pl-3 mb-4">
                        <div className="absolute left-[7px] top-2 bottom-6 w-0.5 bg-gradient-to-b from-emerald-400 to-rose-400 rounded-full"></div>
                        <div className="space-y-5">
                          <div className="relative flex items-start gap-3">
                            <div className="relative z-10 mt-1 w-3.5 h-3.5 rounded-full border-2 border-white bg-emerald-500 shadow-sm ring-2 ring-emerald-100 flex-shrink-0"></div>
                            <div className="min-w-0">
                              <div className="text-[14px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">上車地點</div>
                              <div className="text-sm font-bold text-slate-800 truncate">{b.pickup}</div>
                            </div>
                          </div>
                          <div className="relative flex items-start gap-3">
                            <div className="relative z-10 mt-1 w-3.5 h-3.5 rounded-full border-2 border-white bg-rose-500 shadow-sm ring-2 ring-rose-100 flex-shrink-0"></div>
                            <div className="min-w-0">
                              <div className="text-[14px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">下車地點</div>
                              <div className="text-sm font-bold text-slate-800 truncate">{b.dropoff}</div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Info chips */}
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold ${serviceCfg.color}`}>
                          <Zap size={11} />
                          {serviceCfg.label}
                        </span>
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-50 text-slate-500 border border-slate-100">
                          <User size={11} />
                          {b.driver}
                        </span>
                      </div>
                    </div>

                    {/* RIGHT: Status & Actions */}
                    <div className="md:w-48 p-5 flex flex-col items-end justify-between md:border-l border-slate-50 gap-4">
                      {/* Desktop status badge */}
                      <div className="hidden md:block">
                        <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold ${statusCfg.color}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${statusCfg.dot}`}></span>
                          {statusCfg.label}
                        </span>
                      </div>

                      {/* Action Buttons */}
                      <div className="w-full space-y-2">
                        {/* 預約成功 → 取消預約 */}
                        {(b.rawStatus === "scheduled" || b.rawStatus === "pending" || b.rawStatus === "confirmed") && (
                          <button
                            onClick={() => openCancelModal(b.originalId, b.id)}
                            className="w-full py-2.5 rounded-xl border-2 border-red-100 bg-white text-red-500 text-xs font-bold hover:bg-red-50 hover:border-red-200 transition-all active:scale-[0.98]"
                            aria-label={`取消預約 ${b.id}`}
                          >
                            取消預約
                          </button>
                        )}


                        {/* 進行中狀態 — 顯示追蹤提示 */}
                        {(b.rawStatus === "en_route" || b.rawStatus === "arrived" || b.rawStatus === "in_progress" || b.rawStatus === "heading" || b.rawStatus === "onboard") && (
                          <div className="w-full p-3 rounded-xl bg-indigo-50 border border-indigo-100 text-center">
                            <div className="text-xs font-bold text-indigo-600">
                              {b.rawStatus === "arrived" ? "🚗 抵達上車地點" : "🚗 行程進行中"}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-8 flex items-center justify-center gap-3">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="p-2 rounded-xl border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
              aria-label="上一頁"
            >
              <ChevronLeft size={18} />
            </button>
            <div className="flex items-center gap-1">
              {/* 簡單的分頁按鈕顯示策略 */}
              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter(p => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1)
                .map((p, idx, arr) => (
                  <React.Fragment key={p}>
                    {idx > 0 && arr[idx - 1] !== p - 1 && <span className="text-slate-300">...</span>}
                    <button
                      onClick={() => setCurrentPage(p)}
                      className={`w-9 h-9 rounded-xl text-sm font-bold transition-all ${p === currentPage
                        ? "bg-blue-600 text-white shadow-md shadow-blue-200"
                        : "text-slate-500 hover:bg-slate-100"
                        }`}
                      aria-label={`第 ${p} 頁`}
                    >
                      {p}
                    </button>
                  </React.Fragment>
                ))}
            </div>
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="p-2 rounded-xl border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
              aria-label="下一頁"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        )}
      </div>

      {/* Reservation Detail Modal */}
      {detailModal.isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center px-6">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={closeDetailModal}></div>
          <div className="bg-white rounded-[2rem] w-full max-w-lg overflow-hidden shadow-2xl relative z-10 animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">

            {/* Modal Header */}
            <div className="p-6 border-b border-slate-50 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-xl font-black text-slate-900">預約詳情</h3>
                  {detailModal.data.rawData?.ride_type === "return" && (
                    <span className="px-1.5 py-0.5 bg-indigo-50 text-indigo-600 text-[10px] font-black rounded border border-indigo-100 uppercase tracking-tighter">
                      回程
                    </span>
                  )}
                </div>
                <p className="text-xs font-bold text-slate-400 mt-0.5">{detailModal.data.id}</p>
              </div>
              <button onClick={closeDetailModal} className="p-2 rounded-xl hover:bg-slate-100 transition text-slate-400">
                <X size={20} />
              </button>
            </div>

            {/* Modal Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-8">

              {/* Status Section */}
              <div className="flex items-center justify-between bg-slate-50 p-4 rounded-2xl">
                <div>
                  <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">目前狀態</div>
                  <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${getStatusConfig(detailModal.data.rawStatus).color}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${getStatusConfig(detailModal.data.rawStatus).dot}`}></span>
                    {getStatusConfig(detailModal.data.rawStatus).label}
                  </span>
                </div>
                <div className="text-right">
                  <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">服務類型</div>
                  <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold ${getServiceLabel(detailModal.data.serviceType).color}`}>
                    {getServiceLabel(detailModal.data.serviceType).label}
                  </span>
                </div>
              </div>

              {/* Passenger & Driver Info */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-4">
                  <div>
                    <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">乘客姓名</div>
                    <div className="text-sm font-bold text-slate-800 flex items-center gap-2">
                      <User size={14} className="text-slate-400" />
                      {detailModal.data.rawData.passenger_name || user?.user_name || "未知"}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">聯繫電話</div>
                    <div className="text-sm font-bold text-slate-800">
                      {detailModal.data.rawData.passenger_phone || user?.phone_number || "未提供"}
                    </div>
                  </div>
                </div>
                <div className="space-y-4">
                  <div>
                    <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">指派司機</div>
                    <div className="text-sm font-bold text-slate-800 flex items-center gap-2">
                      <Car size={14} className="text-slate-400" />
                      {detailModal.data.driver}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">乘車時間</div>
                    <div className="text-sm font-bold text-slate-800 flex items-center gap-2">
                      <Calendar size={14} className="text-slate-400" />
                      {detailModal.data.date} {detailModal.data.time}
                    </div>
                  </div>
                </div>
              </div>

              {/* Route Section */}
              <div className="space-y-6 pt-2">
                <div className="relative pl-6">
                  <div className="absolute left-1.5 top-2 bottom-2 w-0.5 bg-slate-100 rounded-full"></div>

                  <div className="relative mb-8">
                    <div className="absolute -left-[22px] top-1.5 w-4 h-4 rounded-full border-2 border-white bg-emerald-500 shadow-sm z-10"></div>
                    <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">上車地點</div>
                    <div className="text-sm font-bold text-slate-800 mb-1">{detailModal.data.pickup}</div>
                    {detailModal.data.rawData.pickup_description && (
                      <div className="text-xs text-slate-500 bg-slate-50 p-2 rounded-lg border border-slate-100">
                        備註：{detailModal.data.rawData.pickup_description}
                      </div>
                    )}
                  </div>

                  <div className="relative">
                    <div className="absolute -left-[22px] top-1.5 w-4 h-4 rounded-full border-2 border-white bg-rose-500 shadow-sm z-10"></div>
                    <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">下車地點</div>
                    <div className="text-sm font-bold text-slate-800 mb-1">{detailModal.data.dropoff}</div>
                    {detailModal.data.rawData.dropoff_description && (
                      <div className="text-xs text-slate-500 bg-slate-50 p-2 rounded-lg border border-slate-100">
                        備註：{detailModal.data.rawData.dropoff_description}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Additional Info */}
              <div className="grid grid-cols-2 gap-6 pt-2">
                <div>
                  <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">行程目的</div>
                  <div className="text-sm font-bold text-slate-800">
                    {detailModal.data.rawData.ride_purpose === 'medical' ? '醫療' : '非醫療'}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">行程類型</div>
                  <div className="text-sm font-bold text-slate-800">
                    {detailModal.data.rawData.ride_type === 'go' ? '去程' : '返程'}
                  </div>
                </div>
              </div>

              {/* Companion */}
              <div className="pt-2 border-t border-slate-50">
                <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">陪同者資訊</div>
                {detailModal.data.rawData.companions && detailModal.data.rawData.companions.length > 0 ? (
                  <div className="space-y-3">
                    {detailModal.data.rawData.companions.map((comp, idx) => (
                      <div key={idx} className="bg-blue-50/50 rounded-2xl p-4 border border-blue-100/50 grid grid-cols-2 gap-4">
                        <div>
                          <div className="text-[9px] font-bold text-blue-400 uppercase mb-1">姓名 / 關係</div>
                          <div className="text-sm font-bold text-slate-800">
                            {comp.name} ({comp.relationship || '未註明'})
                          </div>
                        </div>
                        <div>
                          <div className="text-[9px] font-bold text-blue-400 uppercase mb-1">聯繫電話</div>
                          <div className="text-sm font-bold text-slate-800">
                            {comp.phone || '無'}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-sm font-medium text-slate-400 italic bg-slate-50 p-4 rounded-2xl text-center">
                    無陪同者
                  </div>
                )}
              </div>

              {/* Special Demands */}
              <div className="pt-2">
                <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">特殊需求與備註</div>
                <div className="bg-amber-50/50 rounded-2xl p-4 border border-amber-100/50">
                  <p className="text-sm font-medium text-slate-600 leading-relaxed">
                    {detailModal.data.rawData.special_demand || "無特殊需求"}
                  </p>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-6 border-t border-slate-50 mt-auto">
              <button
                onClick={closeDetailModal}
                className="w-full bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold py-4 rounded-2xl transition-all active:scale-[0.98]"
              >
                關閉視窗
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Modal */}
      {cancelModal.isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center px-6">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={closeCancelModal}></div>
          <div className="bg-white rounded-[2rem] w-full max-w-sm p-8 shadow-2xl relative z-10 animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 bg-red-50 rounded-2xl flex items-center justify-center mx-auto mb-6">
              <AlertCircle size={32} className="text-red-500" />
            </div>
            <h3 className="text-xl font-black text-slate-900 text-center mb-2">確認取消預約？</h3>
            <p className="text-sm text-slate-500 text-center mb-8">
              您確定要取消 <span className="font-bold text-slate-700">{cancelModal.displayId}</span> 嗎？此操作無法復原。
            </p>
            <div className="space-y-3">
              <button
                onClick={confirmCancel}
                disabled={canceling}
                className="w-full bg-red-500 hover:bg-red-600 text-white font-bold py-3.5 rounded-2xl shadow-lg shadow-red-200 transition-all active:scale-[0.98] disabled:opacity-60"
                aria-label="確認取消預約"
              >
                {canceling ? "取消中..." : "確認取消"}
              </button>
              <button
                onClick={closeCancelModal}
                className="w-full bg-slate-100 hover:bg-slate-200 text-slate-500 font-bold py-3.5 rounded-2xl transition-all"
                aria-label="返回"
              >
                返回
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
