import React, { useState } from "react";
import { LogIn, UserPlus, Home, ArrowRight, ShieldCheck, Mail, Lock, Phone, X, CheckCircle2 } from "lucide-react";

export default function LoginView({ onLogin, onNavigate, isLoading, errorMessage }) {
  const [loginData, setLoginData] = useState({ phone_number: '', password: '' });
  const [resetStep, setResetStep] = useState(0); // 0: Login, 1: Forgot Phone, 2: OTP, 3: New Pass

  const cardStyle = "bg-white p-10 rounded-[3rem] shadow-2xl w-full max-w-md border border-slate-100 flex flex-col relative overflow-hidden";
  const inputStyle = "w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-blue-400 focus:ring-4 focus:ring-blue-50 text-sm font-medium transition-all rounded-2xl p-4 outline-none";
  const labelStyle = "text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block ml-1";

  const handleLogin = (e) => {
    e.preventDefault();
    onLogin(loginData.phone_number, loginData.password);
  };

  const renderResetFlow = () => {
    if (resetStep === 1) return (
        <div className="space-y-6 animate-in slide-in-from-right-4 duration-300">
            <h2 className="text-2xl font-black text-slate-800">重設您的密碼</h2>
            <p className="text-sm font-bold text-slate-400">請輸入註冊的手機號碼，系統將發送簡訊驗證碼給您。</p>
            <div className="space-y-2">
                <label className={labelStyle}>手機號碼</label>
                <input type="tel" placeholder="0911222333" className={inputStyle} />
            </div>
            <button onClick={() => setResetStep(2)} className="w-full bg-slate-900 text-white py-4 rounded-2xl font-black shadow-xl shadow-slate-200 hover:bg-blue-600 transition-all active:scale-95">發送驗證碼</button>
            <button onClick={() => setResetStep(0)} className="w-full text-sm font-bold text-slate-400 hover:text-slate-600">返回登入</button>
        </div>
    );
    if (resetStep === 2) return (
        <div className="space-y-6 animate-in slide-in-from-right-4 duration-300">
             <h2 className="text-2xl font-black text-slate-800">輸入驗證碼</h2>
             <p className="text-emerald-500 text-sm font-black flex items-center gap-1"><CheckCircle2 size={16} /> 驗證碼已送至 0911****33</p>
             <div className="space-y-2">
                <label className={labelStyle}>6 位數驗證碼</label>
                <input type="text" placeholder="123456" className={inputStyle + " text-center tracking-[1em] font-black italic"} maxLength="6" />
             </div>
             <button onClick={() => setResetStep(3)} className="w-full bg-slate-900 text-white py-4 rounded-2xl font-black shadow-xl shadow-slate-200 hover:bg-blue-600 transition-all active:scale-95">完成驗證</button>
        </div>
    );
    if (resetStep === 3) return (
        <div className="space-y-6 animate-in slide-in-from-right-4 duration-300">
             <h2 className="text-2xl font-black text-slate-800">設定新密碼</h2>
             <p className="text-sm font-bold text-slate-400">請輸入一組新的安全登入密碼。</p>
             <div className="space-y-4">
                <div>
                   <label className={labelStyle}>新密碼</label>
                   <input type="password" placeholder="至少 6 位字元" className={inputStyle} />
                </div>
                <div>
                   <label className={labelStyle}>確認新密碼</label>
                   <input type="password" placeholder="再次確認密碼" className={inputStyle} />
                </div>
             </div>
             <button onClick={() => setResetStep(0)} className="w-full bg-blue-600 text-white py-4 rounded-2xl font-black shadow-xl shadow-blue-100 hover:bg-blue-700 transition-all active:scale-95">確認修改並登入</button>
        </div>
    );
    return null;
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50 p-6">
      {/* Background patterns */}
      <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.05),transparent_40%)] pointer-events-none"></div>
      <div className="absolute bottom-0 right-0 w-full h-full bg-[radial-gradient(circle_at_bottom_left,rgba(99,102,241,0.05),transparent_40%)] pointer-events-none"></div>

      <div className={cardStyle}>
        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-50/50 rounded-full -mr-16 -mt-16 blur-2xl"></div>
        
        {resetStep === 0 ? (
          <form onSubmit={handleLogin} className="relative z-10 animate-in fade-in duration-500">
            <div className="mb-10 text-center">
               <div className="w-16 h-16 bg-blue-600 text-white rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-xl shadow-blue-200">
                 <ShieldCheck size={32} />
               </div>
               <h1 className="text-3xl font-black text-slate-800 tracking-tight">歡迎回來</h1>
               <p className="text-slate-400 text-sm font-bold mt-2">請登入您的帳號以享受完整服務</p>
            </div>

            {errorMessage && (
              <div className="mb-6 p-4 bg-red-50 border border-red-100 text-red-500 rounded-2xl text-xs font-black flex items-center gap-3 animate-in shake duration-300">
                <X size={16} className="bg-red-200 text-red-600 rounded-full p-0.5" />
                {errorMessage}
              </div>
            )}

            <div className="space-y-5 mb-8">
              <div>
                <label className={labelStyle}>手機號碼</label>
                <div className="relative">
                  <Phone size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                  <input
                    type="tel"
                    placeholder="輸入手機號碼"
                    value={loginData.phone_number}
                    className={inputStyle + " pl-12 font-sans"}
                    onChange={(e) => setLoginData(prev => ({ ...prev, phone_number: e.target.value }))}
                    disabled={isLoading}
                    required
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-2">
                   <label className={labelStyle + " mb-0"}>登入密碼</label>
                   <button type="button" onClick={() => setResetStep(1)} className="text-[10px] font-black text-blue-500 hover:text-blue-700">忘記密碼？</button>
                </div>
                <div className="relative">
                  <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                  <input
                    type="password"
                    placeholder="輸入您的密碼"
                    value={loginData.password}
                    className={inputStyle + " pl-12"}
                    onChange={(e) => setLoginData(prev => ({ ...prev, password: e.target.value }))}
                    disabled={isLoading}
                    required
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-slate-900 text-white py-4.5 rounded-[1.5rem] font-black text-base shadow-2xl shadow-slate-200 hover:bg-blue-600 hover:shadow-blue-200 transition-all active:scale-[0.98] flex items-center justify-center gap-2 group disabled:opacity-50"
            >
              {isLoading ? "驗證身分中..." : "立即登入"}
              <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
            </button>

            <div className="mt-10 pt-10 border-t border-slate-50 flex flex-col items-center gap-4">
              <p className="text-xs font-black text-slate-400">還沒有帳號嗎？ 立即加入我們</p>
              <button
                type="button"
                onClick={() => onNavigate("/register")}
                className="w-full bg-emerald-50 text-emerald-700 border border-emerald-100 py-4 rounded-2xl font-black text-sm hover:bg-emerald-100 transition-all flex items-center justify-center gap-2"
              >
                <UserPlus size={18} /> 開啟新生活
              </button>
            </div>
          </form>
        ) : (
          renderResetFlow()
        )}
      </div>

      <button
        onClick={() => onNavigate("/")}
        className="mt-10 flex items-center gap-2 py-3 px-6 rounded-full text-slate-400 font-bold hover:bg-white hover:shadow-lg hover:shadow-slate-200 transition-all group"
      >
        <Home size={18} className="group-hover:-translate-y-0.5 transition-transform" />
        <span className="text-sm">返回首頁</span>
      </button>
    </div>
  );
}
