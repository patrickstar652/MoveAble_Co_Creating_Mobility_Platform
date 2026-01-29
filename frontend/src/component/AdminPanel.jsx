import React, { useState } from 'react';



const AdminPanel = () => {
    const [activeModule, setActiveModule] = useState('member');
    const [viewMode, setViewMode] = useState('list');
    const [selectedItem, setSelectedItem] = useState(null);
    const [activeTab, setActiveTab] = useState('info');
    const [searchTerm, setSearchTerm] = useState('');
    const [rideFilter, setRideFilter] = useState('All');

    // --- 模擬資料庫 ---
    const [members, setMembers] = useState([
        { id: 'A123456789', name: '王小明', phone: '0912-345-678', status: 'Active', address: '台北市大安區忠孝東路', disability: '重度' },
        { id: 'B222333444', name: '李阿美', phone: '0988-111-222', status: 'Inactive', address: '新北市板橋區文化路', disability: '中度' },
    ]);

    const [drivers, setDrivers] = useState([
        { id: 'D001', name: '陳司機', carId: 'ABC-1234', group: '大安組', area: '台北市', status: '正常' },
        { id: 'D002', name: '林司機', carId: 'EFG-5678', group: '信義組', area: '台北市', status: '停權' },
    ]);

    // 模擬搭乘紀錄數據 (6.1.4)
    const mockRides = [
        { id: 'R001', time: '2026-01-25 09:00', start: '大安家', end: '國泰醫院', driver: '陳司機', actualDriver: '陳司機', status: 'Completed' },
        { id: 'R002', time: '2026-01-24 14:30', start: '板橋家', end: '亞東醫院', driver: '林司機', actualDriver: '無', status: 'Cancelled' },
        { id: 'R003', time: '2026-01-20 10:00', start: '大安家', end: '復健中心', driver: '陳司機', actualDriver: '陳司機', status: 'Completed' },
    ];

    // 模擬活動紀錄數據 (6.1.5)
    const mockActivities = [
        { id: 'ACT001', name: '社區長者健康操', date: '2025-12-15', type: '體育' },
        { id: 'ACT002', name: '冬季養生膳食講座', date: '2026-01-10', type: '教育' },
        { id: 'ACT003', name: '重陽敬老音樂會', date: '2025-10-23', type: '文藝' },
    ];

    // --- 處理函式 ---
    const handleCreateMember = (e) => {
        e.preventDefault();
        const id = e.target.id_number.value;
        const hasLongTermCare = e.target.long_term_care?.checked; // 取得長照資格勾選狀態

        if (members.find(m => m.id === id)) {
            alert('錯誤：此身分證字號已存在，請前往列表進行修改');
            return;
        }
        const newMember = {
            id,
            name: e.target.name.value,
            phone: e.target.phone.value,
            status: 'Inactive',
            address: '未註記',
            disability: hasLongTermCare ? '待評估(已具資格)' : '未註記'
        };
        setMembers([...members, newMember]);
        alert(`新增成功！${hasLongTermCare ? '(已註記長照資格)' : ''}`);
        setViewMode('list');
    };

    const handleCreateDriver = (e) => {
        e.preventDefault();
        const newDriver = {
            id: `D00${drivers.length + 1}`,
            name: e.target.name.value,
            carId: e.target.carId.value,
            group: e.target.group.value,
            area: e.target.area.value,
            status: '正常'
        };
        setDrivers([...drivers, newDriver]);
        alert('司機新增成功！');
        setViewMode('list');
    };

    const filteredDrivers = drivers.filter(d =>
        d.name.includes(searchTerm) || d.carId.includes(searchTerm) || d.group.includes(searchTerm)
    );

    const filteredRides = mockRides.filter(r =>
        rideFilter === 'All' ? true : r.status === rideFilter
    );

    const ListView = () => (
        <div className="space-y-4 text-left">
            <div className="flex justify-between items-center">
                <div className="relative w-64">
                    <input
                        type="text"
                        placeholder={activeModule === 'member' ? "搜尋姓名或身分證..." : "搜尋姓名、車牌或小組..."}
                        className="w-full border p-2 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                <button
                    onClick={() => setViewMode('create')}
                    className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-blue-700"
                >
                    {activeModule === 'member' ? '會員' : '司機'}資料建檔
                </button>
            </div>

            <div className="bg-white rounded-xl shadow border overflow-hidden">
                <table className="w-full text-left text-sm">
                    <thead className="bg-gray-50 border-b">
                        <tr>
                            <th className="p-4">姓名</th>
                            <th className="p-4">{activeModule === 'member' ? '身分證' : '所屬小組 / 車牌'}</th>
                            <th className="p-4">狀態</th>
                            <th className="p-4">操作</th>
                        </tr>
                    </thead>
                    <tbody>
                        {(activeModule === 'member' ? members : filteredDrivers).map(item => (
                            <tr key={item.id} className="border-b hover:bg-gray-50">
                                <td className="p-4 font-medium">{item.name}</td>
                                <td className="p-4 text-gray-500">
                                    {activeModule === 'member' ? item.id : (
                                        <div>
                                            <span className="font-bold text-blue-700">{item.group}</span>
                                            <span className="ml-2 text-xs">({item.carId})</span>
                                        </div>
                                    )}
                                </td>
                                <td className="p-4">
                                    <span className={`px-2 py-1 rounded-full text-xs font-bold ${item.status === 'Active' || item.status === '正常' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                                        }`}>
                                        {item.status}
                                    </span>
                                </td>
                                <td className="p-4 font-bold text-blue-600 cursor-pointer" onClick={() => { setSelectedItem(item); setViewMode('detail'); setActiveTab('info'); }}>檢視</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );

    const DetailView = () => (
        <div className="bg-white rounded-xl shadow-lg overflow-hidden text-left">
            <div className="bg-gray-800 text-white p-6 flex justify-between items-center">
                <div>
                    <h2 className="text-2xl font-bold">{selectedItem.name}</h2>
                    <p className="opacity-70 text-sm">{activeModule === 'member' ? `身分證：${selectedItem.id}` : `車牌：${selectedItem.carId}`}</p>
                </div>
                <button onClick={() => setViewMode('list')} className="text-sm bg-gray-700 px-3 py-1 rounded">返回列表</button>
            </div>

            <div className="flex border-b bg-gray-50">
                <button onClick={() => setActiveTab('info')} className={`px-6 py-3 text-sm font-bold ${activeTab === 'info' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-gray-400'}`}>基本資料</button>
                {activeModule === 'member' && (
                    <>
                        <button onClick={() => setActiveTab('rides')} className={`px-6 py-3 text-sm font-bold ${activeTab === 'rides' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-gray-400'}`}>搭乘紀錄</button>
                        <button onClick={() => setActiveTab('activities')} className={`px-6 py-3 text-sm font-bold ${activeTab === 'activities' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-gray-400'}`}>活動紀錄</button>
                    </>
                )}
            </div>

            <div className="p-8">
                {activeTab === 'info' && (
                    <div className="grid grid-cols-2 gap-6">
                        <div><label className="text-xs text-gray-400 font-bold uppercase">身分與姓名</label>
                            <div className="py-2 border-b font-medium">{selectedItem.name} ({activeModule === 'member' ? selectedItem.id : selectedItem.carId})</div></div>
                        <div><label className="text-xs text-gray-400 font-bold uppercase">目前狀態</label>
                            <select className="w-full border-b py-2 bg-transparent font-medium text-left">
                                <option selected={selectedItem.status === 'Active' || selectedItem.status === '正常'}>Active / 正常</option>
                                <option selected={selectedItem.status === 'Inactive'}>Inactive / 待開通</option>
                                <option selected={selectedItem.status === 'Suspended' || selectedItem.status === '停權'}>Suspended / 停權</option>
                            </select></div>
                        <div><label className="text-xs text-gray-400 font-bold uppercase">聯絡電話</label>
                            <input type="text" defaultValue={selectedItem.phone || '0900-000-000'} className="w-full border-b py-2 outline-none focus:border-blue-500" /></div>

                        {activeModule === 'member' && (
                            <>
                                <div><label className="text-xs text-gray-400 font-bold uppercase">失能等級 (長照註記)</label>
                                    <input type="text" defaultValue={selectedItem.disability || '未評估'} className="w-full border-b py-2 outline-none focus:border-blue-500" /></div>
                                <div className="col-span-2"><label className="text-xs text-gray-400 font-bold uppercase">居住地址</label>
                                    <input type="text" defaultValue={selectedItem.address} className="w-full border-b py-2 outline-none focus:border-blue-500" /></div>
                            </>
                        )}

                        <button onClick={() => alert('資料已同步更新')} className="mt-4 bg-gray-800 text-white px-6 py-2 rounded-lg font-bold">儲存變更</button>
                    </div>
                )}

                {activeTab === 'rides' && (
                    <div className="space-y-4 text-left">
                        <div className="flex justify-between items-center bg-gray-50 p-3 rounded-lg border">
                            <span className="text-sm font-bold text-gray-600">紀錄篩選：</span>
                            <select className="border rounded px-3 py-1 text-sm outline-none bg-white" value={rideFilter} onChange={(e) => setRideFilter(e.target.value)}>
                                <option value="All">全部紀錄</option>
                                <option value="Completed">已完成</option>
                                <option value="Cancelled">已取消</option>
                            </select>
                        </div>
                        <div className="border rounded-xl overflow-hidden shadow-sm bg-white">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-gray-100 border-b">
                                    <tr>
                                        <th className="p-3">訂單編號</th>
                                        <th className="p-3">預約時間</th>
                                        <th className="p-3">起訖點</th>
                                        <th className="p-3">歸屬/實際司機</th>
                                        <th className="p-3">狀態</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y text-left">
                                    {filteredRides.map(ride => (
                                        <tr key={ride.id} className="hover:bg-gray-50 transition">
                                            <td className="p-3 font-mono text-blue-600 font-bold">{ride.id}</td>
                                            <td className="p-3">{ride.time}</td>
                                            <td className="p-3">{ride.start} → {ride.end}</td>
                                            <td className="p-3 text-xs">
                                                <div>歸屬：{ride.driver}</div>
                                                <div className="text-gray-400">執行：{ride.actualDriver}</div>
                                            </td>
                                            <td className="p-3">
                                                <span className={`px-2 py-1 rounded text-xs font-bold ${ride.status === 'Completed' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                                    {ride.status === 'Completed' ? '已完成' : '已取消'}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {activeTab === 'activities' && (
                    <div className="space-y-4">
                        <div className="grid grid-cols-1 gap-3">
                            {mockActivities.map(act => (
                                <div key={act.id} className="flex justify-between items-center p-4 border rounded-xl hover:bg-gray-50 transition shadow-sm bg-white">
                                    <div className="text-left">
                                        <div className="font-bold text-gray-800">{act.name}</div>
                                        <div className="text-sm text-gray-500">日期：{act.date}</div>
                                    </div>
                                    <span className="bg-blue-50 text-blue-600 px-3 py-1 rounded-lg text-xs font-bold">{act.type}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );

    const CreateForm = () => (
        <div className="bg-white p-8 rounded-xl shadow max-w-lg mx-auto text-left">
            <h3 className="text-xl font-bold mb-6 flex items-center">
                {activeModule === 'member' ? '👤 新增會員 (白名單)' : '🚖 新增司機資料'}
            </h3>
            <form onSubmit={activeModule === 'member' ? handleCreateMember : handleCreateDriver} className="space-y-4">
                <div>
                    <label className="text-sm font-bold block mb-1">姓名</label>
                    <input name="name" required className="w-full border p-2 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                {activeModule === 'member' ? (
                    <>
                        <div><label className="text-sm font-bold block mb-1">身分證字號</label>
                            <input name="id_number" required className="w-full border p-2 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="A123456789" /></div>
                        <div><label className="text-sm font-bold block mb-1">手機號碼</label>
                            <input name="phone" required className="w-full border p-2 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="0912-345-678" /></div>

                        {/* 💡 新增功能：勾選長照資格 (Scenario 1) */}
                        <div className="flex items-center space-x-2 py-2 bg-blue-50 p-3 rounded-lg border border-blue-100">
                            <input type="checkbox" name="long_term_care" id="ltc" className="w-4 h-4 text-blue-600 cursor-pointer" />
                            <label htmlFor="ltc" className="text-sm font-bold text-blue-800 cursor-pointer select-none">具備「長照補助資格」</label>
                        </div>
                    </>
                ) : (
                    <>
                        <div><label className="text-sm font-bold block mb-1">車牌號碼</label>
                            <input name="carId" required className="w-full border p-2 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="ABC-1234" /></div>
                        <div className="grid grid-cols-2 gap-4">
                            <div><label className="text-sm font-bold block mb-1">所屬小組</label>
                                <select name="group" className="w-full border p-2 rounded-lg bg-white outline-none">
                                    <option>大安組</option><option>信義組</option><option>北投組</option>
                                </select></div>
                            <div><label className="text-sm font-bold block mb-1">服務地區</label>
                                <input name="area" required className="w-full border p-2 rounded-lg" defaultValue="台北市" /></div>
                        </div>
                    </>
                )}
                <div className="flex space-x-3 pt-4">
                    <button type="submit" className="flex-1 bg-blue-600 text-white py-2 rounded-lg font-bold hover:bg-blue-700 shadow-md transition">確認建檔</button>
                    <button type="button" onClick={() => setViewMode('list')} className="flex-1 bg-gray-100 text-gray-600 py-2 rounded-lg font-bold hover:bg-gray-200 transition">取消</button>
                </div>
            </form>
        </div>
    );

    return (
        <div className="min-h-screen bg-gray-50 flex font-sans text-left">
            <nav className="w-64 bg-slate-900 text-white p-6 flex flex-col sticky top-0 h-screen shadow-xl">
                <h2 className="text-xl font-black mb-10 text-blue-400 uppercase tracking-widest text-left">後台管理</h2>
                <div className="space-y-2">
                    <button onClick={() => { setActiveModule('member'); setViewMode('list'); }} className={`w-full text-left px-4 py-3 rounded-lg transition font-bold ${activeModule === 'member' ? 'bg-blue-600 shadow-lg' : 'text-slate-400 hover:bg-slate-800'}`}>👥 會員資料管理</button>
                    <button onClick={() => { setActiveModule('driver'); setViewMode('list'); }} className={`w-full text-left px-4 py-3 rounded-lg transition font-bold ${activeModule === 'driver' ? 'bg-blue-600 shadow-lg' : 'text-slate-400 hover:bg-slate-800'}`}>🚖 司機名單管理</button>
                </div>
            </nav>
            <main className="flex-1 p-10">
                <header className="mb-8 border-b pb-4 text-left">
                    <h1 className="text-2xl font-black text-slate-800">{activeModule === 'member' ? '會員管理' : '司機管理'}</h1>
                </header>
                {viewMode === 'list' && <ListView />}
                {viewMode === 'create' && <CreateForm />}
                {viewMode === 'detail' && <DetailView />}
            </main>
        </div>
    );
};

export default AdminPanel;