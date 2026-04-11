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
/**
 * 格式化 API 回傳的通知
 */
export const formatDbNotifications = (dbNotifs) => {
    if (!dbNotifs || !Array.isArray(dbNotifs)) return [];
    
    // 💡 移除原本的 .filter(n => n.type === 'group_buy_success')
    return dbNotifs.map(n => {
        // 1. 處理 metadata (有些是物件，有些是字串 JSON)
        let meta = n.metadata;
        if (typeof n.metadata === 'string') {
            try {
                meta = JSON.parse(n.metadata);
            } catch (e) {
                meta = {};
            }
        }

        // 2. 判斷顯示類型
        let displayType = 'info';
        if (n.type === 'order_shipped' || n.type === 'group_buy_success') {
            displayType = 'success'; // 顯示綠色勾勾
        } else if (n.type === 'order_failed') {
            displayType = 'failed'; // 顯示紅色叉叉
        }

        return {
            id: `db-${n.notification_id}`,
            type: displayType,
            title: n.title || "系統通知",
            // 💡 確保讀取後端的 message 欄位
            msg: n.message || n.msg || "您的訂單狀態已更新",
            productId: meta?.product_id || meta?.buy_record_id,
            time: n.created_at || new Date().toISOString()
        };
    });
};
