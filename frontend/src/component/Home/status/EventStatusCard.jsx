import React from 'react';
import { MapPin, Clock } from 'lucide-react';

const EventStatusCard = () => (
    <div className="bg-white border-l-4 border-blue-600 rounded-2xl p-5 shadow-lg mb-4 animate-slide-in-top transition-all duration-300">
        <div className="flex justify-between items-start mb-3">
            <div>
                <div className="text-blue-600 text-[10px] font-bold uppercase tracking-wider mb-1">即將開始</div>
                <h2 className="text-xl font-bold text-gray-900">陽明山賞花趣</h2>
            </div>
            <div className="bg-blue-50 text-blue-700 font-bold px-3 py-1 rounded-lg text-sm text-center">
                <div>2</div>
                <div className="text-[10px] font-normal uppercase">天後</div>
            </div>
        </div>
        <div className="space-y-2 mb-4">
            <div className="flex items-center gap-2 text-gray-600">
                <MapPin size={16} className="text-gray-400" />
                <span className="text-sm">台北車站 M3 出口</span>
            </div>
            <div className="flex items-center gap-2 text-gray-600">
                <Clock size={16} className="text-gray-400" />
                <span className="text-sm">上午 09:00</span>
            </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
            <button className="bg-blue-600 text-white py-2.5 rounded-xl font-bold text-sm shadow-md shadow-blue-100">
                行程詳情
            </button>
            <button className="bg-white border border-gray-200 text-gray-700 py-2.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 hover:bg-gray-50">
                群組討論
            </button>
        </div>
    </div>
);

export default EventStatusCard;
