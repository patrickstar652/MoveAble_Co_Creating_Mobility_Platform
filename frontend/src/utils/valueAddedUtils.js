/**
 * 加值服務工具函數
 */

/**
 * 計算補貨通知
 * @param {Array} orders - 訂單紀錄
 * @returns {Array} 補貨提醒通知
 */
export const calculateReplenishmentNotifications = (orders) => {
    if (!orders || !Array.isArray(orders)) return [];
    
    const today = new Date();
    return orders
        .filter(order => order.order_status === 'completed' || order.order_status === 'shipped')
        .map(order => {
            const lastDate = new Date(order.created_at);
            const cycle = order.estimated_cycle_days || 30;
            const diffDays = Math.floor((today - lastDate) / (1000 * 60 * 60 * 24));
            
            if (diffDays >= cycle) {
                return {
                    id: `replenish-${order.buy_record_id}`,
                    type: 'remind',
                    product_id: order.product,
                    product_name: order.product_name || "生活物資",
                    msg: `距離上次購買已過 ${diffDays} 天，該補貨囉！`,
                    price: order.price,
                    amount: order.amount,
                    time: new Date()
                };
            }
            return null;
        })
        .filter(Boolean);
};

/**
 * 處理許願資料的分組統計
 * @param {Array} wishes - 原始許願資料庫紀錄
 * @returns {Array} 排序後的分組許願資料
 */
export const groupAndSortWishes = (wishes) => {
    if (!wishes || !Array.isArray(wishes)) return [];
    
    const groupedWishes = wishes.reduce((acc, item) => {
        const titleKey = item.wish_title?.trim().toLowerCase() || 'unknown';
        const displayTitle = item.wish_title?.trim() || '未知名商品';
        
        if (!acc[titleKey]) {
            acc[titleKey] = { 
                ...item, 
                wish_title: displayTitle, 
                wish_count: item.wish_count || 1 
            };
        } else {
            acc[titleKey].wish_count += (item.wish_count || 1);
            if (!acc[titleKey].wish_item_image_url && item.wish_item_image_url) {
                acc[titleKey].wish_item_image_url = item.wish_item_image_url;
            }
        }
        return acc;
    }, {});
    
    return Object.values(groupedWishes).sort((a, b) => b.wish_count - a.wish_count);
};

/**
 * 格式化 API 回傳的通知
 */
export const formatDbNotifications = (dbNotifs) => {
    if (!dbNotifs || !Array.isArray(dbNotifs)) return [];
    
    return dbNotifs
        .filter(n => n.type === 'group_buy_success')
        .map(n => ({
            id: `db-${n.notification_id}`,
            type: 'success',
            title: n.title,
            msg: n.message,
            productId: n.metadata?.product_id,
            time: n.created_at
        }));
};
