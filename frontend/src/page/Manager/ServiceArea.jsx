import React, { useState } from 'react';
import { MapPin, Plus, X, Trash2, Building2 } from 'lucide-react';

export default function ServiceArea() {
  // 模擬初始資料
  const [areas, setAreas] = useState([
    {
      id: 1,
      city: "台北市",
      districts: ["信義區", "大安區", "中正區", "中山區", "松山區"]
    },
    {
      id: 2,
      city: "新北市",
      districts: ["板橋區", "新店區", "中和區", "永和區"]
    }
  ]);

  // Modal 控制與表單狀態
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newCity, setNewCity] = useState("");
  const [currentDistrict, setCurrentDistrict] = useState("");
  const [tempDistricts, setTempDistricts] = useState([]);

  // 開啟 Modal
  const openModal = () => {
    setNewCity("");
    setTempDistricts([]);
    setCurrentDistrict("");
    setIsModalOpen(true);
  };

  // 加入行政區 (標籤)
  const handleAddTempDistrict = (e) => {
    e.preventDefault(); // 防止表單提交
    if (currentDistrict.trim() && !tempDistricts.includes(currentDistrict.trim())) {
      setTempDistricts([...tempDistricts, currentDistrict.trim()]);
      setCurrentDistrict("");
    }
  };

  // 移除暫存的行政區標籤
  const handleRemoveTempDistrict = (indexToRemove) => {
    setTempDistricts(tempDistricts.filter((_, index) => index !== indexToRemove));
  };

  // 儲存新的服務區域
  const handleSaveArea = () => {
    if (!newCity.trim()) {
      alert("請輸入縣市名稱");
      return;
    }
    if (tempDistricts.length === 0) {
      alert("請至少新增一個行政區");
      return;
    }

    const newArea = {
      id: Date.now(), // 簡單產生 ID
      city: newCity.trim(),
      districts: tempDistricts
    };

    setAreas([...areas, newArea]);
    setIsModalOpen(false);
  };

  // 刪除整個縣市區域
  const handleDeleteArea = (id) => {
    if (window.confirm("確定要刪除此服務區域嗎？")) {
      setAreas(areas.filter(area => area.id !== id));
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="mx-auto max-w-5xl">
        
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">服務區域管理</h1>
            <p className="mt-1 text-slate-500">設定平台提供服務的縣市與行政區範圍</p>
          </div>
          <button
            onClick={openModal}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors shadow-sm"
          >
            <Plus className="h-4 w-4" />
            新增服務區域
          </button>
        </div>

        {/* 區域列表 Grid */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {areas.map((area) => (
            <div key={area.id} className="group relative flex flex-col rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:shadow-md">
              {/* 縣市標題 */}
              <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2">
                  <div className="rounded-full bg-blue-100 p-2 text-blue-600">
                    <Building2 className="h-5 w-5" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-800">{area.city}</h3>
                </div>
                <button 
                  onClick={() => handleDeleteArea(area.id)}
                  className="rounded-full p-2 text-slate-400 hover:bg-red-50 hover:text-red-500 transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              {/* 行政區列表 */}
              <div className="flex flex-wrap gap-2">
                {area.districts.map((district, idx) => (
                  <span 
                    key={idx} 
                    className="inline-flex items-center rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 border border-slate-200"
                  >
                    <MapPin className="mr-1 h-3 w-3 text-slate-400" />
                    {district}
                  </span>
                ))}
              </div>

              {/* 底部統計 */}
              <div className="mt-auto pt-4 text-xs text-slate-400">
                共 {area.districts.length} 個服務行政區
              </div>
            </div>
          ))}

          {/* 若無資料顯示提示 */}
          {areas.length === 0 && (
            <div className="col-span-full flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 py-12 text-center">
              <div className="rounded-full bg-slate-200 p-4 mb-3">
                <MapPin className="h-6 w-6 text-slate-400" />
              </div>
              <h3 className="text-lg font-medium text-slate-900">目前沒有服務區域</h3>
              <p className="text-slate-500">點擊右上角按鈕新增第一個區域</p>
            </div>
          )}
        </div>
      </div>

      {/* 新增區域 Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl animate-in fade-in zoom-in duration-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 p-6">
              <h2 className="text-xl font-bold text-slate-900">新增服務區域</h2>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-6">
              {/* 縣市輸入 */}
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">
                  縣市名稱
                </label>
                <input
                  type="text"
                  placeholder="例如：台中市"
                  value={newCity}
                  onChange={(e) => setNewCity(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              {/* 行政區輸入 (Tag System) */}
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700 flex justify-between">
                  <span>新增行政區</span>
                  <span className="text-xs font-normal text-slate-400">輸入後按 Enter 加入</span>
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="例如：西屯區"
                    value={currentDistrict}
                    onChange={(e) => setCurrentDistrict(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleAddTempDistrict(e)}
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                  <button
                    onClick={handleAddTempDistrict}
                    type="button"
                    className="rounded-lg bg-slate-100 px-3 py-2 text-slate-600 hover:bg-slate-200 transition-colors"
                  >
                    <Plus className="h-5 w-5" />
                  </button>
                </div>

                {/* 已加入的標籤顯示區 */}
                <div className="min-h-[60px] rounded-lg border border-slate-200 bg-slate-50 p-3 flex flex-wrap gap-2 content-start">
                  {tempDistricts.length === 0 ? (
                    <span className="text-xs text-slate-400">尚未加入任何行政區...</span>
                  ) : (
                    tempDistricts.map((dist, idx) => (
                      <span key={idx} className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2.5 py-1 text-xs font-medium text-blue-700">
                        {dist}
                        <button 
                          onClick={() => handleRemoveTempDistrict(idx)}
                          className="rounded-full hover:bg-blue-200 p-0.5"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex justify-end gap-3 border-t border-slate-100 p-6 bg-slate-50 rounded-b-2xl">
              <button
                onClick={() => setIsModalOpen(false)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                取消
              </button>
              <button
                onClick={handleSaveArea}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 shadow-sm"
              >
                確認儲存
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}