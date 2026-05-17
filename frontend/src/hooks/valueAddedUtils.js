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
    today.setHours(0, 0, 0, 0);
    // 💡 步驟 1：按商品 ID 分組，找出每個商品的「最近一次下單紀錄」
    const latestOrdersMap = {};

    orders.forEach(order => {
        // 過濾：僅限已完成或已出貨，且必須有日期欄位 (防止 20045 天錯誤)
        if ((order.order_status === 'completed' || order.order_status === 'shipped') && order.created_at) {
            const productId = order.product;
            const orderDate = new Date(order.created_at);

            // 檢查日期有效性
            if (isNaN(orderDate.getTime())) return;

            // 如果該商品還沒存過，或者這筆訂單比已存的更晚，則更新為最新紀錄
            if (!latestOrdersMap[productId] || orderDate > new Date(latestOrdersMap[productId].created_at)) {
                latestOrdersMap[productId] = order;
            }
        }
    });

    // 💡 步驟 2：針對每個商品的「最新紀錄」進行天數計算
    return Object.values(latestOrdersMap)
        .map(order => {
            const lastDate = new Date(order.created_at);
            lastDate.setHours(0, 0, 0, 0); // 歸零下單日時間

            // 抓取該筆訂單設定的週期 (優先使用訂單紀錄裡的，若無則預設 30)
            const cycle = parseInt(order.estimated_cycle_days) || 30;
            
            // 計算相差天數 (使用 Math.round 避免時區毫秒差導致少算一天)
            const diffDays = Math.round((today - lastDate) / (1000 * 60 * 60 * 24));

            // 💡 判斷：今天 - 購買日期 >= 該筆訂單自定義的消耗週期
            // 增加 < 1000 判定是為了排除測試用的超古代數據
            if (diffDays >= cycle && diffDays < 1000) {
                return {
                    id: `replenish-${order.buy_record_id}`,
                    type: 'remind',
                    product_id: order.product,
                    product_name: order.product_name || "生活物資",
                    msg: `距離上次購買「${order.product_name || '此商品'}」已過 ${diffDays} 天，該補貨囉！`,
                    price: order.price,
                    amount: order.amount, // 預設帶入上次購買數量
                    time: new Date()
                };
            }
            return null;
        })
        .filter(Boolean); // 移除不符合條件的 null 項目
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


// src/utils/valueAddedUtils.js

export const formatDbNotifications = (dbNotifs) => {
    if (!dbNotifs || !Array.isArray(dbNotifs)) return [];

    console.log("🛠️ [Utils] 收到原始資料:", dbNotifs);

    return dbNotifs.map((n, index) => {
        // 1. 決定類型 (不論後端給什麼 type，我們都先給它一個預設樣式)
        let displayType = 'info';
        if (n.type === 'order_shipped' || n.type === 'group_buy_success' || n.title?.includes('出貨')) {
            displayType = 'success';
        }

        // 2. 解析 Metadata (處理字串 JSON)
        let meta = {};
        try {
            meta = typeof n.metadata === 'string' ? JSON.parse(n.metadata) : (n.metadata || {});
        } catch (e) {
            meta = {};
        }
        let finalTime = new Date().toISOString();
        if (n.created_at) {
            const checkDate = new Date(n.created_at);
            // 檢查是否為有效日期，且年份必須大於 1970
            if (!isNaN(checkDate.getTime()) && checkDate.getFullYear() > 1970) {
                finalTime = n.created_at;
            }
        }
        // 3. 內容映射 (這是最關鍵的一步，確保 message 不會變不見)
        const finalItem = {
            id: `db-${n.notification_id || index}-${Math.random()}`,
            type: n.type || displayType,
            title: n.title || "系統通知",
            // 💡 同時檢查 message 和 msg
            msg: n.message || n.msg || "您的訂單狀態已更新", 
            productId: meta?.product_id || meta?.buy_record_id,
            time: finalTime
        };

        console.log(`✅ 第 ${index} 筆轉換成功:`, finalItem.title);
        return finalItem;
    });
};