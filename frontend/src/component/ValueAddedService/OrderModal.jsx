import React, { useState, useEffect } from "react";
import { ShoppingCart, X, MapPin, Info } from "lucide-react";

export default function OrderModal({
  isOpen,
  onClose,
  product,
  frequentLocations,
  onSubmit,
  isSubmitting = false // 👈 新增
}) {
const [orderForm, setOrderForm] = useState({
  amount: product?.min_purchase_quantity || 1,
  estimated_cycle_days: product?.estimated_cycle_days || 30,
  delivery_address: "",
  notes: ""
});
useEffect(() => {
  if (isOpen && product) {
    setOrderForm(prev => ({
      ...prev,
      amount: product.min_purchase_quantity || 1,
      estimated_cycle_days: product.estimated_cycle_days || 30
    }));
  }
}, [isOpen, product]); // 這裡才是正確的語法
  const [showLocationMenu, setShowLocationMenu] = useState(false);

  if (!isOpen || !product) return null;

  const handleSubmit = () => {
    if (isSubmitting) return; // 👈 防止連點
    if (!orderForm.delivery_address) {
      alert("請填寫配送地址");
      return;
    }
    onSubmit({
      product_id: product.product_id || product.id,
      amount: orderForm.amount,
      estimated_cycle_days: orderForm.estimated_cycle_days,
      delivery_address: orderForm.delivery_address,
      notes: orderForm.notes,
      price: product.price
    });
  };

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-md flex items-center justify-center p-4 z-[100] animate-in fade-in duration-300">
      <div className="bg-white w-full max-w-md rounded-[2.5rem] p-8 relative shadow-2xl border border-slate-100 animate-in zoom-in-95 duration-300">
        <button onClick={onClose} disabled={isSubmitting} className="absolute right-6 top-6 text-slate-300 hover:text-slate-600 transition-colors disabled:opacity-30">
          <X size={24} />
        </button>

        <div className="mb-8">
          <h2 className="text-2xl font-black flex items-center gap-2 text-slate-800">
            <ShoppingCart className="text-blue-600" /> 團購訂單確認
          </h2>
          <p className="text-sm text-slate-400 font-bold mt-1">請核對您的訂購資訊與配送細節</p>
        </div>

        <div className="space-y-6">
          <div className="bg-slate-50 p-5 rounded-[1.5rem] border border-slate-100">
            <label className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-1 block">訂購品項</label>
            <div className="font-black text-xl text-slate-800">{product.product_name}</div>
          </div>

          <div className="grid grid-cols-2 gap-6 items-end">
            <div>
              <label className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-3 block">
                購買數量 <span className="text-red-500">*</span>
              </label>
              <div className="flex items-center gap-4 bg-slate-50 p-1 rounded-2xl border border-slate-100">
                <button
                  onClick={() => setOrderForm((prev) => ({ ...prev, amount: Math.max(product.min_purchase_quantity, prev.amount - 1) }))}
                  disabled={isSubmitting}
                  className="w-10 h-10 bg-white rounded-xl shadow-sm border border-slate-100 font-bold text-xl hover:bg-slate-50 transition active:scale-95 disabled:opacity-50"
                > - </button>
                <span className="text-xl font-black flex-1 text-center text-slate-800">{orderForm.amount}</span>
                <button
                  onClick={() => setOrderForm((prev) => ({ ...prev, amount: parseInt(prev.amount) + 1 }))}
                  disabled={isSubmitting}
                  className="w-10 h-10 bg-slate-900 text-white rounded-xl shadow-sm font-bold text-xl hover:bg-slate-800 transition active:scale-95 disabled:opacity-50"
                > + </button>
              </div>
            </div>
            <div className="text-right pb-1">
              <label className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-2 block">預估總金額</label>
              <div className="text-4xl font-black text-blue-600 flex items-baseline gap-1 justify-end tabular-nums">
                <span className="text-2xl font-bold uppercase mr-0.5">$</span>
                <span>{Math.round(product.price * orderForm.amount)}</span>
              </div>
            </div>
          </div>

          <div className="space-y-5 pt-4 border-t border-slate-100">
            <div className="grid grid-cols-2 gap-4">
              <div className="relative">
                <div className="flex justify-between items-center mb-2">
                  <label className="text-[10px] text-slate-400 font-black uppercase tracking-widest block">
                    配送地址 <span className="text-red-500">*</span>
                  </label>
                  {frequentLocations.length > 0 && (
                    <button
                      onClick={() => setShowLocationMenu(!showLocationMenu)}
                      disabled={isSubmitting}
                      className="text-[10px] font-black text-blue-600 hover:text-blue-700 flex items-center gap-1 transition-colors disabled:opacity-50"
                    >
                      <MapPin size={10} /> 常用地點
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  value={orderForm.delivery_address}
                  disabled={isSubmitting}
                  onChange={(e) => setOrderForm({ ...orderForm, delivery_address: e.target.value })}
                  className="w-full bg-transparent border-b-2 border-slate-100 py-2 outline-none font-bold text-sm focus:border-blue-500 transition-colors disabled:opacity-50"
                />
                {showLocationMenu && (
                  <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-100 rounded-2xl shadow-xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                    <div className="max-h-48 overflow-y-auto">
                      {frequentLocations.map((loc) => (
                        <button
                          key={loc.location_id}
                          onClick={() => {
                            setOrderForm({ ...orderForm, delivery_address: loc.address });
                            setShowLocationMenu(false);
                          }}
                          className="w-full text-left px-4 py-3 text-sm font-bold text-slate-600 hover:bg-slate-50 transition-colors border-b border-slate-50 last:border-0"
                        >
                          <div className="text-slate-800">{loc.name}</div>
                          <div className="text-[10px] text-slate-400 truncate">{loc.address}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <div>
                <label className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-2 block">備註說明</label>
                <input
                  type="text"
                  value={orderForm.notes}
                  disabled={isSubmitting}
                  onChange={(e) => setOrderForm({ ...orderForm, notes: e.target.value })}
                  className="w-full bg-transparent border-b-2 border-slate-100 py-2 outline-none font-bold text-sm focus:border-blue-500 transition-colors disabled:opacity-50"
                  placeholder="如：搬上樓"
                />
              </div>
            </div>
            <div>
              <label className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-2 block">
                消耗週期 (預計使用天數) <span className="text-red-500">*</span>
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="number"
                  value={orderForm.estimated_cycle_days}
                  disabled={isSubmitting}
                  onChange={(e) => setOrderForm({ ...orderForm, estimated_cycle_days: e.target.value })}
                  className="w-24 bg-slate-50 border-2 border-slate-50 rounded-xl px-4 py-2 outline-none font-bold text-sm focus:bg-white focus:border-blue-500 transition-all disabled:opacity-50"
                />
                <span className="text-sm font-bold text-slate-400">天一次</span>
                <div className="ml-auto flex items-center gap-1.5 text-[10px] text-blue-500 font-black bg-blue-50 px-3 py-1.5 rounded-full border border-blue-100">
                  <Info size={12} /> 將定時提醒您補貨
                </div>
              </div>
            </div>
          </div>

          <button
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="w-full bg-indigo-600 text-white py-4.5 rounded-2xl font-black text-lg shadow-xl shadow-indigo-100 hover:bg-indigo-700 active:scale-[0.98] transition-all mt-4 disabled:bg-slate-400 disabled:shadow-none disabled:cursor-not-allowed"
          >
            {isSubmitting ? "正在處理訂單..." : "確認送出訂單"}
          </button>
        </div>
      </div>
    </div>
  );
}
