import React, { useState } from 'react';

const DiscoverySection = () => {
    const [tab, setTab] = useState('popular');

    return (
        <section>
            <div className="flex items-center gap-6 mb-4 border-b border-gray-200">
                <button
                    onClick={() => setTab('popular')}
                    className={`pb-2 text-lg font-bold transition-colors ${tab === 'popular' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-400'}`}
                >
                    熱門活動
                </button>
                <button
                    onClick={() => setTab('highlights')}
                    className={`pb-2 text-lg font-bold transition-colors ${tab === 'highlights' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-400'}`}
                >
                    精選影音
                </button>
            </div>

            <div className="flex overflow-x-auto gap-4 pb-4 -mx-5 px-5 scrollbar-hide">
                {[1, 2, 3].map((item) => (
                    <div key={item} className="flex-shrink-0 w-64 bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100 group cursor-pointer">
                        <div className="h-32 bg-gray-200 relative overflow-hidden">
                            <img
                                src={`/api/placeholder/300/200?text=Activity+${item}`}
                                alt="activity"
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            />
                        </div>
                        <div className="p-3">
                            <h3 className="font-bold text-gray-800 group-hover:text-blue-600 transition-colors">週末宜蘭衝浪新手團</h3>
                            <div className="text-xs text-gray-500 mt-1">10/24 (六) • 外澳</div>
                        </div>
                    </div>
                ))}
            </div>
        </section>
    );
};

export default DiscoverySection;
