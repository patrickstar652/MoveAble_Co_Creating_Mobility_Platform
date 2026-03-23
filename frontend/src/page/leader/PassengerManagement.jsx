import React, { useState, useEffect } from 'react';
import { Users, UserPlus, Send, Check, X, Search, AlertCircle, Loader2, UserCheck, Shield } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const PassengerManagementLeader = () => {
    const { user } = useAuth();
    const [passengers, setPassengers] = useState([]);
    const [pendingRequests, setPendingRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showAddModal, setShowAddModal] = useState(false);
    const [showTransferModal, setShowTransferModal] = useState(false);
    const [selectedPassenger, setSelectedPassenger] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [activeTab, setActiveTab] = useState('list'); // 'list' or 'requests'
    
    // 新增乘客表單
    const [newPassenger, setNewPassenger] = useState({
        name: '',
        phone: '',
        idCard: '',
        address: '',
        emergencyContact: '',
        notes: ''
    });

    // 轉讓相關
    const [transferData, setTransferData] = useState({
        targetDriverId: '',
        targetDriverName: '',
        reason: ''
    });

    const currentCount = passengers.length;
    const maxCount = 50;
    const percentage = (currentCount / maxCount) * 100;

    useEffect(() => {
        fetchPassengers();
        fetchPendingRequests();
    }, []);

    const fetchPassengers = async () => {
        try {
            setLoading(true);
            // TODO: 替換為實際 API
            // const response = await axios.get(`/api/leaders/${user.id}/passengers`);
            // setPassengers(response.data);
            
            // 模擬資料
            setTimeout(() => {
                setPassengers([
                    { id: 1, name: '王小明', phone: '0912-345-678', address: '台北市中正區', status: 'active' },
                    { id: 2, name: '李小華', phone: '0923-456-789', address: '台北市大安區', status: 'active' },
                    { id: 3, name: '張小英', phone: '0934-567-890', address: '台北市信義區', status: 'active' },
                    { id: 4, name: '陳大明', phone: '0945-678-901', address: '台北市松山區', status: 'active' },
                ]);
                setLoading(false);
            }, 800);
        } catch (error) {
            console.error('載入乘客資料失敗:', error);
            setLoading(false);
        }
    };

    const fetchPendingRequests = async () => {
        try {
            // TODO: 替換為實際 API
            // const response = await axios.get(`/api/leaders/${user.id}/transfer-requests`);
            // setPendingRequests(response.data);
            
            // 模擬待處理的轉讓申請
            setTimeout(() => {
                setPendingRequests([
                    {
                        id: 1,
                        passenger: { name: '劉小美', phone: '0956-789-012' },
                        fromDriver: { id: 101, name: '司機 A' },
                        toDriver: { id: user.id, name: '我' },
                        reason: '該乘客住址變更，距離較近',
                        createdAt: '2026-01-25 14:30'
                    },
                    {
                        id: 2,
                        passenger: { name: '黃大華', phone: '0967-890-123' },
                        fromDriver: { id: 102, name: '司機 B' },
                        toDriver: { id: user.id, name: '我' },
                        reason: '時間調配需求',
                        createdAt: '2026-01-24 10:15'
                    }
                ]);
            }, 500);
        } catch (error) {
            console.error('載入轉讓申請失敗:', error);
        }
    };

    const handleAddPassenger = async (e) => {
        e.preventDefault();
        try {
            // TODO: 替換為實際 API
            // await axios.post(`/api/leaders/${user.id}/passengers`, newPassenger);
            
            console.log('新增乘客:', newPassenger);
            alert('乘客新增成功！');
            setShowAddModal(false);
            setNewPassenger({
                name: '',
                phone: '',
                idCard: '',
                address: '',
                emergencyContact: '',
                notes: ''
            });
            fetchPassengers();
        } catch (error) {
            console.error('新增乘客失敗:', error);
            alert('新增失敗，請稍後再試');
        }
    };

    const handleTransferRequest = async (e) => {
        e.preventDefault();
        try {
            // TODO: 替換為實際 API
            // await axios.post('/api/passenger-transfer/request', {
            //     passengerId: selectedPassenger.id,
            //     fromDriverId: user.id,
            //     toDriverId: transferData.targetDriverId,
            //     reason: transferData.reason
            // });
            
            console.log('轉讓申請:', {
                passenger: selectedPassenger,
                ...transferData
            });
            alert('轉讓申請已送出，等待對方同意');
            setShowTransferModal(false);
            setTransferData({ targetDriverId: '', targetDriverName: '', reason: '' });
        } catch (error) {
            console.error('轉讓申請失敗:', error);
            alert('轉讓申請失敗，請稍後再試');
        }
    };

    const handleApproveTransfer = async (requestId) => {
        try {
            // TODO: 替換為實際 API
            // await axios.post(`/api/passenger-transfer/approve/${requestId}`);
            
            console.log('同意轉讓申請:', requestId);
            alert('已同意轉讓申請');
            fetchPendingRequests();
            fetchPassengers();
        } catch (error) {
            console.error('同意轉讓失敗:', error);
            alert('操作失敗，請稍後再試');
        }
    };

    const handleRejectTransfer = async (requestId) => {
        try {
            // TODO: 替換為實際 API
            // await axios.post(`/api/passenger-transfer/reject/${requestId}`);
            
            console.log('拒絕轉讓申請:', requestId);
            alert('已拒絕轉讓申請');
            fetchPendingRequests();
        } catch (error) {
            console.error('拒絕轉讓失敗:', error);
            alert('操作失敗，請稍後再試');
        }
    };

    const filteredPassengers = passengers.filter(p => 
        p.name.includes(searchTerm) || 
        p.phone.includes(searchTerm) ||
        p.address.includes(searchTerm)
    );

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 p-6">
            <div className="max-w-6xl mx-auto">
                {/* Header */}
                <div className="mb-6">
                    <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
                        <Shield className="text-blue-600" size={32} />
                        乘客管理 <span className="text-lg font-normal text-gray-500">(組長)</span>
                    </h1>
                    <p className="text-gray-500 mt-1">管理您負責的乘客資料與處理轉讓申請</p>
                </div>

                {/* 人數統計卡片 */}
                <div className="bg-white rounded-2xl shadow-lg p-6 mb-6 border border-gray-100">
                    <div className="flex items-center justify-between mb-4">
                        <div>
                            <h2 className="text-lg font-semibold text-gray-700">目前負責人數</h2>
                            <p className="text-4xl font-bold text-blue-600 mt-2">
                                {currentCount} <span className="text-2xl text-gray-400">/ {maxCount}</span>
                            </p>
                        </div>
                        <div className={`w-32 h-32 rounded-full flex items-center justify-center ${
                            percentage > 80 ? 'bg-red-100' : percentage > 60 ? 'bg-amber-100' : 'bg-green-100'
                        }`}>
                            <div className="text-center">
                                <div className={`text-3xl font-bold ${
                                    percentage > 80 ? 'text-red-600' : percentage > 60 ? 'text-amber-600' : 'text-green-600'
                                }`}>
                                    {percentage.toFixed(0)}%
                                </div>
                                <div className="text-xs text-gray-500 mt-1">容量</div>
                            </div>
                        </div>
                    </div>
                    
                    {/* 進度條 */}
                    <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                        <div 
                            className={`h-full transition-all duration-500 ${
                                percentage > 80 ? 'bg-red-500' : percentage > 60 ? 'bg-amber-500' : 'bg-green-500'
                            }`}
                            style={{ width: `${percentage}%` }}
                        />
                    </div>
                    
                    {percentage > 80 && (
                        <div className="flex items-center gap-2 mt-4 text-red-600 text-sm">
                            <AlertCircle size={16} />
                            <span>⚠️ 即將達到上限，建議停止接收新乘客</span>
                        </div>
                    )}
                </div>

                {/* Tab 切換 */}
                <div className="flex gap-2 mb-6">
                    <button
                        onClick={() => setActiveTab('list')}
                        className={`px-6 py-3 rounded-xl font-semibold transition-all ${
                            activeTab === 'list'
                                ? 'bg-blue-600 text-white shadow-lg'
                                : 'bg-white text-gray-600 hover:bg-gray-50'
                        }`}
                    >
                        乘客列表
                    </button>
                    <button
                        onClick={() => setActiveTab('requests')}
                        className={`px-6 py-3 rounded-xl font-semibold transition-all relative ${
                            activeTab === 'requests'
                                ? 'bg-blue-600 text-white shadow-lg'
                                : 'bg-white text-gray-600 hover:bg-gray-50'
                        }`}
                    >
                        轉讓申請
                        {pendingRequests.length > 0 && (
                            <span className="absolute -top-1 -right-1 w-6 h-6 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                                {pendingRequests.length}
                            </span>
                        )}
                    </button>
                </div>

                {activeTab === 'list' ? (
                    <>
                        {/* 操作列 */}
                        <div className="flex flex-col sm:flex-row gap-4 mb-6">
                            {/* 搜尋框 */}
                            <div className="flex-1 relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                                <input
                                    type="text"
                                    placeholder="搜尋乘客姓名、電話、地址..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                                />
                            </div>
                            
                            {/* 新增按鈕 */}
                            <button
                                onClick={() => setShowAddModal(true)}
                                disabled={currentCount >= maxCount}
                                className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                            >
                                <UserPlus size={20} />
                                新增乘客
                            </button>
                        </div>

                        {/* 乘客列表 */}
                        {loading ? (
                            <div className="flex items-center justify-center py-20">
                                <Loader2 className="animate-spin text-blue-600" size={40} />
                            </div>
                        ) : (
                            <div className="bg-white rounded-2xl shadow-lg overflow-hidden border border-gray-100">
                                <div className="overflow-x-auto">
                                    <table className="w-full">
                                        <thead className="bg-gray-50 border-b border-gray-200">
                                            <tr>
                                                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">姓名</th>
                                                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">聯絡電話</th>
                                                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">地址</th>
                                                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">狀態</th>
                                                <th className="px-6 py-4 text-center text-sm font-semibold text-gray-700">操作</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100">
                                            {filteredPassengers.length === 0 ? (
                                                <tr>
                                                    <td colSpan="5" className="px-6 py-12 text-center text-gray-400">
                                                        <Users className="mx-auto mb-3 text-gray-300" size={48} />
                                                        <p>目前沒有乘客資料</p>
                                                    </td>
                                                </tr>
                                            ) : (
                                                filteredPassengers.map((passenger) => (
                                                    <tr key={passenger.id} className="hover:bg-gray-50 transition-colors">
                                                        <td className="px-6 py-4">
                                                            <div className="flex items-center gap-3">
                                                                <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                                                                    <UserCheck className="text-blue-600" size={20} />
                                                                </div>
                                                                <span className="font-medium text-gray-800">{passenger.name}</span>
                                                            </div>
                                                        </td>
                                                        <td className="px-6 py-4 text-gray-600">{passenger.phone}</td>
                                                        <td className="px-6 py-4 text-gray-600">{passenger.address}</td>
                                                        <td className="px-6 py-4">
                                                            <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-medium">
                                                                啟用中
                                                            </span>
                                                        </td>
                                                        <td className="px-6 py-4 text-center">
                                                            <button
                                                                onClick={() => {
                                                                    setSelectedPassenger(passenger);
                                                                    setShowTransferModal(true);
                                                                }}
                                                                className="text-blue-600 hover:text-blue-700 font-medium text-sm"
                                                            >
                                                                轉讓
                                                            </button>
                                                        </td>
                                                    </tr>
                                                ))
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}
                    </>
                ) : (
                    /* 轉讓申請列表 */
                    <div className="space-y-4">
                        {pendingRequests.length === 0 ? (
                            <div className="bg-white rounded-2xl shadow-lg p-12 text-center border border-gray-100">
                                <Send className="mx-auto mb-3 text-gray-300" size={48} />
                                <p className="text-gray-400">目前沒有待處理的轉讓申請</p>
                            </div>
                        ) : (
                            pendingRequests.map((request) => (
                                <div key={request.id} className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
                                    <div className="flex items-start justify-between mb-4">
                                        <div className="flex-1">
                                            <h3 className="text-lg font-semibold text-gray-800 mb-2">
                                                轉讓申請 #{request.id}
                                            </h3>
                                            <div className="space-y-2 text-sm text-gray-600">
                                                <p><strong>乘客：</strong>{request.passenger.name} ({request.passenger.phone})</p>
                                                <p><strong>轉出司機：</strong>{request.fromDriver.name} (ID: {request.fromDriver.id})</p>
                                                <p><strong>轉入司機：</strong>{request.toDriver.name}</p>
                                                <p><strong>申請時間：</strong>{request.createdAt}</p>
                                                <p><strong>原因：</strong>{request.reason}</p>
                                            </div>
                                        </div>
                                        <span className="px-3 py-1 bg-amber-100 text-amber-700 rounded-full text-xs font-medium">
                                            待處理
                                        </span>
                                    </div>
                                    
                                    <div className="flex gap-3 mt-4">
                                        <button
                                            onClick={() => handleApproveTransfer(request.id)}
                                            className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-green-600 text-white font-semibold rounded-xl hover:bg-green-700 transition-colors"
                                        >
                                            <Check size={20} />
                                            同意
                                        </button>
                                        <button
                                            onClick={() => handleRejectTransfer(request.id)}
                                            className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-red-600 text-white font-semibold rounded-xl hover:bg-red-700 transition-colors"
                                        >
                                            <X size={20} />
                                            拒絕
                                        </button>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                )}
            </div>

            {/* 新增乘客 Modal */}
            {showAddModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowAddModal(false)} />
                    <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
                        <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-4 flex items-center justify-between">
                            <h2 className="text-xl font-bold text-white">新增乘客</h2>
                            <button onClick={() => setShowAddModal(false)} className="text-white/80 hover:text-white">
                                <X size={24} />
                            </button>
                        </div>
                        
                        <form onSubmit={handleAddPassenger} className="p-6 space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">姓名 *</label>
                                <input
                                    type="text"
                                    required
                                    value={newPassenger.name}
                                    onChange={(e) => setNewPassenger({...newPassenger, name: e.target.value})}
                                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                                    placeholder="請輸入姓名"
                                />
                            </div>
                            
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">聯絡電話 *</label>
                                <input
                                    type="tel"
                                    required
                                    value={newPassenger.phone}
                                    onChange={(e) => setNewPassenger({...newPassenger, phone: e.target.value})}
                                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                                    placeholder="0912-345-678"
                                />
                            </div>
                            
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">身分證字號</label>
                                <input
                                    type="text"
                                    value={newPassenger.idCard}
                                    onChange={(e) => setNewPassenger({...newPassenger, idCard: e.target.value})}
                                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                                    placeholder="A123456789"
                                />
                            </div>
                            
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">地址 *</label>
                                <input
                                    type="text"
                                    required
                                    value={newPassenger.address}
                                    onChange={(e) => setNewPassenger({...newPassenger, address: e.target.value})}
                                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                                    placeholder="請輸入地址"
                                />
                            </div>
                            
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">緊急聯絡人</label>
                                <input
                                    type="text"
                                    value={newPassenger.emergencyContact}
                                    onChange={(e) => setNewPassenger({...newPassenger, emergencyContact: e.target.value})}
                                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                                    placeholder="姓名 / 電話"
                                />
                            </div>
                            
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">備註</label>
                                <textarea
                                    value={newPassenger.notes}
                                    onChange={(e) => setNewPassenger({...newPassenger, notes: e.target.value})}
                                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none resize-none"
                                    rows="3"
                                    placeholder="特殊需求或注意事項"
                                />
                            </div>
                            
                            <button
                                type="submit"
                                className="w-full py-3 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
                            >
                                <UserPlus size={20} />
                                確認新增
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* 轉讓乘客 Modal */}
            {showTransferModal && selectedPassenger && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowTransferModal(false)} />
                    <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md">
                        <div className="bg-gradient-to-r from-amber-600 to-orange-600 px-6 py-4 flex items-center justify-between rounded-t-2xl">
                            <h2 className="text-xl font-bold text-white">轉讓乘客</h2>
                            <button onClick={() => setShowTransferModal(false)} className="text-white/80 hover:text-white">
                                <X size={24} />
                            </button>
                        </div>
                        
                        <form onSubmit={handleTransferRequest} className="p-6 space-y-4">
                            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                                <p className="text-sm text-blue-800">
                                    <strong>乘客：</strong>{selectedPassenger.name}
                                </p>
                                <p className="text-sm text-blue-800 mt-1">
                                    <strong>電話：</strong>{selectedPassenger.phone}
                                </p>
                            </div>
                            
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">目標司機 ID *</label>
                                <input
                                    type="text"
                                    required
                                    value={transferData.targetDriverId}
                                    onChange={(e) => setTransferData({...transferData, targetDriverId: e.target.value})}
                                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-amber-500 focus:border-amber-500 outline-none"
                                    placeholder="請輸入司機編號"
                                />
                            </div>
                            
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">轉讓原因 *</label>
                                <textarea
                                    required
                                    value={transferData.reason}
                                    onChange={(e) => setTransferData({...transferData, reason: e.target.value})}
                                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-amber-500 focus:border-amber-500 outline-none resize-none"
                                    rows="3"
                                    placeholder="請說明轉讓原因"
                                />
                            </div>
                            
                            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
                                <div className="flex items-start gap-2 text-amber-800 text-sm">
                                    <AlertCircle size={16} className="mt-0.5 flex-shrink-0" />
                                    <p>轉讓申請送出後，需等待對方司機同意才會生效。雙方確認後，該乘客將從您的名單移除。</p>
                                </div>
                            </div>
                            
                            <button
                                type="submit"
                                className="w-full py-3 bg-amber-600 text-white font-bold rounded-xl hover:bg-amber-700 transition-colors flex items-center justify-center gap-2"
                            >
                                <Send size={20} />
                                送出轉讓申請
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default PassengerManagementLeader;
