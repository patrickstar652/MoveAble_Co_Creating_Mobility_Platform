import React, { useState } from 'react';
import DriverStatusCard from '../component/Home/status/DriverStatusCard';
import EventStatusCard from '../component/Home/status/EventStatusCard';
import HugeActionButtons from '../component/Home/actions/HugeActionButtons';
import MiniActionButtons from '../component/Home/actions/MiniActionButtons';
import DiscoverySection from '../component/Home/discovery/DiscoverySection';
import Header from '../component/Home/navigation/Header';
import BottomNav from '../component/Home/navigation/BottomNav';


export default function PlatformHome() {
    // 狀態管理
    const [appState, setAppState] = useState('none');
    const [activeNav, setActiveNav] = useState('home');
    const [isLoggedIn, setIsLoggedIn] = useState(false); // 預設未登入，展示新功能

    // 模擬 API 檢查狀態
    const checkUserStatus = async () => {
        // TODO: 這裡之後要換成真正的 API 呼叫
        // const response = await fetch('/api/user/status');
        // const data = await response.json();

        // 目前先預設為【未登入】(Guest)，方便展示首頁
        // 如果要測試登入後的效果，可以把這裡改成 true
        const mockIsLoggedIn = false;
        const mockAppState = 'none'; // 'none' | 'ride' | 'event' | 'mixed'

        setIsLoggedIn(mockIsLoggedIn);
        setAppState(mockAppState);
    };

    // 當 App 啟動時，檢查使用者狀態
    React.useEffect(() => {
        checkUserStatus();
    }, []);

    // 邏輯判斷：如果未登入，強制視為 'none' (無狀態)
    const currentVisualState = isLoggedIn ? appState : 'none';

    const hasRide = currentVisualState === 'ride' || currentVisualState === 'mixed';
    const hasEvent = currentVisualState === 'event' || currentVisualState === 'mixed';
    const isDefaultView = currentVisualState === 'none';

    return (
        <div className="min-h-screen bg-gray-50 font-sans text-gray-900 relative selection:bg-blue-100 pb-20">

            {/* 頂部導覽 */}
            <Header
                activeNav={activeNav}
                setActiveNav={setActiveNav}
                isLoggedIn={isLoggedIn}
            />

            {/* 主要內容區域 */}
            <main className="px-5 pt-4 md:pb-10 w-full max-w-7xl mx-auto">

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

                {/* 探索區域 */}
                <DiscoverySection />
            </main>

            {/* 底部導覽 (Mobile) */}
            <BottomNav activeNav={activeNav} setActiveNav={setActiveNav} />

            {/* iPhone Home Indicator Spacer */}
            <div className="md:hidden fixed bottom-0 left-0 right-0 h-[20px] bg-transparent pointer-events-none z-[60]"></div>
        </div>
    );
}
