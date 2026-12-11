import React, { useState, useEffect, useMemo } from 'react';
import {
    Users,
    MapPin,
    Plus,
    X,
    Crown,
    Edit3,
    Trash2,
    Check,
    Calendar,
    Clock
} from 'lucide-react';

export default function FleetManagement() {
    // Tab State
    const [activeTab, setActiveTab] = useState('teams'); // 'teams' | 'schedules'

    // ==================== 車隊編組 State ====================
    const MOCK_AREAS = [
        { id: 1, name: "台北市全區" },
        { id: 2, name: "新北市 (板橋/中和/永和)" },
        { id: 3, name: "台中市 (西屯/南屯)" },
    ];

    const [allDrivers, setAllDrivers] = useState([
        { id: 1, name: "王大明", teamId: 101, isLeader: true },
        { id: 2, name: "李小華", teamId: 101, isLeader: false },
        { id: 3, name: "張志豪", teamId: null, isLeader: false },
        { id: 4, name: "陳美秀", teamId: null, isLeader: false },
        { id: 5, name: "林建國", teamId: 102, isLeader: true },
        { id: 6, name: "吳雅婷", teamId: 102, isLeader: false },
        { id: 7, name: "郭富城", teamId: null, isLeader: false },
    ]);

    const [teams, setTeams] = useState([
        { id: 101, name: "台北一隊 (復康專責)", areaId: 1, leaderId: 1, memberIds: [1, 2] },
        { id: 102, name: "台中先鋒隊", areaId: 3, leaderId: 5, memberIds: [5, 6] },
    ]);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingTeamId, setEditingTeamId] = useState(null);
    const [formData, setFormData] = useState({ name: "", areaId: "", leaderId: "", selectedMemberIds: [] });

    // ==================== 行程詳情 State ====================
    const [scheduleDrivers] = useState([
        { id: 1, name: '王小明', phone: '0912-111-111', vehicle: '豐田 Yaris', licensePlate: 'ABC-1234' },
        { id: 2, name: '李美華', phone: '0923-222-222', vehicle: '本田 Fit', licensePlate: 'DEF-5678' },
        { id: 3, name: '陳建宏', phone: '0934-333-333', vehicle: '日產 March', licensePlate: 'GHI-9012' },
        { id: 4, name: '黃佳蓉', phone: '0945-444-444', vehicle: '三菱 Colt Plus', licensePlate: 'JKL-3456' },
        { id: 5, name: '何俊傑', phone: '0956-555-555', vehicle: '馬自達 Mazda2', licensePlate: 'MNO-7890' },
    ]);

    const [selectedDriver, setSelectedDriver] = useState(null);
    const [currentMonth, setCurrentMonth] = useState(new Date());

    const mockSchedules = {
        1: [
            { date: '2025-12-25', time: '14:30', passenger: '張三', from: '台北車站', to: '台北101', status: '已確認' },
            { date: '2025-12-26', time: '09:00', passenger: '李四', from: '內湖', to: '松山機場', status: '已確認' },
            { date: '2025-12-26', time: '15:30', passenger: '王五', from: '新光三越', to: '台大醫院', status: '已確認' },
        ],
        2: [
            { date: '2025-12-25', time: '15:00', passenger: '黃七', from: '火車站', to: '首都飯店', status: '已確認' },
            { date: '2025-12-26', time: '11:00', passenger: '林八', from: '東門站', to: '信義誠品', status: '已確認' },
        ],
        3: [
            { date: '2025-12-25', time: '16:30', passenger: '張九', from: '忠孝復興', to: '南京復興', status: '已確認' },
            { date: '2025-12-27', time: '14:00', passenger: '李十', from: '永康街', to: '市政府', status: '待確認' },
        ],
        4: [{ date: '2025-12-26', time: '13:00', passenger: '陳十二', from: '西門町', to: '龍山寺', status: '已確認' }],
        5: [
            { date: '2025-12-25', time: '17:00', passenger: '黃十三', from: '大安森林公園', to: '公館', status: '已確認' },
            { date: '2025-12-27', time: '11:30', passenger: '林十四', from: '信義路', to: '寧夏夜市', status: '已確認' },
        ],
    };

    useEffect(() => {
        if (scheduleDrivers.length > 0 && !selectedDriver) {
            setSelectedDriver(scheduleDrivers[0]);
        }
    }, [scheduleDrivers, selectedDriver]);

    // ==================== 車隊編組 Functions ====================
    const openModal = (team = null) => {
        if (team) {
            setEditingTeamId(team.id);
            setFormData({ name: team.name, areaId: team.areaId, leaderId: team.leaderId, selectedMemberIds: [...team.memberIds] });
        } else {
            setEditingTeamId(null);
            setFormData({ name: "", areaId: "", leaderId: "", selectedMemberIds: [] });
        }
        setIsModalOpen(true);
    };

    const toggleMember = (driverId) => {
        setFormData(prev => {
            const isSelected = prev.selectedMemberIds.includes(driverId);
            let newIds = isSelected ? prev.selectedMemberIds.filter(id => id !== driverId) : [...prev.selectedMemberIds, driverId];
            if (isSelected && prev.leaderId === driverId) return { ...prev, selectedMemberIds: newIds, leaderId: "" };
            return { ...prev, selectedMemberIds: newIds };
        });
    };

    const handleSave = () => {
        if (!formData.name.trim()) return alert("請輸入車隊名稱");
        if (!formData.areaId) return alert("請選擇服務區域");
        if (formData.selectedMemberIds.length === 0) return alert("請至少選擇一位隊員");
        if (!formData.leaderId) return alert("請指定一位組長");

        if (editingTeamId) {
            setTeams(prev => prev.map(t => t.id === editingTeamId ? { ...t, name: formData.name, areaId: Number(formData.areaId), leaderId: Number(formData.leaderId), memberIds: formData.selectedMemberIds } : t));
            updateDriverStatuses(editingTeamId, formData.selectedMemberIds, Number(formData.leaderId));
        } else {
            const newId = Date.now();
            setTeams([...teams, { id: newId, name: formData.name, areaId: Number(formData.areaId), leaderId: Number(formData.leaderId), memberIds: formData.selectedMemberIds }]);
            updateDriverStatuses(newId, formData.selectedMemberIds, Number(formData.leaderId));
        }
        setIsModalOpen(false);
    };

    const updateDriverStatuses = (teamId, memberIds, leaderId) => {
        setAllDrivers(prev => prev.map(d => {
            if (memberIds.includes(d.id)) return { ...d, teamId, isLeader: d.id === leaderId };
            if (d.teamId === teamId && !memberIds.includes(d.id)) return { ...d, teamId: null, isLeader: false };
            return d;
        }));
    };

    const handleDeleteTeam = (id) => {
        if (!window.confirm("確定解散此車隊？")) return;
        setTeams(prev => prev.filter(t => t.id !== id));
        setAllDrivers(prev => prev.map(d => d.teamId === id ? { ...d, teamId: null, isLeader: false } : d));
    };

    const availableDriversForSelect = useMemo(() => allDrivers.filter(d => d.teamId === null || d.teamId === editingTeamId), [allDrivers, editingTeamId]);

    // ==================== 行程詳情 Functions ====================
    const getDaysInMonth = (date) => new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
    const getFirstDayOfMonth = (date) => new Date(date.getFullYear(), date.getMonth(), 1).getDay();

    const getSchedulesForDate = (day) => {
        if (!selectedDriver) return [];
        const schedules = mockSchedules[selectedDriver.id] || [];
        const dateStr = `${currentMonth.getFullYear()}-${String(currentMonth.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        return schedules.filter(s => s.date === dateStr);
    };

    const generateCalendar = () => {
        const daysInMonth = getDaysInMonth(currentMonth);
        const firstDay = getFirstDayOfMonth(currentMonth);
        const days = [];
        for (let i = 0; i < firstDay; i++) days.push(null);
        for (let i = 1; i <= daysInMonth; i++) days.push(i);
        return days;
    };

    const calendarDays = generateCalendar();
    const monthName = currentMonth.toLocaleString('zh-TW', { year: 'numeric', month: 'long' });

    return (
        <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
            <main className="max-w-7xl mx-auto px-6 py-10">
                {/* 頁面標題 */}
                <div className="mb-6">
                    <h1 className="text-3xl font-bold tracking-tight text-slate-900">車隊管理</h1>
                    <p className="mt-2 text-slate-600">管理車隊編組和查看司機行程詳情</p>
                </div>

                {/* Tab 切換 */}
                <div className="mb-8">
                    <div className="inline-flex bg-slate-100 p-1.5 rounded-xl gap-1">
                        <button
                            onClick={() => setActiveTab('teams')}
                            className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold transition-all ${activeTab === 'teams' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                        >
                            <Users size={18} />
                            車隊編組
                        </button>
                        <button
                            onClick={() => setActiveTab('schedules')}
                            className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold transition-all ${activeTab === 'schedules' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                        >
                            <Calendar size={18} />
                            行程詳情
                        </button>
                    </div>
                </div>

                {/* ==================== 車隊編組 Tab ==================== */}
                {activeTab === 'teams' && (
                    <div className="animate-in fade-in slide-in-from-left-4 duration-300">
                        <div className="flex items-center justify-between mb-6">
                            <p className="text-slate-600">分配司機至特定車隊，並指派服務範圍與組長</p>
                            <button onClick={() => openModal()} className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 shadow-sm">
                                <Plus size={16} />
                                建立新車隊
                            </button>
                        </div>

                        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                            {teams.map(team => {
                                const areaName = MOCK_AREAS.find(a => a.id === team.areaId)?.name || "未知區域";
                                const leader = allDrivers.find(d => d.id === team.leaderId);
                                return (
                                    <div key={team.id} className="flex flex-col rounded-xl border border-slate-200 bg-white shadow-sm hover:shadow-md transition-all">
                                        <div className="border-b border-slate-100 p-5 pb-4">
                                            <div className="flex justify-between items-start mb-2">
                                                <span className="inline-flex items-center rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
                                                    <MapPin size={12} className="mr-1" />{areaName}
                                                </span>
                                                <div className="flex gap-1">
                                                    <button onClick={() => openModal(team)} className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded"><Edit3 size={16} /></button>
                                                    <button onClick={() => handleDeleteTeam(team.id)} className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded"><Trash2 size={16} /></button>
                                                </div>
                                            </div>
                                            <h3 className="text-lg font-bold text-slate-800">{team.name}</h3>
                                        </div>
                                        <div className="p-5 pt-4 space-y-4">
                                            <div className="flex items-center gap-3 rounded-lg bg-amber-50 p-3 border border-amber-100">
                                                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-100 text-amber-600"><Crown size={20} /></div>
                                                <div>
                                                    <p className="text-xs font-medium text-amber-600/80">車隊組長</p>
                                                    <p className="text-sm font-bold text-slate-900">{leader?.name || "未指派"}</p>
                                                </div>
                                            </div>
                                            <div className="flex items-center justify-between text-sm">
                                                <div className="flex items-center gap-2 text-slate-600"><Users size={16} /><span>隊員人數</span></div>
                                                <span className="font-semibold text-slate-900">{team.memberIds.length} 人</span>
                                            </div>
                                            <div className="flex -space-x-2 overflow-hidden pt-2">
                                                {team.memberIds.slice(0, 5).map(mId => {
                                                    const mName = allDrivers.find(d => d.id === mId)?.name[0];
                                                    return <div key={mId} className="h-8 w-8 rounded-full ring-2 ring-white bg-slate-200 flex items-center justify-center text-xs font-medium text-slate-600">{mName}</div>;
                                                })}
                                                {team.memberIds.length > 5 && <div className="h-8 w-8 rounded-full ring-2 ring-white bg-slate-100 flex items-center justify-center text-xs font-medium text-slate-500">+{team.memberIds.length - 5}</div>}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* ==================== 行程詳情 Tab ==================== */}
                {activeTab === 'schedules' && (
                    <div className="animate-in fade-in slide-in-from-right-4 duration-300">
                        <div className="grid gap-8 lg:grid-cols-4">
                            {/* 司機列表 */}
                            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm h-fit">
                                <h2 className="mb-4 text-sm font-bold text-slate-500 uppercase tracking-wider">選擇司機</h2>
                                <div className="space-y-2">
                                    {scheduleDrivers.map(driver => (
                                        <button
                                            key={driver.id}
                                            onClick={() => setSelectedDriver(driver)}
                                            className={`w-full text-left px-4 py-3 rounded-lg transition-colors ${selectedDriver?.id === driver.id ? 'bg-blue-50 text-blue-900 border border-blue-200' : 'bg-slate-50 text-slate-900 border border-slate-100 hover:bg-slate-100'}`}
                                        >
                                            <p className="font-semibold">{driver.name}</p>
                                            <p className="text-xs text-slate-500">{driver.licensePlate}</p>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* 日曆和行程 */}
                            <div className="lg:col-span-3 space-y-6">
                                {selectedDriver && (
                                    <>
                                        {/* 司機信息卡 */}
                                        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                                            <h3 className="text-lg font-bold text-slate-900 mb-3">{selectedDriver.name} 的行程</h3>
                                            <div className="grid gap-4 sm:grid-cols-2 text-sm">
                                                <div><span className="text-slate-500">電話：</span><span className="font-medium text-slate-900">{selectedDriver.phone}</span></div>
                                                <div><span className="text-slate-500">車輛：</span><span className="font-medium text-slate-900">{selectedDriver.vehicle}</span></div>
                                            </div>
                                        </div>

                                        {/* 日曆 */}
                                        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                                            <div className="mb-4 flex items-center justify-between">
                                                <h3 className="text-lg font-semibold text-slate-900">{monthName}</h3>
                                                <div className="flex gap-2">
                                                    <button onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1))} className="px-3 py-1 rounded-md border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm">← 上月</button>
                                                    <button onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1))} className="px-3 py-1 rounded-md border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm">下月 →</button>
                                                </div>
                                            </div>
                                            <div className="mb-2 grid grid-cols-7 gap-2 text-center text-xs font-semibold text-slate-500">
                                                <div>日</div><div>一</div><div>二</div><div>三</div><div>四</div><div>五</div><div>六</div>
                                            </div>
                                            <div className="grid grid-cols-7 gap-2">
                                                {calendarDays.map((day, index) => {
                                                    if (day === null) return <div key={`empty-${index}`} className="aspect-square" />;
                                                    const schedules = getSchedulesForDate(day);
                                                    return (
                                                        <div key={day} className={`aspect-square rounded-lg border-2 p-1 text-center flex flex-col items-center justify-center ${schedules.length > 0 ? 'border-blue-400 bg-blue-50' : 'border-slate-100 bg-white hover:border-slate-200'}`}>
                                                            <p className="text-sm font-semibold text-slate-900">{day}</p>
                                                            {schedules.length > 0 && <p className="text-[10px] text-blue-600 font-medium">{schedules.length}趟</p>}
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>

                                        {/* 行程列表 */}
                                        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                                            <h3 className="mb-4 text-sm font-bold text-slate-500 uppercase tracking-wider">本月行程列表</h3>
                                            {!mockSchedules[selectedDriver.id]?.length ? (
                                                <p className="text-slate-400 text-center py-8">暫無行程</p>
                                            ) : (
                                                <div className="space-y-3">
                                                    {mockSchedules[selectedDriver.id]?.map((schedule, idx) => (
                                                        <div key={idx} className="border border-slate-100 rounded-lg p-4 hover:shadow-sm transition-shadow">
                                                            <div className="flex items-start justify-between mb-2">
                                                                <div>
                                                                    <p className="font-semibold text-slate-900">{schedule.date} {schedule.time}</p>
                                                                    <p className="text-sm text-slate-500">乘客：{schedule.passenger}</p>
                                                                </div>
                                                                <span className={`text-xs font-semibold px-2 py-1 rounded-full ${schedule.status === '已確認' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>{schedule.status}</span>
                                                            </div>
                                                            <div className="flex items-center gap-2 text-sm text-slate-600">
                                                                <MapPin size={14} />{schedule.from} <span className="text-slate-300">→</span> {schedule.to}
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </main>

            {/* ==================== 車隊編輯 Modal ==================== */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
                    <div className="w-full max-w-2xl flex flex-col max-h-[90vh] rounded-2xl bg-white shadow-2xl">
                        <div className="flex items-center justify-between border-b border-slate-100 p-6">
                            <h2 className="text-xl font-bold text-slate-900">{editingTeamId ? "編輯車隊資訊" : "建立新車隊"}</h2>
                            <button onClick={() => setIsModalOpen(false)} className="rounded-full p-1 text-slate-400 hover:bg-slate-100"><X size={20} /></button>
                        </div>

                        <div className="p-6 overflow-y-auto space-y-6">
                            <div className="grid gap-6 md:grid-cols-2">
                                <div className="space-y-2">
                                    <label className="text-sm font-semibold text-slate-700">車隊名稱</label>
                                    <input type="text" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} placeholder="例如：台北一隊" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 outline-none" />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-semibold text-slate-700">服務區域</label>
                                    <select value={formData.areaId} onChange={(e) => setFormData({ ...formData, areaId: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 outline-none">
                                        <option value="">請選擇區域...</option>
                                        {MOCK_AREAS.map(area => <option key={area.id} value={area.id}>{area.name}</option>)}
                                    </select>
                                </div>
                            </div>

                            <div className="space-y-3">
                                <div className="flex justify-between items-center">
                                    <label className="text-sm font-semibold text-slate-700">選擇隊員 <span className="text-xs font-normal text-slate-500">(可多選)</span></label>
                                    <span className="text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded-full">已選 {formData.selectedMemberIds.length} 人</span>
                                </div>
                                <div className="h-48 rounded-lg border border-slate-200 bg-slate-50 p-2 overflow-y-auto grid grid-cols-2 gap-2">
                                    {availableDriversForSelect.length === 0 ? (
                                        <div className="col-span-2 text-center text-slate-400 py-10 text-sm">沒有可用的閒置司機</div>
                                    ) : (
                                        availableDriversForSelect.map(driver => {
                                            const isSelected = formData.selectedMemberIds.includes(driver.id);
                                            return (
                                                <div key={driver.id} onClick={() => toggleMember(driver.id)} className={`flex items-center gap-3 p-2 rounded-md cursor-pointer border transition-all ${isSelected ? "bg-blue-50 border-blue-200" : "bg-white border-transparent hover:border-slate-300"}`}>
                                                    <div className={`flex h-5 w-5 items-center justify-center rounded border ${isSelected ? "bg-blue-600 border-blue-600 text-white" : "border-slate-300 bg-white"}`}>
                                                        {isSelected && <Check size={14} />}
                                                    </div>
                                                    <span className={`text-sm ${isSelected ? "font-semibold text-blue-800" : "text-slate-700"}`}>{driver.name}</span>
                                                </div>
                                            );
                                        })
                                    )}
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-slate-700 flex items-center gap-2"><Crown size={16} className="text-amber-500" />指派組長</label>
                                <select value={formData.leaderId} onChange={(e) => setFormData({ ...formData, leaderId: e.target.value })} disabled={formData.selectedMemberIds.length === 0} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 outline-none disabled:bg-slate-100 disabled:text-slate-400">
                                    <option value="">{formData.selectedMemberIds.length === 0 ? "請先勾選上方隊員" : "請從隊員中選擇一位組長..."}</option>
                                    {allDrivers.filter(d => formData.selectedMemberIds.includes(d.id)).map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                                </select>
                            </div>
                        </div>

                        <div className="flex justify-end gap-3 border-t border-slate-100 p-6 bg-slate-50 rounded-b-2xl">
                            <button onClick={() => setIsModalOpen(false)} className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">取消</button>
                            <button onClick={handleSave} className="rounded-lg bg-blue-600 px-6 py-2 text-sm font-medium text-white hover:bg-blue-700 shadow-sm">儲存設定</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
