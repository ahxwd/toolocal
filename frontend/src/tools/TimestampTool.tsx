import { useEffect, useState } from 'react'
import { ToolCard, CopyButton, btnPrimary, btnSecondary, inputCls } from '../components/ToolLayout'
import { useI18n } from '../i18n'

const TIMEZONES = [
  { zh: '本地时间 (Local)', en: 'Local Time', de: 'Ortszeit (Local)', value: Intl.DateTimeFormat().resolvedOptions().timeZone },
  { zh: 'UTC (协调世界时)', en: 'UTC (Coordinated Universal Time)', de: 'UTC (Koordinierte Weltzeit)', value: 'UTC' },
  { zh: 'Asia/Shanghai (北京时间 UTC+8)', en: 'Asia/Shanghai (Beijing UTC+8)', de: 'Asia/Shanghai (Peking UTC+8)', value: 'Asia/Shanghai' },
  { zh: 'Asia/Tokyo (东京 UTC+9)', en: 'Asia/Tokyo (Tokyo UTC+9)', de: 'Asia/Tokyo (Tokio UTC+9)', value: 'Asia/Tokyo' },
  { zh: 'America/New_York (纽约)', en: 'America/New_York (New York)', de: 'America/New_York (New York)', value: 'America/New_York' },
  { zh: 'Europe/London (伦敦)', en: 'Europe/London (London)', de: 'Europe/London (London)', value: 'Europe/London' },
]

