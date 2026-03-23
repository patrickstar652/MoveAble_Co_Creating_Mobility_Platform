import React from 'react';
import { Phone } from 'lucide-react';

const DriverStatusCard = () => (
    <div className="bg-gray-800 text-white rounded-3xl p-6 shadow-2xl shadow-gray-400 mb-4 animate-slide-in-top relative overflow-hidden border border-gray-700">
        <div className="absolute top-0 right-0 w-32 h-32 bg-gray-700 rounded-full blur-3xl -mr-10 -mt-10 opacity-50 pointer-events-none"></div>
        <div className="relative z-10">
            <div className="flex justify-between items-start mb-6">
                <div>
                    <div className="flex items-center gap-2 mb-1">
                        <span className="relative flex h-3 w-3">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
                        </span>
                        <span className="text-green-400 text-xs font-bold tracking-wider uppercase">司機趕路中</span>
                    </div>
                    <h2 className="text-3xl font-bold mt-2">5 <span className="text-lg font-normal text-gray-400">分鐘</span></h2>
                    <p className="text-gray-400 text-xs">預計抵達時間</p>
                </div>
                <div className="text-right">
                    <div className="font-bold text-lg">王大哥</div>
                    <div className="text-xs bg-gray-700 border border-gray-600 px-2 py-1 rounded text-gray-300 mt-1 inline-block font-mono">ABC-1234</div>
                    <div className="text-xs text-gray-400 mt-1">Toyota Camry</div>
                </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
                <button className="bg-green-600 hover:bg-green-500 text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-colors text-sm">
                    <Phone size={18} /> 聯絡司機
                </button>
                <button className="bg-gray-700 hover:bg-gray-600 text-white py-3 rounded-xl font-bold transition-colors text-sm">
                    查看位置
                </button>
            </div>
        </div>
    </div>
);

export default DriverStatusCard;
