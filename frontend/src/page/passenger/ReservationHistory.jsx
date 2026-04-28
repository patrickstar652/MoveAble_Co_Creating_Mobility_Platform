import React, { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import { useReservationHistory } from "../../hooks/useReservationHistory";

// Components
import HistoryHeader from "../../component/ReservationHistory/HistoryHeader";
import HistoryFilters from "../../component/ReservationHistory/HistoryFilters";
import ReservationCard from "../../component/ReservationHistory/ReservationCard";
import DetailModal from "../../component/ReservationHistory/DetailModal";
import CancelModal from "../../component/ReservationHistory/CancelModal";

export default function ReservationHistory() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  // 自定義 Hook 管理狀態與邏輯
  const {
    bookings,
    filteredBookings,
    loading,
    totalCount,
    totalPages,
    currentPage,
    setCurrentPage,
    activeTab,
    setActiveTab,
    statusFilter,
    setStatusFilter,
    passengerFilter,
    setPassengerFilter,
    searchQuery,
    setSearchQuery,
    cancelRide,
    canceling,
    TABS,
    STATUS_OPTIONS
  } = useReservationHistory(user, location.state?.tab || "all");

  // 本地 Modal 狀態
  const [cancelModalState, setCancelModalState] = useState({ isOpen: false, id: null, displayId: null });
  const [detailModalState, setDetailModalState] = useState({ isOpen: false, data: null });

  // 自動偵測 URL 中的 ride_id 並開啟詳情
  React.useEffect(() => {
    const params = new URLSearchParams(location.search);
    const rideId = params.get('ride_id');
    
    console.log("[Debug] useEffect triggered", { rideId, loading, bookingsCount: bookings.length, activeTab });

    if (rideId) {
      // 1. 如果不在 "全部" 標籤，先切換到全部
      if (activeTab !== "all") {
        console.log("[Debug] Switching tab to 'all' because ride_id is present");
        setActiveTab("all");
        return;
      }

      // 2. 如果資料載入完成
      if (!loading) {
        if (bookings.length > 0) {
          console.log("[Debug] Searching for ride_id in bookings...");
        
          // 嘗試多種比對方式 (純數字、含前綴、模糊比對)
          const target = bookings.find(b => 
            String(b.originalId) === String(rideId) || 
            String(b.id) === String(rideId) ||
            String(b.id).includes(String(rideId))
          );

          if (target) {
            console.log("[Debug] Found matching ride, opening modal:", target);
            setDetailModalState({ isOpen: true, data: target });
            
            // 3. 打開後清除 URL 中的參數，避免重新整理時重複彈出或干擾
            const newPath = location.pathname;
            window.history.replaceState({}, '', newPath);
          } else {
            console.warn("[Debug] Could not find ride_id in current bookings page.");
          }
        }
      }
    }
  }, [location.search, loading, bookings, activeTab, setActiveTab]);

  // ========== 動作處理 ==========
  const handleOpenCancel = (originalId, displayId) => {
    setCancelModalState({ isOpen: true, id: originalId, displayId });
  };

  const handleConfirmCancel = async () => {
    const success = await cancelRide(cancelModalState.id);
    if (success) {
      setCancelModalState({ isOpen: false, id: null, displayId: null });
    }
  };

  // 提取所有不重復的個案名稱供篩選使用
  const passengerOptions = React.useMemo(() => {
    const names = bookings.map(b => b.passengerName);
    return [...new Set(names)].filter(Boolean);
  }, [bookings]);

  return (
    <div className="min-h-dvh bg-gradient-to-b from-slate-50 to-white">
      <div className="mx-auto max-w-3xl px-5 py-8">
        
        <HistoryHeader onBack={() => navigate(-1)} />

        <HistoryFilters 
          tabs={TABS}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          passengerFilter={passengerFilter}
          onPassengerFilterChange={setPassengerFilter}
          statusOptions={STATUS_OPTIONS[activeTab] || STATUS_OPTIONS['all']}
          passengerOptions={passengerOptions}
          loading={loading}
          totalCount={totalCount}
        />

        {/* 列表渲染 */}
        {!loading && filteredBookings.length > 0 && (
          <div className="space-y-4">
            {filteredBookings.map((b, idx) => (
              <ReservationCard 
                key={`${b.id}-${idx}`} 
                booking={b} 
                onClick={(data) => setDetailModalState({ isOpen: true, data })}
                onCancel={handleOpenCancel}
              />
            ))}
          </div>
        )}

        {/* 查無資料按鈕 */}
        {!loading && totalCount === 0 && (
          <div className="flex justify-center mt-4">
            <button
              onClick={() => navigate("/booking/form")}
              className="px-6 py-2.5 bg-blue-600 text-white text-sm font-bold rounded-xl shadow-lg shadow-blue-200 hover:bg-blue-700 transition-all"
            >
              + 預約新行程
            </button>
          </div>
        )}

        {/* 分頁器 */}
        {totalPages > 1 && (
          <div className="mt-8 flex items-center justify-center gap-3">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="p-2 rounded-xl border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 disabled:opacity-40 transition"
            >
              <ChevronLeft size={18} />
            </button>
            
            <div className="flex items-center gap-1">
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
                    >
                      {p}
                    </button>
                  </React.Fragment>
                ))}
            </div>

            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="p-2 rounded-xl border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 disabled:opacity-40 transition"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        )}
      </div>

      {/* Modals */}
      <DetailModal 
        isOpen={detailModalState.isOpen}
        booking={detailModalState.data}
        currentUser={user}
        onClose={() => setDetailModalState({ isOpen: false, data: null })}
      />

      <CancelModal 
        isOpen={cancelModalState.isOpen}
        displayId={cancelModalState.displayId}
        loading={canceling}
        onConfirm={handleConfirmCancel}
        onClose={() => setCancelModalState({ isOpen: false, id: null, displayId: null })}
      />
    </div>
  );
}
