import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Plus, Calendar, ChevronRight } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useBookingData } from "../../hooks/useBookingData";

// Sub-components
import RideStatusCard from "../../component/BookingHome/RideStatusCard";
import ReturnTripCard from "../../component/BookingHome/ReturnTripCard";
import ProductGrid from "../../component/BookingHome/ProductGrid";
import ReturnRideModal from "../../component/BookingHome/ReturnRideModal";

export default function BookingHome() {
    const navigate = useNavigate();
    const { user } = useAuth();
    const location = useLocation();
    const [activeTab, setActiveTab] = useState("booking");
    
    // 自定義 Hook: 負責所有行程資料抓取與自動重整邏輯
    const {
        latestReservation,
        returnTripTarget,
        returnStatus,
        products,
        isProductLoading,
        dismissedReturnTripIds,
        dismissReturnTrip,
        frequentLocations
    } = useBookingData();

    // 回程彈窗控制
    const [isReturnModalOpen, setIsReturnModalOpen] = useState(false);

    // 處理 URL Tab 參數 (booking | services)
    useEffect(() => {
        const params = new URLSearchParams(location.search);
        const tab = params.get('tab');
        if (tab === 'services') setActiveTab('services');
        else setActiveTab('booking');
    }, [location.search]);

    return (
        <div className="min-h-screen bg-slate-50 font-sans text-slate-900 selection:bg-blue-100 selection:text-blue-900 pb-20">
            <main className="max-w-6xl mx-auto px-6 pt-8">
                <div className="transition-all duration-500">
                    {activeTab === 'booking' ? (
                        <div className="animate-in fade-in slide-in-from-bottom-6 duration-700 ease-out">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
                                
                                {/* 左側佈局：動作卡片 */}
                                <div className="space-y-6">
                                    {/* 1. 紫色回程卡片 (僅在需要回程時顯示) */}
                                    {returnStatus === 'return_needed' && returnTripTarget && !dismissedReturnTripIds.includes(returnTripTarget.ride_id) && (
                                        <ReturnTripCard
                                            returnTripTarget={returnTripTarget}
                                            onCallReturn={() => setIsReturnModalOpen(true)}
                                            onDismiss={dismissReturnTrip}
                                        />
                                    )}

                                    {/* 2. 一般預約行程卡片 */}
                                    <button
                                        onClick={() => navigate('/booking/form')}
                                        className="w-full text-left group relative overflow-hidden rounded-[2rem] bg-white p-1 shadow-xl shadow-slate-200/60 transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-blue-200/40"
                                    >
                                        <div className="absolute inset-0 bg-gradient-to-br from-blue-50 to-white opacity-50"></div>
                                        <div className="relative bg-white rounded-[1.8rem] p-8 h-full overflow-hidden border border-slate-100 group-hover:border-blue-100 transition-colors">
                                            {/* 背景裝飾 */}
                                            <div className="absolute -right-8 -top-8 w-48 h-48 bg-blue-50 rounded-full blur-3xl group-hover:bg-blue-100 transition-colors duration-500"></div>
                                            <div className="relative z-10">
                                                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50 text-blue-600 text-[11px] font-bold uppercase tracking-wider mb-5">
                                                    <Plus size={12} strokeWidth={3} />
                                                </div>
                                                <div className="flex justify-between items-end">
                                                    <div>
                                                        <h3 className="text-2xl font-bold text-slate-800 mb-2 group-hover:text-blue-600 transition-colors">
                                                            預約行程
                                                        </h3>
                                                        <p className="text-slate-500 text-sm font-medium leading-relaxed max-w-[200px]">
                                                            查看可用時段<br />安排您的下一次搭乘
                                                        </p>
                                                    </div>
                                                    <div className="w-16 h-16 bg-blue-600 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-blue-200 group-hover:scale-110 group-hover:rotate-3 transition-all duration-300">
                                                        <Calendar size={28} strokeWidth={2} />
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </button>
                                </div>

                                {/* 右側佈局：最近行程狀態 */}
                                <div className="space-y-6">
                                    <RideStatusCard
                                        latestReservation={latestReservation}
                                        navigate={navigate}
                                    />
                                </div>
                            </div>
                        </div>
                    ) : (
                        /* 加值服務頁面 */
                        <div className="animate-in fade-in slide-in-from-right-8 duration-500">
                            <ProductGrid products={products} isLoading={isProductLoading} />
                        </div>
                    )}
                </div>

                {/* 各式下單彈窗 */}
                <ReturnRideModal
                    isOpen={isReturnModalOpen}
                    onClose={() => setIsReturnModalOpen(false)}
                    returnTripTarget={returnTripTarget}
                    user={user}
                    navigate={navigate}
                    frequentLocations={frequentLocations}
                />
            </main>
        </div>
    );
}
