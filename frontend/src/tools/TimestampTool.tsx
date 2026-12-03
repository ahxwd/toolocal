import { useEffect, useState } from 'react'
import { ToolCard, CopyButton, btnPrimary, btnSecondary, inputCls } from '../components/ToolLayout'

const TIMEZONES = [
  { label: '本地时间 (Local)', value: Intl.DateTimeFormat().resolvedOptions().timeZone },
  { label: 'UTC (协调世界时)', value: 'UTC' },
  { label: 'Asia/Shanghai (北京时间 UTC+8)', value: 'Asia/Shanghai' },
  { label: 'Asia/Tokyo (东京 UTC+9)', value: 'Asia/Tokyo' },
  { label: 'America/New_York (纽约)', value: 'America/New_York' },
  { label: 'Europe/London (伦敦)', value: 'Europe/London' },
]

function formatRelative(ms: number): string {
  const diffSec = Math.round((ms - Date.now()) / 1000)
  const abs = Math.abs(diffSec)
  const suffix = diffSec >= 0 ? '后' : '前'
  if (abs < 60) return `${abs} 秒${suffix}`
  if (abs < 3600) return `${Math.floor(abs / 60)} 分钟${suffix}`
  if (abs < 86400) return `${Math.floor(abs / 3600)} 小时${suffix}`
  return `${Math.floor(abs / 86400)} 天${suffix}`
}

function zonedDateToUtcMs(localIso: string, timeZone: string): number {
  const [datePart, timePart = '00:00:00'] = localIso.split('T')
  const [y, m, d] = datePart.split('-').map(Number)
  const [hh, mm, ss = 0] = timePart.split(':').map(Number)
  const utcGuess = Date.UTC(y, m - 1, d, hh, mm, ss)
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
  }).formatToParts(new Date(utcGuess))
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value || 0)
  const tzAsUtc = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour') % 24, get('minute'), get('second'))
  return utcGuess - (tzAsUtc - utcGuess)
}

export function TimestampTool() {
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000))
  const [tz, setTz] = useState(TIMEZONES[0].value)
  const [tsInput, setTsInput] = useState(() => String(Math.floor(Date.now() / 1000)))
  const [tsDetails, setTsDetails] = useState<{ local: string; iso: string; utc: string; relative: string } | null>(null)
  const [pickerVal, setPickerVal] = useState(() => {
    const d = new Date()
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 19)
  })
  const [dateResult, setDateResult] = useState<{ sec: number; ms: number } | null>(null)

  useEffect(() => {
    const timer = setInterval(() => setNow(Math.floor(Date.now() / 1000)), 1000)
    return () => clearInterval(timer)
  }, [])

  const convertTsToDate = () => {
    const num = Number(tsInput.trim())
    if (Number.isNaN(num)) return
    const ms = tsInput.trim().length <= 10 ? num * 1000 : num
    const d = new Date(ms)
    if (Number.isNaN(d.getTime())) return
    setTsDetails({
      local: d.toLocaleString('zh-CN', { timeZone: tz, hour12: false }),
      iso: d.toISOString(),
      utc: d.toUTCString(),
      relative: formatRelative(ms),
    })
  }

  const convertDateToTs = () => {
    const ms = zonedDateToUtcMs(pickerVal, tz)
    if (Number.isNaN(ms)) return
    setDateResult({ sec: Math.floor(ms / 1000), ms })
  }

  return (
    <ToolCard
      title="时间戳转换"
      description="支持多时区 Unix 时间戳（秒/毫秒）与日期时间互转，提供 ISO / UTC 标准格式"
      actions={
        <select
          value={tz}
          onChange={(e) => setTz(e.target.value)}
          className="theme-input rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-sm dark:border-neutral-700 dark:bg-neutral-800"
        >
          {TIMEZONES.map((t) => (
            <option key={t.value} value={t.value}>{t.label}</option>
          ))}
        </select>
      }
      guide={
        <div className="space-y-1">
          <p>• <strong>自动识别精度</strong>：10 位数字按秒处理，13 位数字按毫秒处理。</p>
          <p>• <strong>时区切换</strong>：右上角可切换目标展示时区（如北京时间、UTC、纽约等）。</p>
        </div>
      }
    >
      <div className="flex flex-col gap-6">
        <div className="theme-input flex flex-wrap items-center justify-between gap-4 rounded-xl border border-neutral-200 bg-neutral-50 p-4 dark:border-neutral-800 dark:bg-neutral-950/60">
          <div className="flex flex-wrap gap-6">
            <div>
              <div className="text-xs text-neutral-500">当前时间戳（秒）</div>
              <div className="mt-1 font-mono text-2xl font-bold">{now}</div>
            </div>
            <div>
              <div className="text-xs text-neutral-500">当前时间（{tz}）</div>
              <div className="mt-1 font-mono text-lg font-medium">
                {new Date(now * 1000).toLocaleString('zh-CN', { timeZone: tz, hour12: false })}
              </div>
            </div>
          </div>
          <CopyButton text={String(now)} label="复制时间戳" />
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="theme-surface rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
            <h3 className="mb-3 text-sm font-semibold">时间戳 → 日期时间</h3>
            <div className="flex gap-2">
              <input
                value={tsInput}
                onChange={(e) => setTsInput(e.target.value)}
                placeholder="输入 10 位或 13 位时间戳"
                className={`${inputCls} font-mono`}
              />
              <button onClick={convertTsToDate} className={btnPrimary}>转换</button>
            </div>
            {tsDetails && (
              <div className="mt-3 space-y-2 rounded-lg bg-neutral-50 p-3 font-mono text-xs dark:bg-neutral-950">
                <div className="flex justify-between"><span>目标时区: {tsDetails.local}</span><CopyButton text={tsDetails.local} /></div>
                <div className="flex justify-between"><span>相对时间: {tsDetails.relative}</span><CopyButton text={tsDetails.relative} /></div>
                <div className="flex justify-between"><span>ISO 8601: {tsDetails.iso}</span><CopyButton text={tsDetails.iso} /></div>
                <div className="flex justify-between"><span>UTC: {tsDetails.utc}</span><CopyButton text={tsDetails.utc} /></div>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
            <h3 className="mb-3 text-sm font-semibold">日期时间 → 时间戳</h3>
            <div className="flex gap-2">
              <input
                type="datetime-local"
                step="1"
                value={pickerVal}
                onChange={(e) => setPickerVal(e.target.value)}
                className={`${inputCls} font-mono`}
              />
              <button onClick={convertDateToTs} className={btnSecondary}>转换</button>
            </div>
            {dateResult && (
              <div className="mt-3 space-y-2 rounded-lg bg-neutral-50 p-3 font-mono text-xs dark:bg-neutral-950">
                <div className="flex justify-between"><span>秒 (10位): {dateResult.sec}</span><CopyButton text={String(dateResult.sec)} /></div>
                <div className="flex justify-between"><span>毫秒 (13位): {dateResult.ms}</span><CopyButton text={String(dateResult.ms)} /></div>
              </div>
            )}
          </div>
        </div>
      </div>
    </ToolCard>
  )
}
