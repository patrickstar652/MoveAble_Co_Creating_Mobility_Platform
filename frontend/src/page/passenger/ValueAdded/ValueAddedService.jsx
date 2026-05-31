import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Flame, Star, Plus } from 'lucide-react';

import { useValueAdded } from '../../../hooks/useValueAdded';
import { useAuth } from '../../../context/AuthContext';

// Components
import ValueAddedSidebar from '../../../component/ValueAddedService/ValueAddedSidebar';
import ValueAddedHeader from '../../../component/ValueAddedService/ValueAddedHeader';
import GroupBuyCard from '../../../component/ValueAddedService/GroupBuyCard';
import WishCard from '../../../component/ValueAddedService/WishCard';
import OrderModal from '../../../component/ValueAddedService/OrderModal';
import WishModal from '../../../component/ValueAddedService/WishModal';


const ValueAddedService = () => {
    const { user, loading: authLoading } = useAuth();

    const [activeTab, setActiveTab] = useState('groupbuy');
    const [searchQuery, setSearchQuery] = useState('');
    const [searchParams, setSearchParams] = useSearchParams(); // 💡 新增：初始化網址參數監聽器

    // 使用自定義 Hook 管理所有資料與後端交互
    const {
        ongoingOrders,
        wishlistData,
        notifications,
        frequentLocations,
        loading,
        isSubmitting,
        submitOrder,
        submitWish,
        refreshProducts
    } = useValueAdded(user, authLoading);

    // Modal 狀態管理
    const [orderModal, setOrderModal] = useState({ isOpen: false, product: null });
    const [isWishModalOpen, setIsWishModalOpen] = useState(false);

    // ========== 動作處理 ==========

    // 處理「我要加一」或「一鍵加購」
    const handleQuickBuy = (product) => {
        setOrderModal({ isOpen: true, product });
    };

    // 💡 【純新增核心功能】自動感應小鈴鐺的「一鍵加購」引導參數
    useEffect(() => {
        const targetProductId = searchParams.get('product_id');
        
        // 確保團購列表已經加載完成，且網址上有攜帶 product_id 參數
        if (targetProductId && ongoingOrders && ongoingOrders.length > 0) {
            // 從目前的團購清單裡，找出符合這個 ID 的商品物件
            const targetProduct = ongoingOrders.find(item => String(item.product_id) === String(targetProductId));
            
            if (targetProduct) {
                console.log("🎯 [補貨加購自動觸發] 成功捕獲目標商品：", targetProduct.product_name);
                
                // 1. 強制把分頁切換回「熱門團購」分頁，確保使用者看得到
                setActiveTab('groupbuy');
                
                // 2. 呼叫你原本就寫好的 handleQuickBuy，當場把加購 Modal 彈出來！
                handleQuickBuy(targetProduct);
                
                // 3. 【體驗優化】彈窗打開後，悄悄把網址後面的 ?product_id=xx 清除，防止使用者重新整理網頁時又一直重複彈窗
                setSearchParams({}, { replace: true });
            } else {
                console.warn(`⚠️ 在目前的進行中團購列表裡，找不到商品 ID: ${targetProductId}，可能該團購已過期或下架。`);
            }
        }
    }, [searchParams, ongoingOrders, setSearchParams]);

    // 監聽分頁切換
    useEffect(() => {
        if (activeTab === 'groupbuy' && typeof refreshProducts === 'function') {
            refreshProducts();
        }
    }, [activeTab, refreshProducts]);

    // 處理訂單提交
    const handleOrderSubmit = async (orderPayload) => {
        const result = await submitOrder(orderPayload);
        if (result.success) {
            alert("成功送出訂單");
            setOrderModal({ isOpen: false, product: null });
        } else {
            alert(`下單失敗: ${result.error}`);
        }
    };

    // 處理許願提交
    const handleWishSubmit = async (wishData) => {
        const result = await submitWish(wishData);
        if (result.success) {
            alert("許願成功！");
            setIsWishModalOpen(false);
        } else {
            alert("送出失敗，請稍後再試。");
        }
    };

    // ========== 篩選邏輯 ==========
    const filteredGroupBuy = ongoingOrders.filter(item => {
        const name = item.product_name ? item.product_name.toLowerCase() : '';
        const query = searchQuery.toLowerCase();
        const now = new Date();
        now.setHours(0, 0, 0, 0);
        const endDate = item.end_time ? new Date(item.end_time) : null;
        return name.includes(query) && (!endDate || endDate > now);
    }).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    const filteredWishes = wishlistData.filter(wish =>
        wish.wish_title?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <div className="min-h-screen bg-slate-50 flex font-sans text-slate-900">
            <ValueAddedSidebar activeTab={activeTab} onTabChange={setActiveTab} />

            <main className="flex-1 overflow-y-auto px-4 lg:px-12 py-10 relative">
                <div className="max-w-6xl mx-auto">

                    {/* 💡 修正 4：Header 配置與鈴鐺放置 */}
                    <div className="flex items-center gap-6">
                        <div className="flex-1">
                            <ValueAddedHeader
                                searchQuery={searchQuery}
                                onSearchChange={setSearchQuery}
                                placeholder={activeTab === 'groupbuy' ? "尋找感興趣的團購商品..." : "看看大家都在許願什麼..."}
                                // 💡 透過這裡傳進去，Header 內部會幫你渲染 NotificationCenter
                                notifications={notifications}
                                onQuickBuy={handleQuickBuy}
                            />
                        </div>
                    </div>

                    {/* Mobile Tabs for RWD since Sidebar is hidden on < lg */}
                    <div className="mt-6 lg:hidden flex bg-white p-1.5 rounded-2xl shadow-sm gap-2">
                        <button
                            onClick={() => setActiveTab("groupbuy")}
                            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm sm:text-base font-bold transition ${activeTab === "groupbuy" ? "bg-blue-600 text-white shadow-md shadow-blue-100" : "text-slate-500 bg-slate-50 hover:bg-slate-100"}`}
                        >
                            <Flame size={18} /> 熱門團購
                        </button>
                        <button
                            onClick={() => setActiveTab("wishlist")}
                            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm sm:text-base font-bold transition ${activeTab === "wishlist" ? "bg-blue-600 text-white shadow-md shadow-blue-100" : "text-slate-500 bg-slate-50 hover:bg-slate-100"}`}
                        >
                            <Star size={18} /> 許願池
                        </button>
                    </div>

                    <div className="mt-8 lg:mt-12">
                        {activeTab === 'groupbuy' ? (
                            <section className="animate-in fade-in duration-500">
                                <div className="flex justify-between items-center mb-8">
                                    <h3 className="font-black text-slate-700 text-xl flex items-center gap-2">
                                        <Flame className="text-orange-500" size={24} /> 正在進行中的團購
                                    </h3>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
                                    {filteredGroupBuy.length > 0 ? filteredGroupBuy.map(item => (
                                        <GroupBuyCard key={item.product_id} item={item} onBuy={handleQuickBuy} />
                                    )) : (
                                        <div className="col-span-full py-24 text-center text-slate-400 bg-white rounded-[3rem] border-2 border-dashed border-slate-100 font-bold">
                                            目前尚無符合搜尋條件的團購商品...
                                        </div>
                                    )}
                                </div>
                            </section>
                        ) : (
                            <section className="animate-in fade-in duration-500">
                                <div className="flex justify-between items-center mb-8">
                                    <h3 className="font-black text-slate-700 text-xl flex items-center gap-2">
                                        <Star className="text-yellow-500" size={24} /> 大家都在敲碗什麼？
                                    </h3>
                                    <button
                                        onClick={() => setIsWishModalOpen(true)}
                                        className="flex items-center gap-2 text-sm font-bold text-white bg-blue-600 px-6 py-3 rounded-2xl hover:bg-blue-700 transition shadow-lg shadow-blue-100"
                                    >
                                        <Plus size={20} /> 我要許願
                                    </button>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
                                    {filteredWishes.length > 0 ? filteredWishes.map((wish, index) => (
                                        <WishCard
                                            key={wish.wish_item_id}
                                            index={index}
                                            wish={wish}
                                            onSupport={handleWishSubmit}
                                        />
                                    )) : (
                                        <div className="col-span-full py-24 text-center text-slate-400 bg-white rounded-[3rem] border-2 border-dashed border-slate-100 font-bold">
                                            尚無許願紀錄，快來發起第一個許願！
                                        </div>
                                    )}
                                </div>
                            </section>
                        )}
                    </div>
                </div>
            </main>

            {/* Modals */}
            <OrderModal
                isOpen={orderModal.isOpen}
                product={orderModal.product}
                frequentLocations={frequentLocations}
                isSubmitting={isSubmitting}
                onClose={() => setOrderModal({ isOpen: false, product: null })}
                onSubmit={handleOrderSubmit}
            />

            <WishModal
                isOpen={isWishModalOpen}
                isSubmitting={isSubmitting}
                onClose={() => setIsWishModalOpen(false)}
                onSubmit={handleWishSubmit}
            />
        </div>
    );
};

export default ValueAddedService;
