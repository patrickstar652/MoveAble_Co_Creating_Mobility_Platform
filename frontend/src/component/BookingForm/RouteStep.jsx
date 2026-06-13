import React, { useState } from "react";
import { History, MapPin, Clock, Navigation, Star, ArrowUpDown, Shield, Home, Building2, MoreHorizontal, ArrowRightLeft, ChevronDown, ChevronUp } from "lucide-react";
import { DatePicker, TimePicker } from '@mui/x-date-pickers';
import { renderMultiSectionDigitalClockTimeView } from '@mui/x-date-pickers/timeViewRenderers';
import LocationPicker from "../../component/LocationPicker";
import CommonLocationModal from "../BookingHome/CommonLocationModal";
import CommonRouteModal from "../BookingHome/CommonRouteModal";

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
    const [showRouteModal, setShowRouteModal] = useState(false);
    const [locationTarget, setLocationTarget] = useState('pickup');


    const [isGoCardExpanded, setIsGoCardExpanded] = useState(true);

    const { updateField, swapLocations } = actions;
    const {
        savePickupAsFrequent, setSavePickupAsFrequent,
        saveDropoffAsFrequent, setSaveDropoffAsFrequent,
        selectedPickupLoc, setSelectedPickupLoc,
        selectedDropoffLoc, setSelectedDropoffLoc
    } = frequentAction;

    const applyPastTrip = (trip) => {
        const canUseMedical = initialPassengerData?.is_ltc_eligible;
        const newPurpose = canUseMedical ? trip.purpose : "non_medical";
        actions.updateField('is_subsidized', newPurpose === "medical");
        actions.updateField('purpose', newPurpose);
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

    const applyFrequentRoute = (route) => {
        actions.updateField('pickup_location', route.pickup_location);
        actions.updateField('pickup_lat', route.pickup_lat);
        actions.updateField('pickup_lng', route.pickup_lng);
        actions.updateField('pickup_description', route.pickup_description || "");
        actions.updateField('dropoff_location', route.dropoff_location);
        actions.updateField('dropoff_lat', route.dropoff_lat);
        actions.updateField('dropoff_lng', route.dropoff_lng);
        actions.updateField('dropoff_description', route.dropoff_description || "");
    };

    const handleCommonLocationSelect = (loc) => {
        if (locationTarget === 'pickup') {
            updateField('pickup_location', loc.address);
            updateField('pickup_lat', loc.lat);
            updateField('pickup_lng', loc.lng);
            updateField('pickup_category', loc.type);
            updateField('pickup_description', loc.description);
            setSelectedPickupLoc(loc);
        } else if (locationTarget === 'dropoff') {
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


            {/* 2. Go Journey Section */}
            <section className="bg-white rounded-[2.5rem] p-8 shadow-2xl shadow-slate-200/50 border border-white relative overflow-hidden">
                <div className="absolute top-0 right-0 w-40 h-40 bg-blue-50/50 rounded-full blur-3xl -mr-16 -mt-16" />
                <div className="relative z-10 space-y-6">
                    <div 
                        onClick={() => setIsGoCardExpanded(!isGoCardExpanded)}
                        className="flex items-center justify-between cursor-pointer select-none group pb-2"
                    >
                        <h3 className="text-lg font-black text-slate-800 flex items-center gap-2">
                            <MapPin size={20} className="text-blue-500" /> 去程行程路線
                        </h3>
                        <div className="text-slate-400 group-hover:text-slate-600 transition-colors">
                            {isGoCardExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                        </div>
                    </div>

                    {isGoCardExpanded && (
                        <div className="relative pl-10 space-y-10 animate-in fade-in duration-300">
                            <div className="absolute left-[15px] top-4 bottom-4 w-0.5 border-l-2 border-dashed border-slate-200" />

                            {/* Date Time */}
                            <div className="relative">
                                <div className="absolute -left-[35px] top-1 w-8 h-8 bg-blue-50 border-2 border-blue-500 rounded-full flex items-center justify-center text-blue-600 z-10 shadow-sm"><Clock size={16} strokeWidth={3} /></div>
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between"><label className="text-xs font-black text-slate-400 uppercase tracking-widest">預約時間</label><span className="text-[10px] font-bold text-blue-500 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-100">需 24 小時前預約</span></div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <DatePicker value={form.pickup_date} onChange={v => updateField('pickup_date', v)} minDate={min24h} format="YYYY / MM / DD" slotProps={{ textField: { fullWidth: true, variant: 'outlined', sx: { '& .MuiOutlinedInput-root': { backgroundColor: '#f8fafc', borderRadius: '1rem', height: '52px', '& fieldset': { border: 'none' } }, '& .MuiOutlinedInput-input': { fontWeight: '800', color: '#1e293b' } } } }} />
                                        <TimePicker value={form.pickup_time} onChange={v => updateField('pickup_time', v)} minutesStep={10} viewRenderers={{ hours: renderMultiSectionDigitalClockTimeView, minutes: renderMultiSectionDigitalClockTimeView }} slotProps={{ textField: { fullWidth: true, variant: 'outlined', sx: { '& .MuiOutlinedInput-root': { backgroundColor: '#f8fafc', borderRadius: '1rem', height: '52px', '& fieldset': { border: 'none' } }, '& .MuiOutlinedInput-input': { fontWeight: '800', color: '#1e293b' } } } }} />
                                    </div>
                                    {timeWarning && <div className="flex items-center gap-2 py-2 px-3 bg-amber-50 rounded-xl border border-amber-100 animate-shake"><span className="text-[10px] font-black text-amber-700">{timeWarning}</span></div>}
                                </div>
                            </div>

                            {/* Pickup */}
                            <div className="relative">
                                <div className="absolute -left-[35px] top-1 w-8 h-8 bg-emerald-50 border-2 border-emerald-500 rounded-full flex items-center justify-center text-emerald-600 z-10 shadow-sm"><Navigation size={16} strokeWidth={3} /></div>
                                <div className="space-y-3">
                                    <div className="flex items-center justify-between">
                                        <label className="text-xs font-black text-slate-400 uppercase tracking-widest">起點 (上車)</label>
                                        <div className="flex gap-2.5">
                                            <button type="button" onClick={() => { setLocationTarget('pickup'); setShowLocationModal(true); }} className="text-[11px] font-black text-blue-600 flex items-center gap-1 hover:underline">
                                                <Star size={12} fill="currentColor" /> 常用地點
                                            </button>
                                            <button type="button" onClick={() => setShowRouteModal(true)} className="text-[11px] font-black text-emerald-600 flex items-center gap-1 hover:underline">
                                                <History size={12} /> 常用行程
                                            </button>
                                        </div>
                                    </div>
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
                                        <div className="flex">
                                            <button
                                                type="button"
                                                onClick={() => actions.saveAsFrequentLocation('pickup')}
                                                className="px-3 py-1.5 rounded-lg bg-white border border-blue-200 text-[10px] font-black text-blue-600 hover:bg-blue-50 transition-all flex items-center justify-center gap-1.5 shadow-sm active:scale-95 cursor-pointer mt-1"
                                            >
                                                <Star size={12} className="fill-blue-500 text-blue-500" />
                                                新增至常用地點
                                            </button>
                                        </div>
                                    )}
                                </div>
                                <button type="button" onClick={swapLocations} className="absolute -right-2 top-[100%] mt-5 z-20 w-10 h-10 bg-white border border-slate-100 shadow-lg rounded-full flex items-center justify-center text-blue-600 hover:scale-110 active:scale-95 transition-all group"><ArrowUpDown size={18} className="group-hover:rotate-180 transition-transform duration-500" /></button>
                            </div>

                            {/* Dropoff */}
                            <div className="relative pt-10">
                                <div className="absolute -left-[35px] top-11 w-8 h-8 bg-rose-50 border-2 border-rose-500 rounded-full flex items-center justify-center text-rose-600 z-10 shadow-sm"><MapPin size={16} strokeWidth={3} /></div>
                                <div className="space-y-3">
                                    <div className="flex items-center justify-between">
                                        <label className="text-xs font-black text-slate-400 uppercase tracking-widest">終點 (下車)</label>
                                        <div className="flex gap-2.5">
                                            <button type="button" onClick={() => { setLocationTarget('dropoff'); setShowLocationModal(true); }} className="text-[11px] font-black text-blue-600 flex items-center gap-1 hover:underline">
                                                <Star size={12} fill="currentColor" /> 常用地點
                                            </button>
                                        </div>
                                    </div>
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
                                        <div className="flex">
                                            <button
                                                type="button"
                                                onClick={() => actions.saveAsFrequentLocation('dropoff')}
                                                className="px-3 py-1.5 rounded-lg bg-white border border-blue-200 text-[10px] font-black text-blue-600 hover:bg-blue-50 transition-all flex items-center justify-center gap-1.5 shadow-sm active:scale-95 cursor-pointer mt-1"
                                            >
                                                <Star size={12} className="fill-blue-500 text-blue-500" />
                                                新增至常用地點
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* LTC Subsidy */}
                            <div className="relative pt-2">
                                <div className="absolute -left-[35px] top-4 w-8 h-8 bg-indigo-50 border-2 border-indigo-500 rounded-full flex items-center justify-center text-indigo-600 z-10 shadow-sm">
                                    <Shield size={16} strokeWidth={3} />
                                </div>
                                <div className="flex items-center gap-3 p-4 bg-indigo-50 rounded-2xl border border-indigo-100">
                                    <input
                                        type="checkbox"
                                        checked={form.is_subsidized}
                                        onChange={(e) => updateField("is_subsidized", e.target.checked)}
                                        disabled={!initialPassengerData?.is_ltc_eligible}
                                        id="go-subsidy-checkbox"
                                        className="w-5 h-5 rounded-md border-indigo-300 text-indigo-600 focus:ring-indigo-500 disabled:opacity-50 cursor-pointer"
                                    />
                                    <label htmlFor="go-subsidy-checkbox" className={`flex flex-col ${initialPassengerData?.is_ltc_eligible ? 'cursor-pointer' : 'cursor-not-allowed opacity-70'}`}>
                                        <span className="text-sm font-black text-indigo-900">使用長照交通補助</span>
                                        <span className="text-[11px] text-indigo-700/70 font-bold mt-0.5">
                                            {initialPassengerData?.is_ltc_eligible 
                                                ? "勾選後本趟行程將套用長照補助" 
                                                : "您的身分不符合長照資格，無法使用此補助"}
                                        </span>
                                    </label>
                                </div>
                            </div>
                        </div>
                    )}

                    {isGoCardExpanded && form.pickup_location && form.dropoff_location && (
                        <div className="flex justify-end mt-4">
                            <button
                                type="button"
                                onClick={() => actions.saveAsFrequentRoute()}
                                className="px-4 py-2.5 rounded-xl bg-white border border-emerald-200 text-xs font-black text-emerald-700 hover:bg-emerald-50 hover:border-emerald-300 transition-all flex items-center justify-center gap-1.5 shadow-sm active:scale-95 cursor-pointer"
                            >
                                <History size={14} className="text-emerald-600" />
                                新增至常用行程
                            </button>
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
            <CommonRouteModal
                isOpen={showRouteModal}
                onClose={() => setShowRouteModal(false)}
                onSelectPastTrip={applyPastTrip}
                onSelectFrequentRoute={applyFrequentRoute}
                pastTrips={registry.pastTrips}
                frequentRoutes={registry.frequentRoutes}
            />
        </div>
    );
};

export default RouteStep;
