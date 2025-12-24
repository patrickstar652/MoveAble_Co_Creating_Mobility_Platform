import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Home, Car, Tent } from 'lucide-react';
import InclusiveIcon from '../icons/InclusiveIcon';

const BottomNav = ({ activeNav, setActiveNav }) => {
    const navigate = useNavigate();
    return (
        <nav className="md:hidden fixed bottom-0 w-full bg-white border-t border-gray-200 h-[70px] flex justify-around items-center z-50 pb-safe shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
            <button onClick={() => navigate('/')} className={`flex flex-col items-center gap-1 w-20 transition-all ${activeNav === 'home' ? 'text-blue-600' : 'text-gray-400 hover:text-gray-600'}`}>
                <Home size={24} strokeWidth={activeNav === 'home' ? 2.5 : 2} />
                <span className={`text-[10px] ${activeNav === 'home' ? 'font-bold' : 'font-medium'}`}>首頁</span>
            </button>
            <button onClick={() => navigate('/booking')} className={`flex flex-col items-center gap-1 w-20 transition-all ${activeNav === 'ride' ? 'text-blue-600' : 'text-gray-400 hover:text-gray-600'}`}>
                <Car size={24} strokeWidth={activeNav === 'ride' ? 2.5 : 2} />
                <span className={`text-[10px] ${activeNav === 'ride' ? 'font-bold' : 'font-medium'}`}>安心搭車行</span>
            </button>
            <button onClick={() => setActiveNav('service')} className={`flex flex-col items-center gap-1 w-20 transition-all ${activeNav === 'service' ? 'text-blue-600' : 'text-gray-400 hover:text-gray-600'}`}>
                <Tent size={24} strokeWidth={activeNav === 'service' ? 2.5 : 2} />
                <span className={`text-[10px] ${activeNav === 'service' ? 'font-bold' : 'font-medium'}`}>活動服務站</span>
            </button>
            <button onClick={() => setActiveNav('accessibility')} className={`flex flex-col items-center gap-1 w-20 transition-all ${activeNav === 'accessibility' ? 'text-blue-600' : 'text-gray-400 hover:text-gray-600'}`}>
                <InclusiveIcon size={24} strokeWidth={activeNav === 'accessibility' ? 2.5 : 2} />
                <span className={`text-[10px] ${activeNav === 'accessibility' ? 'font-bold' : 'font-medium'}`}>無障礙體驗</span>
            </button>
        </nav>
    );
};

export default BottomNav;
