import React, { useState } from "react";
import { Star, X, Search, Home, Building2 } from "lucide-react";

/**
 * 常用地點快選彈窗組件
 */
const CommonLocationModal = ({ isOpen, onClose, onSelect, frequentLocations }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [filterTab, setFilterTab] = useState('全部');

    if (!isOpen) return null;

    // 篩選邏輯
    const filteredLocations = frequentLocations.filter(loc => {
        // 1. 分類清單篩選
        const locType = loc.name === '住家' ? '住家' : (loc.name === '醫院診所' ? '醫院診所' : '其他');
        if (filterTab !== '全部' && locType !== filterTab) return false;
        
        // 2. 關鍵字篩選
        if (searchTerm) {
            const term = searchTerm.toLowerCase();
            const nameStr = (loc.name || "").toLowerCase();
            const addrStr = (loc.address || "").toLowerCase();
            return nameStr.includes(term) || addrStr.includes(term);
        }
        return true;
    });

    return (
        <div className="fixed inset-0 z-[110] flex items-center justify-center px-6">
            <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={onClose}></div>
            <div className="bg-white rounded-[2rem] w-full max-w-md p-6 shadow-2xl relative z-10 animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
                <div className="flex flex-col gap-4 mb-4 flex-shrink-0">
                    <div className="flex items-center justify-between">
                        <h3 className="text-xl font-black text-slate-900 flex items-center gap-2">
                            <Star size={24} className="text-yellow-400" fill="currentColor" /> 選擇常用地點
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
                            placeholder="搜尋地址或名稱..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="bg-transparent border-none outline-none w-full text-base font-medium placeholder-slate-400"
                        />
                    </div>

                    {/* 分類標籤 */}
                    <div className="flex gap-2 overflow-x-auto pb-1 custom-scrollbar">
                        {['全部', '住家', '醫院診所', '其他'].map(tab => (
                            <button
                                key={tab}
                                type="button"
                                onClick={() => setFilterTab(tab)}
                                className={`px-4 py-2 rounded-full whitespace-nowrap font-bold text-sm transition ${filterTab === tab
                                    ? 'bg-blue-600 text-white shadow-md'
                                    : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                                    }`}
                            >
                                {tab}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="space-y-4 overflow-y-auto pr-2 custom-scrollbar h-[340px] flex-shrink-0">
                    {filteredLocations.length === 0 ? (
                        <div className="flex items-center justify-center h-full text-slate-400 font-medium text-lg">找不到符合的地點</div>
                    ) : (
                        filteredLocations.map((loc, idx) => {
                            const locType = loc.name === '住家' ? '住家' : (loc.name === '醫院診所' ? '醫院診所' : '其他');
                            return (
                                <div key={loc.location_id || idx} className="relative group border-2 border-slate-100 rounded-2xl p-4 hover:border-blue-200 hover:shadow-md transition-all">
                                    <button
                                        type="button"
                                        onClick={() => onSelect(loc)}
                                        className="w-full text-left"
                                    >
                                        <div className="flex items-center gap-3 mb-2">
                                            <div className={`p-3 rounded-xl ${locType === '住家' ? 'bg-emerald-50 text-emerald-600' : (locType === '醫院診所' ? 'bg-blue-50 text-blue-600' : 'bg-orange-50 text-orange-600')}`}>
                                                {locType === '住家' ? <Home size={20} /> : <Building2 size={20} />}
                                            </div>
                                            <div className="font-black text-lg text-slate-800">{loc.name || "其他"}</div>
                                        </div>
                                        <div className="text-sm text-slate-600 font-medium ml-12 mb-1">{loc.address}</div>
                                        {loc.detail && <div className="text-sm text-slate-400 font-medium ml-12 bg-slate-50 p-2 rounded-lg inline-block break-all">{loc.detail}</div>}
                                    </button>
                                </div>
                            );
                        })
                    )}
                </div>
            </div>
        </div>
    );
};

export default CommonLocationModal;
