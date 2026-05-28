import React from "react";
import { useNavigate } from "react-router-dom";
import { X, User, Calendar, Car, HeartPulse, Edit3, ShieldCheck, Navigation, RotateCcw } from "lucide-react";
import { getStatusConfig, getServiceLabel, parseLocationStr } from "../../utils/reservationUtils";

export default function DetailModal({ isOpen, booking, onClose, currentUser }) {
  const navigate = useNavigate();
  if (!isOpen || !booking) return null;

  const statusCfg = getStatusConfig(booking.rawStatus);
  const serviceCfg = getServiceLabel(booking.serviceType);
  const isEnRoute = booking.rawStatus === "en_route";
  const isCompletedGo = booking.rawStatus === "completed" && booking.rawData?.ride_type === "go";
  const isCompleted = booking.rawStatus === "completed";

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center px-6">
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={onClose}></div>
      <div className="bg-white rounded-[2rem] w-full max-w-lg overflow-hidden shadow-2xl relative z-10 animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">

        {/* Header */}
        <div className="p-6 border-b border-slate-50 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xl font-black text-slate-900">預約詳情</h3>
              {booking.rawData?.ride_type === "return" && (
                <span className="px-1.5 py-0.5 bg-indigo-50 text-indigo-600 text-[10px] font-black rounded border border-indigo-100 uppercase tracking-tighter">
                  回程
                </span>
              )}
            </div>
            <p className="text-xs font-bold text-slate-400 mt-0.5">{booking.id}</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-slate-100 transition text-slate-400">
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-8">
          <div className="flex items-center justify-between bg-slate-50 p-4 rounded-2xl">
            <div>
              <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">目前狀態</div>
              <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${statusCfg.color}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${statusCfg.dot}`}></span>
                {statusCfg.label}
              </span>
            </div>
            <div className="text-right">
              <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">服務類型</div>
              <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold ${serviceCfg.color}`}>
                {serviceCfg.showShield && <ShieldCheck size={12} className="mr-1" />}
                {serviceCfg.label}
              </span>
            </div>
          </div>

          {/* 司機出發資訊 (en_route) */}
          {isEnRoute && booking.rawData?.departure_at && (
            <div className="rounded-2xl border-2 border-emerald-200 bg-gradient-to-r from-emerald-50 to-emerald-100/50 p-5 space-y-3">
              <div className="flex items-center gap-2 text-emerald-700 font-black text-sm">
                <Navigation size={18} className="animate-bounce" /> 司機已出發前往您的上車地點
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest">出發時間</div>
                  <div className="text-lg font-black text-emerald-800 mt-1">
                    {new Date(booking.rawData.departure_at).toLocaleTimeString("zh-TW", { hour: "2-digit", minute: "2-digit" })}
                  </div>
                </div>
                {booking.rawData?.estimated_arrival_at && (
                  <div>
                    <div className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest">預計到達</div>
                    <div className="text-lg font-black text-emerald-800 mt-1">
                      {new Date(booking.rawData.estimated_arrival_at).toLocaleTimeString("zh-TW", { hour: "2-digit", minute: "2-digit" })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-4">
              <div>
                <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">乘客姓名</div>
                <div className="text-lg font-black text-slate-900 flex items-center gap-2">
                  <User size={18} className="text-indigo-500" />
                  {booking.rawData.passenger_name || currentUser?.passenger_name || "未知"}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">聯繫電話</div>
                <div className="text-sm font-bold text-slate-800">
                  {booking.rawData.passenger_phone || currentUser?.phone_number || "未提供"}
                </div>
              </div>
            </div>
            <div className="space-y-4">
              <div>
                <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">指派司機 / 車牌</div>
                <div className="text-sm font-bold text-slate-800 flex items-center gap-2">
                  <Car size={14} className="text-slate-400" />
                  {booking.driver} 
                  {booking.driverPlate && <span className="text-blue-600">({booking.driverPlate})</span>}
                </div>
              </div>
              {booking.verificationCode && (
                <div className="bg-red-50 p-3 rounded-2xl border border-red-100 mt-2">
                  <div className="text-[10px] font-black text-red-400 uppercase tracking-widest mb-1">行程認證碼 (請告知司機)</div>
                  <div className="text-lg font-black text-red-600 tracking-[0.2em]">
                    {booking.verificationCode}
                  </div>
                </div>
              )}
              <div>
                <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">乘車時間</div>
                <div className="text-sm font-bold text-slate-800 flex items-center gap-2">
                  <Calendar size={14} className="text-slate-400" />
                  {booking.date} {booking.time}
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-6 pt-2">
            <div className="relative pl-6">
              <div className="absolute left-1.5 top-2 bottom-2 w-0.5 bg-slate-100 rounded-full"></div>
              <div className="relative mb-8">
                <div className="absolute -left-[22px] top-1.5 w-4 h-4 rounded-full border-2 border-white bg-emerald-500 shadow-sm z-10"></div>
                <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">上車地點</div>
                <div className="flex flex-col gap-0.5 mb-1">
                  <div className="text-base font-black text-slate-800 leading-tight">{parseLocationStr(booking.pickup).name}</div>
                  {parseLocationStr(booking.pickup).address && <div className="text-sm font-bold text-slate-500">{parseLocationStr(booking.pickup).address}</div>}
                </div>
                {booking.rawData.pickup_description && (
                  <div className="text-xs text-slate-500 bg-slate-50 p-2 rounded-lg border border-slate-100 mt-2">
                    備註：{booking.rawData.pickup_description}
                  </div>
                )}
              </div>
              <div className="relative">
                <div className="absolute -left-[22px] top-1.5 w-4 h-4 rounded-full border-2 border-white bg-rose-500 shadow-sm z-10"></div>
                <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">下車地點</div>
                <div className="flex flex-col gap-0.5 mb-1">
                  <div className="text-base font-black text-slate-800 leading-tight">{parseLocationStr(booking.dropoff).name}</div>
                  {parseLocationStr(booking.dropoff).address && <div className="text-sm font-bold text-slate-500">{parseLocationStr(booking.dropoff).address}</div>}
                </div>
                {booking.rawData.dropoff_description && (
                  <div className="text-xs text-slate-500 bg-slate-50 p-2 rounded-lg border border-slate-100">
                    備註：{booking.rawData.dropoff_description}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6 pt-2">
            <div>
              <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">乘車用途</div>
              <div className="text-sm font-bold text-slate-800">
                {booking.rawData.ride_purpose === 'medical' ? '醫療' : '非醫療'}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">行程類型</div>
              <div className="text-sm font-bold text-slate-800">
                {booking.rawData.ride_type === 'go' ? '去程' : '返程'}
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-50">
            <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">陪同者資訊</div>
            {booking.rawData.companions && booking.rawData.companions.length > 0 ? (
              <div className="space-y-3">
                {booking.rawData.companions.map((comp, idx) => (
                  <div key={idx} className="bg-blue-50/50 rounded-2xl p-4 border border-blue-100/50 grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-[9px] font-bold text-blue-400 uppercase mb-1">姓名 / 關係</div>
                      <div className="text-sm font-bold text-slate-800">
                        {comp.name} ({comp.relationship || '未註明'})
                      </div>
                    </div>
                    <div>
                      <div className="text-[9px] font-bold text-blue-400 uppercase mb-1">聯繫電話</div>
                      <div className="text-sm font-bold text-slate-800">
                        {comp.phone || comp.companion_phone_number || '無'}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-sm font-medium text-slate-400 italic bg-slate-50 p-4 rounded-2xl text-center">
                無陪同者
              </div>
            )}
          </div>

          <div className="space-y-6 pt-2">
            {/* 爬梯機需求 */}
            <div className="animate-in fade-in slide-in-from-top-2 duration-300">
              <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">爬梯機需求</div>
              <div className={`rounded-2xl p-4 border transition-all ${booking.rawData?.need_stair ? 'bg-amber-50/50 border-amber-200' : 'bg-slate-50/50 border-slate-100'}`}>
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${booking.rawData?.need_stair ? 'bg-amber-100 text-amber-600' : 'bg-slate-100 text-slate-400'}`}>
                    <HeartPulse size={16} />
                  </div>
                  <div>
                    <p className={`text-sm font-black ${booking.rawData?.need_stair ? 'text-amber-700' : 'text-slate-600'}`}>
                      {booking.rawData?.need_stair ? "需使用爬梯機" : "不需使用爬梯機"}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* 其他備註 */}
            <div className="animate-in fade-in slide-in-from-top-4 duration-500">
              <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">特殊需求與其他備註</div>
              <div className="bg-slate-50/30 rounded-2xl p-5 border border-slate-100">
                {(() => {
                  const noteStr = booking.rawData?.note || booking.rawData?.notes || "";
                  const tags = [];
                  const regex = /\[([^\]]+)\]/g;
                  let match;
                  while ((match = regex.exec(noteStr)) !== null) {
                    tags.push(match[1]);
                  }
                  const cleanText = noteStr.replace(regex, "").trim();

                  if (tags.length === 0 && !cleanText) {
                    return <p className="text-sm font-medium text-slate-400 italic text-center">無備註說明</p>;
                  }

                  return (
                    <div className="space-y-3">
                      {tags.length > 0 && (
                        <div className={`flex flex-wrap gap-1.5 ${cleanText ? "pb-3 border-b border-slate-200/60" : ""}`}>
                          {tags.map((tag, idx) => (
                            <span key={idx} className="inline-flex items-center px-3 py-1 rounded-xl bg-indigo-50 text-indigo-700 text-xs font-black border border-indigo-100 animate-in zoom-in duration-200">
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                      {cleanText && (
                        <p className="text-sm font-bold text-slate-600 leading-relaxed">
                          {cleanText}
                        </p>
                      )}
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-slate-50 mt-auto space-y-3">
          {/* 回程預約按鈕 (去程完成時顯示) */}
          {isCompletedGo && (
            <button
              onClick={() => {
                onClose();
                navigate("/booking/form", {
                  state: {
                    returnTrip: true,
                    parentRideId: booking.originalId,
                    pickup_address: booking.rawData?.dropoff_address || booking.dropoff,
                    dropoff_address: booking.rawData?.pickup_address || booking.pickup,
                    ride_purpose: booking.rawData?.ride_purpose,
                  },
                });
              }}
              className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-black py-4 rounded-2xl shadow-lg shadow-emerald-200 hover:from-emerald-600 hover:to-emerald-700 transition-all active:scale-[0.98]"
            >
              <RotateCcw size={18} />
              🚗 我要預約回程
            </button>
          )}
          <button
            onClick={onClose}
            className="w-full bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold py-4 rounded-2xl transition-all active:scale-[0.98]"
          >
            關閉視窗
          </button>
        </div>
      </div>
    </div>
  );
}
