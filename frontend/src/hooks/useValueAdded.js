import { useState, useEffect } from "react";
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
export function useValueAdded(user) {
    const [ongoingOrders, setOngoingOrders] = useState([]);      // 正在進行的團購商品 (products)
    const [wishlistData, setWishlistData] = useState([]);        // 許願資料列表
    const [notifications, setNotifications] = useState([]);       // 所有通知 (補貨 + 開團成功)
    const [frequentLocations, setFrequentLocations] = useState([]); // 常用地點
    const [loading, setLoading] = useState(true);

    const userId = user?.id || user?.user_id;

    // 1. 抓取通知 (即時計算補貨邏輯)
    const fetchNotifications = async () => {
        if (!userId) return;
        try {
            const [ordersRes, notifRes] = await Promise.all([
                axios.get(`/buy/`, { params: { user_id: userId } }),
                axios.get(`/notifications/`, { params: { user_id: userId } })
            ]);

            const dbNotifs = formatDbNotifications(notifRes.data);
            const replenishNotifs = calculateReplenishmentNotifications(ordersRes.data);

            setNotifications([...dbNotifs, ...replenishNotifs]);
        } catch (error) {
            console.error("[useValueAdded] fetchNotifications failed:", error);
        }
    };

    // 2. 抓取熱門團購商品
    const fetchProducts = async () => {
        try {
            setLoading(true);
            const response = await axios.get(`/products/?t=${new Date().getTime()}`);
            setOngoingOrders(response.data);
        } catch (error) {
            console.error("[useValueAdded] fetchProducts failed:", error);
        } finally {
            setLoading(false);
        }
    };

    // 3. 抓取並統計許願池
    const fetchWishes = async () => {
        try {
            const response = await axios.get('/wishes/');
            const grouped = groupAndSortWishes(response.data);
            setWishlistData(grouped);
        } catch (error) {
            console.error("[useValueAdded] fetchWishes failed:", error);
        }
    };

    // 4. 抓取常用地點 (供下單時選擇)
    const fetchLocations = async () => {
        if (!userId) return;
        try {
            const res = await axios.get('/frequent-locations/', { params: { user_id: userId } });
            setFrequentLocations(res.data);
        } catch (error) {
            console.error("[useValueAdded] fetchLocations failed:", error);
        }
    };

    // 5. 提交訂單
    const submitOrder = async (orderPayload) => {
        try {
            const { product_id, ...rest } = orderPayload;
            const response = await axios.post('/buy/', {
                ...rest,
                product: product_id,
                user_id: userId,
                // 確保提交時包含總價
                total_price: Math.round((orderPayload.price || 0) * (orderPayload.amount || 1))
            });
            if (response.status === 201 || response.status === 200) {
                await fetchProducts(); // 重新整理熱門列表
                await fetchNotifications(); // 可能會更新通知
                return { success: true, data: response.data };
            }
            return { success: false, error: '提交失敗' };
        } catch (err) {
            console.error("[useValueAdded] submitOrder failed:", err);
            return { success: false, error: err.message };
        }
    };

    // 6. 提交許願
    const submitWish = async (wishPayload) => {
        try {
            const response = await axios.post('/wishes/', {
                ...wishPayload,
                user_id: userId
            });
            if (response.status === 201 || response.status === 200) {
                await fetchWishes(); // 重新整理統計
                return { success: true };
            }
            return { success: false };
        } catch (err) {
            console.error("[useValueAdded] submitWish failed:", err);
            return { success: false };
        }
    };

    // 初始化與對 user ID 的依賴
    useEffect(() => {
        fetchProducts();
        fetchWishes();
        if (userId) {
            fetchNotifications();
            fetchLocations();
        }
    }, [userId]);

    return {
        ongoingOrders,
        wishlistData,
        notifications,
        frequentLocations,
        loading,
        submitOrder,
        submitWish,
        refreshProducts: fetchProducts,
        refreshWishes: fetchWishes,
        refreshNotifications: fetchNotifications
    };
}