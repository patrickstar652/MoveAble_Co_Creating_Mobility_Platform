import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { formatRideDate } from "../utils/reservationUtils";

const API_BASE_URL = 'http://127.0.0.1:8000/api';

const TABS = [
    { id: "all", label: "全部" },
    { id: "upcoming", label: "尚未出發" },
    { id: "history", label: "歷史紀錄" },
];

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
    upcoming: [
        { id: "pending", label: "尋找司機中" },
        { id: "scheduled", label: "預約成功" },
        { id: "en_route", label: "司機前往中" },
        { id: "arrived", label: "抵達上車地點" },
        { id: "in_progress", label: "進行中" },
    ],
    history: [
        { id: "completed", label: "已完成" },
        { id: "cancelled", label: "已取消" },
        { id: "abandoned", label: "無車可派" },
    ]
};

/**
 * useReservationHistory Hook
 * 負責處理行程列表的抓取、分頁、搜尋與過濾邏輯
 */
export function useReservationHistory(user, initialTab = 'all') {
    const [activeTab, setActiveTab] = useState(initialTab);
    const [statusFilter, setStatusFilter] = useState("");
    const [passengerFilter, setPassengerFilter] = useState("");
    const [searchQuery, setSearchQuery] = useState("");
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [canceling, setCanceling] = useState(false);
    const [totalCount, setTotalCount] = useState(0);
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;

    const fetchData = async () => {
        if (!user?.user_id) return;
        try {
            setLoading(true);
            const params = {
                user_id: user.user_id,
                page: currentPage,
                tab: activeTab === 'all' ? '' : activeTab,
                status: statusFilter || undefined,
            };

            const res = await axios.get(`${API_BASE_URL}/reservations/`, { params });
            const rawResults = res.data.results || res.data;
            const count = res.data.count || rawResults.length;

            setTotalCount(count);

            const formatted = rawResults.map((item) => {
                const dateField = item.ride_date || item.datetime;
                const { dateStr, timeStr } = formatRideDate(dateField);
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
                    serviceType: item.ride_purpose || "non_medical",
                    date: dateStr,
                    time: timeStr,
                    pickup: item.pickup_address || item.pickup_location || "未知",
                    dropoff: item.dropoff_address || item.dropoff_location || "未知",
                    driver: item.driver_name || "待指派",
                    passengerName: item.passenger_details?.passenger_name || item.passenger_name || "本人",
                    rawStatus: mappedStatus,
                    verificationCode: item.verification_code,
                    driverPlate: item.driver_plate || item.driver?.plate_number,
                    rawData: item,
                };
            });
            setBookings(formatted);
        } catch (err) {
            console.error('[useReservationHistory] Fetch failed:', err);
            setBookings([]);
            setTotalCount(0);
        } finally {
            setLoading(false);
        }
    };

    // 依萊改變時重新抓取
    useEffect(() => {
        fetchData();
    }, [user?.user_id, currentPage, activeTab, statusFilter]);

    // 切換 Tab 時重置
    useEffect(() => {
        setStatusFilter("");
        setPassengerFilter("");
        setCurrentPage(1);
    }, [activeTab]);

    // 搜尋延遲
    useEffect(() => {
        const timer = setTimeout(() => {
            if (currentPage === 1) fetchData();
            else setCurrentPage(1);
        }, 500);
        return () => clearTimeout(timer);
    }, [searchQuery]);

    // 前端搜尋過濾 (優化 UI 回應)
    const filteredBookings = useMemo(() => {
        return bookings.filter((b) => {
            const q = searchQuery.toLowerCase();
            const matchesSearch = !q.trim() ||
                b.id.toLowerCase().includes(q) ||
                b.pickup.toLowerCase().includes(q) ||
                b.dropoff.toLowerCase().includes(q) ||
                b.passengerName.toLowerCase().includes(q);
            
            const matchesPassenger = !passengerFilter || b.passengerName === passengerFilter;

            return matchesSearch && matchesPassenger;
        });
    }, [bookings, searchQuery, passengerFilter]);

    const cancelRide = async (rideId) => {
        try {
            setCanceling(true);
            await axios.patch(`${API_BASE_URL}/reservations/${rideId}/`, { status: "cancelled" });
            
            // 樂觀更新或重新抓取
            setBookings(prev => prev.map(b => 
                b.originalId === rideId ? { ...b, rawStatus: 'cancelled' } : b
            ));
            return true;
        } catch (err) {
            console.error('[useReservationHistory] Cancel failed:', err);
            return false;
        } finally {
            setCanceling(false);
        }
    };

    const totalPages = Math.ceil(totalCount / itemsPerPage);

    return {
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
        refresh: fetchData,
        TABS,
        STATUS_OPTIONS
    };
}
