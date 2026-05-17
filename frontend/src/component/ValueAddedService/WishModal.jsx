import React, { useState } from "react";
import { X, Gift, Image as ImageIcon, Link as LinkIcon, Search } from "lucide-react";

export default function WishModal({ isOpen, onClose, onSubmit, isSubmitting = false }) {
  const [wishForm, setWishForm] = useState({
    wish_title: "",
    wish_item_image_url: "",
    wish_item_url: ""
  });

  if (!isOpen) return null;

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setWishForm({ ...wishForm, wish_item_image_url: reader.result });
      reader.readAsDataURL(file);
    }
  };

  // 💡 核心修正：將 .strip() 改成 .trim()，確保點擊後能正常跳轉！
  const handleGoogleImageSearch = () => {
    if (!wishForm.wish_title || !wishForm.wish_title.trim()) {
      alert("請先輸入商品名稱，才能進行圖片搜尋喔！");
      return;
    }
    // 將商品名稱編碼，並串接 Google 圖片搜尋的標準網址
    const searchUrl = `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(wishForm.wish_title.trim())}`;
    // 另開新分頁讓使用者挑選圖片
    window.open(searchUrl, "_blank");
  };

  const handleSubmit = () => {
    if (isSubmitting) return;
    if (!wishForm.wish_title) {
      alert("請輸入商品名稱");
      return;
    }
    onSubmit(wishForm);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-md flex items-center justify-center p-4 z-[110] animate-in fade-in duration-300">
      <div className="bg-white w-full max-w-md rounded-[2.5rem] p-8 relative shadow-2xl border border-slate-100 animate-in zoom-in-95 duration-300">
        <button onClick={onClose} disabled={isSubmitting} className="absolute right-6 top-6 text-slate-300 hover:text-slate-600 transition-colors disabled:opacity-30">
          <X size={24} />
        </button>

        <div className="mb-8">
          <h3 className="font-black text-2xl flex items-center gap-2 text-slate-800">
            <Gift className="text-blue-600" /> 發起商品許願
          </h3>
          <p className="text-sm text-slate-400 font-bold mt-1">告訴我們您需要的商品，大家一起來敲碗！</p>
        </div>

        <div className="space-y-6 text-left">
          {/* 商品名稱 */}
          <div>
            <label className="text-xs font-black text-slate-500 mb-2 block uppercase tracking-wider">
              商品名稱 <span className="text-red-500">*</span>
            </label>
            <textarea
              disabled={isSubmitting}
              className="w-full bg-slate-50 border-2 border-slate-50 rounded-2xl p-4 focus:bg-white focus:border-blue-500 outline-none text-sm font-bold transition-all min-h-[100px] disabled:opacity-50"
              placeholder="例如：某品牌成人紙尿褲 L 號"
              value={wishForm.wish_title}
              onChange={(e) => setWishForm({ ...wishForm, wish_title: e.target.value })}
            />
          </div>

          {/* 商品圖片區塊 */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="text-xs font-black text-slate-500 block uppercase tracking-wider">商品圖片 (非必填)</label>
              
              {/* 💡 當使用者有輸入文字時，按鈕會彈出來 */}
              {wishForm.wish_title && wishForm.wish_title.trim() && (
                <button
                  type="button"
                  onClick={handleGoogleImageSearch}
                  className="text-[11px] bg-blue-50 text-blue-600 px-3 py-1 rounded-xl font-black flex items-center gap-1 hover:bg-blue-100 transition animate-in fade-in slide-in-from-right-2"
                >
                  <Search size={12} /> Google 搜尋此商品圖片
                </button>
              )}
            </div>

            <label className={`relative border-2 border-dashed border-slate-200 rounded-2xl p-6 flex flex-col items-center justify-center transition-all overflow-hidden aspect-video group ${isSubmitting ? 'cursor-not-allowed opacity-50' : 'hover:bg-slate-50 hover:border-blue-300 cursor-pointer'}`}>
              {wishForm.wish_item_image_url ? (
                <img src={wishForm.wish_item_image_url} alt="Preview" className="w-full h-full object-contain" />
              ) : (
                <>
                  <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                    <ImageIcon size={24} className="text-slate-400" />
                  </div>
                  <span className="text-xs text-slate-400 font-black">點擊或拖曳上傳圖片</span>
                </>
              )}
              {!isSubmitting && <input type="file" className="hidden" accept="image/*" onChange={handleFileChange} />}
            </label>
            
            {wishForm.wish_title && wishForm.wish_title.trim() && (
              <p className="text-[10px] text-slate-400 font-bold mt-1.5 px-1">
                提示：點擊上方搜尋後，可將心儀的圖片下載或截圖，再拖曳至此處上傳！
              </p>
            )}
          </div>

          {/* 參考連結 */}
          <div>
            <label className="text-xs font-black text-slate-500 mb-2 block uppercase tracking-wider">參考連結 (非必填)</label>
            <div className="flex items-center gap-3 bg-slate-50 border-2 border-slate-100 rounded-2xl px-4 py-3.5 focus-within:bg-white focus-within:border-blue-500 transition-all">
              <LinkIcon size={18} className="text-slate-400" />
              <input
                type="text"
                disabled={isSubmitting}
                className="w-full bg-transparent outline-none text-sm font-bold placeholder:text-slate-300 disabled:opacity-50"
                placeholder="貼上 momo 或蝦皮連結"
                value={wishForm.wish_item_url}
                onChange={(e) => setWishForm({ ...wishForm, wish_item_url: e.target.value })}
              />
            </div>
          </div>

          <button
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="w-full bg-slate-900 text-white py-4.5 rounded-2xl font-black text-lg shadow-xl shadow-slate-200 hover:bg-blue-600 hover:shadow-blue-200 active:scale-[0.98] transition-all mt-4 disabled:bg-slate-400 disabled:cursor-not-allowed"
          >
            {isSubmitting ? "正在發送許願..." : "確認送出許願"}
          </button>
        </div>
      </div>
    </div>
  );
}