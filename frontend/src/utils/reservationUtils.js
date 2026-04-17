/**
 * 行程狀態配置與工具函數
 */

export const getStatusConfig = (status) => {
  switch (status?.toLowerCase()) {
    case "pending":
    case "預約中":
      return {
        label: "尋找司機中",
        color: "bg-amber-100 text-amber-700 border border-amber-200",
        dot: "bg-amber-500",
      };
    case "scheduled":
    case "confirmed":
    case "預約成功":
    case "預約完成":
      return {
        label: "預約成功",
        color: "bg-teal-100 text-teal-700 border border-teal-200",
        dot: "bg-teal-500",
      };
    case "en_route":
    case "heading":
    case "司機前往中":
      return {
        label: "司機前往中",
        color: "bg-indigo-100 text-indigo-700 border border-indigo-200",
        dot: "bg-indigo-500",
      };
    case "arrived":
    case "已抵達上車點":
      return {
        label: "抵達上車地點",
        color: "bg-orange-100 text-orange-700 border border-orange-200",
        dot: "bg-orange-500",
      };
    case "in_progress":
    case "onboard":
    case "行程進行中":
      return {
        label: "行程進行中",
        color: "bg-purple-100 text-purple-700 border border-purple-200",
        dot: "bg-purple-500",
      };
    case "completed":
    case "finished":
    case "已抵達目的地":
    case "已完成":
      return {
        label: "已完成",
        color: "bg-emerald-100 text-emerald-700 border border-emerald-200",
        dot: "bg-emerald-500",
      };
    case "cancelled":
    case "已取消":
      return {
        label: "已取消",
        color: "bg-red-100 text-red-700 border border-red-200",
        dot: "bg-red-500",
      };
    case "abandoned":
    case "無車可派":
      return {
        label: "無車可派",
        color: "bg-slate-100 text-slate-600 border border-slate-200",
        dot: "bg-slate-400",
      };
    default:
      return {
        label: status || "未知",
        color: "bg-slate-100 text-slate-600 border border-slate-200",
        dot: "bg-slate-400",
      };
  }
};

export const getServiceLabel = (type) => {
  const t = String(type || "").toLowerCase();
  if (t === "medical" || t === "longterm" || t === "長照") {
    return { 
      label: "長照", 
      color: "bg-green-50 text-green-600 border border-green-100",
      showShield: true
    };
  }
  // 預設皆為自費，改為灰色
  return { 
    label: "自費", 
    color: "bg-slate-50 text-slate-500 border border-slate-100",
    showShield: false
  };
};

export const formatRideDate = (dateField) => {
  const match = dateField?.match(/(\d{4})-(\d{2})-(\d{2})[T\s](\d{2}):(\d{2})/);
  if (!match) return { dateStr: "", timeStr: "" };
  const [, y, mo, d, hh, mm] = match;
  return {
    dateStr: `${y}/${parseInt(mo)}/${parseInt(d)}`,
    timeStr: `${hh}:${mm}`
  };
};

export const parseLocationStr = (locationStr) => {
  if (!locationStr) return { name: "", address: "" };
  const match = locationStr.match(/^(.*?)\s*\((.*?)\)$/);
  if (match) {
    return { name: match[1], address: match[2] };
  }
  return { name: locationStr, address: "" };
};
