import React, { useState, useMemo } from 'react';
import { 
  Users, 
  MapPin, 
  Plus, 
  X, 
  Crown, 
  Edit3, 
  Trash2, 
  Check, 
  Search 
} from 'lucide-react';

export default function TeamArrangement() {
  // --- 模擬資料 (Mock Data) ---
  
  // 1. 服務區域 (來自 ServiceAreas 表)
  const MOCK_AREAS = [
    { id: 1, name: "台北市全區" },
    { id: 2, name: "新北市 (板橋/中和/永和)" },
    { id: 3, name: "台中市 (西屯/南屯)" },
  ];

  // 2. 所有司機 (來自 DriverProfile + Users 表)
  // teamId: null 代表尚未加入任何車隊
  const [allDrivers, setAllDrivers] = useState([
    { id: 1, name: "王大明", teamId: 101, isLeader: true },
    { id: 2, name: "李小華", teamId: 101, isLeader: false },
    { id: 3, name: "張志豪", teamId: null, isLeader: false },
    { id: 4, name: "陳美秀", teamId: null, isLeader: false },
    { id: 5, name: "林建國", teamId: 102, isLeader: true },
    { id: 6, name: "吳雅婷", teamId: 102, isLeader: false },
    { id: 7, name: "郭富城", teamId: null, isLeader: false },
  ]);

  // 3. 現有車隊 (來自 Teams 表)
  const [teams, setTeams] = useState([
    { 
      id: 101, 
      name: "台北一隊 (復康專責)", 
      areaId: 1, 
      leaderId: 1,
      memberIds: [1, 2] 
    },
    { 
      id: 102, 
      name: "台中先鋒隊", 
      areaId: 3, 
      leaderId: 5,
      memberIds: [5, 6] 
    },
  ]);

  // --- Modal 狀態 ---
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTeamId, setEditingTeamId] = useState(null); // null = 新增模式
  
  // 表單暫存資料
  const [formData, setFormData] = useState({
    name: "",
    areaId: "",
    leaderId: "",
    selectedMemberIds: []
  });

  // --- 操作邏輯 ---

  // 開啟 Modal (新增或編輯)
  const openModal = (team = null) => {
    if (team) {
      // 編輯模式
      setEditingTeamId(team.id);
      setFormData({
        name: team.name,
        areaId: team.areaId,
        leaderId: team.leaderId,
        selectedMemberIds: [...team.memberIds]
      });
    } else {
      // 新增模式
      setEditingTeamId(null);
      setFormData({
        name: "",
        areaId: "",
        leaderId: "",
        selectedMemberIds: []
      });
    }
    setIsModalOpen(true);
  };

  // 處理成員勾選
  const toggleMember = (driverId) => {
    setFormData(prev => {
      const currentIds = prev.selectedMemberIds;
      const isSelected = currentIds.includes(driverId);
      
      let newIds;
      if (isSelected) {
        newIds = currentIds.filter(id => id !== driverId);
        // 如果移除的人剛好是組長，把組長欄位清空
        if (prev.leaderId === driverId) {
          return { ...prev, selectedMemberIds: newIds, leaderId: "" };
        }
      } else {
        newIds = [...currentIds, driverId];
      }
      return { ...prev, selectedMemberIds: newIds };
    });
  };

  // 儲存車隊
  const handleSave = () => {
    // 驗證
    if (!formData.name.trim()) return alert("請輸入車隊名稱");
    if (!formData.areaId) return alert("請選擇服務區域");
    if (formData.selectedMemberIds.length === 0) return alert("請至少選擇一位隊員");
    if (!formData.leaderId) return alert("請指定一位組長");

    if (editingTeamId) {
      // 更新現有車隊
      setTeams(prev => prev.map(t => 
        t.id === editingTeamId 
          ? { ...t, name: formData.name, areaId: Number(formData.areaId), leaderId: Number(formData.leaderId), memberIds: formData.selectedMemberIds }
          : t
      ));
      
      // 更新司機狀態 (將舊隊員釋放，將新隊員綁定)
      // 這裡簡化處理：實際專案應該由後端處理 Transaction
      updateDriverStatuses(editingTeamId, formData.selectedMemberIds, Number(formData.leaderId));

    } else {
      // 建立新車隊
      const newId = Date.now();
      const newTeam = {
        id: newId,
        name: formData.name,
        areaId: Number(formData.areaId),
        leaderId: Number(formData.leaderId),
        memberIds: formData.selectedMemberIds
      };
      setTeams([...teams, newTeam]);
      updateDriverStatuses(newId, formData.selectedMemberIds, Number(formData.leaderId));
    }

    setIsModalOpen(false);
  };

  // 輔助：更新司機列表的 teamId 和 isLeader 狀態 (純前端模擬)
  const updateDriverStatuses = (teamId, memberIds, leaderId) => {
    setAllDrivers(prev => prev.map(d => {
      // 如果這個司機在這次的成員名單中
      if (memberIds.includes(d.id)) {
        return { ...d, teamId: teamId, isLeader: d.id === leaderId };
      }
      // 如果這個司機原本是這隊的，但現在被移除了 -> 變成自由身
      if (d.teamId === teamId && !memberIds.includes(d.id)) {
        return { ...d, teamId: null, isLeader: false };
      }
      return d;
    }));
  };

  const handleDeleteTeam = (id) => {
    if (!window.confirm("確定解散此車隊？所有隊員將恢復為無歸屬狀態。")) return;
    setTeams(prev => prev.filter(t => t.id !== id));
    // 釋放隊員
    setAllDrivers(prev => prev.map(d => d.teamId === id ? { ...d, teamId: null, isLeader: false } : d));
  };

  // 取得可用於選擇的司機列表 (包含：無歸屬的 + 當前正在編輯的車隊成員)
  const availableDriversForSelect = useMemo(() => {
    return allDrivers.filter(d => d.teamId === null || d.teamId === editingTeamId);
  }, [allDrivers, editingTeamId]);

  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="mx-auto max-w-6xl">
        
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">車隊編組管理</h1>
            <p className="mt-1 text-slate-500">分配司機至特定車隊，並指派服務範圍與組長</p>
          </div>
          <button
            onClick={() => openModal()}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors shadow-sm"
          >
            <Plus className="h-4 w-4" />
            建立新車隊
          </button>
        </div>

        {/* Team Cards Grid */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {teams.map(team => {
            const areaName = MOCK_AREAS.find(a => a.id === team.areaId)?.name || "未知區域";
            const leader = allDrivers.find(d => d.id === team.leaderId);
            const memberCount = team.memberIds.length;

            return (
              <div key={team.id} className="group relative flex flex-col rounded-xl border border-slate-200 bg-white shadow-sm hover:shadow-md transition-all">
                {/* Card Header */}
                <div className="border-b border-slate-100 p-5 pb-4">
                  <div className="flex justify-between items-start mb-2">
                    <span className="inline-flex items-center rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
                      <MapPin className="mr-1 h-3 w-3" />
                      {areaName}
                    </span>
                    <div className="flex gap-1">
                      <button onClick={() => openModal(team)} className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors">
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button onClick={() => handleDeleteTeam(team.id)} className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <h3 className="text-lg font-bold text-slate-800">{team.name}</h3>
                </div>

                {/* Card Body */}
                <div className="p-5 pt-4 space-y-4">
                  {/* Leader */}
                  <div className="flex items-center gap-3 rounded-lg bg-amber-50 p-3 border border-amber-100">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-100 text-amber-600">
                      <Crown className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-amber-600/80">車隊組長</p>
                      <p className="text-sm font-bold text-slate-900">{leader?.name || "未指派"}</p>
                    </div>
                  </div>

                  {/* Members Summary */}
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2 text-slate-600">
                      <Users className="h-4 w-4" />
                      <span>隊員人數</span>
                    </div>
                    <span className="font-semibold text-slate-900">{memberCount} 人</span>
                  </div>
                  
                  {/* Members Avatars preview */}
                  <div className="flex -space-x-2 overflow-hidden pt-2">
                    {team.memberIds.slice(0, 5).map(mId => {
                      const mName = allDrivers.find(d => d.id === mId)?.name[0];
                      return (
                        <div key={mId} className="h-8 w-8 rounded-full ring-2 ring-white bg-slate-200 flex items-center justify-center text-xs font-medium text-slate-600">
                          {mName}
                        </div>
                      );
                    })}
                    {memberCount > 5 && (
                      <div className="h-8 w-8 rounded-full ring-2 ring-white bg-slate-100 flex items-center justify-center text-xs font-medium text-slate-500">
                        +{memberCount - 5}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* --- Create/Edit Modal --- */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-2xl flex flex-col max-h-[90vh] rounded-2xl bg-white shadow-2xl">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 p-6 shrink-0">
              <h2 className="text-xl font-bold text-slate-900">
                {editingTeamId ? "編輯車隊資訊" : "建立新車隊"}
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="rounded-full p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Scrollable Body */}
            <div className="p-6 overflow-y-auto space-y-6">
              
              {/* 1. 基本資訊 */}
              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700">車隊名稱</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    placeholder="例如：台北一隊"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700">服務區域</label>
                  <select
                    value={formData.areaId}
                    onChange={(e) => setFormData({...formData, areaId: e.target.value})}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="">請選擇區域...</option>
                    {MOCK_AREAS.map(area => (
                      <option key={area.id} value={area.id}>{area.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="border-t border-slate-100 my-2"></div>

              {/* 2. 選擇隊員 */}
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <label className="text-sm font-semibold text-slate-700">
                    選擇隊員 <span className="text-xs font-normal text-slate-500">(可多選)</span>
                  </label>
                  <span className="text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded-full">
                    已選 {formData.selectedMemberIds.length} 人
                  </span>
                </div>
                
                {/* Driver List Box */}
                <div className="h-48 rounded-lg border border-slate-200 bg-slate-50 p-2 overflow-y-auto grid grid-cols-2 gap-2">
                  {availableDriversForSelect.length === 0 ? (
                    <div className="col-span-2 text-center text-slate-400 py-10 text-sm">
                      沒有可用的閒置司機
                    </div>
                  ) : (
                    availableDriversForSelect.map(driver => {
                      const isSelected = formData.selectedMemberIds.includes(driver.id);
                      return (
                        <div 
                          key={driver.id}
                          onClick={() => toggleMember(driver.id)}
                          className={`flex items-center gap-3 p-2 rounded-md cursor-pointer border transition-all ${
                            isSelected 
                              ? "bg-blue-50 border-blue-200 shadow-sm" 
                              : "bg-white border-transparent hover:border-slate-300"
                          }`}
                        >
                          <div className={`flex h-5 w-5 items-center justify-center rounded border ${isSelected ? "bg-blue-600 border-blue-600 text-white" : "border-slate-300 bg-white"}`}>
                            {isSelected && <Check className="h-3.5 w-3.5" />}
                          </div>
                          <span className={`text-sm ${isSelected ? "font-semibold text-blue-800" : "text-slate-700"}`}>
                            {driver.name}
                          </span>
                        </div>
                      )
                    })
                  )}
                </div>
              </div>

              {/* 3. 指派組長 */}
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                  <Crown className="w-4 h-4 text-amber-500" />
                  指派組長
                </label>
                <select
                  value={formData.leaderId}
                  onChange={(e) => setFormData({...formData, leaderId: e.target.value})}
                  disabled={formData.selectedMemberIds.length === 0}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:bg-slate-100 disabled:text-slate-400"
                >
                  <option value="">
                    {formData.selectedMemberIds.length === 0 ? "請先勾選上方隊員" : "請從隊員中選擇一位組長..."}
                  </option>
                  {/* 只顯示已勾選的成員 */}
                  {allDrivers
                    .filter(d => formData.selectedMemberIds.includes(d.id))
                    .map(d => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>

            </div>

            {/* Modal Footer */}
            <div className="flex justify-end gap-3 border-t border-slate-100 p-6 bg-slate-50 rounded-b-2xl shrink-0">
              <button
                onClick={() => setIsModalOpen(false)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                取消
              </button>
              <button
                onClick={handleSave}
                className="rounded-lg bg-blue-600 px-6 py-2 text-sm font-medium text-white hover:bg-blue-700 shadow-sm"
              >
                儲存設定
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}