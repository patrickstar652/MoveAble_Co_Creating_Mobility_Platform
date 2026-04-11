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

    useEffect(() => {
    // 這裡會先跑一次不需要 userId 的
    fetchProducts();
    fetchWishes();

    // 💡 2. 關鍵：當 userId 存在時，必須手動呼叫一次 fetchNotifications
    if (userId) {
        console.log("🚀 [Hook] 偵測到 userId，開始執行 fetchNotifications");
        fetchNotifications();
        fetchLocations();
    } else {
        console.warn("⚠️ [Hook] 目前沒有 userId，所以不抓通知");
    }
    
    // 💡 3. 重要：相依陣列必須包含 userId
}, [userId]);

    // 1. 抓取通知 (即時計算補貨邏輯)
    const fetchNotifications = async () => {
        console.log("🔔 鈴鐺嘗試抓取中... userId 目前是:", userId);
        if (!userId) return;
        try {
            const [ordersRes, notifRes] = await Promise.all([
                axios.get(`http://127.0.0.1:8000/api/buy/`, { params: { user_id: userId } }),
                axios.get(`http://127.0.0.1:8000/api/notifications/?user_id=${userId}&t=${new Date().getTime()}`)
            ]);

            console.log("📡 API 原始回傳長度:", notifRes.data.length);
            console.log("📦 準備進入 format 的資料:", notifRes.data);
            console.log("🔥 [DEBUG] 轉換後的內容清單：");
            const dbNotifs = formatDbNotifications(notifRes.data);
            const replenishNotifs = calculateReplenishmentNotifications(ordersRes.data);
            

            // 💡 加上這行 Log，打開 F12 看看數字是不是大於 0
            console.log("🔔 資料庫通知數:", dbNotifs.length, "補貨通知數:", replenishNotifs.length);
            console.log("🕵️ 檢查這筆資料庫通知內容:", dbNotifs[0]);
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
