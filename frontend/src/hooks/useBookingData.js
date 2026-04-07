import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import dayjs from "dayjs";
import { useAuth } from "../context/AuthContext";
import { useRidesRealtime } from "./useRidesRealtime";

const API_BASE_URL = 'http://127.0.0.1:8000/api';
const AUTO_REFRESH_MS = 10000;

export function useBookingData() {
    const { user } = useAuth();
    const [latestReservation, setLatestReservation] = useState(null);
    const [activeTrip, setActiveTrip] = useState(null);
    const [returnTripTarget, setReturnTripTarget] = useState(null);
    const [returnStatus, setReturnStatus] = useState("normal");
    const [products, setProducts] = useState([]);
    const [isProductLoading, setIsProductLoading] = useState(false);
    const [frequentLocations, setFrequentLocations] = useState([]);
    
    // Dismissed Return Trip IDs (Persistent)
    const [dismissedReturnTripIds, setDismissedReturnTripIds] = useState(() => {
        try {
            const saved = localStorage.getItem("dismissedReturnTrips");
            return saved ? JSON.parse(saved) : [];
        } catch (e) {
            return [];
        }
    });

    const fetchAllData = useCallback(async (silent = false) => {
        const userId = user?.user_id || user?.id;
        if (!userId) return;

        try {
            const [resResponse, locResponse] = await Promise.all([
                axios.get(`${API_BASE_URL}/reservations/?user_id=${userId}`),
                axios.get(`${API_BASE_URL}/frequent-locations/?user_id=${userId}`).catch(() => ({ data: [] }))
            ]);

            const data = Array.isArray(resResponse.data) ? resResponse.data : [];
            setFrequentLocations(locResponse.data || []);

            // --- 行程分類處理 ---
            const activeTrips = data.filter(item =>
                ['en_route', 'arrived', 'in_progress'].includes(item.status)
            ).sort((a, b) => new Date(a.ride_date || a.datetime) - new Date(b.ride_date || b.datetime));

            const upcomingTrips = data.filter(item =>
                ['scheduled', 'pending'].includes(item.status)
            ).sort((a, b) => new Date(a.ride_date || a.datetime) - new Date(b.ride_date || b.datetime));

            if (activeTrips.length > 0) {
                setActiveTrip({ ...activeTrips[0], type: 'active' });
                setLatestReservation(activeTrips[0]);
            } else if (upcomingTrips.length > 0) {
                setActiveTrip({ ...upcomingTrips[0], type: 'upcoming' });
                setLatestReservation(upcomingTrips[0]);
            } else {
                setActiveTrip(null);
                setLatestReservation(null);
            }

            // --- 回程建議判斷 ---
            const completedOutbound = data.filter(item =>
                item.status === 'completed' && (item.ride_type === 'go' || !item.ride_type)
            ).sort((a, b) => {
                const dateB = dayjs(b.ride_date || b.datetime);
                const dateA = dayjs(a.ride_date || a.datetime);
                return dateB.diff(dateA);
            })[0];

            if (completedOutbound) {
                const now = dayjs();
                const completedTime = dayjs(completedOutbound.completed_at || completedOutbound.ride_date || completedOutbound.datetime);
                const hasActiveReturn = data.some(item =>
                    item.ride_type === 'return' && ['pending', 'scheduled', 'en_route', 'arrived', 'in_progress'].includes(item.status)
                );

                if (completedTime.isValid() && now.diff(completedTime) < 12 * 60 * 60 * 1000 && !hasActiveReturn) {
                    setReturnStatus('return_needed');
                    setReturnTripTarget(completedOutbound);
                } else {
                    setReturnStatus('normal');
                    setReturnTripTarget(null);
                }
            } else {
                setReturnStatus('normal');
                setReturnTripTarget(null);
            }

            // 2. 抓取加值服務產品
            if (!silent) {
                setIsProductLoading(true);
                try {
                    const prodRes = await axios.get(`${API_BASE_URL}/products/`);
                    setProducts(prodRes.data || []);
                } catch (e) { console.error(e); } finally { setIsProductLoading(false); }
            }
        } catch (err) { console.error('[ERROR] 獲取資料失敗:', err); }
    }, [user]);

    // Auto Refresh
    useEffect(() => {
        if (!user) return;
        fetchAllData();
        const timer = setInterval(() => {
            console.log(`[AUTO-REFRESH] ${new Date().toLocaleTimeString()} - 更新行程狀態中...`);
            fetchAllData(true);
        }, AUTO_REFRESH_MS);
        return () => clearInterval(timer);
    }, [user, fetchAllData]);
    
    // Real-time Update via Supabase (Rides Table)
    useRidesRealtime(() => {
        console.log(`[REALTIME-UPDATE] ${new Date().toLocaleTimeString()} - 有行程狀態變更，更新中...`);
        fetchAllData(true);
    });

    const dismissReturnTrip = (id) => {
        const newIds = [...dismissedReturnTripIds, id];
        setDismissedReturnTripIds(newIds);
        localStorage.setItem("dismissedReturnTrips", JSON.stringify(newIds));
    };

    return {
        latestReservation,
        activeTrip,
        returnTripTarget,
        returnStatus,
        products,
        isProductLoading,
        frequentLocations,
        dismissedReturnTripIds,
        dismissReturnTrip,
        refresh: fetchAllData
    };
}
