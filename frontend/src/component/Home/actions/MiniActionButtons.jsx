import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Car } from 'lucide-react';

const MiniActionButtons = () => {
    const navigate = useNavigate();

    return (
        <div className="grid grid-cols-2 gap-3 animate-fade-in transition-all duration-300">
            <button className="bg-white border border-gray-200 p-3 rounded-xl flex items-center gap-3 shadow-sm active:bg-gray-50 hover:bg-gray-50 transition-colors">
                <div className="bg-blue-100 p-2 rounded-lg text-blue-600">
                    <Search size={20} />
                </div>
                <div className="text-left">
                    <div className="font-bold text-gray-800 text-sm">搜尋活動</div>
                </div>
            </button>

            <button
                onClick={() => navigate('/booking')}
                className="bg-white border border-gray-200 p-3 rounded-xl flex items-center gap-3 shadow-sm active:bg-gray-50 hover:bg-gray-50 transition-colors"
            >
                <div className="bg-yellow-100 p-2 rounded-lg text-yellow-600">
                    <Car size={20} />
                </div>
                <div className="text-left">
                    <div className="font-bold text-gray-800 text-sm">預約叫車</div>
                </div>
            </button>
        </div>
    );
};

export default MiniActionButtons;
