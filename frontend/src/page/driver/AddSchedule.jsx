import React, { useState } from 'react'
import axios from 'axios'

export default function AddSchedule({ selectedDate, currentDate, onClose, onSuccess }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [formData, setFormData] = useState({
    date: selectedDate ? `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(selectedDate).padStart(2, '0')}` : '',
    time: '',
    // passenger: '', // 移除這個
    phone: '',
    pickup: '',
    dropoff: '',
    serviceType: 'standard', 
    notes: '',
  })

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    // 驗證：只檢查剩下的必填欄位
    if (!formData.date || !formData.time || !formData.pickup || !formData.dropoff) {
      setError('請填寫紅色必填欄位')
      return
    }

    setLoading(true)
    setError(null)

    try {
      const isoDateTime = `${formData.date}T${formData.time}:00`

      const payload = {
        driver_profile: 1, // 司機 ID
        user: null,        // 預設為 null (讓後端肉搜)
        
        // 只傳電話，後端肉搜不到 user 就只存電話，名字留空
        passenger_phone: formData.phone, 
        guest_phone: formData.phone,     
        guest_name: null, // 既然沒填，就送 null
        
        pickup_location: formData.pickup,
        dropoff_location: formData.dropoff,
        datetime: isoDateTime,
        status: 'confirmed',
        reserve_type: formData.serviceType,
        notes: formData.notes,
      }

      const response = await axios.post('http://127.0.0.1:8000/api/reservation/', payload)

      if (response.status === 201) {
        setError(null)
        alert('✅ 預約新增成功！')
        onSuccess()
        onClose()
      }
    } catch (err) {
      console.error('Error adding schedule:', err)
      if (err.response?.data) {
        const errorMsg = typeof err.response.data === 'object' 
          ? Object.values(err.response.data).join(', ')
          : JSON.stringify(err.response.data)
        setError(`新增失敗：${errorMsg}`)
      } else {
        setError('新增失敗，請確認伺服器狀態')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-xl rounded-xl border border-slate-100 bg-white shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* 標題區塊 */}
        <div className="border-b border-slate-100 bg-slate-50/50 px-6 py-4 flex justify-between items-center">
          <div>
            <h2 className="text-lg font-bold text-slate-800">新增代客預約</h2>
            <p className="text-xs text-slate-500 mt-0.5">輸入電話即可自動連結 APP 會員</p>
          </div>
          <button onClick={onClose} className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors">
            <svg className="size-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <div className="overflow-y-auto p-6">
          <form id="add-schedule-form" onSubmit={handleSubmit} className="space-y-6">
            
            {error && (
              <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600 flex items-center gap-2 border border-red-100">
                <svg className="size-4 shrink-0" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd"/></svg>
                {error}
              </div>
            )}

            {/* 電話 (單獨一行，最重要) */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                乘客電話 <span className="text-blue-500 text-xs font-normal ml-1">(搜尋會員用)</span>
              </label>
              <div className="relative">
                <input
                  type="tel"
                  name="phone"
                  placeholder="09xx-xxx-xxx"
                  value={formData.phone}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                />
                <svg className="absolute left-3 top-2.5 size-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>
              </div>
            </div>

            <hr className="border-slate-100" />

            {/* 日期與時間 (併排) */}
            <div className="grid grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  預約日期 <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  name="date"
                  value={formData.date}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  預約時間 <span className="text-red-500">*</span>
                </label>
                <input
                  type="time"
                  name="time"
                  value={formData.time}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  required
                />
              </div>
            </div>

            {/* 地點 (併排) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  上車地點 <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    name="pickup"
                    placeholder="請輸入地點"
                    value={formData.pickup}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                    required
                  />
                  <div className="absolute left-3 top-2.5 size-2.5 rounded-full bg-emerald-500 ring-2 ring-emerald-100"></div>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  下車地點 <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    name="dropoff"
                    placeholder="請輸入地點"
                    value={formData.dropoff}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                    required
                  />
                  <div className="absolute left-3 top-2.5 size-2.5 rounded-full bg-orange-500 ring-2 ring-orange-100"></div>
                </div>
              </div>
            </div>

            {/* 其他資訊 */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <div className="sm:col-span-1">
                <label className="block text-sm font-medium text-slate-700 mb-1.5">服務類型</label>
                <select name="serviceType" value={formData.serviceType} onChange={handleChange} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:ring-1 focus:ring-blue-500">
                  <option value="standard">一般接送</option>
                  <option value="rehab">復康巴士</option>
                  <option value="longterm">長照專車</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-1.5">備註</label>
                <input type="text" name="notes" placeholder="特殊需求..." value={formData.notes} onChange={handleChange} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:ring-1 focus:ring-blue-500" />
              </div>
            </div>
          </form>
        </div>

        <div className="border-t border-slate-100 bg-slate-50/50 px-6 py-4 flex justify-end gap-3">
          <button type="button" onClick={onClose} className="rounded-lg border border-slate-300 bg-white px-5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors">取消</button>
          <button type="submit" form="add-schedule-form" disabled={loading} className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-1 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">{loading ? '處理中...' : '確認新增'}</button>
        </div>
      </div>
    </div>
  )
}