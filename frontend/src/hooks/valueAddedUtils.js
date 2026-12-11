/**
 * 加值服務工具函數
 */

/**
 * 計算補貨通知（動態代償版，完美支援空值欄位）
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
        // 過濾：僅限已完成或已出貨
        if (order.order_status === 'completed' || order.order_status === 'shipped') {
            const productId = order.product;
            
            // 💡 智慧代償：優先使用 last_purchase_date，如果是空的，自動拿 created_at 頂替基準日
            const baseDateStr = order.last_purchase_date || order.created_at;
            if (!baseDateStr) return;

            const orderDate = new Date(baseDateStr);

            // 檢查日期有效性
            if (isNaN(orderDate.getTime())) return;

            // 💡 這裡改用我們代償後的 baseDate 進行比對，確保抓到的是最新的那筆基準紀錄
            if (!latestOrdersMap[productId]) {
                latestOrdersMap[productId] = { order, baseDate: orderDate };
            } else {
                const existingBaseDateStr = latestOrdersMap[productId].order.last_purchase_date || latestOrdersMap[productId].order.created_at;
                if (orderDate > new Date(existingBaseDateStr)) {
                    latestOrdersMap[productId] = { order, baseDate: orderDate };
                }
            }
        }
    });

    // 💡 步驟 2：針對每個商品的「最新紀錄」進行精準消耗天數計算
    return Object.values(latestOrdersMap)
        .map(({ order, baseDate }) => {
            const lastDate = new Date(baseDate);
            lastDate.setHours(0, 0, 0, 0); // 歸零下單日時間

            // 💡 智慧代償：優先採用實際消耗週期，若是空的改用預估消耗週期，再沒有就預設 30 天
            const actualCycle = parseInt(order.actual_cycle_days);
            const estimatedCycle = parseInt(order.estimated_cycle_days);
            const cycle = actualCycle > 0 ? actualCycle : (estimatedCycle > 0 ? estimatedCycle : 30);

            // 計算相差天數 (使用 Math.round 避免時區毫秒差導致少算一天)
            const diffDays = Math.round((today - lastDate) / (1000 * 60 * 60 * 24));

            // 💡 貼心優化：在週期結束前 3 天就提早提醒加購，避免斷貨；若已過期也繼續提醒
            const alertThreshold = cycle > 5 ? (cycle - 3) : cycle;

            if (diffDays >= alertThreshold && diffDays < 1000) {
                const remainingDays = cycle - diffDays;
                let countdownMsg = "";
                
                if (remainingDays > 0) {
                    countdownMsg = `預計還剩 ${remainingDays} 天用完，建議提早加購備貨囉！`;
                } else if (remainingDays === 0) {
                    countdownMsg = `商品預計今天剛好用完，快點擊加購吧！`;
                } else {
                    countdownMsg = `商品已用完超過 ${Math.abs(remainingDays)} 天，記得補貨喔！`;
                }

                // 決定通知訊息內的週期類型顯示文字
                const cycleTypeText = actualCycle > 0 ? "實際個人消耗" : "預估消耗";
                const formattedDate = lastDate.toISOString().split('T')[0];

                return {
                    id: `replenish-${order.buy_record_id}`,
                    type: 'remind',
                    product_id: order.product,
                    product_name: order.product_name || "生活物資",
                    msg: `上次購買日為 ${formattedDate}（已過 ${diffDays} 天）。依${cycleTypeText}週期 ${cycle} 天計算，${countdownMsg}`,
                    price: order.price,
                    amount: order.amount || 1, // 預設帶入上次購買數量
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