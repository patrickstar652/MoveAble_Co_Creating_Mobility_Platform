import React, { useState } from "react";
import { History, Package, Clock, MapPin, MessageSquare, Edit3, Trash2, X, ShoppingCart, Map } from "lucide-react";
import axios from "axios";
import LocationPicker from "../LocationPicker";

const API_BASE_URL = 'http://127.0.0.1:8000/api';

export default function OrderHistoryTab({ orders, frequentLocations = [], onCancelOrder, onRefresh }) {
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [showLocationList, setShowLocationList] = useState(false);
  const [editingOrder, setEditingOrder] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const statusMap = {
    'confirmed': { label: '待確認', bg: 'bg-indigo-50', text: 'text-indigo-400' },
    'shipped': { label: '待出貨', bg: 'bg-amber-50', text: 'text-amber-500' },
    'completed': { label: '已出貨', bg: 'bg-emerald-50', text: 'text-emerald-500' },
    'failed': { label: '無法出貨', bg: 'bg-red-50', text: 'text-red-400' },
    'cancelled': { label: '已取消', bg: 'bg-slate-50', text: 'text-slate-300' },
  };

  const cardStyle = "bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-100 transition-all";
  const inputStyle = "w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-blue-400 focus:ring-4 focus:ring-blue-50 text-sm font-medium transition-all rounded-2xl p-4 outline-none";
  const labelStyle = "text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block ml-1";

  const handleEditClick = (order) => {
    setEditingOrder({
      ...order,
      newAmount: order.amount || 1,
      newNotes: order.notes || '',
      newCycle: order.estimated_cycle_days || 30,
      newAddress: order.delivery_address || '',
      unitPrice: order.price || 0 // 儲存單價供計算預覽
    });
    setShowLocationList(false);
    setIsEditModalOpen(true);
  };

  const handleUpdateOrder = async () => {
    if (isSubmitting) return;
    try {
      setIsSubmitting(true);
      const payload = {
        amount: editingOrder.newAmount,
        notes: editingOrder.newNotes,
        estimated_cycle_days: editingOrder.newCycle,
        delivery_address: editingOrder.newAddress
      };
      await axios.patch(`${API_BASE_URL}/buy/${editingOrder.buy_record_id || editingOrder.id}/`, payload);
      alert("訂單已更新");
      setIsEditModalOpen(false);
      onRefresh();
    } catch (error) {
      alert("更新失敗：" + (error.response?.data?.message || error.message));
    } finally {
      setIsSubmitting(false);
    }
  };
  const handleCancelClick = async (orderId) => {
    if (!window.confirm("確定要取消此訂單嗎？")) return;
    try {
      await onCancelOrder(orderId);
      if (onRefresh) onRefresh();
    } catch (error) {
      console.error("取消失敗", error);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center gap-3">
        <History className="text-blue-600" size={28} />
        <h2 className="text-2xl font-black text-slate-800">購買紀錄 ({orders.length})</h2>
      </div>

      <div className="space-y-6">
        {orders.length > 0 ? orders.map(order => {
          const status = statusMap[order.order_status] || { label: order.order_status, bg: 'bg-slate-50', text: 'text-slate-400' };
          return (
            <div key={order.buy_record_id || order.id} className="bg-white rounded-[2.5rem] p-8 shadow-sm border border-slate-100 relative group transition-all hover:shadow-xl hover:shadow-slate-100/50 hover:border-slate-200">
              {/* Order Meta Header */}
              <div className="flex justify-between items-center mb-6">
                <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest pl-1">
                  訂單ID #{order.buy_record_id || order.id}
                </span>
                <span className={`${status.bg} ${status.text} text-[10px] font-black px-4 py-1.5 rounded-xl`}>
                  {status.label}
                </span>
              </div>

              <div className="flex gap-8">
                {/* Product Icon Box */}
                <div className="w-24 h-24 rounded-[2rem] bg-slate-50 flex items-center justify-center text-slate-200 shrink-0 group-hover:bg-blue-50 group-hover:text-blue-200 transition-colors shadow-inner">
                  <Package size={40} />
                </div>

                {/* Content Area */}
                <div className="flex-1 min-w-0">
                  <h3 className="text-2xl font-black text-slate-800 mb-3">{order.product_name || "團購商品"}</h3>

                  {/* Detailed Data Badges */}
                  <div className="flex flex-wrap items-center gap-4 mb-5">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-400">
                      <ShoppingCart size={14} className="text-slate-300" /> {order.amount} {order.displayUnit || '罐'}
                    </div>
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-400">
                      <Clock size={14} className="text-slate-300" /> 週期：{order.estimated_cycle_days || 0} 天
                    </div>
                    <div className="bg-blue-50 text-blue-600 px-4 py-1.5 rounded-full font-black text-[11px] border border-blue-100 shadow-sm shadow-blue-50">
                      總計：${Math.round(order.total_price)} / {order.displayUnit || '罐'}
                    </div>
                  </div>

                  {/* Delivery & Notes */}
                  <div className="space-y-2.5">
                    <div className="flex items-start gap-2.5 text-xs font-bold text-slate-500">
                      <MapPin size={14} className="mt-0.5 text-slate-300 shrink-0" />
                      <span className="line-clamp-1">配送地址：{order.delivery_address || '請選擇接送地址'}</span>
                    </div>
                    {order.notes && (
                      <div className="flex items-start gap-2.5 text-xs font-black text-amber-600/80">
                        <MessageSquare size={14} className="mt-0.5 shrink-0" />
                        <span>備註：{order.notes}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Action Buttons Overlay or Footer */}
              <div className="mt-8 pt-6 border-t border-slate-50 flex justify-end items-center gap-6">
                {(order.order_status === 'confirmed' || order.order_status === 'shipped') && (
                  <button
                    onClick={() => handleEditClick(order)}
                    className="flex items-center gap-2 text-blue-600 text-[13px] font-black border border-blue-100 px-5 py-2.5 rounded-2xl hover:bg-blue-50 transition-all active:scale-95"
                  >
                    <Edit3 size={15} /> 修改
                  </button>
                )}
                {order.order_status === 'confirmed' && (
                  <button
                    onClick={() => handleCancelClick(order.buy_record_id || order.id)}
                    className="text-red-400 text-[13px] font-black hover:text-red-600 transition-all px-4 active:scale-95"
                  >
                    取消
                  </button>
                )}
              </div>
            </div>
          );
        }) : (
          <div className="py-24 text-center bg-slate-50/50 rounded-[3rem] border-2 border-dashed border-slate-200">
            <History size={48} className="mx-auto text-slate-200 mb-4" />
            <p className="font-black text-slate-400">目前尚無任何訂購紀錄</p>
          </div>
        )}
      </div>

      {/* 修改訂單 Modal */}
      {isEditModalOpen && editingOrder && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-md flex items-center justify-center p-4 z-[9999] animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-lg rounded-[3rem] p-10 relative shadow-2xl animate-in zoom-in-95 duration-300">
            <h3 className="text-2xl font-black text-slate-800 mb-8 flex items-center gap-3">
              <Package className="text-blue-600" /> 修改訂單內容
            </h3>

            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className={labelStyle}>預訂數量</label>
                  <div className="space-y-2">
                    <input 
                      type="number" 
                      value={editingOrder.newAmount} 
                      onChange={e => setEditingOrder({ ...editingOrder, newAmount: e.target.value })} 
                      className={inputStyle} 
                      min="1" 
                    />
                    <div className="px-2 flex justify-between items-center text-[10px] font-bold">
                      <span className="text-slate-400">單價: ${Math.round(editingOrder.unitPrice)}</span>
                      <span className="text-blue-600">更新預算: ${Math.round(editingOrder.unitPrice * (editingOrder.newAmount || 0))}</span>
                    </div>
                  </div>
                </div>
                <div>
                  <label className={labelStyle}>消耗週期 (天)</label>
                  <input type="number" value={editingOrder.newCycle} onChange={e => setEditingOrder({ ...editingOrder, newCycle: e.target.value })} className={inputStyle} min="1" />
                </div>
              </div>

              <div className="relative">
                <div className="flex justify-between items-center mb-2">
                  <label className={labelStyle + " !mb-0"}>配送地址</label>
                  {frequentLocations.length > 0 && (
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setShowLocationList(!showLocationList)}
                        className="text-[11px] font-black text-blue-600 flex items-center gap-1.5 hover:bg-blue-50 px-3 py-1 rounded-lg transition-all"
                      >
                        <MapPin size={12} /> 常用地點
                      </button>

                      {showLocationList && (
                        <div className="absolute right-0 mt-2 w-64 bg-white border border-slate-100 rounded-2xl shadow-2xl py-3 z-50 animate-in fade-in zoom-in-95 duration-200">
                          <div className="px-4 pb-2 border-b border-slate-50 mb-2">
                            <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">您的常用地點</p>
                          </div>
                          <div className="max-h-48 overflow-y-auto">
                            {frequentLocations.map(loc => (
                              <button
                                key={loc.location_id || loc.id}
                                type="button"
                                onClick={() => {
                                  setEditingOrder({ ...editingOrder, newAddress: loc.address });
                                  setShowLocationList(false);
                                }}
                                className="w-full text-left px-4 py-2.5 hover:bg-slate-50 transition-colors group"
                              >
                                <p className="text-xs font-black text-slate-700 group-hover:text-blue-600 truncate">{loc.location_name}</p>
                                <p className="text-[10px] text-slate-400 truncate mt-0.5">{loc.address}</p>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="relative group">
                  <MapPin size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-blue-500 transition-colors" />
                  <input
                    type="text"
                    value={editingOrder.newAddress}
                    onChange={e => setEditingOrder({ ...editingOrder, newAddress: e.target.value })}
                    className={inputStyle + " pl-12"}
                    placeholder="請輸入詳細地址"
                  />
                </div>
              </div>

              <div>
                <label className={labelStyle}>訂單備註</label>
                <textarea value={editingOrder.newNotes} onChange={e => setEditingOrder({ ...editingOrder, newNotes: e.target.value })} className={inputStyle + " h-24"} placeholder="是否有特殊的配送需求？" />
              </div>

              <div className="flex gap-4 pt-4">
                <button
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-8 py-4 text-sm font-black text-slate-400 bg-white border border-slate-200 rounded-2xl hover:bg-slate-50 transition-all flex-1"
                >
                  取消
                </button>
                <button
                  onClick={handleUpdateOrder}
                  disabled={isSubmitting}
                  className="px-8 py-4 text-sm font-black text-white bg-slate-900 rounded-2xl shadow-xl shadow-slate-200 hover:bg-blue-600 transition-all flex-1 disabled:opacity-50"
                >
                  {isSubmitting ? '更新中...' : '確認修改儲存'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
