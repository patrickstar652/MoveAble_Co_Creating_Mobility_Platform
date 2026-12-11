import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

const API_BASE_URL = 'http://127.0.0.1:8000/api';

/**
 * useRideStatus Hook
 * 負責在媒合頁面 (PendingRide) 進行訂單狀態輪詢與計時
 */
export function useRideStatus(rideId, form) {
    const navigate = useNavigate();
    const [secondsElapsed, setSecondsElapsed] = useState(0);
    const [isAbandoned, setIsAbandoned] = useState(false);

    useEffect(() => {
        if (!rideId || !form) return;

        // 1. UI 用的計時器 (每秒遞增)
        const timeInterval = setInterval(() => {
            setSecondsElapsed(prev => prev + 1);
        }, 1000);

        // 2. API 狀態輪詢 (每 3 秒檢查一次)
        const pollInterval = setInterval(async () => {
            try {
                const response = await axios.get(`${API_BASE_URL}/rides/${rideId}/`);
                const data = response.data;

                if (!data) return;

                // 根據狀態進行跳轉或更新
                if (data.status === 'scheduled') {
                    // 媒合成功 -> 去成功頁面
                    stopAll();
                    navigate('/booking/success', { replace: true, state: { ride: data, form } });
                } else if (data.status === 'en_route') {
                    // 司機已出發 -> 跳到成功頁面並帶上出發資訊
                    stopAll();
                    navigate('/booking/success', { replace: true, state: { ride: data, form } });
                } else if (data.status === 'cancelled') {
                    // 被取消 -> 回表單
                    stopAll();
                    alert("十分抱歉，您的行程已被取消，請重新預約。");
                    navigate('/booking/form', { replace: true });
                } else if (data.status === 'abandoned') {
                    // 媒合失敗 (無車可派)
                    stopAll();
                    setIsAbandoned(true);
                }
            } catch (err) {
                console.error("[useRideStatus] 狀態查詢錯誤:", err);
            }
        }, 3000);

        const stopAll = () => {
            clearInterval(pollInterval);
            clearInterval(timeInterval);
        };

        return stopAll;
    }, [rideId, form, navigate]);

    return {
        secondsElapsed,
        isAbandoned,
    };
}
