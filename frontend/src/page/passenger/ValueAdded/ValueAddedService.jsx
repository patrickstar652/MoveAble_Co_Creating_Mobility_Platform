import React, { useState, useEffect, useRef } from 'react';
import { ShoppingCart, Gift, History, Bell, Plus, Package, Clock, CheckCircle, X, Link as LinkIcon, Image as ImageIcon, Search, User, Trash2, Calendar, Info, AlertTriangle, ThumbsUp, Flame, Star, Home, Car, MapPin } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../../../context/AuthContext';

const ValueAddedService = () => {
    const navigate = useNavigate();
    const { user, isLoggedIn } = useAuth();
    const [activeTab, setActiveTab] = useState('groupbuy');
    const [notifications, setNotifications] = useState([]);
    const [isNotifyOpen, setIsNotifyOpen] = useState(false);
    const [isWishlistModalOpen, setIsWishlistModalOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [ongoingOrders, setOngoingOrders] = useState([]);
    const [wishlistData, setWishlistData] = useState([]);
    const notifyRef = useRef(null);
    const [frequentLocations, setFrequentLocations] = useState([]);
    const [showLocationMenu, setShowLocationMenu] = useState(false);

    const [wishForm, setWishForm] = useState({
        wish_title: '',
        wish_item_image_url: '',
        wish_item_url: ''
    });

    // 取得通知資料 (含補貨邏輯)
    const fetchNotifications = async () => {
        try {
            // 1. 同時抓取訂單與通知表
            const userId = user?.id || user?.user_id;
            const [ordersRes, notifRes] = await Promise.all([
                axios.get(`/buy/`, { params: { user_id: userId } }),
                axios.get(`/notifications/`, { params: { user_id: userId } })
            ]);

            let newNotifs = [];

            // 2. 處理「開團成功通知」(來自資料庫 Notifications 表)
            if (notifRes.data && Array.isArray(notifRes.data)) {
                notifRes.data.forEach(n => {
                    if (n.type === 'group_buy_success') {
                        newNotifs.push({
                            id: `db-${n.notification_id}`,
                            type: 'success',
                            title: n.title,
                            msg: n.message,
                            productId: n.metadata?.product_id,
                            time: n.created_at
                        });
                    }
                });
            }

            // 3. 處理「補貨通知」(由訂單 api/buy/ 即時計算)
            if (ordersRes.data && Array.isArray(ordersRes.data)) {
                const today = new Date();
                ordersRes.data.forEach(order => {
                    if (order.order_status === 'completed' || order.order_status === 'shipped') {
                        const lastDate = new Date(order.created_at);
                        const cycle = order.estimated_cycle_days || 30;
                        const diffDays = Math.floor((today - lastDate) / (1000 * 60 * 60 * 24));

                        if (diffDays >= cycle) {
                            newNotifs.push({
                                id: `replenish-${order.buy_record_id}`,
                                type: 'remind',
                                product_id: order.product,
                                product_name: order.product_name || "生活物資",
                                msg: `距離上次購買已過 ${diffDays} 天，該補貨囉！`,
                                price: order.price,
                                amount: order.amount,
                                time: new Date()
                            });
                        }
                    }
                });
            }

            setNotifications(newNotifs);

        } catch (error) {
            console.error("抓取鈴鐺通知失敗", error);
        }
    };

    const fetchProducts = async () => {
        try {
            const response = await axios.get('/products/');
            setOngoingOrders(response.data);
        } catch (error) {
            console.error("API 串接失敗", error);
        }
    };

    const fetchWishes = async () => {
        try {
            // 獲取所有人的許願資料以進行全球統計
            const response = await axios.get('/wishes/'); 
            const groupedWishes = response.data.reduce((acc, item) => {
                // 不分大小寫進行分組
                const titleKey = item.wish_title.trim().toLowerCase();
                const displayTitle = item.wish_title.trim();
                
                if (!acc[titleKey]) {
                    acc[titleKey] = { ...item, wish_title: displayTitle, wish_count: item.wish_count || 1 };
                } else {
                    acc[titleKey].wish_count += (item.wish_count || 1);
                    if (!acc[titleKey].wish_item_image_url && item.wish_item_image_url) {
                        acc[titleKey].wish_item_image_url = item.wish_item_image_url;
                    }
                }
                return acc;
            }, {});
            const sortedWishes = Object.values(groupedWishes).sort((a, b) => b.wish_count - a.wish_count);
            setWishlistData(sortedWishes);
        } catch (error) {
            console.error("抓取許願資料失敗", error);
        }
    };

    const fetchFrequentLocations = async () => {
        try {
            const userId = user?.id || user?.user_id;
            if (!userId) return;
            const res = await axios.get('/frequent-locations/', { params: { user_id: userId } });
            setFrequentLocations(res.data);
        } catch (error) {
            console.error("抓取常用地點失敗", error);
        }
    };

    useEffect(() => {
        fetchProducts();
        fetchWishes();
        fetchNotifications();
        fetchFrequentLocations();
    }, [user]);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [orderForm, setOrderForm] = useState({
        product_id: null,
        product_name: '',
        amount: 1,
        estimated_cycle_days: 30,
        delivery_address: '',
        notes: '',
        price: 0,
        unit: ''
    });

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (notifyRef.current && !notifyRef.current.contains(event.target)) setIsNotifyOpen(false);
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => setWishForm({ ...wishForm, wish_item_image_url: reader.result });
            reader.readAsDataURL(file);
        }
    };

    const handleQuickBuy = (item) => {
        setOrderForm({
            product_id: item.product_id || item.id,
            product_name: item.product_name,
            amount: item.amount || item.min_purchase_quantity || 1,
            estimated_cycle_days: item.estimated_cycle_days || 30,
            delivery_address: '',
            notes: '',
            price: item.price,
            unit: item.unit || '份'
        });
        setIsModalOpen(true);
        setIsNotifyOpen(false);
        setShowLocationMenu(false);
    };

    const handleOrderSubmit = async () => {
        if (!orderForm.delivery_address) { alert("請填寫配送地址"); return; }
        const payload = {
            product: orderForm.product_id,
            amount: orderForm.amount,
            total_price: Math.round(orderForm.price * orderForm.amount),
            estimated_cycle_days: orderForm.estimated_cycle_days,
            delivery_address: orderForm.delivery_address,
            notes: orderForm.notes,
            order_status: "confirmed",
            user_id: user?.id || user?.user_id
        };
        try {
            const response = await axios.post('/buy/', payload);
            if (response.status === 201) {
                alert("成功送出訂單");
                setIsModalOpen(false);
                fetchProducts();
            }
        } catch (error) { alert("下單失敗，請稍後再試。"); }
    };

    const handleWishSubmit = async (existingWish = null) => {
        const title = existingWish ? existingWish.wish_title : wishForm.wish_title;
        const img = existingWish ? existingWish.wish_item_image_url : wishForm.wish_item_image_url;
        const url = existingWish ? existingWish.wish_item_url : wishForm.wish_item_url;
        if (!title) { alert("請輸入商品名稱"); return; }
        try {
            const response = await axios.post('/wishes/', {
                wish_title: title,
                wish_item_image_url: img,
                wish_item_url: url,
                user_id: user?.id || user?.user_id
            });
            if (response.status === 201 || response.status === 200) {
                alert("許願成功！");
                if (!existingWish) setIsWishlistModalOpen(false);
                setWishForm({ wish_title: '', wish_item_image_url: '', wish_item_url: '' });
                fetchWishes();
            }
        } catch (error) { alert("送出失敗，請稍後再試。"); }
    };

    const filteredItems = ongoingOrders
        .filter(item => {
            const name = item.product_name ? item.product_name.toLowerCase() : '';
            const query = searchQuery.toLowerCase();
            const now = new Date();
            const endDate = item.end_time ? new Date(item.end_time) : null;
            return name.includes(query) && (!endDate || endDate > now);
        })
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    return (
        <div className="min-h-screen bg-slate-50 flex font-sans text-slate-900">
            {/* 左側選單 */}
            <aside className="w-64 bg-white hidden lg:flex flex-col sticky top-0 h-screen p-6 shadow-2xl shadow-slate-200/60 z-50">
                <div className="mb-10">
                    <h1 className="text-2xl font-black flex items-center gap-2 text-slate-800">
                        <Gift className="text-blue-500" /> 加值服務
                    </h1>
                    <p className="text-xs text-slate-400 font-bold mt-1 ml-8">VALUE ADDED SERVICE</p>
                </div>

                <nav className="space-y-6 flex-1 text-left">
                    {/* 主要功能切換 */}
                    <div className="space-y-2">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-4 mb-2">服務內容</p>
                        <button onClick={() => setActiveTab('groupbuy')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-bold transition ${activeTab === 'groupbuy' ? 'bg-blue-600 text-white shadow-lg shadow-blue-100' : 'text-slate-500 hover:bg-slate-50'}`}>
                            <Flame size={20} /> 熱門團購商品
                        </button>
                        <button onClick={() => setActiveTab('wishlist')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-bold transition ${activeTab === 'wishlist' ? 'bg-blue-600 text-white shadow-lg shadow-blue-100' : 'text-slate-500 hover:bg-slate-50'}`}>
                            <Star size={20} /> 許願池
                        </button>
                    </div>



                </nav>

                <div className="mt-auto pt-6 border-t border-slate-50">
                    <button onClick={() => navigate('/member')} className="flex items-center gap-3 w-full px-4 py-3 text-slate-600 font-bold hover:bg-slate-50 rounded-2xl transition">
                        <User size={20} /> 個人中心
                    </button>
                </div>
            </aside>

            {/* 主內容區 */}
            <main className="flex-1 overflow-y-auto px-4 lg:px-12 py-10 relative">
                <div className="max-w-6xl mx-auto">
                    <div className="flex justify-between items-center mb-10">
                        <div className="flex-1">
                            <div className="lg:hidden mb-6">
                                <h1 className="text-2xl font-black text-slate-800 flex items-center gap-2">
                                    <Gift className="text-blue-600" /> 加值服務
                                </h1>
                            </div>
                            <h2 className="text-3xl font-black text-slate-800 tracking-tight">歡迎來到 <span className="text-blue-600">加值生活館</span></h2>
                            <p className="text-slate-400 font-bold mt-1">探索專屬於您的生活便利與驚喜</p>
                        </div>

                        {/* 🔔 小鈴鐺功能 */}
                        <div className="flex items-center gap-3 relative" ref={notifyRef}>
                            <button
                                onClick={() => setIsNotifyOpen(!isNotifyOpen)}
                                className="relative p-3.5 bg-white rounded-2xl border border-slate-100 hover:bg-slate-50 transition shadow-sm group"
                            >
                                <Bell size={24} className="text-slate-600 group-hover:text-blue-600 transition" />
                                {notifications.length > 0 && (
                                    <span className="absolute top-2 right-2 w-3 h-3 bg-red-500 border-2 border-white rounded-full"></span>
                                )}
                            </button>

                            {/* 通知下拉選單 */}
                            {isNotifyOpen && (
                                <div className="absolute right-0 top-16 w-80 bg-white rounded-3xl shadow-2xl border z-[120] overflow-hidden animate-in fade-in slide-in-from-top-2">
                                    <div className="p-4 border-b bg-slate-50 flex justify-between items-center">
                                        <span className="font-black text-slate-800">最新通知</span>
                                        <span className="text-xs bg-blue-100 text-blue-600 px-2 py-0.5 rounded-full font-bold">{notifications.length}</span>
                                    </div>
                                    <div className="max-h-96 overflow-y-auto">
                                        {notifications.length > 0 ? notifications.map(notif => (
                                            <div key={notif.id} className="p-4 border-b hover:bg-slate-50 transition">
                                                <div className="flex gap-3">
                                                    <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${notif.type === 'success' ? 'bg-green-100 text-green-600' : 'bg-orange-100 text-orange-600'}`}>
                                                        {notif.type === 'success' ? <CheckCircle size={18} /> : <AlertTriangle size={18} />}
                                                    </div>
                                                    <div className="flex-1">
                                                        <div className="text-sm font-black text-slate-800">{notif.title || notif.product_name}</div>
                                                        <div className="text-xs text-slate-500 mt-1 leading-relaxed">{notif.msg}</div>

                                                        {notif.type === 'remind' && (
                                                            <div className="mt-3 flex items-center gap-2">
                                                                <button
                                                                    onClick={() => handleQuickBuy(notif)}
                                                                    className="flex-1 bg-blue-600 text-white text-[10px] py-2 rounded-lg font-black hover:bg-blue-700 transition"
                                                                >
                                                                    一鍵加購
                                                                </button>
                                                                <button
                                                                    onClick={() => { handleQuickBuy(notif); setIsNotifyOpen(false); }}
                                                                    className="px-3 py-2 border rounded-lg text-[10px] font-bold text-slate-400"
                                                                >
                                                                    修改
                                                                </button>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        )) : (
                                            <div className="p-10 text-center text-slate-400 text-sm font-bold">目前沒有新通知</div>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="space-y-6">
                        <div className="relative group">
                            <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-600 transition-colors" size={20} />
                            <input
                                type="text"
                                placeholder={activeTab === 'groupbuy' ? "尋找感興趣的團購商品..." : "看看大家都在許願什麼..."}
                                className="w-full pl-14 pr-6 py-4 border-none rounded-[2rem] bg-white text-slate-800 font-bold outline-none ring-4 ring-slate-100 focus:ring-blue-100 transition shadow-sm text-lg"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                        </div>

                        {activeTab === 'groupbuy' ? (
                            <>
                                <div className="flex justify-between items-center mt-6 mb-4">
                                    <h3 className="font-bold text-gray-700 text-lg flex items-center gap-2"><Flame className="text-orange-500" size={20} /> 正在進行中的團購</h3>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                                    {filteredItems.length > 0 ? filteredItems.map(item => {
                                        const now = new Date();
                                        const endDateStr = item.end_time ? item.end_time.split('T')[0] : null;
                                        const endDate = item.end_time ? new Date(item.end_time) : null;
                                        const isExpired = endDate && endDate < now;
                                        const isReached = item.current_quantity >= item.target_quantity;
                                        let displayStatus = isReached ? '已成團' : (isExpired ? '流團' : '進行中');

                                        return (
                                            <div key={item.product_id} className="relative bg-white rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/40 hover:shadow-2xl hover:shadow-blue-200/30 transition-all duration-500 overflow-hidden group">
                                                <div className="p-1">
                                                    <div className="relative aspect-video rounded-[2rem] overflow-hidden">
                                                        <img src={item.product_image_url || "https://via.placeholder.com/150"} className="w-full h-full object-cover group-hover:scale-110 transition duration-700" alt={item.product_name} />
                                                        <div className="absolute top-4 right-4 flex gap-2">
                                                            <span className={`px-4 py-1.5 rounded-full text-[11px] font-black shadow-lg backdrop-blur-md ${displayStatus === '已成團' ? 'bg-green-500/90 text-white' : (displayStatus === '進行中' ? 'bg-blue-600/90 text-white' : 'bg-red-500/90 text-white')}`}>
                                                                {displayStatus}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="p-7 pt-2 flex flex-col gap-4">
                                                    <div>
                                                        <h4 className="font-black text-2xl text-slate-800 leading-tight mb-2">{item.product_name}</h4>
                                                        <p className="text-xs text-slate-400 font-bold line-clamp-1">{item.product_description || "嚴選優質商品，帶給您生活的驚喜。"}</p>
                                                    </div>

                                                    <div className="flex items-end justify-between">
                                                        <div className="flex flex-col">
                                                            <span className="text-xs text-slate-400 font-black mb-1">團購價</span>
                                                            <div className="flex items-baseline gap-1">
                                                                <span className="text-3xl font-black text-blue-600">${Math.round(item.price)}</span>
                                                                <span className="text-sm font-bold text-slate-400">/ {item.unit || '件'}</span>
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center gap-1.5 text-[10px] text-slate-500 font-black bg-slate-50 px-3 py-1.5 rounded-full border border-slate-100">
                                                            <Package size={14} className="text-blue-500" /> 起定：{item.min_purchase_quantity}
                                                        </div>
                                                    </div>

                                                    <div className="bg-slate-50 p-4 rounded-2xl space-y-3">
                                                        <div className="flex justify-between items-center">
                                                            <div className="flex items-center gap-1.5 text-xs font-black text-slate-600">
                                                                <Clock size={14} className="text-slate-400" /> {endDateStr || '即將結束'}
                                                            </div>
                                                            <div className="text-xs font-black text-slate-800">
                                                                <span className={isReached ? "text-green-600" : "text-blue-600"}>{item.current_quantity} / {item.target_quantity} {item.unit}</span>
                                                            </div>
                                                        </div>
                                                        <div className="relative w-full h-2.5 bg-slate-200 rounded-full overflow-hidden shadow-inner">
                                                            <div className={`absolute top-0 left-0 h-full transition-all duration-1000 ease-out rounded-full ${displayStatus === '流團' ? 'bg-slate-400' : 'bg-gradient-to-r from-blue-500 to-indigo-600'}`} style={{ width: `${Math.min((item.current_quantity / item.target_quantity) * 100, 100)}%` }}></div>
                                                        </div>
                                                    </div>

                                                    <button
                                                        onClick={() => handleQuickBuy(item)}
                                                        className={`w-full py-4 rounded-2xl text-base font-black transition-all active:scale-[0.98] shadow-lg ${displayStatus === '流團' ? 'bg-slate-200 text-slate-400 cursor-not-allowed' : 'bg-slate-900 text-white hover:bg-blue-600 hover:shadow-blue-200 shadow-slate-200'}`}
                                                        disabled={displayStatus === '流團'}
                                                    >
                                                        {displayStatus === '流團' ? '已結束' : '我要加一'}
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    }) : <div className="col-span-full py-24 text-center text-slate-400 bg-white rounded-[3rem] border-2 border-dashed border-slate-100 font-bold">目前尚無進行中的團購...</div>}
                                </div>
                            </>
                        ) : (
                            <div className="mt-6 animate-in fade-in duration-300">
                                <div className="flex justify-between items-center mb-6">
                                    <h3 className="font-bold text-gray-700 text-lg flex items-center gap-2"><Star className="text-yellow-500" size={20} /> 大家都在敲碗什麼？</h3>
                                    <button onClick={() => setIsWishlistModalOpen(true)} className="flex items-center gap-1 text-sm font-bold text-white bg-blue-600 px-5 py-2.5 rounded-2xl hover:bg-blue-700 transition shadow-lg">
                                        <Plus size={18} /> 我要許願
                                    </button>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
                                    {wishlistData.length > 0 ? wishlistData.map((wish, index) => (
                                        <div key={wish.wish_item_id} className="bg-white p-8 rounded-[2.5rem] border border-slate-100 flex flex-col items-center text-center shadow-xl shadow-slate-200/30 hover:shadow-2xl hover:shadow-blue-200/20 transition-all duration-500 group relative overflow-hidden">
                                            <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-blue-400 to-indigo-500 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                                            <div className="w-36 h-36 bg-slate-50 rounded-[2rem] mb-6 overflow-hidden border border-slate-50 flex items-center justify-center group-hover:scale-105 transition-transform duration-500 shadow-inner">
                                                {wish.wish_item_image_url ? (
                                                    <img src={wish.wish_item_image_url} alt={wish.wish_title} className="w-full h-full object-cover" />
                                                ) : (
                                                    <ImageIcon size={48} className="text-slate-200" />
                                                )}
                                            </div>
                                            <div className="w-12 h-12 bg-slate-900 text-white rounded-2xl flex items-center justify-center font-black mb-4 text-sm shadow-xl shadow-slate-300 transform -rotate-3 group-hover:rotate-0 transition-transform">#{index + 1}</div>
                                            <div className="font-black text-2xl text-slate-800 mb-2 truncate w-full px-2 tracking-tight">{wish.wish_title}</div>
                                            <div className="text-blue-600 font-black bg-blue-50 px-5 py-2 rounded-full text-xs mb-8 flex items-center gap-2 border border-blue-100">
                                                <ThumbsUp size={14} /> 已有 {wish.wish_count} 人想要
                                            </div>
                                            <button onClick={() => handleWishSubmit(wish)} className="w-full flex items-center justify-center gap-2 bg-slate-900 text-white py-4.5 rounded-2xl font-black text-sm hover:bg-blue-600 transition-all active:scale-95 shadow-lg shadow-slate-200 hover:shadow-blue-200">
                                                我也想要
                                            </button>
                                        </div>
                                    )) : <div className="col-span-full py-24 text-center text-slate-400 bg-white rounded-[3rem] border-2 border-dashed border-slate-100 font-bold">還沒有人許願，快當第一個！</div>}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </main>

            {/* 許願 Modal */}
            {isWishlistModalOpen && (
                <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-md flex items-center justify-center p-4 z-[110] animate-in fade-in duration-300">
                    <div className="bg-white w-full max-w-md rounded-[2.5rem] p-8 relative shadow-2xl border border-slate-100 animate-in zoom-in-95 duration-300">
                        <button onClick={() => setIsWishlistModalOpen(false)} className="absolute right-6 top-6 text-slate-300 hover:text-slate-600 transition-colors"><X size={24} /></button>
                        
                        <div className="mb-8">
                            <h3 className="font-black text-2xl flex items-center gap-2 text-slate-800">
                                <Gift className="text-blue-600" /> 發起商品許願
                            </h3>
                            <p className="text-sm text-slate-400 font-bold mt-1">告訴我們您需要的商品，大家一起來敲碗！</p>
                        </div>

                        <div className="space-y-6">
                            <div>
                                <label className="text-xs font-black text-slate-500 mb-2 block uppercase tracking-wider">商品名稱 <span className="text-red-500">*</span></label>
                                <textarea 
                                    className="w-full bg-slate-50 border-2 border-slate-50 rounded-2xl p-4 focus:bg-white focus:border-blue-500 outline-none text-sm font-bold transition-all min-h-[100px]" 
                                    placeholder="例如：某品牌成人紙尿褲 L 號" 
                                    value={wishForm.wish_title} 
                                    onChange={(e) => setWishForm({ ...wishForm, wish_title: e.target.value })}
                                />
                            </div>
                            
                            <div>
                                <label className="text-xs font-black text-slate-500 mb-2 block uppercase tracking-wider">商品圖片 (非必填)</label>
                                <label className="relative border-2 border-dashed border-slate-200 rounded-2xl p-6 flex flex-col items-center justify-center hover:bg-slate-50 hover:border-blue-300 transition-all cursor-pointer overflow-hidden aspect-video group">
                                    {wishForm.wish_item_image_url ? (
                                        <img src={wishForm.wish_item_image_url} alt="Preview" className="w-full h-full object-contain" />
                                    ) : (
                                        <>
                                            <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                                                <ImageIcon size={24} className="text-slate-400" />
                                            </div>
                                            <span className="text-xs text-slate-400 font-black">點擊或拖曳上傳圖片</span>
                                        </>
                                    )}
                                    <input type="file" className="hidden" accept="image/*" onChange={handleFileChange} />
                                </label>
                            </div>

                            <div>
                                <label className="text-xs font-black text-slate-500 mb-2 block uppercase tracking-wider">參考連結 (非必填)</label>
                                <div className="flex items-center gap-3 bg-slate-50 border-2 border-slate-50 rounded-2xl px-4 py-3.5 focus-within:bg-white focus-within:border-blue-500 transition-all">
                                    <LinkIcon size={18} className="text-slate-400" />
                                    <input 
                                        type="text" 
                                        className="w-full bg-transparent outline-none text-sm font-bold placeholder:text-slate-300" 
                                        placeholder="貼上 momo 或蝦皮連結" 
                                        value={wishForm.wish_item_url} 
                                        onChange={(e) => setWishForm({ ...wishForm, wish_item_url: e.target.value })} 
                                    />
                                </div>
                            </div>

                            <button 
                                onClick={() => handleWishSubmit()} 
                                className="w-full bg-slate-900 text-white py-4.5 rounded-2xl font-black text-lg shadow-xl shadow-slate-200 hover:bg-blue-600 hover:shadow-blue-200 active:scale-[0.98] transition-all mt-4"
                            >
                                確認送出許願
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* 訂單 Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-md flex items-center justify-center p-4 z-[100] animate-in fade-in duration-300">
                    <div className="bg-white w-full max-w-md rounded-[2.5rem] p-8 relative shadow-2xl border border-slate-100 animate-in zoom-in-95 duration-300">
                        <button onClick={() => setIsModalOpen(false)} className="absolute right-6 top-6 text-slate-300 hover:text-slate-600 transition-colors"><X size={24} /></button>
                        
                        <div className="mb-8">
                            <h2 className="text-2xl font-black flex items-center gap-2 text-slate-800">
                                <ShoppingCart className="text-blue-600" /> 團購訂單確認
                            </h2>
                            <p className="text-sm text-slate-400 font-bold mt-1">請核對您的訂購資訊與配送細節</p>
                        </div>

                        <div className="space-y-6">
                            <div className="bg-slate-50 p-5 rounded-[1.5rem] border border-slate-100">
                                <label className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-1 block">訂購品項</label>
                                <div className="font-black text-xl text-slate-800">{orderForm.product_name}</div>
                            </div>

                            <div className="grid grid-cols-2 gap-6 items-end">
                                <div>
                                    <label className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-3 block">購買數量 <span className="text-red-500">*</span></label>
                                    <div className="flex items-center gap-4 bg-slate-50 p-1 rounded-2xl border border-slate-100">
                                        <button 
                                            onClick={() => setOrderForm(prev => ({ ...prev, amount: Math.max(1, prev.amount - 1) }))} 
                                            className="w-10 h-10 bg-white rounded-xl shadow-sm border border-slate-100 font-bold text-xl hover:bg-slate-50 transition active:scale-95"
                                        >-</button>
                                        <span className="text-xl font-black flex-1 text-center text-slate-800">{orderForm.amount}</span>
                                        <button 
                                            onClick={() => setOrderForm(prev => ({ ...prev, amount: parseInt(prev.amount) + 1 }))} 
                                            className="w-10 h-10 bg-slate-900 text-white rounded-xl shadow-sm font-bold text-xl hover:bg-slate-800 transition active:scale-95"
                                        >+</button>
                                    </div>
                                </div>
                                <div className="text-right pb-1">
                                    <label className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-2 block">預估總金額</label>
                                    <div className="text-4xl font-black text-blue-600 flex items-baseline gap-1 justify-end tabular-nums">
                                        <span className="text-2xl font-bold uppercase mr-0.5">$</span>
                                        <span>{Math.round(orderForm.price * orderForm.amount)}</span>
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-5 pt-4 border-t border-slate-100">
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="relative">
                                        <div className="flex justify-between items-center mb-2">
                                            <label className="text-[10px] text-slate-400 font-black uppercase tracking-widest block">配送地址 <span className="text-red-500">*</span></label>
                                            {frequentLocations.length > 0 && (
                                                <button 
                                                    onClick={() => setShowLocationMenu(!showLocationMenu)}
                                                    className="text-[10px] font-black text-blue-600 hover:text-blue-700 flex items-center gap-1 transition-colors"
                                                >
                                                    <MapPin size={10} /> 常用地點
                                                </button>
                                            )}
                                        </div>
                                        <input 
                                            type="text" 
                                            value={orderForm.delivery_address} 
                                            onChange={(e) => setOrderForm({ ...orderForm, delivery_address: e.target.value })} 
                                            className="w-full bg-transparent border-b-2 border-slate-100 py-2 outline-none font-bold text-sm focus:border-blue-500 transition-colors" 
                                        />
                                        {showLocationMenu && (
                                            <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-100 rounded-2xl shadow-xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                                                <div className="max-h-48 overflow-y-auto">
                                                    {frequentLocations.map(loc => (
                                                        <button
                                                            key={loc.location_id}
                                                            onClick={() => {
                                                                setOrderForm({ ...orderForm, delivery_address: loc.address });
                                                                setShowLocationMenu(false);
                                                            }}
                                                            className="w-full text-left px-4 py-3 text-sm font-bold text-slate-600 hover:bg-slate-50 transition-colors border-b border-slate-50 last:border-0"
                                                        >
                                                            <div className="text-slate-800">{loc.name}</div>
                                                            <div className="text-[10px] text-slate-400 truncate">{loc.address}</div>
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                    <div>
                                        <label className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-2 block">備註說明</label>
                                        <input 
                                            type="text" 
                                            value={orderForm.notes} 
                                            onChange={(e) => setOrderForm({ ...orderForm, notes: e.target.value })} 
                                            className="w-full bg-transparent border-b-2 border-slate-100 py-2 outline-none font-bold text-sm focus:border-blue-500 transition-colors" 
                                            placeholder="如：搬上樓" 
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-2 block">消耗週期 (預計使用天數) <span className="text-red-500">*</span></label>
                                    <div className="flex items-center gap-3">
                                        <input 
                                            type="number" 
                                            value={orderForm.estimated_cycle_days} 
                                            onChange={(e) => setOrderForm({ ...orderForm, estimated_cycle_days: e.target.value })} 
                                            className="w-24 bg-slate-50 border-2 border-slate-50 rounded-xl px-4 py-2 outline-none font-bold text-sm focus:bg-white focus:border-blue-500 transition-all" 
                                        />
                                        <span className="text-sm font-bold text-slate-400">天一次</span>
                                        <div className="ml-auto flex items-center gap-1.5 text-[10px] text-blue-500 font-black bg-blue-50 px-3 py-1.5 rounded-full border border-blue-100">
                                            <Info size={12} /> 將定時提醒您補貨
                                        </div>
                                    </div>
                                </div>
                            </div>
                            
                            <button 
                                onClick={handleOrderSubmit} 
                                className="w-full bg-indigo-600 text-white py-4.5 rounded-2xl font-black text-lg shadow-xl shadow-indigo-100 hover:bg-indigo-700 active:scale-[0.98] transition-all mt-4"
                            >
                                確認送出訂單
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ValueAddedService;
