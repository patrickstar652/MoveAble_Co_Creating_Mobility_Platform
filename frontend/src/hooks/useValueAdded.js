import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import {
    calculateReplenishmentNotifications,
    groupAndSortWishes,
    formatDbNotifications
} from "../utils/valueAddedUtils";

/**
 * useValueAdded Hook
 * 負責加值服務頁面的 API 請求、通知邏輯、以及訂單提交處理
 */
export function useValueAdded(user, authLoading) {
    const [ongoingOrders, setOngoingOrders] = useState([]);      // 正在進行的團購商品 (products)
    const [wishlistData, setWishlistData] = useState([]);        // 許願資料列表
    const [notifications, setNotifications] = useState([]);       // 所有通知 (補貨 + 開團成功)
    const [frequentLocations, setFrequentLocations] = useState([]); // 常用地點
    const [loading, setLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false); // 👈 新增：防止重複提交

    const userId = user?.id || user?.user_id || user?.passenger_id;

    // 1. 抓取通知 (即時計算補貨邏輯)
    const fetchNotifications = useCallback(async () => {
        if (!userId) return;
        try {
            const [ordersRes, notifRes] = await Promise.all([
                axios.get(`http://127.0.0.1:8000/api/buy/`, { params: { user_id: userId } }),
                axios.get(`http://127.0.0.1:8000/api/notifications/?user_id=${userId}&t=${new Date().getTime()}`)
            ]);

            const dbNotifs = formatDbNotifications(notifRes.data);
            const replenishNotifs = calculateReplenishmentNotifications(ordersRes.data);
            
            setNotifications([...dbNotifs, ...replenishNotifs]);
        } catch (error) {
            console.error("[useValueAdded] fetchNotifications failed:", error);
        }
    }, [userId]);

    // 2. 抓取熱門團購商品
    const fetchProducts = useCallback(async () => {
        try {
            setLoading(true);
            const response = await axios.get(`/products/?t=${new Date().getTime()}`);
            setOngoingOrders(response.data);
        } catch (error) {
            console.error("[useValueAdded] fetchProducts failed:", error);
        } finally {
            setLoading(false);
        }
    }, []);

    // 3. 抓取並統計許願池
    const fetchWishes = useCallback(async () => {
        try {
            const response = await axios.get('/wishes/');
            const grouped = groupAndSortWishes(response.data);
            setWishlistData(grouped);
        } catch (error) {
            console.error("[useValueAdded] fetchWishes failed:", error);
        }
    }, []);

    // 4. 抓取常用地點 (供下單時選擇)
    const fetchLocations = useCallback(async () => {
        if (!userId) return;
        try {
            const res = await axios.get('/frequent-locations/', { params: { user_id: userId } });
            setFrequentLocations(res.data);
        } catch (error) {
            console.error("[useValueAdded] fetchLocations failed:", error);
        }
    }, [userId]);

    useEffect(() => {
        // 1. 不論是否登入，都要抓取的公開資料
        fetchProducts();
        fetchWishes();

        // 2. 只有在登入狀態下（且 AuthContext 載入完畢）才抓取個人資料
        if (userId) {
            fetchNotifications();
            fetchLocations();
        }
    }, [userId, authLoading, fetchProducts, fetchWishes, fetchNotifications, fetchLocations]);

    // 5. 提交訂單
    const submitOrder = async (orderPayload) => {
        try {
            setIsSubmitting(true);
            const { product_id, ...rest } = orderPayload;
            const response = await axios.post('/buy/', {
                ...rest,
                product: product_id,
                user_id: userId,
                total_price: Math.round((orderPayload.price || 0) * (orderPayload.amount || 1))
            });
            if (response.status === 201 || response.status === 200) {
                await fetchProducts();
                await fetchNotifications();
                return { success: true, data: response.data };
            }
            return { success: false, error: '提交失敗' };
        } catch (err) {
            console.error("[useValueAdded] submitOrder failed:", err);
            return { success: false, error: err.message };
        } finally {
            setIsSubmitting(false);
        }
    };

    // 6. 提交許願
    const submitWish = async (wishPayload) => {
        try {
            setIsSubmitting(true);
            const response = await axios.post('/wishes/', {
                ...wishPayload,
                user_id: userId
            });
            if (response.status === 201 || response.status === 200) {
                await fetchWishes();
                return { success: true };
            }
            return { success: false };
        } catch (err) {
            console.error("[useValueAdded] submitWish failed:", err);
            return { success: false };
        } finally {
            setIsSubmitting(false);
        }
    };

    return {
        ongoingOrders,
        wishlistData,
        notifications,
        frequentLocations,
        loading,
        isSubmitting,
        submitOrder,
        submitWish,
        refreshProducts: fetchProducts,
        refreshWishes: fetchWishes,
        refreshNotifications: fetchNotifications
    };
}
