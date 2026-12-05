import { useMemo, useState } from 'react'
import { ToolCard, CopyButton, inputCls } from '../components/ToolLayout'
import { useI18n } from '../i18n'

const WEEKDAYS_I18N: [string, string, string][] = [
  ['星期日', 'Sunday', 'Sonntag'],
  ['星期一', 'Monday', 'Montag'],
  ['星期二', 'Tuesday', 'Dienstag'],
  ['星期三', 'Wednesday', 'Mittwoch'],
  ['星期四', 'Thursday', 'Donnerstag'],
  ['星期五', 'Friday', 'Freitag'],
  ['星期六', 'Saturday', 'Samstag'],
]

function formatLocalDate(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function formatLocalDateTime(d: Date): string {
  const pad = (n: number, len = 2) => String(n).padStart(len, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}.${pad(d.getMilliseconds(), 3)}`
}

function parseLocalDate(str: string): Date | null {
  const trimmed = str.trim()
  if (trimmed.includes('T')) {
    const d = new Date(trimmed)
    return Number.isNaN(d.getTime()) ? null : d
  }
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed)
  if (!m) return null
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  return Number.isNaN(d.getTime()) ? null : d
}

export function DateCalcTool() {
  const { t } = useI18n()
  const today = formatLocalDate(new Date())
  const [startDate, setStartDate] = useState(() => formatLocalDateTime(new Date()))
  const [endDate, setEndDate] = useState(() => {
    const d = new Date()
    d.setDate(d.getDate() + 30)
    return formatLocalDateTime(d)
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
    const seconds = Math.round(ms / 1000)
    const hours = Math.round(ms / (1000 * 60 * 60))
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
    return {
      ms,
      seconds,
      hours,
      days,
      workdays,
      weeks: (days / 7).toFixed(1),
      months: (days / 30.4375).toFixed(2),
      years: (days / 365.25).toFixed(2),
    }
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
    const wd = WEEKDAYS_I18N[d.getDay()]
    return {
      date: formatLocalDate(d),
      weekday: t(wd[0], wd[1], wd[2]),
      dayOfYear,
    }
  }, [baseDate, direction, amount, unit, t])

  return (
    <ToolCard
      title={t('时间计算器', 'Date Calculator', 'Datumsrechner')}
      description={t(
        '计算两个日期之间的天数差，以及按天/周/月/年向前或向后推算日期',
        'Calculate days between two dates, and add or subtract days, weeks, months, or years',
        'Tage zwischen zwei Daten berechnen sowie Tage, Wochen, Monate oder Jahre addieren/subtrahieren'
      )}
      guide={
        <div className="space-y-1">
          <p>• <strong>{t('日期差', 'Date Difference', 'Datumsdifferenz')}</strong>：{t('支持正负天数计算，快速换算为周数与小时数。', 'Supports positive and negative day counts, with quick conversion to weeks and hours.', 'Unterstützt positive und negative Tagesdifferenzen mit Umrechnung in Wochen und Stunden.')}</p>
          <p>• <strong>{t('日期推算', 'Date Offset', 'Datumsverschiebung')}</strong>：{t('选择基准日期后，可自由向前（减去）或向后（加上）推算目标日期及星期。', 'Pick a base date and add or subtract time units to find the target date and weekday.', 'Wählen Sie ein Basisdatum und addieren oder subtrahieren Sie Zeiteinheiten.')}</p>
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
          <h3 className="mb-4 text-sm font-semibold">{t('1. 日期差计算', '1. Date Difference', '1. Datumsdifferenz')}</h3>
          <div className="flex flex-col gap-3">
            <label className="flex flex-col gap-1 text-xs text-neutral-500">
              <span>{t('开始时间', 'Start Time', 'Startzeit')}</span>
              <input type="datetime-local" step="0.001" value={startDate} onChange={(e) => setStartDate(e.target.value)} className={inputCls} />
            </label>
            <label className="flex flex-col gap-1 text-xs text-neutral-500">
              <span>{t('结束时间', 'End Time', 'Enddatum')}</span>
              <input type="datetime-local" step="0.001" value={endDate} onChange={(e) => setEndDate(e.target.value)} className={inputCls} />
            </label>
            {diffResult && (
              <div className="mt-2 rounded-lg bg-neutral-50 p-3 text-sm dark:bg-neutral-950">
                <div>{t('相差天数：', 'Difference: ', 'Differenz: ')}<span className="font-mono font-bold text-lg">{diffResult.days}</span> {t('天', 'days', 'Tage')}</div>
                <div className="mt-1 text-xs text-neutral-500">{t(`工作日：${diffResult.workdays} 天 · 约 ${diffResult.weeks} 周`, `Workdays: ${diffResult.workdays} · ~${diffResult.weeks} weeks`, `Arbeitstage: ${diffResult.workdays} · ~${diffResult.weeks} Wochen`)}</div>
                <div className="mt-2.5 grid grid-cols-2 gap-2 border-t border-neutral-200/70 pt-2.5 text-xs dark:border-neutral-800">
                  <div className="rounded bg-white px-2.5 py-1.5 dark:bg-neutral-900">
                    <span className="text-neutral-400">{t('毫秒', 'Milliseconds', 'Millisekunden')}: </span>
                    <span className="font-mono font-semibold text-neutral-800 dark:text-neutral-200">{diffResult.ms.toLocaleString()}</span>
                  </div>
                  <div className="rounded bg-white px-2.5 py-1.5 dark:bg-neutral-900">
                    <span className="text-neutral-400">{t('秒', 'Seconds', 'Sekunden')}: </span>
                    <span className="font-mono font-semibold text-neutral-800 dark:text-neutral-200">{diffResult.seconds.toLocaleString()}</span>
                  </div>
                  <div className="rounded bg-white px-2.5 py-1.5 dark:bg-neutral-900">
                    <span className="text-neutral-400">{t('小时', 'Hours', 'Stunden')}: </span>
                    <span className="font-mono font-semibold text-neutral-800 dark:text-neutral-200">{diffResult.hours.toLocaleString()}</span>
                  </div>
                  <div className="rounded bg-white px-2.5 py-1.5 dark:bg-neutral-900">
                    <span className="text-neutral-400">{t('天', 'Days', 'Tage')}: </span>
                    <span className="font-mono font-semibold text-neutral-800 dark:text-neutral-200">{diffResult.days.toLocaleString()}</span>
                  </div>
                  <div className="rounded bg-white px-2.5 py-1.5 dark:bg-neutral-900">
                    <span className="text-neutral-400">{t('约月', 'Months', 'Monate')}: </span>
                    <span className="font-mono font-semibold text-neutral-800 dark:text-neutral-200">{diffResult.months}</span>
                  </div>
                  <div className="rounded bg-white px-2.5 py-1.5 dark:bg-neutral-900">
                    <span className="text-neutral-400">{t('约年', 'Years', 'Jahre')}: </span>
                    <span className="font-mono font-semibold text-neutral-800 dark:text-neutral-200">{diffResult.years}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
          <h3 className="mb-4 text-sm font-semibold">{t('2. 日期前后推算', '2. Add / Subtract Date', '2. Datum vor-/zurückrechnen')}</h3>
          <div className="flex flex-col gap-3">
            <label className="flex flex-col gap-1 text-xs text-neutral-500">
              <span>{t('基准日期', 'Base Date', 'Basisdatum')}</span>
              <input type="date" value={baseDate} onChange={(e) => setBaseDate(e.target.value)} className={inputCls} />
            </label>
            <div className="flex gap-2">
              <select
                value={direction}
                onChange={(e) => setDirection(e.target.value as any)}
                className="rounded-lg border border-neutral-200 bg-white px-2.5 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-800"
              >
                <option value="add">{t('向后 (+)', 'Add (+)', 'Addieren (+)')}</option>
                <option value="sub">{t('向前 (-)', 'Subtract (-)', 'Subtrahieren (-)')}</option>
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
                <option value="days">{t('天', 'Days', 'Tage')}</option>
                <option value="weeks">{t('周', 'Weeks', 'Wochen')}</option>
                <option value="months">{t('月', 'Months', 'Monate')}</option>
                <option value="years">{t('年', 'Years', 'Jahre')}</option>
              </select>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[
                { label: t('+7天', '+7d', '+7T'), dir: 'add' as const, amt: 7, u: 'days' as const },
                { label: t('+30天', '+30d', '+30T'), dir: 'add' as const, amt: 30, u: 'days' as const },
                { label: t('+1年', '+1y', '+1J'), dir: 'add' as const, amt: 1, u: 'years' as const },
                { label: t('-30天', '-30d', '-30T'), dir: 'sub' as const, amt: 30, u: 'days' as const },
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
                  <div className="text-xs text-neutral-500">{calcResult.weekday} · {t(`当年第 ${calcResult.dayOfYear} 天`, `Day ${calcResult.dayOfYear} of year`, `Tag ${calcResult.dayOfYear} des Jahres`)}</div>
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
