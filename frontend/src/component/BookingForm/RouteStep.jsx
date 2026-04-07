import React, { useState } from "react";
import { History, MapPin, Clock, Navigation, Star, ArrowUpDown, Shield, Home, Building2, MoreHorizontal } from "lucide-react";
import { DatePicker, TimePicker } from '@mui/x-date-pickers';
import { renderTimeViewClock } from '@mui/x-date-pickers/timeViewRenderers';
import LocationPicker from "../../component/LocationPicker";
import CommonLocationModal from "../BookingHome/CommonLocationModal";

const RouteStep = ({
    form,
    actions,
    registry,
    initialPassengerData,
    min24h,
    frequentAction,
    timeWarning
}) => {
    const [showMapPickup, setShowMapPickup] = useState(false);
    const [showMapDropoff, setShowMapDropoff] = useState(false);
    const [showLocationModal, setShowLocationModal] = useState(false);
    const [locationTarget, setLocationTarget] = useState('pickup');

    const { updateField, swapLocations } = actions;
    const {
        savePickupAsFrequent, setSavePickupAsFrequent,
        saveDropoffAsFrequent, setSaveDropoffAsFrequent,
        selectedPickupLoc, setSelectedPickupLoc,
        selectedDropoffLoc, setSelectedDropoffLoc
    } = frequentAction;

    const applyPastTrip = (trip) => {
        const canUseMedical = initialPassengerData?.is_ltc_eligible;
        actions.updateField('purpose', canUseMedical ? trip.purpose : "non_medical");
        actions.updateField('pickup_location', trip.pickup_location);
        actions.updateField('pickup_lat', trip.pickup_lat);
        actions.updateField('pickup_lng', trip.pickup_lng);
        actions.updateField('pickup_description', trip.pickup_description);
        actions.updateField('dropoff_location', trip.dropoff_location);
        actions.updateField('dropoff_lat', trip.dropoff_lat);
        actions.updateField('dropoff_lng', trip.dropoff_lng);
        actions.updateField('dropoff_description', trip.dropoff_description);
        actions.updateField('special_notes', trip.note || "");
        actions.updateField('special_needs', [...trip.special_needs]);
    };

    const handleCommonLocationSelect = (loc) => {
        if (locationTarget === 'pickup') {
            updateField('pickup_location', loc.address);
            updateField('pickup_lat', loc.lat);
            updateField('pickup_lng', loc.lng);
            updateField('pickup_category', loc.type);
            updateField('pickup_description', loc.description);
            setSelectedPickupLoc(loc);
        } else {
            updateField('dropoff_location', loc.address);
            updateField('dropoff_lat', loc.lat);
            updateField('dropoff_lng', loc.lng);
            updateField('dropoff_category', loc.type);
            updateField('dropoff_description', loc.description);
            setSelectedDropoffLoc(loc);
        }
        setShowLocationModal(false);
    };

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
            {/* 1. History Section */}
            <section className="bg-white rounded-[2rem] shadow-xl shadow-slate-200/40 border border-slate-50 p-7">
                <h3 className="text-base font-black text-slate-800 flex items-center gap-2 mb-6">
                    <History size={18} className="text-violet-500" /> 最近行程
                </h3>
                {registry.pastTrips.length > 0 ? (
                    <div className="flex gap-4 overflow-x-auto pb-2 -mx-2 px-2 no-scrollbar scroll-smooth">
                        {registry.pastTrips.map(trip => (
                            <button
                                key={trip.id} type="button" onClick={() => applyPastTrip(trip)}
                                className="flex-shrink-0 w-64 bg-slate-50 border border-slate-100 rounded-2xl p-4 text-left shadow-sm hover:shadow-md hover:border-blue-100 transition-all group"
                            >
                                <div className="flex justify-between items-center mb-3">
                                    <span className={`px-2.5 py-1 rounded-lg text-[10px] font-black ${trip.purpose === 'medical' ? 'bg-blue-100 text-blue-700' : 'bg-white text-slate-500'}`}>
                                        {trip.purpose === 'medical' ? '就醫' : '一般'}
                                    </span>
                                    <span className="text-[10px] font-bold text-slate-400">{trip.date}</span>
                                </div>
                                <div className="space-y-1.5 mb-3">
                                    <div className="flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full bg-emerald-400" /><div className="text-[11px] font-bold text-slate-600 truncate">{trip.pickup_location}</div></div>
                                    <div className="flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full bg-rose-400" /><div className="text-[11px] font-bold text-slate-600 truncate">{trip.dropoff_location}</div></div>
                                </div>
                                <div className="flex items-center justify-between pt-2 border-t border-slate-200/50">
                                    <span className="text-[10px] font-bold text-blue-600 opacity-0 group-hover:opacity-100 transition-opacity">快速帶入</span>
                                </div>
                            </button>
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-4 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                        <p className="text-xs font-bold text-slate-400">尚無行程紀錄</p>
                    </div>
                )}
            </section>

            {/* 2. Journey Section */}
            <section className="bg-white rounded-[2.5rem] p-8 shadow-2xl shadow-slate-200/50 border border-white relative overflow-hidden">
                <div className="absolute top-0 right-0 w-40 h-40 bg-blue-50/50 rounded-full blur-3xl -mr-16 -mt-16" />
                <div className="relative z-10 space-y-10">
                    <div className="flex items-center justify-between">
                        <h3 className="text-lg font-black text-slate-800 flex items-center gap-2">
                            <MapPin size={20} className="text-blue-500" /> 行程路線
                        </h3>
                    </div>

                    {initialPassengerData?.is_ltc_eligible && (
                        <div className="p-1.5 bg-slate-100 rounded-2xl flex gap-1">
                            {[{ v: 'medical', l: '醫療', i: '🏥' }, { v: 'non_medical', l: '非醫療', i: '🚗' }].map(t => (
                                <button
                                    key={t.v} type="button" onClick={() => { updateField('purpose', t.v); updateField('is_subsidized', t.v === 'medical'); }}
                                    className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-black transition-all ${form.purpose === t.v ? 'bg-white text-blue-600 shadow-md scale-[1.02]' : 'text-slate-500 hover:text-slate-600'}`}
                                >
                                    <span className="text-lg">{t.i}</span>{t.l}
                                </button>
                            ))}
                        </div>
                    )}

                    <div className="relative pl-10 space-y-10">
                        <div className="absolute left-[15px] top-4 bottom-4 w-0.5 border-l-2 border-dashed border-slate-200" />

                        {/* Date Time */}
                        <div className="relative">
                            <div className="absolute -left-[35px] top-1 w-8 h-8 bg-blue-50 border-2 border-blue-500 rounded-full flex items-center justify-center text-blue-600 z-10 shadow-sm"><Clock size={16} strokeWidth={3} /></div>
                            <div className="space-y-4">
                                <div className="flex items-center justify-between"><label className="text-xs font-black text-slate-400 uppercase tracking-widest">預約時間</label><span className="text-[10px] font-bold text-blue-500 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-100">需 24 小時前預約</span></div>
                                <div className="grid grid-cols-2 gap-4">
                                    <DatePicker value={form.pickup_date} onChange={v => updateField('pickup_date', v)} minDate={min24h} format="YYYY / MM / DD" slotProps={{ textField: { fullWidth: true, variant: 'outlined', sx: { '& .MuiOutlinedInput-root': { backgroundColor: '#f8fafc', borderRadius: '1rem', height: '52px', '& fieldset': { border: 'none' } }, '& .MuiOutlinedInput-input': { fontWeight: '800', color: '#1e293b' } } } }} />
                                    <TimePicker value={form.pickup_time} onChange={v => updateField('pickup_time', v)} minutesStep={10} viewRenderers={{ hours: renderTimeViewClock, minutes: renderTimeViewClock }} slotProps={{ textField: { fullWidth: true, variant: 'outlined', sx: { '& .MuiOutlinedInput-root': { backgroundColor: '#f8fafc', borderRadius: '1rem', height: '52px', '& fieldset': { border: 'none' } }, '& .MuiOutlinedInput-input': { fontWeight: '800', color: '#1e293b' } } } }} />
                                </div>
                                {timeWarning && <div className="flex items-center gap-2 py-2 px-3 bg-amber-50 rounded-xl border border-amber-100 animate-shake"><span className="text-[10px] font-black text-amber-700">{timeWarning}</span></div>}
                            </div>
                        </div>

                        {/* Pickup */}
                        <div className="relative">
                            <div className="absolute -left-[35px] top-1 w-8 h-8 bg-emerald-50 border-2 border-emerald-500 rounded-full flex items-center justify-center text-emerald-600 z-10 shadow-sm"><Navigation size={16} strokeWidth={3} /></div>
                            <div className="space-y-3">
                                <div className="flex items-center justify-between"><label className="text-xs font-black text-slate-400 uppercase tracking-widest">起點 (上車)</label><button type="button" onClick={() => { setLocationTarget('pickup'); setShowLocationModal(true); }} className="text-[11px] font-black text-blue-600 flex items-center gap-1 hover:underline"><Star size={12} fill="currentColor" /> 常用地點</button></div>
                                <div className="flex gap-2">
                                    <select value={form.pickup_category} onChange={e => updateField('pickup_category', e.target.value)} className="w-32 bg-slate-50 border-none rounded-xl py-2.5 px-3 text-xs font-black text-slate-700 focus:bg-white focus:ring-2 focus:ring-emerald-100 transition-all cursor-pointer">
                                        <option value="住家">🏠 住家</option>
                                        <option value="醫院診所">🏥 醫院診所</option>
                                        <option value="其他">📍 其他</option>
                                    </select>
                                    <input type="text" readOnly value={form.pickup_location} onClick={() => setShowMapPickup(true)} placeholder="請選擇上車地點..." className="flex-1 bg-slate-50 rounded-xl py-3 px-4 font-bold text-sm text-slate-800 transition-all cursor-pointer hover:bg-slate-100" />
                                </div>
                                <input type="text" value={form.pickup_description} onChange={e => updateField('pickup_description', e.target.value)} placeholder="補充說明 (如：A棟大門入口)" className="w-full bg-slate-50/50 border border-slate-100 rounded-lg py-2 px-3 text-[11px] font-bold text-slate-500 outline-none" />
                                {form.pickup_location && (
                                    <label className="flex items-center gap-2 px-1 cursor-pointer group">
                                        <input type="checkbox" checked={savePickupAsFrequent} onChange={e => setSavePickupAsFrequent(e.target.checked)} className="w-3.5 h-3.5 rounded border-slate-300 text-blue-600" />
                                        <span className="text-[10px] font-black text-blue-600 uppercase tracking-wider">{selectedPickupLoc ? "更新至常用地址" : "加入常用地點"}</span>
                                    </label>
                                )}
                            </div>
                            <button type="button" onClick={swapLocations} className="absolute -right-2 top-[100%] mt-5 z-20 w-10 h-10 bg-white border border-slate-100 shadow-lg rounded-full flex items-center justify-center text-blue-600 hover:scale-110 active:scale-95 transition-all group"><ArrowUpDown size={18} className="group-hover:rotate-180 transition-transform duration-500" /></button>
                        </div>

                        {/* Dropoff */}
                        <div className="relative pt-2">
                            <div className="absolute -left-[35px] top-3 w-8 h-8 bg-rose-50 border-2 border-rose-500 rounded-full flex items-center justify-center text-rose-600 z-10 shadow-sm"><MapPin size={16} strokeWidth={3} /></div>
                            <div className="space-y-3">
                                <div className="flex items-center justify-between"><label className="text-xs font-black text-slate-400 uppercase tracking-widest">終點 (下車)</label><button type="button" onClick={() => { setLocationTarget('dropoff'); setShowLocationModal(true); }} className="text-[11px] font-black text-rose-600 flex items-center gap-1 hover:underline"><Star size={12} fill="currentColor" /> 常用地點</button></div>
                                <div className="flex gap-2">
                                    <select value={form.dropoff_category} onChange={e => updateField('dropoff_category', e.target.value)} className="w-32 bg-slate-50 border-none rounded-xl py-2.5 px-3 text-xs font-black text-slate-700 focus:bg-white focus:ring-2 focus:ring-rose-100 transition-all cursor-pointer">
                                        <option value="住家">🏠 住家</option>
                                        <option value="醫院診所">🏥 醫院診所</option>
                                        <option value="其他">📍 其他</option>
                                    </select>
                                    <input type="text" readOnly value={form.dropoff_location} onClick={() => setShowMapDropoff(true)} placeholder="要去哪裡？" className="flex-1 bg-slate-50 rounded-xl py-3 px-4 font-bold text-sm text-slate-800 transition-all cursor-pointer hover:bg-slate-100" />
                                </div>
                                <input type="text" value={form.dropoff_description} onChange={e => updateField('dropoff_description', e.target.value)} placeholder="補充說明 (如：診間、診所二樓)" className="w-full bg-slate-50/50 border border-slate-100 rounded-lg py-2 px-3 text-[11px] font-bold text-slate-500 outline-none" />
                                {form.dropoff_location && (
                                    <label className="flex items-center gap-2 px-1 cursor-pointer group">
                                        <input type="checkbox" checked={saveDropoffAsFrequent} onChange={e => setSaveDropoffAsFrequent(e.target.checked)} className="w-3.5 h-3.5 rounded border-slate-300 text-rose-600" />
                                        <span className="text-[10px] font-black text-rose-600 uppercase tracking-wider">{selectedDropoffLoc ? "更新至常用地址" : "加入常用地點"}</span>
                                    </label>
                                )}
                            </div>
                        </div>
                    </div>
                    {form.purpose === 'medical' && (
                        <div className="flex items-center gap-4 p-4 bg-indigo-50 border border-indigo-100 rounded-2xl">
                            <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-indigo-500 shadow-sm"><Shield size={20} /></div>
                            <div><div className="text-sm font-black text-slate-800 leading-none mb-1">已套用長照交通補助</div><div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">醫療用途行程符合補助資格</div></div>
                        </div>
                    )}
                </div>
            </section>

            {/* Modals */}
            {showMapPickup && (
                <LocationPicker
                    onSelect={loc => { updateField('pickup_location', loc.address); updateField('pickup_lat', loc.lat); updateField('pickup_lng', loc.lng); setSelectedPickupLoc(null); setShowMapPickup(false); }}
                    onClose={() => setShowMapPickup(false)} initialLocation={form.pickup_lat ? { lat: form.pickup_lat, lng: form.pickup_lng } : null} initialAddress={form.pickup_location}
                />
            )}
            {showMapDropoff && (
                <LocationPicker
                    onSelect={loc => { updateField('dropoff_location', loc.address); updateField('dropoff_lat', loc.lat); updateField('dropoff_lng', loc.lng); setSelectedDropoffLoc(null); setShowMapDropoff(false); }}
                    onClose={() => setShowMapDropoff(false)} initialLocation={form.dropoff_lat ? { lat: form.dropoff_lat, lng: form.dropoff_lng } : null} initialAddress={form.dropoff_location}
                />
            )}
            <CommonLocationModal
                isOpen={showLocationModal}
                onClose={() => setShowLocationModal(false)}
                onSelect={handleCommonLocationSelect}
                frequentLocations={registry.commonLocations}
            />
        </div>
    );
};

export default RouteStep;
