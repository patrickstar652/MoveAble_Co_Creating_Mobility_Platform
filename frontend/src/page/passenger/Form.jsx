// --- 1. 匯入 axios ---
import axios from 'axios'
import React, { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

export default function Form() {
    const navigate = useNavigate()
    const [date, setDate] = useState('')
    const [time, setTime] = useState('')
    const [pickup, setPickup] = useState('')
    const [dropoff, setDropoff] = useState('')
    const [specialRequests, setSpecialRequests] = useState('')
    // 服務類型選項
    const [serviceType, setServiceType] = useState('selfpay')

    // 處理 API 錯誤的 state
    const [error, setError] = useState(null)

    // 計算日期範圍：未來 3~14 天
    const today = new Date();
    const minDate = new Date(today);
    minDate.setDate(minDate.getDate() + 3);
    const maxDate = new Date(today);
    maxDate.setDate(maxDate.getDate() + 14);

    const minDateStr = minDate.toISOString().split('T')[0];
    const maxDateStr = maxDate.toISOString().split('T')[0];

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
        // 已移除「同上車地點」功能
    }, [])

    const canSubmit = useMemo(() => Boolean(date && time && pickup && dropoff), [date, time, pickup, dropoff])

    // --- 2. 修改 handleSubmit 函式 ---
    async function handleSubmit(e) {
        e.preventDefault()
        if (!canSubmit) {
            alert('請完整填寫：日期、時間、上車地點、下車地點')
            return
        }

        // (A) 組合 API 需要的 'datetime' 格式
        const isoDateTime = `${date}T${time}:00`

        // (B) 準備要發送給 Django API 的資料 (payload)
        // 🔥 從 localStorage 讀取當前乘客 ID (預設為 3)
        const currentUserId = localStorage.getItem('currentPassengerId') || 3;

        const apiPayload = {
            // 🔥 使用動態乘客 ID (後端 Reservation.user_id 是 BigIntegerField)
            user_id: parseInt(currentUserId),

            // 🔥 不指定 owner_driver，讓後端自動從 member_profile 查詢負責司機
            // owner_driver: null, // 移除 - 後端會自動指派

            pickup_location: pickup,
            dropoff_location: dropoff,
            datetime: isoDateTime,
            status: 'pending', // 預設 pending，後端會根據司機忙碌程度決定是否改為 confirmed
            reserve_type: serviceType, // 使用選擇的服務類型
            notes: specialRequests,
        }

        setError(null)

        // (C) 使用 try...catch 結構來發送 API 請求
        try {
            const response = await axios.post('http://127.0.0.1:8000/api/reservation/', apiPayload)

            // (D) 請求成功
            console.log('Reservation created:', response.data)

            // 根據後端回傳的狀態，給予不同的提示
            if (response.data.status === 'confirmed') {
                alert('✅ 預約成功！司機已確認接單。')
            } else {
                alert('⚠️ 預約已送出，但該時段司機較忙碌，目前狀態為「待接單」。')
            }

            handleReset()
            navigate('/history')

        } catch (err) {
            // (E) 請求失敗
            console.error('Error creating reservation:', err.response ? err.response.data : err.message)

            let errorMessage = '預約送出失敗，請稍後再試。'

            if (err.response && err.response.data) {
                try {
                    const errors = err.response.data
                    const messages = Object.keys(errors)
                        .map(key => `${key}: ${errors[key].join(' ')}`)
                        .join('\n')
                    errorMessage = `儲存失敗：\n${messages}`
                } catch (err) {
                    errorMessage = `發生錯誤：${JSON.stringify(err.response.data)}`
                }
            }

            setError(errorMessage)
            alert(errorMessage)
        }
    }

    function handleReset() {
        setDate('')
        setTime('')
        setPickup('')
        setDropoff('')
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
                        <div>
                            <label className="block text-sm font-medium text-slate-700">日期</label>
                            <input
                                type="date"
                                value={date}
                                onChange={e => setDate(e.target.value)}
                                min={minDateStr}
                                max={maxDateStr}
                                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-slate-900 shadow-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                            />
                            <p className="mt-1 text-xs text-slate-500">請選擇未來 3~14 天內的日期</p>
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
                        <label className="block text-sm font-medium text-slate-700">下車地點</label>
                        <input
                            type="text"
                            placeholder="例如：內湖科技園區"
                            value={dropoff}
                            onChange={e => setDropoff(e.target.value)}
                            className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-slate-900 shadow-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                        />
                    </div>

                    {/* <div>
                        <label className="block text-sm font-medium text-slate-700">服務類型</label>
                        <select
                            value={serviceType}
                            onChange={e => setServiceType(e.target.value)}
                            className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-slate-900 shadow-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                        >
                            <option value="selfpay">自費</option>
                            <option value="longterm">長照</option>
                        </select>
                    </div> */}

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

                    {error && (
                        <div className="rounded-md border border-red-300 bg-red-50 p-4 text-sm text-red-700">
                            <strong>錯誤：</strong>
                            <pre className="whitespace-pre-wrap font-sans mt-1">{error}</pre>
                        </div>
                    )}

                    <div className="mt-2 flex flex-wrap items-center justify-end gap-3">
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