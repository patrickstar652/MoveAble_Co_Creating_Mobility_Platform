import React, { useState } from 'react';
import DriverStatusCard from '../component/Home/status/DriverStatusCard';
import EventStatusCard from '../component/Home/status/EventStatusCard';
import HugeActionButtons from '../component/Home/actions/HugeActionButtons';
import MiniActionButtons from '../component/Home/actions/MiniActionButtons';
import { useAuth } from '../context/AuthContext';


export default function PlatformHome() {
    // 狀態管理
    const [appState, setAppState] = useState('none');

    // 使用 AuthContext 取得登入狀態
    const { isLoggedIn } = useAuth();

    // 邏輯判斷：如果未登入，強制視為 'none' (無狀態)
    const currentVisualState = isLoggedIn ? appState : 'none';

    const hasRide = currentVisualState === 'ride' || currentVisualState === 'mixed';
    const hasEvent = currentVisualState === 'event' || currentVisualState === 'mixed';
    const isDefaultView = currentVisualState === 'none';

    return (
        <div className="min-h-screen bg-gray-50 font-sans text-gray-900 relative selection:bg-blue-100 pb-20">
            {/* 主要內容區域 */}
            <main className="px-5 pt-8 md:pb-10 w-full max-w-7xl mx-auto">

                {/* 動態權重堆疊區域 */}
                <section className="mb-8 transition-all duration-300 ease-in-out">
                    <div className="mb-4">
                        <h2 className="text-2xl font-bold text-gray-900">
                            {isDefaultView ? "今天想做什麼？" : "當前動態"}
                        </h2>
                    </div>

                    <div className="flex flex-col gap-0">
                        {/* 只有登入且有狀態時才顯示這些卡片 */}
                        {hasRide && <DriverStatusCard />}
                        {hasEvent && <EventStatusCard />}

                        {!isDefaultView && (
                            <div className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-3 mt-1">其他服務</div>
                        )}

                        {/* 視圖切換：預設/未登入顯示大按鈕，有狀態顯示小按鈕 */}
                        {isDefaultView ? <HugeActionButtons /> : <MiniActionButtons />}
                    </div>
                </section>
            </main>
        </div>
    );
}
