/**
 * 加值服務工具函數
 */

/**
 * 計算補貨通知（同步升級：智慧代償 + 1天短週期防呆版）
 * @param {Array} orders - 訂單紀錄
 * @returns {Array} 補貨提醒通知
 */
export const calculateReplenishmentNotifications = (orders) => {
    if (!orders || !Array.isArray(orders)) return [];
    
    const today = new Date();
    today.setHours(0, 0, 0, 0); // 歸零今天時間，精準比對日期

    return orders
        .filter(order => order.order_status === 'completed' || order.order_status === 'shipped')
        .map(order => {
            // 💡 智慧代償 1：優先使用 last_purchase_date，為空則自動拿 created_at 頂替
            const baseDateStr = order.last_purchase_date || order.created_at;
            if (!baseDateStr) return null;

            const lastDate = new Date(baseDateStr);
            lastDate.setHours(0, 0, 0, 0); // 歸零起始日時間
            
            // 💡 智慧代償 2：優先使用實際週期，為空則使用預估週期，都沒拿到就預設 30 天
            const actualCycle = parseInt(order.actual_cycle_days);
            const estimatedCycle = parseInt(order.estimated_cycle_days);
            const cycle = actualCycle > 0 ? actualCycle : (estimatedCycle > 0 ? estimatedCycle : 30);
            
            // 使用 Math.round 確保「今天 5/28 下單出貨，明天 5/29 重新整理」時，diffDays 絕對是精準的 1 天，防範 Math.floor 的捨去地雷！
            const diffDays = Math.round((today - lastDate) / (1000 * 60 * 60 * 24));
            
            // 💡 智慧代償 3：防呆機制。如果週期大於 5 天，提早 3 天預警；像你現在測試的 1 天短週期，時間到了（>= cycle）就立刻提醒！
            const alertThreshold = cycle > 5 ? (cycle - 3) : cycle;

            // 🔍 🔥 核心偵錯點：把這四行貼進去！
            console.log(`=== 🕵️ 補貨計算大排查 [商品: ${order.product_name || order.product}] ===`);
            console.log(`1. 抓到的起算日期 (baseDateStr):`, baseDateStr);
            console.log(`2. 系統現場精算相差天數 (diffDays):`, diffDays);
            console.log(`3. 最終判定提醒門檻 (alertThreshold):`, alertThreshold);
            console.log(`4. 是否通過判定 (${diffDays} >= ${alertThreshold}) ?:`, diffDays >= alertThreshold);
            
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

                const cycleTypeText = actualCycle > 0 ? "實際個人消耗" : "預估消耗";
                const formattedDate = lastDate.toISOString().split('T')[0];

                return {
                    id: `replenish-${order.buy_record_id}`,
                    type: 'remind',
                    product_id: order.product,
                    product_name: order.product_name || "生活物資",
                    msg: `上次購買日為 ${formattedDate}（已過 ${diffDays} 天）。依${cycleTypeText}週期 ${cycle} 天計算，${countdownMsg}`,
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