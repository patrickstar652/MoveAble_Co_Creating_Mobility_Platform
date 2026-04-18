import React from "react";
import { User, Calendar, Clock, Zap, ShieldCheck, Car } from "lucide-react";
import { getStatusConfig, getServiceLabel, parseLocationStr } from "../../utils/reservationUtils";

export default function ReservationCard({ booking, onClick, onCancel }) {
  const statusCfg = getStatusConfig(booking.rawStatus);
  const serviceCfg = getServiceLabel(booking.serviceType);

  return (
    <div
      onClick={() => onClick(booking)}
      className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden hover:shadow-md transition-shadow cursor-pointer"
    >
      {/* Mobile: status badge */}
      <div className="md:hidden px-5 pt-4 flex items-center justify-between">
        <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${statusCfg.color}`}>
          <span className={`w-1.5 h-1.5 rounded-full ${statusCfg.dot}`}></span>
          {statusCfg.label}
        </span>
        {booking.rawData?.ride_type === "return" && (
          <span className="px-1.5 py-0.5 bg-indigo-50 text-indigo-600 text-[10px] font-black rounded border border-indigo-100 tracking-tighter uppercase">
            回程
          </span>
        )}
      </div>

      <div className="flex flex-col md:flex-row">
        <div className="flex-1 p-5 md:pr-0">
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-0.5">預約編號</div>
              <div className="font-mono text-base font-bold text-slate-900">{booking.id}</div>
            </div>
            <div className="text-right">

              <div className="flex items-center gap-1.5 text-slate-500 justify-end">
                <Calendar size={13} />
                <span className="text-sm font-bold">{booking.date}</span>
                <span className="text-slate-300 mx-0.5">|</span>
                <Clock size={13} />
                <span className="text-sm font-bold">{booking.time}</span>
              </div>
            </div>
          </div>

          <div className="relative pl-3 mb-4">
            <div className="absolute left-[7px] top-2 bottom-6 w-0.5 bg-gradient-to-b from-emerald-400 to-rose-400 rounded-full"></div>
            <div className="space-y-5">
              <div className="relative flex items-start gap-3">
                <div className="relative z-10 mt-1 w-3.5 h-3.5 rounded-full border-2 border-white bg-emerald-500 shadow-sm ring-2 ring-emerald-100"></div>
                <div className="min-w-0">
                  <div className="text-[14px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">上車地點</div>
                  <div className="flex flex-col gap-0.5">
                    <div className="text-base font-black text-slate-800 leading-tight">{parseLocationStr(booking.pickup).name}</div>
                    {parseLocationStr(booking.pickup).address && <div className="text-xs font-bold text-slate-500 truncate">{parseLocationStr(booking.pickup).address}</div>}
                  </div>
                </div>
              </div>
              <div className="relative flex items-start gap-3">
                <div className="relative z-10 mt-1 w-3.5 h-3.5 rounded-full border-2 border-white bg-rose-500 shadow-sm ring-2 ring-rose-100"></div>
                <div className="min-w-0">
                  <div className="text-[14px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">下車地點</div>
                  <div className="flex flex-col gap-0.5">
                    <div className="text-base font-black text-slate-800 leading-tight">{parseLocationStr(booking.dropoff).name}</div>
                    {parseLocationStr(booking.dropoff).address && <div className="text-xs font-bold text-slate-500 truncate">{parseLocationStr(booking.dropoff).address}</div>}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-black bg-indigo-50 text-indigo-700 border border-indigo-100 shadow-sm transition-all hover:bg-indigo-100">
              <User size={14} className="text-indigo-500" />
              {booking.passengerName}
            </span>
            <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-bold ${serviceCfg.color} border shadow-sm`}>
              {serviceCfg.showShield && <ShieldCheck size={14} />}
              {serviceCfg.label}
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-bold bg-slate-50 text-slate-500 border border-slate-100">
              <Car size={14} />
              {booking.driver}
              {booking.driverPlate && <span className="text-blue-600 ml-1">({booking.driverPlate})</span>}
            </span>
            {booking.verificationCode && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-black bg-rose-50 text-rose-600 border border-rose-100 shadow-sm animate-pulse">
                <ShieldCheck size={14} />
                認證碼：{booking.verificationCode}
              </span>
            )}
            {booking.rawData?.need_stair && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-black bg-amber-50 text-amber-600 border border-amber-100 animate-pulse shadow-sm">
                <Zap size={14} fill="currentColor" />
                需爬梯機
              </span>
            )}
          </div>
        </div>

        <div className="md:w-48 p-5 flex flex-col items-end justify-between md:border-l border-slate-50 gap-4">
          <div className="hidden md:block">
            <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold ${statusCfg.color}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${statusCfg.dot}`}></span>
              {statusCfg.label}
            </span>
          </div>

          <div className="w-full space-y-2">
            {(booking.rawStatus === "scheduled" || booking.rawStatus === "pending" || booking.rawStatus === "confirmed") && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onCancel(booking.originalId, booking.id);
                }}
                className="w-full py-2.5 rounded-xl border-2 border-red-100 bg-white text-red-500 text-xs font-bold hover:bg-red-50 hover:border-red-200 transition-all active:scale-[0.98]"
              >
                取消預約
              </button>
            )}
            {(booking.rawStatus === "en_route" || booking.rawStatus === "arrived" || booking.rawStatus === "in_progress") && (
              <div className="w-full p-3 rounded-xl bg-indigo-50 border border-indigo-100 text-center">
                <div className="text-xs font-bold text-indigo-600">
                  {booking.rawStatus === "arrived" ? "🚗 抵達上車地點" : "🚗 行程進行中"}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
