import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Car, Video } from 'lucide-react';

const HugeActionButtons = () => {
    const navigate = useNavigate();

    return (
        <div className="grid grid-cols-2 gap-4 animate-fade-in-up transition-all duration-300">
            {/* 搜尋活動 */}
            <button className="col-span-1 bg-blue-600 text-white p-5 rounded-3xl shadow-xl shadow-blue-200 active:scale-95 transition-all flex flex-col justify-between h-64 relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:scale-110 transition-transform">
                    <Search size={120} />
                </div>
                <div className="bg-white/20 w-14 h-14 rounded-2xl flex items-center justify-center backdrop-blur-md">
                    <Search size={32} />
                </div>
                <div className="text-left z-10 space-y-2">
                    <div className="font-bold text-2xl leading-tight">搜尋<br />精彩活動</div>
                    <div className="text-blue-100 text-sm opacity-90">Find Fun</div>
                </div>
            </button>

            {/* 預約叫車 */}
            <button
                onClick={() => navigate('/booking')}
                className="col-span-1 bg-yellow-500 text-white p-5 rounded-3xl shadow-xl shadow-yellow-200 active:scale-95 transition-all flex flex-col justify-between h-64 relative overflow-hidden group"
            >
                <div className="absolute -bottom-6 -right-6 opacity-10 group-hover:scale-110 transition-transform">
                    <Car size={140} />
                </div>
                <div className="bg-white/20 w-14 h-14 rounded-2xl flex items-center justify-center backdrop-blur-md">
                    <Car size={32} />
                </div>
                <div className="text-left z-10 space-y-2">
                    <div className="font-bold text-2xl leading-tight">預約<br />接送服務</div>
                    <div className="text-yellow-50 text-sm opacity-90">Get a Ride</div>
                </div>
            </button>

            {/* 影片製作 */}
            <button className="col-span-2 bg-white border-2 border-dashed border-gray-300 text-gray-500 p-4 rounded-2xl flex items-center justify-center gap-2 hover:bg-gray-50 transition-colors">
                <Video size={20} />
                <span className="font-bold">製作活動回憶影片</span>
            </button>
        </div>
    );
};

export default HugeActionButtons;
