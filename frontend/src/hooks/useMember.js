import { useState, useEffect, useCallback } from "react";
import axios from "axios";

const API_BASE_URL = 'http://127.0.0.1:8000/api';

/**
 * useMember Hook
 * 負責會員中心所有的資料管理與後端互動 (乘客、陪同者、常用地點、購買紀錄)
 */
export function useMember(user, initialTab = 'memberData') {
    const [allPassengers, setAllPassengers] = useState([]);
    const [allCompanions, setAllCompanions] = useState([]);
    const [frequentLocations, setFrequentLocations] = useState([]);
    const [frequentRoutes, setFrequentRoutes] = useState([]);
    const [historyOrders, setHistoryOrders] = useState([]);
    const [ongoingProducts, setOngoingProducts] = useState([]);
    const [loading, setLoading] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const userId = user?.user_id;

    // 1. 抓取所有資料
    const fetchData = useCallback(async () => {
        if (!userId) return;
        try {
            setLoading(true);
            const [locRes, pRes, cRes, buyRes, prodRes, routeRes] = await Promise.all([
                axios.get(`${API_BASE_URL}/frequent-locations/?user_id=${userId}`),
                axios.get(`${API_BASE_URL}/passengers/?user_id=${userId}`),
                axios.get(`${API_BASE_URL}/companions/?user_id=${userId}`),
                axios.get(`${API_BASE_URL}/buy/?user_id=${userId}`),
                axios.get(`${API_BASE_URL}/products/`),
                axios.get(`${API_BASE_URL}/frequent-routes/?user_id=${userId}`)
            ]);

            setFrequentLocations(locRes.data);
            setAllPassengers(pRes.data || []);
            setAllCompanions(cRes.data || []);
            setFrequentRoutes(routeRes.data || []);
            
            const products = prodRes.data || [];
            setOngoingProducts(products);

            // 資料組算：注入商品名稱與計算總價
            const ordersWithDetails = (buyRes.data || []).map(order => {
                // 轉為字串比較以確保 ID 匹配正確 (避免 String vs Number 差異)
                const matched = products.find(p => String(p.product_id || p.id) === String(order.product));
                
                // 強制轉型以處理後端傳回的字串金額 (如 "0.00")
                const dbPrice = Number(order.total_price);

                return {
                    ...order,
                    displayUnit: matched?.unit || '份',
                    product_name: matched?.product_name || order.product_name || "團購商品",
                    // 如果資料庫金額為 0 或非數字，則根據單價重算
                    total_price: (!isNaN(dbPrice) && dbPrice > 0) 
                        ? dbPrice 
                        : (matched ? Number(matched.price) * (order.amount || 1) : 0)
                };
            });
            setHistoryOrders(ordersWithDetails.sort((a, b) => (b.buy_record_id || b.id) - (a.buy_record_id || a.id)));
        } catch (error) {
            console.error('[useMember] Fetch failed:', error);
        } finally {
            setLoading(false);
        }
    }, [userId]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    // 2. 乘客/陪同者動作
    const savePassenger = async (formData) => {
        try {
            const payload = {
                user: userId,
                passenger_name: formData.name,
                id_number: formData.id_card || '',
                passenger_phone: formData.phone,
                notes: formData.notes || '',
                is_ltc_eligible: formData.is_longterm,
                ltc_subsidy_type: formData.social_status || 'none',
                care_level: formData.care_level || '',
                home_address: formData.address || '',
                home_lat: formData.lat,
                home_lng: formData.lng,
                need_stair: formData.need_stair,
                preferred_driver: formData.preferred_driver_id || null
            };
            if (formData.passenger_id) {
                const res = await axios.patch(`${API_BASE_URL}/passengers/${formData.passenger_id}/`, payload);
                setAllPassengers(prev => prev.map(p => p.passenger_id === formData.passenger_id ? res.data : p));
                return { success: true, data: res.data };
            } else {
                const res = await axios.post(`${API_BASE_URL}/passengers/`, payload);
                setAllPassengers(prev => [res.data, ...prev]);
                return { success: true, data: res.data };
            }
        } catch (err) {
            console.error('[useMember] Save passenger failed:', err);
            return { success: false, error: err };
        }
    };

    const deleteCompanion = async (id) => {
        try {
            await axios.delete(`${API_BASE_URL}/companions/${id}/`);
            setAllCompanions(prev => prev.filter(c => (c.companion_id || c.id) !== id));
            return true;
        } catch (err) {
            console.error('[useMember] Delete companion failed:', err);
            return false;
        }
    };

    const saveCompanion = async (companionData, companionId = null, passengerId = null) => {
        try {
            if (companionId) {
                const res = await axios.patch(`${API_BASE_URL}/companions/${companionId}/`, companionData);
                setAllCompanions(prev => prev.map(c => c.companion_id === companionId ? res.data : c));
                return { success: true, data: res.data };
            } else {
                const res = await axios.post(`${API_BASE_URL}/companions/`, {
                    ...companionData,
                    companion_name: companionData.name, // 必須包含此欄位以匹配後端自定義 create 方法
                    passenger_id: passengerId
                });
                setAllCompanions(prev => [...prev, res.data]);
                return { success: true, data: res.data };
            }
        } catch (err) {
            console.error('[useMember] Save companion failed:', err);
            return { success: false };
        }
    };

    // 3. 地點動作
    const saveLocation = async (locationData, locationId = null) => {
        try {
            if (locationId) {
                const res = await axios.patch(`${API_BASE_URL}/frequent-locations/${locationId}/`, locationData);
                setFrequentLocations(prev => prev.map(loc => loc.location_id === locationId ? res.data : loc));
                return { success: true, data: res.data };
            } else {
                const res = await axios.post(`${API_BASE_URL}/frequent-locations/`, {
                    ...locationData,
                    passenger: locationData.passenger || allPassengers[0]?.passenger_id
                });
                setFrequentLocations(prev => [...prev, res.data]);
                return { success: true, data: res.data };
            }
        } catch (err) {
            console.error('[useMember] Save location failed:', err);
            return { success: false };
        }
    };

    const deleteLocation = async (id) => {
        try {
            await axios.delete(`${API_BASE_URL}/frequent-locations/${id}/`);
            setFrequentLocations(prev => prev.filter(loc => loc.location_id !== id));
            return true;
        } catch (err) {
            return false;
        }
    };

    // 4. 訂單動作
    const cancelOrder = async (id) => {
        try {
            setIsSubmitting(true);
            await axios.patch(`${API_BASE_URL}/buy/${id}/`, { order_status: 'cancelled' });
            // 更新本地狀態
            setHistoryOrders(prev => prev.map(o => (o.buy_record_id || o.id) === id ? { ...o, order_status: 'cancelled' } : o));
            return true;
        } catch (err) {
            return false;
        } finally {
            setIsSubmitting(false);
        }
    };

    const saveFrequentRoute = async (routeData, routeId = null) => {
        try {
            if (routeId) {
                const res = await axios.patch(`${API_BASE_URL}/frequent-routes/${routeId}/`, routeData);
                setFrequentRoutes(prev => prev.map(r => r.route_id === routeId ? res.data : r));
                return { success: true, data: res.data };
            } else {
                const res = await axios.post(`${API_BASE_URL}/frequent-routes/`, {
                    ...routeData,
                    passenger: routeData.passenger || allPassengers[0]?.passenger_id
                });
                setFrequentRoutes(prev => [...prev, res.data]);
                return { success: true, data: res.data };
            }
        } catch (err) {
            console.error('[useMember] Save frequent route failed:', err);
            return { success: false, error: err };
        }
    };

    const deleteFrequentRoute = async (id) => {
        try {
            await axios.delete(`${API_BASE_URL}/frequent-routes/${id}/`);
            setFrequentRoutes(prev => prev.filter(r => r.route_id !== id));
            return true;
        } catch (err) {
            console.error('[useMember] Delete frequent route failed:', err);
            return false;
        }
    };

    return {
        allPassengers,
        allCompanions,
        frequentLocations,
        frequentRoutes,
        historyOrders,
        loading,
        isSubmitting,
        savePassenger,
        saveCompanion,
        deleteCompanion,
        saveLocation,
        deleteLocation,
        saveFrequentRoute,
        deleteFrequentRoute,
        cancelOrder,
        refresh: fetchData
    };
}
