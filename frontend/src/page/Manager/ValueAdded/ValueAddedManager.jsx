import React, { useState, useMemo, useEffect } from 'react';
import {
    PlusCircle, Truck, BellRing, Rocket, X,
    ChevronRight, History, Users,
    ImagePlus, Package, ChevronDown, Search, Calendar, Info, Filter, Clock, CheckCircle
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const ValueAddedManager = () => {
    const navigate = useNavigate();
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('All');
    const [selectedOrderId, setSelectedOrderId] = useState(null);
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [isWishlistModalOpen, setIsWishlistModalOpen] = useState(false);
    const [previewImage, setPreviewImage] = useState(null);
    const [autoFillData, setAutoFillData] = useState(null);

    // 💡 存放從後端抓取的真實資料
    const [ongoingOrders, setOngoingOrders] = useState([]);
    const [wishlistData, setWishlistData] = useState([]);
    const [allBuyRecords, setAllBuyRecords] = useState([]); 

    // 💡 管理「被勾選」的訂單 ID
    const [selectedRecords, setSelectedRecords] = useState([]);

    const [newProduct, setNewProduct] = useState({
        product_name: '',
        price: 0,
        end_time: '',
        unit: '',
        min_purchase_quantity: 1,
        target_quantity: 10,
        product_description: '',
        product_image_url: ''
    });

    const statusOptions = [
        { label: '待確認', value: 'confirmed' },
        { label: '待出貨', value: 'shipped' },
        { label: '已出貨', value: 'completed' },
        { label: '流團', value: 'failed' },
    ];

    const fetchData = async () => {
        try {
            const prodRes = await axios.get('/products/');
            setOngoingOrders(prodRes.data);
           
            const wishRes = await axios.get('/wishes/');
            setWishlistData(wishRes.data);

            const buyRes = await axios.get('/buy/');
            setAllBuyRecords(buyRes.data);
        } catch (error) {
            console.error("管理後台抓取資料失敗", error);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const sortedWishlist = useMemo(() => {
        return [...wishlistData].sort((a, b) => b.wish_count - a.wish_count);
    }, [wishlistData]);

    const filteredOrders = ongoingOrders.filter(o => {
        const matchesSearch = o.product_name.includes(searchQuery) || String(o.product_id).includes(searchQuery);
        const now = new Date();
        const endDate = o.end_time ? new Date(o.end_time) : null;
        const isExpired = endDate && endDate < now;
        const isReached = o.current_quantity >= o.target_quantity;
        
        let currentStatus = o.product_status === 'reached' ? '已成團' : o.product_status === 'active' ? '進行中' : '流團';
        if (isExpired && !isReached) currentStatus = '流團';

        const matchesStatus = statusFilter === 'All' || currentStatus === statusFilter;
        return matchesSearch && matchesStatus;
    });

    const handleImageUpload = (e) => {
        const file = e.target.files[0];
        if (file) setPreviewImage(URL.createObjectURL(file));
    };

    const handleWishOpen = (wish) => {
        const title = wish.wish_title;
        const desc = `針對「${title}」發起團購！`;
        setAutoFillData({ title, description: desc });
        setNewProduct(prev => ({
            ...prev,
            product_name: title,
            product_description: desc
        }));
        setIsWishlistModalOpen(false);
        setIsCreateModalOpen(true);
    };

    const handleStatusUpdate = async (buyRecordId, newStatus) => {
        try {
            await axios.patch(`/buy/${buyRecordId}/`, {
                order_status: newStatus
            });
            fetchData();
        } catch (error) {
            console.error("更新失敗", error);
        }
    };

    const handleBulkStatusUpdate = async (newStatus) => {
        if (selectedRecords.length === 0) return;
        try {
            await Promise.all(selectedRecords.map(id => 
                axios.patch(`/buy/${id}/`, { order_status: newStatus })
            ));
            alert(`已更新 ${selectedRecords.length} 筆訂單`);
            setSelectedRecords([]); 
            fetchData();
        } catch (error) {
            console.error("批次更新失敗", error);
        }
    };

    const handleCreateProduct = async () => {
        const payload = {
            product_name: newProduct.product_name,
            price: parseFloat(newProduct.price) || 0,
            end_time: newProduct.end_time ? newProduct.end_time + "T23:59:59Z" : null,
            unit: newProduct.unit || "",
            min_purchase_quantity: parseInt(newProduct.min_purchase_quantity) || 1,
            target_quantity: parseInt(newProduct.target_quantity) || 10,
            product_description: newProduct.product_description || "",
            product_status: 'active',
            current_quantity: 0
        };
        if (!payload.product_name || payload.price <= 0 || !payload.end_time) {
            alert("請填寫必要資訊");
            return;
        }
        try {
            const response = await axios.post('/products/', payload);
            if (response.status === 201) {
                alert("發佈成功！");
                setIsCreateModalOpen(false);
                fetchData();
            }
        } catch (error) {
            console.error("發佈失敗", error);
        }
    };

    return (
        <div className="min-h-screen bg-[#F8FAFC] flex font-sans text-left text-slate-800">
            {/* Sidebar for Manager */}
            <nav className="w-20 bg-slate-900 text-white p-4 flex flex-col items-center sticky top-0 h-screen shadow-2xl z-10">
                <div className="bg-blue-600 p-3 rounded-2xl shadow-lg mb-10 mt-2"><Rocket size={24} className="text-white" /></div>
                <div className="mt-auto">
                    <button onClick={() => navigate(-1)} className="p-3 rounded-xl transition-all duration-300 text-slate-400 hover:bg-red-500/10 hover:text-red-400 border border-slate-800">
                        <X size={24} />
                    </button>
                </div>
            </nav>

            <main className="flex-1 p-10 overflow-y-auto">
                <header className="mb-8 flex justify-between items-center">
                    <h1 className="text-3xl font-black text-slate-800">加值服務管理後台</h1>
                    <div className="flex gap-3">
                        <button onClick={() => setIsWishlistModalOpen(true)} className="flex items-center gap-2 bg-white border-2 border-blue-100 text-blue-600 px-5 py-2.5 rounded-2xl font-black hover:bg-blue-50 transition">
                            <BellRing size={18} /> 許願清單
                        </button>
                        <button onClick={() => { setAutoFillData(null); setIsCreateModalOpen(true); }} className="flex items-center gap-2 bg-slate-900 text-white px-6 py-2.5 rounded-2xl font-black hover:bg-blue-600 transition shadow-lg">
                            <PlusCircle size={18} /> 發佈團購
                        </button>
                    </div>
                </header>

                <div className="flex gap-4 items-center bg-white p-3 rounded-3xl border border-slate-100 shadow-sm mb-6">
                    <div className="relative flex-1 px-2">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                        <input type="text" placeholder="搜尋 ID 或商品名稱..." className="w-full pl-12 pr-4 py-2 outline-none text-sm font-medium" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
                    </div>
                    <div className="flex items-center gap-2 px-4 border-l border-slate-100">
                        <Filter size={16} className="text-slate-400"/>
                        <select className="outline-none text-sm font-black text-blue-600 bg-transparent cursor-pointer" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                            <option value="All">所有狀態</option>
                            <option value="進行中">進行中</option>
                            <option value="已成團">已成團</option>
                            <option value="流團">流團</option>
                        </select>
                    </div>
                </div>

                <div className="bg-white rounded-[40px] border border-slate-100 shadow-xl overflow-hidden">
                    <table className="w-full text-left">
                        <thead className="bg-slate-50/50 text-slate-400 text-xs font-black uppercase border-b border-slate-100">
                            <tr>
                                <th className="p-8">團購ID</th>
                                <th className="p-8">商品資訊</th>
                                <th className="p-8">成團進度</th>
                                <th className="p-8">開團狀態</th>
                                <th className="p-8">截止日期</th>
                                <th className="p-8 text-right">訂單管理</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                            {filteredOrders.map((order) => {
                                const now = new Date();
                                const endDate = order.end_time ? new Date(order.end_time) : null;
                                const isExpired = endDate && endDate < now;
                                const isReached = order.current_quantity >= order.target_quantity;
                                let displayStatus = order.product_status === 'reached' ? '已成團' : order.product_status === 'active' ? '進行中' : '流團';
                                if (isExpired && !isReached) displayStatus = '流團';

                                const relatedOrders = allBuyRecords.filter(br => br.product === order.product_id);

                                return (
                                <React.Fragment key={order.product_id}>
                                    <tr className={`hover:bg-blue-50/30 transition-colors cursor-pointer group ${selectedOrderId === order.product_id ? 'bg-blue-50/40' : ''}`} onClick={() => {
                                        setSelectedOrderId(selectedOrderId === order.product_id ? null : order.product_id);
                                        setSelectedRecords([]); 
                                    }}>
                                        <td className="p-8 font-black text-blue-600">{order.product_id}</td>
                                        <td className="p-8">
                                            <div className="font-black text-slate-800 text-lg">{order.product_name}</div>
                                            <div className="text-xs text-slate-400 font-bold mt-1">單位：{order.unit || '件'} | 起定量：{order.min_purchase_quantity}</div>
                                        </td>
                                        <td className="p-8">
                                            <div className="flex items-center gap-4">
                                                <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden min-w-[100px]">
                                                    <div className={`h-full transition-all duration-500 ${displayStatus === '流團' ? 'bg-slate-300' : 'bg-blue-600'}`} style={{ width: `${Math.min((order.current_quantity/order.target_quantity)*100, 100)}%` }}></div>
                                                </div>
                                                <span className="text-sm font-black text-slate-600">{order.current_quantity}/{order.target_quantity}</span>
                                            </div>
                                        </td>
                                        <td className="p-8">
                                            <span className={`px-4 py-1.5 rounded-2xl text-[11px] font-black ${displayStatus === '已成團' ? 'bg-green-100 text-green-600' : displayStatus === '進行中' ? 'bg-blue-100 text-blue-600' : 'bg-red-100 text-red-600'}`}>{displayStatus}</span>
                                        </td>
                                        <td className="p-8 text-sm font-bold text-slate-400"><Calendar size={14} className="inline mr-1"/> {order.end_time ? new Date(order.end_time).toLocaleDateString() : '未定'}</td>
                                        <td className="p-8 text-right">
                                            <div className={`p-2 rounded-full inline-block transition-all ${selectedOrderId === order.product_id ? 'bg-blue-600 text-white rotate-180' : 'bg-slate-100 text-slate-400 group-hover:bg-slate-200'}`}><ChevronDown size={20} /></div>
                                        </td>
                                    </tr>
                                    {selectedOrderId === order.product_id && (
                                        <tr className="bg-slate-50/50">
                                            <td colSpan="6" className="p-10">
                                                <div className="bg-white rounded-3xl border border-slate-100 shadow-inner p-8 text-left">
                                                    <div className="flex justify-between items-center mb-6">
                                                        <h5 className="font-black text-slate-800 flex items-center gap-2"><Users size={20} className="text-blue-600"/> 參與乘客名單 </h5>
                                                        {selectedRecords.length > 0 && (
                                                            <div className="flex items-center gap-3 animate-in fade-in slide-in-from-right-4">
                                                                <span className="text-sm font-black text-blue-600">已選 {selectedRecords.length} 項</span>
                                                                <select 
                                                                    onChange={(e) => handleBulkStatusUpdate(e.target.value)}
                                                                    className="bg-blue-600 text-white text-xs font-black px-4 py-2 rounded-xl outline-none cursor-pointer"
                                                                    defaultValue=""
                                                                >
                                                                    <option value="" disabled>批次修改狀態為...</option>
                                                                    {statusOptions.map(opt => <option key={opt.value} value={opt.value} className="bg-white text-slate-800">{opt.label}</option>)}
                                                                </select>
                                                            </div>
                                                        )}
                                                    </div>

                                                    <div className="space-y-3">
                                                        <div className="flex items-center gap-4 px-4 py-2 text-[10px] font-black text-slate-400 uppercase border-b">
                                                            <input 
                                                                type="checkbox" 
                                                                className="w-4 h-4 rounded cursor-pointer"
                                                                checked={relatedOrders.length > 0 && selectedRecords.length === relatedOrders.length}
                                                                onChange={(e) => {
                                                                    if (e.target.checked) setSelectedRecords(relatedOrders.map(r => r.buy_record_id));
                                                                    else setSelectedRecords([]);
                                                                }}
                                                            />
                                                            <div className="flex-1 grid grid-cols-3">
                                                                <span>單號</span>
                                                                <span>乘客 ID</span>
                                                                <span>數量 / 總額</span>
                                                            </div>
                                                            <div className="w-32 text-center">訂單狀態更新</div>
                                                        </div>

                                                        {relatedOrders.length > 0 ? relatedOrders.map(br => (
                                                            <div key={br.buy_record_id} className={`flex items-center gap-4 p-4 rounded-2xl border transition ${selectedRecords.includes(br.buy_record_id) ? 'bg-blue-50/50 border-blue-200' : 'bg-slate-50 border-slate-100'}`}>
                                                                <input 
                                                                    type="checkbox" 
                                                                    className="w-4 h-4 rounded cursor-pointer"
                                                                    checked={selectedRecords.includes(br.buy_record_id)}
                                                                    onChange={() => {
                                                                        setSelectedRecords(prev => 
                                                                            prev.includes(br.buy_record_id) 
                                                                            ? prev.filter(id => id !== br.buy_record_id) 
                                                                            : [...prev, br.buy_record_id]
                                                                        );
                                                                    }}
                                                                />
                                                                <div className="flex-1 grid grid-cols-3 items-center">
                                                                    <span className="text-sm font-black text-slate-500">#{br.buy_record_id}</span>
                                                                    <span className="text-sm font-bold text-slate-700">{br.passenger}</span>
                                                                    <span className="text-sm font-bold text-slate-700">{br.amount} {order.unit} / ${Math.round(br.total_price)}</span>
                                                                </div>
                                                                {/* 💡 狀態更新下拉選單 (直接在右側顯示並修改) */}
                                                                <div className="w-32">
                                                                    <select 
                                                                        value={br.order_status} 
                                                                        onChange={(e) => handleStatusUpdate(br.buy_record_id, e.target.value)}
                                                                        className="w-full bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-[11px] font-black outline-none focus:border-blue-500 transition shadow-sm"
                                                                    >
                                                                        {statusOptions.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                                                                    </select>
                                                                </div>
                                                            </div>
                                                        )) : <div className="text-center py-10 text-slate-300 italic">目前無乘客訂購此商品...</div>}
                                                    </div>
                                                </div>
                                            </td>
                                        </tr>
                                    )}
                                </React.Fragment>
                            )})}
                        </tbody>
                    </table>
                </div>
            </main>

            {/* 發佈團購 Modal */}
            {isCreateModalOpen && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
                    <div className="bg-white w-full max-w-4xl rounded-[40px] p-10 relative animate-in zoom-in duration-300">
                        <button onClick={() => setIsCreateModalOpen(false)} className="absolute right-6 top-6 text-slate-400 hover:text-slate-600"><X size={32}/></button>
                        <h2 className="text-2xl font-black mb-8 flex items-center gap-2"><PlusCircle className="text-blue-600"/> 發布新團購</h2>
                        <div className="grid grid-cols-3 gap-8 text-left">
                            <div className="col-span-1 space-y-4">
                                <label className="text-sm font-black text-slate-600 block px-1">商品圖片 <span className="text-red-500">*</span></label>
                                <label className="flex flex-col items-center justify-center aspect-square border-4 border-dashed border-slate-100 rounded-[32px] cursor-pointer bg-slate-50 hover:bg-slate-100 overflow-hidden">
                                    {previewImage ? <img src={previewImage} className="w-full h-full object-cover" alt="preview" /> : <ImagePlus size={48} className="text-slate-200"/>}
                                    <input type="file" className="hidden" onChange={handleImageUpload} />
                                </label>
                            </div>
                            <div className="col-span-2 space-y-4">
                                <div>
                                    <label className="text-sm font-black text-slate-600 block px-1">商品名稱 <span className="text-red-500">*</span></label>
                                    <input
                                        type="text"
                                        value={newProduct.product_name}
                                        onChange={(e) => setNewProduct({...newProduct, product_name: e.target.value})}
                                        className="w-full bg-slate-50 border-none p-4 rounded-2xl mt-2 outline-none focus:ring-2 ring-blue-600 font-bold"
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="text-sm font-black text-slate-600 block px-1">價格(TWD) <span className="text-red-500">*</span></label>
                                        <input
                                            type="number"
                                            value={newProduct.price}
                                            onChange={(e) => setNewProduct({...newProduct, price: e.target.value})}
                                            className="w-full bg-slate-50 border-none p-4 rounded-2xl mt-2 outline-none focus:ring-2 ring-blue-600"
                                        />
                                    </div>
                                    <div>
                                        <label className="text-sm font-black text-slate-600 block px-1">截止日期 <span className="text-red-500">*</span></label>
                                        <input
                                            type="date"
                                            value={newProduct.end_time}
                                            onChange={(e) => setNewProduct({...newProduct, end_time: e.target.value})}
                                            className="w-full bg-slate-50 border-none p-4 rounded-2xl mt-2 outline-none focus:ring-2 ring-blue-600 font-bold"
                                        />
                                    </div>
                                </div>
                                <div className="grid grid-cols-3 gap-4">
                                    <div>
                                        <label className="text-xs font-black text-slate-400 block px-1 uppercase">販售單位 <span className="text-red-500">*</span></label>
                                        <input
                                            type="text"
                                            value={newProduct.unit}
                                            onChange={(e) => setNewProduct({...newProduct, unit: e.target.value})}
                                            placeholder="例: 箱"
                                            className="w-full bg-slate-50 border-none p-4 rounded-2xl mt-2 outline-none font-bold"
                                        />
                                    </div>
                                    <div>
                                        <label className="text-xs font-black text-slate-400 block px-1 uppercase">最低購買量 <span className="text-red-500">*</span></label>
                                        <input
                                            type="number"
                                            value={newProduct.min_purchase_quantity}
                                            onChange={(e) => setNewProduct({...newProduct, min_purchase_quantity: e.target.value})}
                                            className="w-full bg-slate-50 border-none p-4 rounded-2xl mt-2 outline-none font-bold"
                                        />
                                    </div>
                                    <div>
                                        <label className="text-xs font-black text-slate-400 block px-1 uppercase">成團門檻 <span className="text-red-500">*</span></label>
                                        <input
                                            type="number"
                                            value={newProduct.target_quantity}
                                            onChange={(e) => setNewProduct({...newProduct, target_quantity: e.target.value})}
                                            className="w-full bg-slate-50 border-none p-4 rounded-2xl mt-2 outline-none font-bold"
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className="text-sm font-black text-slate-600 block px-1">商品描述 <span className="text-red-500">*</span></label>
                                    <textarea
                                        value={newProduct.product_description}
                                        onChange={(e) => setNewProduct({...newProduct, product_description: e.target.value})}
                                        rows="2"
                                        className="w-full bg-slate-50 border-none p-4 rounded-2xl mt-2 outline-none focus:ring-2 ring-blue-600"
                                    ></textarea>
                                </div>
                                <button
                                    onClick={handleCreateProduct}
                                    className="w-full bg-slate-900 text-white py-5 rounded-3xl font-black text-lg hover:bg-blue-600 transition shadow-xl mt-2"
                                >
                                    發佈新團購
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}


            {isWishlistModalOpen && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4 text-left">
                    <div className="bg-white w-full max-w-2xl rounded-[40px] p-10 relative animate-in zoom-in">
                        <button onClick={() => setIsWishlistModalOpen(false)} className="absolute right-6 top-6 text-slate-400 hover:text-slate-600"><X size={32}/></button>
                        <h2 className="text-2xl font-black mb-2 flex items-center gap-2"><BellRing className="text-blue-600"/> 許願清單統計</h2>
                        <div className="space-y-3 max-h-[400px] overflow-y-auto mt-8 pr-2">
                            {sortedWishlist.map((wish, index) => (
                                <div key={wish.wish_item_id} className="p-6 bg-slate-50 rounded-[32px] flex justify-between items-center border border-slate-100 hover:border-blue-200 transition">
                                    <div className="flex items-center gap-4">
                                        <div className="w-10 h-10 bg-blue-600 text-white rounded-full flex items-center justify-center font-black">{index + 1}</div>
                                        <div>
                                            <div className="font-black text-lg text-slate-800">{wish.wish_title}</div>
                                            <span className="text-xs bg-blue-100 text-blue-600 px-2 py-0.5 rounded-lg font-black">累計許願 {wish.wish_count} 次</span>
                                        </div>
                                    </div>
                                    <button onClick={() => handleWishOpen(wish)} className="bg-slate-900 text-white px-5 py-2.5 rounded-2xl font-black text-xs hover:bg-blue-600 transition">發布團購</button>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ValueAddedManager;
