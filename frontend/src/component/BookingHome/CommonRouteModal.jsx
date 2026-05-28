import React, { useState } from "react";
import { History, Star, X, Search, MapPin, Navigation, Calendar } from "lucide-react";

/**
 * 常用行程 / 最近行程快選彈窗組件
 */
const CommonRouteModal = ({
    isOpen,
    onClose,
    onSelectPastTrip,
    onSelectFrequentRoute,
    pastTrips = [],
    frequentRoutes = []
}) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [filterTab, setFilterTab] = useState('最近行程'); // '最近行程' | '常用行程'

    if (!isOpen) return null;

    // 篩選邏輯
    const getFilteredItems = () => {
        const term = searchTerm.toLowerCase().trim();
        if (filterTab === '最近行程') {
            return pastTrips.filter(trip => {
                if (!term) return true;
                const pickupStr = (trip.pickup_location || "").toLowerCase();
                const dropoffStr = (trip.dropoff_location || "").toLowerCase();
                const dateStr = (trip.date || "").toLowerCase();
                return pickupStr.includes(term) || dropoffStr.includes(term) || dateStr.includes(term);
            });
        } else {
            return frequentRoutes.filter(route => {
                if (!term) return true;
                const pickupStr = (route.pickup_location || "").toLowerCase();
                const dropoffStr = (route.dropoff_location || "").toLowerCase();
                const pickupName = (route.pickup_name || "").toLowerCase();
                const dropoffName = (route.dropoff_name || "").toLowerCase();
                return pickupStr.includes(term) || dropoffStr.includes(term) || pickupName.includes(term) || dropoffName.includes(term);
            });
        }
    };

    const filteredItems = getFilteredItems();

    return (
        <div className="fixed inset-0 z-[110] flex items-center justify-center px-6">
            <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={onClose}></div>
            <div className="bg-white rounded-[2rem] w-full max-w-md p-6 shadow-2xl relative z-10 animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
                <div className="flex flex-col gap-4 mb-4 flex-shrink-0">
                    <div className="flex items-center justify-between">
                        <h3 className="text-xl font-black text-slate-900 flex items-center gap-2">
                            {filterTab === '最近行程' ? (
                                <History size={24} className="text-emerald-500" />
                            ) : (
                                <Star size={24} className="text-emerald-500 fill-emerald-500" />
                            )}
                            選擇行程
                        </h3>
                        <button type="button" onClick={onClose} className="p-2 bg-slate-50 rounded-full text-slate-400 hover:text-slate-600 transition">
                            <X size={24} />
                        </button>
                    </div>

                    {/* 搜尋框 */}
                    <div className="flex items-center bg-slate-50 rounded-xl px-4 py-3">
                        <Search size={18} className="text-slate-400 mr-2" />
                        <input
                            type="text"
                            placeholder="搜尋起點、終點或日期..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="bg-transparent border-none outline-none w-full text-base font-medium placeholder-slate-400"
                        />
                    </div>

                    {/* 分類標籤 */}
                    <div className="flex gap-2 pb-1">
                        {['最近行程', '常用行程'].map(tab => (
                            <button
                                key={tab}
                                type="button"
                                onClick={() => {
                                    setFilterTab(tab);
                                    setSearchTerm('');
                                }}
                                className={`flex-1 py-2.5 rounded-full font-bold text-sm transition ${filterTab === tab
                                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-100'
                                    : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                                    }`}
                            >
                                {tab}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="space-y-4 overflow-y-auto pr-2 custom-scrollbar h-[360px] flex-shrink-0">
                    {filteredItems.length === 0 ? (
                        <div className="flex items-center justify-center h-full text-slate-400 font-medium text-lg">找不到符合的行程</div>
                    ) : (
                        filteredItems.map((item, idx) => {
                            if (filterTab === '最近行程') {
                                return (
                                    <div key={item.id || idx} className="relative group border-2 border-slate-100 rounded-2xl p-4 hover:border-emerald-200 hover:shadow-md transition-all">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                onSelectPastTrip(item);
                                                onClose();
                                            }}
                                            className="w-full text-left"
                                        >
                                            <div className="flex justify-between items-center mb-3">
                                                <span className={`px-2.5 py-1 rounded-lg text-[10px] font-black ${item.purpose === 'medical' ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-500'}`}>
                                                    {item.purpose === 'medical' ? '就醫' : '一般'}
                                                </span>
                                                <span className="text-[10px] font-bold text-slate-400 flex items-center gap-1">
                                                    <Calendar size={10} /> {item.date}
                                                </span>
                                            </div>
                                            <div className="space-y-2 mb-1">
                                                <div className="flex items-center gap-2">
                                                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                                                    <div className="text-xs font-bold text-slate-700 truncate">{item.pickup_location}</div>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <div className="w-1.5 h-1.5 rounded-full bg-rose-400" />
                                                    <div className="text-xs font-bold text-slate-700 truncate">{item.dropoff_location}</div>
                                                </div>
                                            </div>
                                        </button>
                                    </div>
                                );
                            } else {
                                return (
                                    <div key={item.id || idx} className="relative group border-2 border-slate-100 rounded-2xl p-4 hover:border-emerald-200 hover:shadow-md transition-all">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                onSelectFrequentRoute(item);
                                                onClose();
                                            }}
                                            className="w-full text-left"
                                        >
                                            <div className="flex justify-between items-center mb-3">
                                                <span className="px-2.5 py-1 rounded-lg text-[10px] font-black bg-amber-50 text-amber-700 border border-amber-100">
                                                    常用
                                                </span>
                                                <span className="text-[10px] font-bold text-slate-400 truncate max-w-[150px]">
                                                    {item.pickup_name || '起點'} → {item.dropoff_name || '終點'}
                                                </span>
                                            </div>
                                            <div className="space-y-2 mb-1">
                                                <div className="flex items-center gap-2">
                                                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                                                    <div className="text-xs font-bold text-slate-700 truncate">{item.pickup_location}</div>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <div className="w-1.5 h-1.5 rounded-full bg-rose-400" />
                                                    <div className="text-xs font-bold text-slate-700 truncate">{item.dropoff_location}</div>
                                                </div>
                                            </div>
                                        </button>
                                    </div>
                                );
                            }
                        })
                    )}
                </div>
            </div>
        </div>
    );
};

export default CommonRouteModal;