function formatRelative(ms: number, t: (zh: string, en: string, de?: string) => string): string {
  const diffSec = Math.round((ms - Date.now()) / 1000)
  const abs = Math.abs(diffSec)
  const isFuture = diffSec >= 0
  if (abs < 60) {
    return isFuture ? t(`${abs} 秒后`, `in ${abs}s`, `in ${abs} Sek.`) : t(`${abs} 秒前`, `${abs}s ago`, `vor ${abs} Sek.`)
  }
  if (abs < 3600) {
    const m = Math.floor(abs / 60)
    return isFuture ? t(`${m} 分钟后`, `in ${m}m`, `in ${m} Min.`) : t(`${m} 分钟前`, `${m}m ago`, `vor ${m} Min.`)
  }
  if (abs < 86400) {
    const h = Math.floor(abs / 3600)
    return isFuture ? t(`${h} 小时后`, `in ${h}h`, `in ${h} Std.`) : t(`${h} 小时前`, `${h}h ago`, `vor ${h} Std.`)
  }
  const d = Math.floor(abs / 86400)
  return isFuture ? t(`${d} 天后`, `in ${d}d`, `in ${d} T.`) : t(`${d} 天前`, `${d}d ago`, `vor ${d} T.`)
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
  const { t } = useI18n()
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
      relative: formatRelative(ms, t),
    })
  }

  const convertDateToTs = () => {
    const ms = zonedDateToUtcMs(pickerVal, tz)
    if (Number.isNaN(ms)) return
    setDateResult({ sec: Math.floor(ms / 1000), ms })
  }

  return (
    <ToolCard
      title={t('时间戳转换', 'Timestamp Converter', 'Zeitstempel-Konverter')}
      description={t('支持多时区 Unix 时间戳（秒/毫秒）与日期时间互转，提供 ISO / UTC 标准格式', 'Convert between Unix timestamps (s/ms) and date-time across timezones with ISO / UTC formats', 'Konvertierung zwischen Unix-Zeitstempeln (s/ms) und Datum/Uhrzeit über Zeitzonen hinweg mit ISO-/UTC-Formaten')}
      actions={
        <select
          value={tz}
          onChange={(e) => setTz(e.target.value)}
          className="theme-input rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-sm dark:border-neutral-700 dark:bg-neutral-800"
        >
          {TIMEZONES.map((item) => (
            <option key={item.value} value={item.value}>{t(item.zh, item.en, item.de)}</option>
          ))}
        </select>
      }
      guide={
        <div className="space-y-1">
          <p>• <strong>{t('自动识别精度', 'Auto Precision', 'Automatische Präzision')}</strong>：{t('10 位数字按秒处理，13 位数字按毫秒处理。', '10-digit numbers are treated as seconds; 13-digit numbers as milliseconds.', '10-stellige Zahlen werden als Sekunden, 13-stellige als Millisekunden behandelt.')}</p>
          <p>• <strong>{t('时区切换', 'Timezone Switch', 'Zeitzonenwechsel')}</strong>：{t('右上角可切换目标展示时区（如北京时间、UTC、纽约等）。', 'Switch the target display timezone in the top right (e.g., Beijing, UTC, New York).', 'Wählen Sie oben rechts die Zielzeitzone aus (z. B. Peking, UTC, New York).')}</p>
        </div>
      }
    >
      <div className="flex flex-col gap-6">
        <div className="theme-input flex flex-wrap items-center justify-between gap-4 rounded-xl border border-neutral-200 bg-neutral-50 p-4 dark:border-neutral-800 dark:bg-neutral-950/60">
          <div className="flex flex-wrap gap-6">
            <div>
              <div className="text-xs text-neutral-500">{t('当前时间戳（秒）', 'Current Timestamp (s)', 'Aktueller Zeitstempel (s)')}</div>
              <div className="mt-1 font-mono text-2xl font-bold">{now}</div>
            </div>
            <div>
              <div className="text-xs text-neutral-500">{t(`当前时间（${tz}）`, `Current Time (${tz})`, `Aktuelle Zeit (${tz})`)}</div>
              <div className="mt-1 font-mono text-lg font-medium">
                {new Date(now * 1000).toLocaleString('zh-CN', { timeZone: tz, hour12: false })}
              </div>
            </div>
          </div>
          <CopyButton text={String(now)} label={t('复制时间戳', 'Copy Timestamp', 'Zeitstempel kopieren')} />
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="theme-surface rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
            <h3 className="mb-3 text-sm font-semibold">{t('时间戳 → 日期时间', 'Timestamp → Date Time', 'Zeitstempel → Datum/Uhrzeit')}</h3>
            <div className="flex gap-2">
              <input
                value={tsInput}
                onChange={(e) => setTsInput(e.target.value)}
                placeholder={t('输入 10 位或 13 位时间戳', 'Enter 10- or 13-digit timestamp', '10- oder 13-stelligen Zeitstempel eingeben')}
                className={`${inputCls} font-mono`}
              />
              <button onClick={convertTsToDate} className={btnPrimary}>{t('转换', 'Convert', 'Konvertieren')}</button>
            </div>
            {tsDetails && (
              <div className="mt-3 space-y-2 rounded-lg bg-neutral-50 p-3 font-mono text-xs dark:bg-neutral-950">
                <div className="flex justify-between"><span>{t('目标时区', 'Target Timezone', 'Zielzeitzone')}: {tsDetails.local}</span><CopyButton text={tsDetails.local} /></div>
                <div className="flex justify-between"><span>{t('相对时间', 'Relative Time', 'Relative Zeit')}: {tsDetails.relative}</span><CopyButton text={tsDetails.relative} /></div>
                <div className="flex justify-between"><span>ISO 8601: {tsDetails.iso}</span><CopyButton text={tsDetails.iso} /></div>
                <div className="flex justify-between"><span>UTC: {tsDetails.utc}</span><CopyButton text={tsDetails.utc} /></div>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
            <h3 className="mb-3 text-sm font-semibold">{t('日期时间 → 时间戳', 'Date Time → Timestamp', 'Datum/Uhrzeit → Zeitstempel')}</h3>
            <div className="flex gap-2">
              <input
                type="datetime-local"
                step="1"
                value={pickerVal}
                onChange={(e) => setPickerVal(e.target.value)}
                className={`${inputCls} font-mono`}
              />
              <button onClick={convertDateToTs} className={btnSecondary}>{t('转换', 'Convert', 'Konvertieren')}</button>
            </div>
            {dateResult && (
              <div className="mt-3 space-y-2 rounded-lg bg-neutral-50 p-3 font-mono text-xs dark:bg-neutral-950">
                <div className="flex justify-between"><span>{t('秒 (10位)', 'Seconds (10-digit)', 'Sekunden (10-stellig)')}: {dateResult.sec}</span><CopyButton text={String(dateResult.sec)} /></div>
                <div className="flex justify-between"><span>{t('毫秒 (13位)', 'Milliseconds (13-digit)', 'Millisekunden (13-stellig)')}: {dateResult.ms}</span><CopyButton text={String(dateResult.ms)} /></div>
              </div>
            )}
          </div>
        </div>
      </div>
    </ToolCard>
  )
}
