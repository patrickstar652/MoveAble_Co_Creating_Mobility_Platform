import React, { useState, useEffect } from "react";
import { Navigation, Plus, MapPin, Edit3, Trash2, X, Map, ArrowRight } from "lucide-react";
import LocationPicker from "../LocationPicker";
import { parseLocationStr } from "../../utils/reservationUtils";

export default function RouteManager({ routes, passengers, onSaveRoute, onDeleteRoute }) {
  const [showForm, setShowForm] = useState(false);
  const [editingRoute, setEditingRoute] = useState(null);
  const [newRoute, setNewRoute] = useState({
    passenger: "",
    pickup_name: "",
    pickup_address: "",
    pickup_description: "",
    pickup_lat: null,
    pickup_lng: null,
    dropoff_name: "",
    dropoff_address: "",
    dropoff_description: "",
    dropoff_lat: null,
    dropoff_lng: null
  });

  const [showMap, setShowMap] = useState(false);
  const [mapTarget, setMapTarget] = useState("pickup"); // "pickup" or "dropoff"

  const cardStyle = "bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-100 transition-all";
  const btnSecondary = "flex items-center justify-center gap-2 text-xs font-black bg-slate-900 text-white px-5 py-3 rounded-2xl hover:bg-indigo-600 hover:shadow-lg hover:shadow-indigo-100 transition-all active:scale-95 cursor-pointer";
  const inputStyle = "w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-blue-400 focus:ring-4 focus:ring-blue-50 text-sm font-medium transition-all rounded-2xl p-4 outline-none";
  const labelStyle = "text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block ml-1";

  // Default the passenger selection if there's only one passenger or if it's unset
  useEffect(() => {
    if (!newRoute.passenger && passengers && passengers.length > 0) {
      setNewRoute(prev => ({ ...prev, passenger: passengers[0].passenger_id }));
    }
  }, [passengers, newRoute.passenger]);

  const handleEdit = (route) => {
    setEditingRoute(route);
    setNewRoute({
      passenger: route.passenger || (passengers && passengers[0]?.passenger_id) || "",
      pickup_name: route.pickup_name || "",
      pickup_address: route.pickup_address || "",
      pickup_description: route.pickup_description || "",
      pickup_lat: route.pickup_lat,
      pickup_lng: route.pickup_lng,
      dropoff_name: route.dropoff_name || "",
      dropoff_address: route.dropoff_address || "",
      dropoff_description: route.dropoff_description || "",
      dropoff_lat: route.dropoff_lat,
      dropoff_lng: route.dropoff_lng
    });
    setShowForm(true);
  };

  const handleSave = () => {
    if (!newRoute.passenger) {
      alert("請選擇搭乘乘客");
      return;
    }
    if (!newRoute.pickup_address) {
      alert("請選擇起點地址");
      return;
    }
    if (!newRoute.dropoff_address) {
      alert("請選擇終點地址");
      return;
    }

    onSaveRoute(newRoute, editingRoute?.route_id || editingRoute?.id);
    setShowForm(false);
    setEditingRoute(null);
    resetForm();
  };

  const resetForm = () => {
    setNewRoute({
      passenger: passengers[0]?.passenger_id || "",
      pickup_name: "",
      pickup_address: "",
      pickup_description: "",
      pickup_lat: null,
      pickup_lng: null,
      dropoff_name: "",
      dropoff_address: "",
      dropoff_description: "",
      dropoff_lat: null,
      dropoff_lng: null
    });
  };

  const handleOpenMap = (target) => {
    setMapTarget(target);
    setShowMap(true);
  };

  const getPassengerName = (passengerId) => {
    const p = passengers.find(x => String(x.passenger_id) === String(passengerId));
    return p ? p.passenger_name : `乘客 #${passengerId}`;
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className={cardStyle}>
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-black text-slate-800 flex items-center gap-3">
              <Navigation className="text-amber-500 fill-amber-500/20" size={28} /> 常用行程
            </h2>
            <p className="text-xs font-bold text-slate-400 mt-1 ml-10">設定常用往返路線可一鍵快速完成預約</p>
          </div>
          {!showForm && (
            <button onClick={() => { setEditingRoute(null); resetForm(); setShowForm(true); }} className={btnSecondary}>
              <Plus size={16} /> 新增常用行程
            </button>
          )}
        </div>

        <div className="divide-y divide-slate-50 px-0">
          {routes.length === 0 ? (
            <div className="text-center py-16 opacity-30">
              <Navigation size={48} className="mx-auto text-slate-300 mb-4" />
              <p className="font-black text-slate-400">目前尚無常用行程</p>
            </div>
          ) : routes.map(route => (
            <div key={route.route_id} className="flex items-center gap-5 px-6 py-6 hover:bg-slate-50/80 rounded-[2.5rem] transition-all group cursor-pointer" onClick={() => handleEdit(route)}>
              <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-500 flex items-center justify-center border border-amber-100 group-hover:bg-amber-500 group-hover:text-white transition-all flex-shrink-0 shadow-sm">
                <Navigation size={24} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs font-black bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md border border-slate-200">
                    {getPassengerName(route.passenger)}
                  </span>
                  {route.pickup_name && (
                    <span className="text-[10px] font-black text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-100">
                      起點：{route.pickup_name}
                    </span>
                  )}
                  {route.dropoff_name && (
                    <span className="text-[10px] font-black text-rose-600 bg-rose-50 px-2 py-0.5 rounded-md border border-rose-100">
                      終點：{route.dropoff_name}
                    </span>
                  )}
                </div>
                
                <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-4">
                  {/* 起點 */}
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-black text-slate-700 flex items-center gap-1.5">
                      <div className="w-2 h-2 rounded-full bg-blue-500 flex-shrink-0" />
                      <span className="line-clamp-1">{parseLocationStr(route.pickup_address).name || route.pickup_address}</span>
                    </div>
                    {route.pickup_description && (
                      <div className="text-[10px] font-bold text-slate-400 pl-3.5 mt-0.5 line-clamp-1">
                        備註: {route.pickup_description}
                      </div>
                    )}
                  </div>
                  
                  <ArrowRight size={16} className="text-slate-300 hidden md:block" />

                  {/* 終點 */}
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-black text-slate-700 flex items-center gap-1.5">
                      <div className="w-2 h-2 rounded-full bg-rose-500 flex-shrink-0" />
                      <span className="line-clamp-1">{parseLocationStr(route.dropoff_address).name || route.dropoff_address}</span>
                    </div>
                    {route.dropoff_description && (
                      <div className="text-[10px] font-bold text-slate-400 pl-3.5 mt-0.5 line-clamp-1">
                        備註: {route.dropoff_description}
                      </div>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2" onClick={e => e.stopPropagation()}>
                <button onClick={() => handleEdit(route)} className="w-10 h-10 rounded-xl bg-white border border-slate-100 text-slate-400 flex items-center justify-center hover:bg-amber-500 hover:text-white hover:shadow-lg hover:shadow-amber-100 transition-all active:scale-95 cursor-pointer">
                  <Edit3 size={16} />
                </button>
                <button onClick={() => onDeleteRoute(route.route_id)} className="w-10 h-10 rounded-xl bg-white border border-slate-100 text-slate-400 flex items-center justify-center hover:bg-red-500 hover:text-white hover:shadow-lg hover:shadow-red-100 transition-all active:scale-95 cursor-pointer">
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>

        {showForm && (
          <div className="mt-10 bg-slate-50/50 p-8 rounded-[2.5rem] border-2 border-dashed border-slate-200 animate-in slide-in-from-top-4 duration-300">
            <h3 className="text-sm font-black text-amber-600 uppercase tracking-widest mb-8 flex items-center gap-2">
              <Plus size={16} /> {editingRoute ? '修改行程資訊' : '新增常用行程'}
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              {/* 乘客選擇 */}
              <div>
                <label className={labelStyle}>搭乘乘客</label>
                <select 
                  value={newRoute.passenger} 
                  onChange={e => setNewRoute({ ...newRoute, passenger: e.target.value })} 
                  className={inputStyle}
                >
                  <option value="">選擇搭乘乘客</option>
                  {passengers.map(p => (
                    <option key={p.passenger_id} value={p.passenger_id}>{p.passenger_name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-6 mt-6">
              <h4 className="text-xs font-black text-blue-600 uppercase tracking-wider mb-4 flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full bg-blue-500" /> 起點 (上車) 設定
              </h4>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-4">
                <div>
                  <label className={labelStyle}>起點標籤</label>
                  <select 
                    value={newRoute.pickup_name} 
                    onChange={e => setNewRoute({ ...newRoute, pickup_name: e.target.value })} 
                    className={inputStyle}
                  >
                    <option value="">選擇標籤</option>
                    <option value="住家">🏠 住家</option>
                    <option value="醫院診所">🏥 醫院診所</option>
                    <option value="公司">🏢 公司</option>
                    <option value="其他">📍 其他</option>
                  </select>
                </div>
                <div className="lg:col-span-2 relative">
                  <label className={labelStyle}>起點詳細地址 (點擊地圖選擇)</label>
                  <button
                    onClick={() => handleOpenMap("pickup")}
                    className={inputStyle + " text-left flex items-center justify-between bg-white border-blue-100 hover:shadow-lg hover:shadow-blue-50 transition-all font-sans"}
                  >
                    <span className={newRoute.pickup_address ? "text-slate-800" : "text-slate-300 line-clamp-1"}>
                      {newRoute.pickup_address || '請選擇接送起點地址'}
                    </span>
                    <Map size={18} className="text-blue-500 flex-shrink-0" />
                  </button>
                </div>
              </div>
              <div className="mb-6">
                <label className={labelStyle}>起點乘車位置備註 (選填)</label>
                <input
                  type="text"
                  placeholder="例如：3樓、正門口、警衛室旁點燈處..."
                  value={newRoute.pickup_description}
                  onChange={e => setNewRoute({ ...newRoute, pickup_description: e.target.value })}
                  className={inputStyle + " bg-white border-slate-100 shadow-sm"}
                />
              </div>
            </div>

            <div className="border-t border-slate-100 pt-6 mt-6">
              <h4 className="text-xs font-black text-rose-600 uppercase tracking-wider mb-4 flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full bg-rose-500" /> 終點 (下車) 設定
              </h4>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-4">
                <div>
                  <label className={labelStyle}>終點標籤</label>
                  <select 
                    value={newRoute.dropoff_name} 
                    onChange={e => setNewRoute({ ...newRoute, dropoff_name: e.target.value })} 
                    className={inputStyle}
                  >
                    <option value="">選擇標籤</option>
                    <option value="住家">🏠 住家</option>
                    <option value="醫院診所">🏥 醫院診所</option>
                    <option value="公司">🏢 公司</option>
                    <option value="其他">📍 其他</option>
                  </select>
                </div>
                <div className="lg:col-span-2 relative">
                  <label className={labelStyle}>終點詳細地址 (點擊地圖選擇)</label>
                  <button
                    onClick={() => handleOpenMap("dropoff")}
                    className={inputStyle + " text-left flex items-center justify-between bg-white border-rose-100 hover:shadow-lg hover:shadow-rose-50 transition-all font-sans"}
                  >
                    <span className={newRoute.dropoff_address ? "text-slate-800" : "text-slate-300 line-clamp-1"}>
                      {newRoute.dropoff_address || '請選擇下車目的地地址'}
                    </span>
                    <Map size={18} className="text-rose-500 flex-shrink-0" />
                  </button>
                </div>
              </div>
              <div className="mb-8">
                <label className={labelStyle}>終點下車位置備註 (選填)</label>
                <input
                  type="text"
                  placeholder="例如：診間、診所二樓..."
                  value={newRoute.dropoff_description}
                  onChange={e => setNewRoute({ ...newRoute, dropoff_description: e.target.value })}
                  className={inputStyle + " bg-white border-slate-100 shadow-sm"}
                />
              </div>
            </div>

            <div className="flex gap-4">
              <button
                onClick={handleSave}
                className="flex-1 lg:flex-none px-10 py-4 bg-slate-900 text-white rounded-2xl font-black text-sm shadow-xl shadow-slate-200 hover:bg-amber-500 transition-all active:scale-95 cursor-pointer"
              >
                {editingRoute ? '儲存修改' : '填入常用行程'}
              </button>
              <button
                onClick={() => { setShowForm(false); setEditingRoute(null); }}
                className="px-8 py-4 text-sm font-black text-slate-400 bg-white border border-slate-100 rounded-2xl hover:bg-slate-50 transition-all cursor-pointer"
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
              <button onClick={() => setShowMap(false)} className="w-12 h-12 bg-white rounded-2xl shadow-xl flex items-center justify-center text-slate-400 hover:text-red-500 transition-all scale-100 hover:scale-110 active:scale-90 cursor-pointer">
                <X size={24} />
              </button>
            </div>
            <div className="h-full">
              <LocationPicker
                initialLocation={
                  mapTarget === "pickup" 
                    ? (newRoute.pickup_lat ? { lat: newRoute.pickup_lat, lng: newRoute.pickup_lng } : null)
                    : (newRoute.dropoff_lat ? { lat: newRoute.dropoff_lat, lng: newRoute.dropoff_lng } : null)
                }
                initialAddress={
                  mapTarget === "pickup" ? newRoute.pickup_address : newRoute.dropoff_address
                }
                onSelect={(data) => {
                  if (mapTarget === 'pickup') {
                    setNewRoute(prev => ({ ...prev, pickup_address: data.address, pickup_lat: data.lat, pickup_lng: data.lng }));
                  } else {
                    setNewRoute(prev => ({ ...prev, dropoff_address: data.address, dropoff_lat: data.lat, dropoff_lng: data.lng }));
                  }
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
