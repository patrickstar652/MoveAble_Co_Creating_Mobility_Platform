import React, { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

export default function Form() {
	const navigate = useNavigate()
	const [date, setDate] = useState('')
	const [time, setTime] = useState('')
	const [pickup, setPickup] = useState('')
	const [dropoff, setDropoff] = useState('')
	const [sameAsPickup, setSameAsPickup] = useState(true)
	const [specialRequests, setSpecialRequests] = useState('')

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

	function handleSubmit(e) {
		e.preventDefault()
		if (!canSubmit) {
			alert('請完整填寫：日期、時間、取車地點')
			return
		}
		const payload = {
			date,
			time,
			pickup,
			dropoff: sameAsPickup ? pickup : dropoff,
			specialRequests,
		}
		console.log('Form submitted:', payload)
		navigate('/drivers', { state: { formData: payload } })
	}

	function handleReset() {
		setDate('')
		setTime('')
		setPickup('')
		setDropoff('')
		setSameAsPickup(true)
		setSpecialRequests('')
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
						<label className="block text-sm font-medium text-slate-700">下車地點</label>
						<input
							type="text"
							placeholder="例如：台北車站東三門"
							value={pickup}
							onChange={e => setPickup(e.target.value)}
							className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-slate-900 shadow-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
						/>
					</div>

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