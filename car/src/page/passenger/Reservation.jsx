import React, { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
const CARS = [
  {
    id: 'rehab',
    name: '復康',
    desc: '無障礙接送，附協助服務',
    price: 600,
    features: ['輪椅友善', '協助上下車', '門到門服務'],
    color: 'bg-emerald-50 border-emerald-200',
    badge: 'text-emerald-700 bg-emerald-100',
  },
  {
    id: 'longterm',
    name: '長照',
    desc: '照護陪同，安全貼心',
    price: 700,
    features: ['照護陪同', '彈性加停', '醫療院所熟悉'],
    color: 'bg-blue-50 border-blue-200',
    badge: 'text-blue-700 bg-blue-100',
  },
  {
    id: 'selfpay',
    name: '自費',
    desc: '彈性路線，透明計價',
    price: 500,
    features: ['快速叫車', '彈性路線', '透明計價'],
    color: 'bg-amber-50 border-amber-200',
    badge: 'text-amber-800 bg-amber-100',
  },
]

export default function Reservation() {
  const navigate = useNavigate()
  const [selected, setSelected] = useState('rehab')
  const plan = useMemo(() => CARS.find(c => c.id === selected) || CARS[0], [selected])

  function confirmSelection() {
    alert(`已選擇：${plan.name}`)
    console.log('Selected plan:', plan)
    navigate('/form')
  }

  return (
    <div className="min-h-dvh bg-linear-to-b from-slate-50 to-white">
      <main className="mx-auto max-w-4xl px-6 py-10">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">預約車種服務</h1>
          <p className="mt-2 text-slate-600">請選擇需要的服務類型：復康、長照或自費。</p>
        </div>

        {/* 三種類型 — 垂直排列 */}
        <section aria-label="服務類型" className="flex flex-col gap-4">
          {CARS.map(c => (
            <button
              key={c.id}
              type="button"
              onClick={() => setSelected(c.id)}
              className={[
                'group relative w-full rounded-2xl border p-5 text-left transition',
                'hover:shadow-md focus:outline-none focus:ring-2 focus:ring-blue-500',
                selected === c.id ? `${c.color} shadow-sm` : 'bg-white border-slate-200',
              ].join(' ')}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className={`inline-flex items-center rounded-md px-3 py-1 text-lg sm:text-2xl font-extrabold leading-none ${c.badge}`}>
                      {c.name}
                    </span>
                    {selected === c.id && (
                      <span className="text-xs text-blue-600">已選擇</span>
                    )}
                  </div>
                  <p className="mt-2 text-sm text-slate-600">{c.desc}</p>
                  <ul className="mt-3 grid gap-1.5 text-sm text-slate-600 sm:grid-cols-3">
                    {c.features.map(f => (
                      <li key={f} className="flex items-center gap-2">
                        <svg className="size-4 text-emerald-500" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                          <path fillRule="evenodd" d="M16.704 5.29a1 1 0 010 1.415l-7.5 7.5a1 1 0 01-1.414 0l-3-3A1 1 0 015.29 9.79l2.293 2.292 6.793-6.792a1 1 0 011.415 0z" clipRule="evenodd" />
                        </svg>
                        {f}
                      </li>
                    ))}
                  </ul>
                </div>
                {/* price removed as per design */}
              </div>
              <div className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-black/5 group-hover:ring-black/10" />
            </button>
          ))}
        </section>

        <div className="mt-6 flex justify-center">
          <button
            type="button"
            onClick={confirmSelection}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-blue-600 px-5 py-2.5 text-white shadow hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            確認選擇（{plan.name}）
          </button>
        </div>
      </main>

      <footer className="mt-12 border-t py-6 text-center text-sm text-slate-500">© {new Date().getFullYear()} CarGo. All rights reserved.</footer>
    </div>
  )
}

