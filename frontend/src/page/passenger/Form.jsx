// --- 1. 匯入 axios ---
import axios from 'axios'
import React, { useEffect, useMemo, useState } from 'react'
// import { useNavigate } from 'react-router-dom'

export default function Form() {
    // const navigate = useNavigate()
    const [date, setDate] = useState('')
    const [time, setTime] = useState('')
    const [pickup, setPickup] = useState('')
    const [dropoff, setDropoff] = useState('')
    const [sameAsPickup, setSameAsPickup] = useState(true)
    const [specialRequests, setSpecialRequests] = useState('')

    // --- (新增) 處理 API 錯誤的 state ---
    const [error, setError] = useState(null)

    const quickOptions = [
        '需要輪椅空間',
        '插管',
        '爬梯機',
    ]

    function addQuickOption(option) {
        setSpecialRequests(prev => {
            if (prev.trim() === '') {
                return option
            }
            return prev + '、' + option
        })
    }

    useEffect(() => {
        if (sameAsPickup) {
            setDropoff(pickup)
        }
    }, [sameAsPickup, pickup])

    const canSubmit = useMemo(() => Boolean(date && time && pickup), [date, time, pickup])

    // --- 2. 修改 handleSubmit 函式 ---
    async function handleSubmit(e) {
        e.preventDefault()
        if (!canSubmit) {
            alert('請完整填寫：日期、時間、取車地點')
            return
        }

        // (A) 組合 API 需要的 'datetime' 格式
        // 將 '2025-11-18' 和 '14:30' 合併成 '2025-11-18T14:30:00'
        const isoDateTime = `${date}T${time}:00`

        // (B) 準備要發送給 Django API 的資料 (payload)
        // 欄位名稱必須和你的 Serializer 裡 'fields' 列表一致
        const apiPayload = {
            // 
            // ⚠️ 關鍵：你必須從你的登入狀態 (Auth Context 或 localStorage) 取得 user ID
            // 
            user: 1, // <--- 範例 ID，請務必替換成真實的登入使用者 ID
            
            // driver_profile: null, // 我們可以先不傳，因為 model 允許 null
            
            pickup_location: pickup,
            dropoff_location: sameAsPickup ? pickup : dropoff,
            datetime: isoDateTime,
            status: 'pending', // 給一個預設狀態
            reserve_type: 'standard', // 給一個預設類型
            notes: specialRequests,
        }

        setError(null) // 清除先前的錯誤

        // (C) 使用 try...catch 結構來發送 API 請求
        try {
            // 'api/reservation/' 是我們在 Django urls.py 中設定的網址
            const response = await axios.post('http://127.0.0.1:8000/api/reservation/', apiPayload)

            // (D) 請求成功
            console.log('Reservation created:', response.data)
            alert('預約已成功送出！')

            // 成功後，你可以重置表單或導向到下一頁
            // navigate('/drivers', { state: { newReservation: response.data } })
            handleReset() // 或者直接重置表單

        } catch (err) {
            // (E) 請求失敗
            console.error('Error creating reservation:', err.response ? err.response.data : err.message)
            
            let errorMessage = '預約送出失敗，請稍後再試。'
            
            // 試著解析 DRF 回傳的驗證錯誤
            if (err.response && err.response.data) {
                try {
                    // DRF 錯誤格式：{ "field_name": ["Error message."]}
                    const errors = err.response.data
                    const messages = Object.keys(errors)
                        .map(key => `${key}: ${errors[key].join(' ')}`)
                        .join('\n')
                    errorMessage = `儲存失敗：\n${messages}`
                } catch (err) {
                    // 如果回傳的不是預期的錯誤物件
                    errorMessage = `發生錯誤：${JSON.stringify(err.response.data)}`
                }
            }
            
            setError(errorMessage) // 設定錯誤訊息
            alert(errorMessage) // 跳出錯誤視窗
        }
    }

    function handleReset() {
        setDate('')
        setTime('')
        setPickup('')
        setDropoff('')
        setSameAsPickup(true)
        setSpecialRequests('')
        setError(null)
    }

    return (
        <div className="min-h-dvh bg-linear-to-b from-slate-50 to-white">
            <main className="mx-auto max-w-3xl px-6 py-10">
                <div className="mb-8 text-center">
                    <h1 className="text-3xl font-bold tracking-tight text-slate-900">填寫行程資訊</h1>
                    <p className="mt-2 text-slate-600">請填寫出發日期與時間、上車與下車地點。</p>
                </div>

                <form onSubmit={handleSubmit} onReset={handleReset} className="grid gap-6">
                    <div className="grid gap-4 sm:grid-cols-2">
                        {/* ... 日期和時間欄位 (無變動) ... */}
                        <div>
                            <label className="block text-sm font-medium text-slate-700">日期</label>
                            <input
                                type="date"
                                value={date}
                                onChange={e => setDate(e.target.value)}
                                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-slate-900 shadow-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700">時間</label>
                            <input
                                type="time"
                                value={time}
                                onChange={e => setTime(e.target.value)}
                                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-slate-900 shadow-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700">上車地點</label>
                        <input
                            type="text"
                            placeholder="例如：台北車站東三門"
                            value={pickup}
                            onChange={e => setPickup(e.target.value)}
                            className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-slate-900 shadow-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                        />
                    </div>
                    <div>
                        {/* --- 3. (新增) Checkbox --- */}
                        <div className="flex items-center justify-between mb-1">
                            <label className="block text-sm font-medium text-slate-700">下車地點</label>
                            <div className="flex items-center">
                                <input
                                    id="sameAsPickup"
                                    type="checkbox"
                                    checked={sameAsPickup}
                                    onChange={e => setSameAsPickup(e.target.checked)}
                                    className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                />
                                <label htmlFor="sameAsPickup" className="ml-2 block text-sm text-slate-700">
                                    同上車地點
                                </label>
                            </div>
                        </div>
                        
                        {/* --- 4. (修正 Bug) 修正 value 和 onChange --- */}
                        <input
                            type="text"
                            placeholder={sameAsPickup ? "同上車地點" : "請輸入下車地點"}
                            value={sameAsPickup ? pickup : dropoff}
                            onChange={e => setDropoff(e.target.value)}
                            disabled={sameAsPickup} // 當勾選時，禁用此欄位
                            className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-slate-900 shadow-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500 disabled:bg-slate-50 disabled:text-slate-500"
                        />
                    </div>

                    {/* ... 特殊需求 (無變動) ... */}
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">特殊需求</label>
                        <div className="mb-3 flex flex-wrap gap-2">
                            {quickOptions.map((option) => (
                                <button
                                    key={option}
                                    type="button"
                                    onClick={() => addQuickOption(option)}
                                    className="inline-flex items-center rounded-full border border-slate-300 bg-white px-3 py-1 text-sm text-slate-700 shadow-sm hover:bg-slate-50 hover:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
                                >
                                    + {option}
                                </button>
                            ))}
                        </div>
                        <textarea
                            placeholder="點擊上方快速選項或手動輸入特殊需求"
                            value={specialRequests}
                            onChange={e => setSpecialRequests(e.target.value)}
                            rows={3}
                            className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-slate-900 shadow-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500 resize-none"
                        />
                    </div>
                    
                    {/* --- (新增) 顯示 API 錯誤訊息 --- */}
                    {error && (
                        <div className="rounded-md border border-red-300 bg-red-50 p-4 text-sm text-red-700">
                            <strong>錯誤：</strong>
                            <pre className="whitespace-pre-wrap font-sans mt-1">{error}</pre>
                        </div>
                    )}

                    <div className="mt-2 flex flex-wrap items-center justify-end gap-3">
                        {/* ... 按鈕 (無變動) ... */}
                        <button
                            type="reset"
                            className="inline-flex items-center justify-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-2 text-slate-700 shadow-sm hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                            清除
                        </button>
                        <button
                            type="submit"
                            disabled={!canSubmit}
                            className="inline-flex items-center justify-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-white shadow hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
                        >
                            送出預約
                        </button>
                    </div>
                </form>
            </main>

            <footer className="mt-12 border-t py-6 text-center text-sm text-slate-500">© {new Date().getFullYear()} CarGo. All rights reserved.</footer>
        </div>
    )
}