import React, { useState, useEffect } from "react";
import { MapPin, Plus, Map, Edit3, Trash2, X } from "lucide-react";
import LocationPicker from "../LocationPicker";
import { parseLocationStr } from "../../utils/reservationUtils";

export default function LocationManager({ locations, passengers, onSaveLocation, onDeleteLocation }) {
  const [showForm, setShowForm] = useState(false);
  const [editingLoc, setEditingLoc] = useState(null);
  const [newLoc, setNewLoc] = useState({ passenger: '', name: '', address: '', detail: '', lat: null, lng: null });
  const [showMap, setShowMap] = useState(false);

  // Default the passenger selection if there's only one passenger or if it's unset
  useEffect(() => {
    if (!newLoc.passenger && passengers && passengers.length > 0) {
      setNewLoc(prev => ({ ...prev, passenger: passengers[0].passenger_id }));
    }
  }, [passengers, newLoc.passenger]);

  const cardStyle = "bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-100 transition-all";
  const btnSecondary = "flex items-center justify-center gap-2 text-xs font-black bg-slate-900 text-white px-5 py-3 rounded-2xl hover:bg-indigo-600 hover:shadow-lg hover:shadow-indigo-100 transition-all active:scale-95";
  const inputStyle = "w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-blue-400 focus:ring-4 focus:ring-blue-50 text-sm font-medium transition-all rounded-2xl p-4 outline-none";
  const labelStyle = "text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block ml-1";

  const getPassengerName = (passengerId) => {
    if (!passengers) return `乘客 #${passengerId}`;
    const p = passengers.find(x => String(x.passenger_id) === String(passengerId));
    return p ? p.passenger_name : `乘客 #${passengerId}`;
  };

  const handleEdit = (loc) => {
    setEditingLoc(loc);
    setNewLoc({
      passenger: loc.passenger || (passengers && passengers[0]?.passenger_id) || "",
      name: loc.name,
      address: loc.address,
      detail: loc.detail || '',
      lat: loc.lat,
      lng: loc.lng
    });
    setShowForm(true);
  };

  const handleSave = () => {
    if (!newLoc.passenger) {
      alert("請選擇乘客");
      return;
    }
    onSaveLocation(newLoc, editingLoc?.location_id || editingLoc?.id);
    setShowForm(false);
    setEditingLoc(null);
    setNewLoc({
      passenger: (passengers && passengers[0]?.passenger_id) || '',
      name: '',
      address: '',
      detail: '',
      lat: null,
      lng: null
    });
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className={cardStyle}>
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-black text-slate-800 flex items-center gap-3">
              <MapPin className="text-blue-600" size={28} /> 常用地點
            </h2>
            <p className="text-xs font-bold text-slate-400 mt-1 ml-10">設定常用地址可快速完成行程預約</p>
          </div>
          {!showForm && (
            <button onClick={() => { setEditingLoc(null); setNewLoc({ passenger: (passengers && passengers[0]?.passenger_id) || '', name: '', address: '', detail: '', lat: null, lng: null }); setShowForm(true); }} className={btnSecondary}>
              <Plus size={16} /> 新增常用地點
            </button>
          )}
        </div>

        <div className="divide-y divide-slate-50 px-0">
          {locations.length === 0 ? (
            <div className="text-center py-16 opacity-30">
              <MapPin size={48} className="mx-auto text-slate-300 mb-4" />
              <p className="font-black text-slate-400">目前尚無預設地點</p>
            </div>
          ) : locations.map(loc => (
            <div key={loc.location_id} className="flex items-center gap-5 px-6 py-6 hover:bg-slate-50/80 rounded-[2.5rem] transition-all group cursor-pointer" onClick={() => handleEdit(loc)}>
              <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-100 group-hover:bg-blue-600 group-hover:text-white transition-all flex-shrink-0 shadow-sm">
                <MapPin size={24} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-black bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md border border-slate-200">
                    {getPassengerName(loc.passenger)}
                  </span>
                  <div className="font-black text-lg text-slate-800">{loc.name}</div>
                  {loc.detail && <span className="text-[10px] font-black text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-100">{loc.detail}</span>}
                </div>
                <div className="flex flex-col gap-0.5">
                  <div className="text-sm font-black text-slate-600 line-clamp-1 flex items-center gap-1.5">
                    <Map size={14} className="text-slate-300" /> {parseLocationStr(loc.address).name}
                  </div>
                  {parseLocationStr(loc.address).address && (
                    <div className="text-xs font-bold text-slate-400 line-clamp-1 pl-5">
                      {parseLocationStr(loc.address).address}
                    </div>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={(e) => { e.stopPropagation(); handleEdit(loc); }} className="w-10 h-10 rounded-xl bg-white border border-slate-100 text-slate-400 flex items-center justify-center hover:bg-blue-600 hover:text-white hover:shadow-lg hover:shadow-blue-100 transition-all active:scale-95">
                  <Edit3 size={16} />
                </button>
                <button onClick={(e) => { e.stopPropagation(); onDeleteLocation(loc.location_id); }} className="w-10 h-10 rounded-xl bg-white border border-slate-100 text-slate-400 flex items-center justify-center hover:bg-red-500 hover:text-white hover:shadow-lg hover:shadow-red-100 transition-all active:scale-95">
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>

        {showForm && (
          <div className="mt-10 bg-slate-50/50 p-8 rounded-[2.5rem] border-2 border-dashed border-slate-200 animate-in slide-in-from-top-4 duration-300">
            <h3 className="text-sm font-black text-blue-600 uppercase tracking-widest mb-8 flex items-center gap-2">
              <Plus size={16} /> {editingLoc ? '修改地點資訊' : '新增常用地點'}
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div>
                <label className={labelStyle}>所屬乘客</label>
                <select 
                  value={newLoc.passenger} 
                  onChange={e => setNewLoc({ ...newLoc, passenger: e.target.value })} 
                  className={inputStyle}
                >
                  <option value="">選擇所屬乘客</option>
                  {passengers && passengers.map(p => (
                    <option key={p.passenger_id} value={p.passenger_id}>
                      👤 {p.passenger_name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelStyle}>地點標籤</label>
                <select value={newLoc.name} onChange={e => setNewLoc({ ...newLoc, name: e.target.value })} className={inputStyle}>
                  <option value="">選擇地點標籤</option>
                  <option value="住家">🏠 住家</option>
                  <option value="醫院診所">🏥 醫院診所</option>
                  <option value="公司">🏢 公司</option>
                  <option value="其他">📍 其他</option>
                </select>
              </div>
            </div>

            <div className="mb-6 relative">
              <label className={labelStyle}>詳細地址 (點擊地圖選擇)</label>
              <button
                onClick={() => setShowMap(true)}
                className={inputStyle + " text-left flex items-center justify-between bg-white border-blue-100 hover:shadow-lg hover:shadow-blue-50 transition-all font-sans w-full"}
              >
                <span className={newLoc.address ? "text-slate-800" : "text-slate-300 line-clamp-1"}>
                  {newLoc.address || '請選擇接送地址'}
                </span>
                <Map size={18} className="text-blue-500 flex-shrink-0" />
              </button>
            </div>

            <div className="mb-8">
              <label className={labelStyle}>乘車位置備註 (選填)</label>
              <input
                type="text"
                placeholder="例如：3樓、正門口、警衛室旁點燈處..."
                value={newLoc.detail}
                onChange={e => setNewLoc({ ...newLoc, detail: e.target.value })}
                className={inputStyle + " bg-white border-slate-100 shadow-sm"}
              />
              <p className="text-[10px] text-slate-400 font-bold mt-2 ml-1 italic opacity-70">※ 此備註將在填寫預約表單時協助司機更快定位</p>
            </div>

            <div className="flex gap-4">
              <button
                onClick={handleSave}
                className="flex-1 lg:flex-none px-10 py-4 bg-slate-900 text-white rounded-2xl font-black text-sm shadow-xl shadow-slate-200 hover:bg-blue-600 transition-all active:scale-95"
              >
                {editingLoc ? '儲存修改' : '填入常用清單'}
              </button>
              <button
                onClick={() => { setShowForm(false); setEditingLoc(null); }}
                className="px-8 py-4 text-sm font-black text-slate-400 bg-white border border-slate-100 rounded-2xl hover:bg-slate-50 transition-all"
              >
                取消
              </button>
            </div>
          </div>
        )}
      </div>

      {showMap && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4 z-[9999] animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-4xl h-[90vh] rounded-[3rem] overflow-hidden relative shadow-2xl animate-in zoom-in-95 duration-300">
            <div className="absolute top-6 right-6 z-50">
              <button onClick={() => setShowMap(false)} className="w-12 h-12 bg-white rounded-2xl shadow-xl flex items-center justify-center text-slate-400 hover:text-red-500 transition-all scale-100 hover:scale-110 active:scale-90">
                <X size={24} />
              </button>
            </div>
            <div className="h-full">
              <LocationPicker
                onSelect={(data) => {
                  setNewLoc(prev => ({ ...prev, address: data.address, lat: data.lat, lng: data.lng }));
                  setShowMap(false);
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
