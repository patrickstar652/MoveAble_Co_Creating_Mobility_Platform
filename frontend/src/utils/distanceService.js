// Google Maps Distance Matrix Service
// 計算兩點之間的行車距離與時間

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

// 預設等待時間（秒）- 上車等待時間
const DEFAULT_WAIT_TIME = 15 * 60; // 15 分鐘

/**
 * 計算兩點之間的行車時間
 * @param {Object} origin - 起點座標 { lat, lng }
 * @param {Object} destination - 終點座標 { lat, lng }
 * @param {boolean} includeWaitTime - 是否包含等待時間
 * @returns {Promise<Object>} - { distance, duration, durationValue, totalDuration }
 */
export async function calculateTravelTime(origin, destination, includeWaitTime = true) {
    return new Promise((resolve, reject) => {
        // 確保 Google Maps API 已載入
        if (!window.google || !window.google.maps) {
            reject(new Error('Google Maps API 尚未載入'));
            return;
        }

        const service = new window.google.maps.DistanceMatrixService();

        service.getDistanceMatrix(
            {
                origins: [new window.google.maps.LatLng(origin.lat, origin.lng)],
                destinations: [new window.google.maps.LatLng(destination.lat, destination.lng)],
                travelMode: window.google.maps.TravelMode.DRIVING,
                unitSystem: window.google.maps.UnitSystem.METRIC,
                language: 'zh-TW',
            },
            (response, status) => {
                if (status !== 'OK') {
                    reject(new Error(`Distance Matrix API 錯誤: ${status}`));
                    return;
                }

                const result = response.rows[0].elements[0];

                if (result.status !== 'OK') {
                    reject(new Error(`無法計算路線: ${result.status}`));
                    return;
                }

                const durationValue = result.duration.value; // 秒
                const totalDuration = includeWaitTime ? durationValue + DEFAULT_WAIT_TIME : durationValue;

                resolve({
                    distance: result.distance.text,           // 例如 "5.2 公里"
                    distanceValue: result.distance.value,     // 公尺
                    duration: result.duration.text,           // 例如 "15 分鐘"
                    durationValue: durationValue,             // 秒 (純行車時間)
                    totalDuration: totalDuration,             // 秒 (包含等待時間)
                    waitTime: DEFAULT_WAIT_TIME,              // 等待時間（秒）
                    formattedTotal: formatDuration(totalDuration), // 格式化的總時間
                });
            }
        );
    });
}

/**
 * 格式化時間（秒轉為可讀格式）
 * @param {number} seconds - 秒數
 * @returns {string} - 格式化的時間字串
 */
export function formatDuration(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);

    if (hours > 0) {
        return `${hours} 小時 ${minutes} 分鐘`;
    }
    return `${minutes} 分鐘`;
}

/**
 * 根據時間長度計算日曆區塊高度
 * @param {number} durationSeconds - 時間長度（秒）
 * @param {number} hourHeight - 每小時的像素高度（預設 48px）
 * @returns {number} - 區塊高度（像素）
 */
export function calculateBlockHeight(durationSeconds, hourHeight = 48) {
    const minHeight = 24; // 最小高度（30分鐘）
    const calculated = (durationSeconds / 3600) * hourHeight;
    return Math.max(minHeight, calculated);
}
