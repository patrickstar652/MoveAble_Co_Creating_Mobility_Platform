/**
 * 格式化訂單成立時間
 * 後端回傳的時間可能是：
 *   - "2026-03-13T23:15:00+08:00"  (帶時區)
 *   - "2026-03-13T23:15:00"        (無時區，即台北本地時間)
 *   - "2026-03-13 23:15:00"        (空格分隔)
 *
 * 直接從字串擷取年月日時分，避免 new Date() 做時區轉換導致錯誤。
 *
 * @param {string|null} raw - 時間字串
 * @returns {string} 格式化後的時間，例如 "2026-03-13 23:15"
 */
export function formatCreatedAt(raw) {
  if (!raw) return "無資料";

  try {
    const s = String(raw).trim();

    // 嘗試用正則抓 YYYY-MM-DD 與 HH:MM
    const match = s.match(/^(\d{4}-\d{2}-\d{2})[T\s](\d{2}:\d{2})/);
    if (match) {
      return `${match[1]} ${match[2]}`;
    }

    // fallback：如果格式不符，嘗試 new Date（仍可能有時區偏差）
    const date = new Date(s);
    if (isNaN(date.getTime())) return "無資料";

    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    const hh = String(date.getHours()).padStart(2, "0");
    const mm = String(date.getMinutes()).padStart(2, "0");

    return `${y}-${m}-${d} ${hh}:${mm}`;
  } catch {
    return "無資料";
  }
}
