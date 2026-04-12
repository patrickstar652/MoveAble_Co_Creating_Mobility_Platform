import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import dayjs from "dayjs";
import { useAuth } from "../context/AuthContext";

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

            // --- 回程建議判斷 (完美維護版) ---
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
                const outboundId = completedOutbound.ride_id || completedOutbound.id;
                
                // 1. 檢查是否已有任何行程鎖定此去程 ID (精準比對)
                // 2. 備份邏輯：同日且地址相似 (相容舊資料)
                const hasProcessedReturn = data.some(item => {
                    // [MODIFIED] 只要曾經預約過回程（不論是否取消），就不再顯示建議卡片
                    // 原本是 if (item.status === 'cancelled') return false;

                    // 精準匹配：有 parent_ride 且指向這筆去程
                    const isLinkedReturn = Number(item.parent_ride) === Number(outboundId);
                    
                    // 備份匹配：類型為 return 且在去程之後
                    const isTypeReturn = (item.ride_type === 'return') && dayjs(item.ride_date || item.datetime).isAfter(completedTime.subtract(10, 'minute'));

                    return isLinkedReturn || isTypeReturn;
                });

                // 條件：去程完成 12 小時內，且沒有關連或預約回程紀錄
                if (completedTime.isValid() && now.diff(completedTime, 'hour') < 12 && !hasProcessedReturn) {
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
