import { useMemo, useState } from 'react'
import { ToolCard, CopyButton, inputCls, selectCls } from '../components/ToolLayout'

const WEEKDAYS = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']

function formatLocalDate(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function parseLocalDate(str: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str.trim())
  if (!m) return null
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  return Number.isNaN(d.getTime()) ? null : d
}

export function DateCalcTool() {
  const today = formatLocalDate(new Date())
  const [startDate, setStartDate] = useState(today)
  const [endDate, setEndDate] = useState(() => {
    const d = new Date()
    d.setDate(d.getDate() + 30)
    return formatLocalDate(d)
  })

  const [baseDate, setBaseDate] = useState(today)
  const [direction, setDirection] = useState<'add' | 'sub'>('add')
  const [amount, setAmount] = useState(7)
  const [unit, setUnit] = useState<'days' | 'weeks' | 'months' | 'years'>('days')

  const diffResult = useMemo(() => {
    const d1 = parseLocalDate(startDate)
    const d2 = parseLocalDate(endDate)
    if (!d1 || !d2) return null
    const ms = d2.getTime() - d1.getTime()
    const days = Math.round(ms / (1000 * 60 * 60 * 24))
    let workdays = 0
    if (Math.abs(days) <= 40000) {
      const step = days >= 0 ? 1 : -1
      const cur = new Date(d1)
      for (let i = 0; i < Math.abs(days); i++) {
        cur.setDate(cur.getDate() + step)
        const w = cur.getDay()
        if (w !== 0 && w !== 6) workdays += step
      }
    }
    return { days, workdays, hours: days * 24, weeks: (days / 7).toFixed(1) }
  }, [startDate, endDate])

  const calcResult = useMemo(() => {
    const d = parseLocalDate(baseDate)
    if (!d) return null
    const sign = direction === 'add' ? 1 : -1
    const n = amount * sign
    if (unit === 'days') d.setDate(d.getDate() + n)
    else if (unit === 'weeks') d.setDate(d.getDate() + n * 7)
    else if (unit === 'months') d.setMonth(d.getMonth() + n)
    else if (unit === 'years') d.setFullYear(d.getFullYear() + n)
    const startOfYear = new Date(d.getFullYear(), 0, 1)
    const dayOfYear = Math.floor((d.getTime() - startOfYear.getTime()) / 86400000) + 1
    return {
      date: formatLocalDate(d),
      weekday: WEEKDAYS[d.getDay()],
      dayOfYear,
    }
  }, [baseDate, direction, amount, unit])

  return (
    <ToolCard
      title="时间计算器"
      description="计算两个日期之间的天数差，以及按天/周/月/年向前或向后推算日期"
      guide={
        <div className="space-y-1">
          <p>• <strong>日期差</strong>：支持正负天数计算，快速换算为周数与小时数。</p>
          <p>• <strong>日期推算</strong>：选择基准日期后，可自由向前（减去）或向后（加上）推算目标日期及星期。</p>
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
          <h3 className="mb-4 text-sm font-semibold">1. 日期差计算</h3>
          <div className="flex flex-col gap-3">
            <label className="flex flex-col gap-1 text-xs text-neutral-500">
              <span>开始日期</span>
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className={inputCls} />
            </label>
            <label className="flex flex-col gap-1 text-xs text-neutral-500">
              <span>结束日期</span>
              <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className={inputCls} />
            </label>
            {diffResult && (
              <div className="mt-2 rounded-lg bg-neutral-50 p-3 text-sm dark:bg-neutral-950">
                <div>相差天数：<span className="font-mono font-bold text-lg">{diffResult.days}</span> 天</div>
                <div className="mt-1 text-xs text-neutral-500">工作日：{diffResult.workdays} 天 · 约 {diffResult.weeks} 周 / {diffResult.hours} 小时</div>
              </div>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
          <h3 className="mb-4 text-sm font-semibold">2. 日期前后推算</h3>
          <div className="flex flex-col gap-3">
            <label className="flex flex-col gap-1 text-xs text-neutral-500">
              <span>基准日期</span>
              <input type="date" value={baseDate} onChange={(e) => setBaseDate(e.target.value)} className={inputCls} />
            </label>
            <div className="flex gap-2">
              <select
                value={direction}
                onChange={(e) => setDirection(e.target.value as any)}
                className="rounded-lg border border-neutral-200 bg-white px-2.5 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-800"
              >
                <option value="add">向后 (+)</option>
                <option value="sub">向前 (-)</option>
              </select>
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                className={`${inputCls} w-24 font-mono`}
              />
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value as any)}
                className="rounded-lg border border-neutral-200 bg-white px-2.5 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-800"
              >
                <option value="days">天</option>
                <option value="weeks">周</option>
                <option value="months">月</option>
                <option value="years">年</option>
              </select>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[
                { label: '+7天', dir: 'add' as const, amt: 7, u: 'days' as const },
                { label: '+30天', dir: 'add' as const, amt: 30, u: 'days' as const },
                { label: '+1年', dir: 'add' as const, amt: 1, u: 'years' as const },
                { label: '-30天', dir: 'sub' as const, amt: 30, u: 'days' as const },
              ].map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => { setDirection(p.dir); setAmount(p.amt); setUnit(p.u) }}
                  className="rounded border border-neutral-200 px-2 py-0.5 text-xs text-neutral-600 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
                >
                  {p.label}
                </button>
              ))}
            </div>
            {calcResult && (
              <div className="mt-2 flex items-center justify-between rounded-lg bg-neutral-50 p-3 dark:bg-neutral-950">
                <div>
                  <div className="font-mono text-lg font-bold">{calcResult.date}</div>
                  <div className="text-xs text-neutral-500">{calcResult.weekday} · 当年第 {calcResult.dayOfYear} 天</div>
                </div>
                <CopyButton text={calcResult.date} />
              </div>
            )}
          </div>
        </div>
      </div>
    </ToolCard>
  )
}
