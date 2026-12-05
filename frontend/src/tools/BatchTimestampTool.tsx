import { useMemo, useState } from 'react'
import { Copy, Check, Trash2, ArrowRightLeft, Download } from 'lucide-react'
import { useI18n } from '../i18n'

type Mode = 'ts-to-date' | 'date-to-ts'
type Unit = 'auto' | 's' | 'ms'
type Tz = 'local' | 'utc'

function pad(n: number, len = 2) {
  return String(n).padStart(len, '0')
}

function formatDate(d: Date, tz: Tz): string {
  if (tz === 'utc') {
    return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}.${pad(d.getUTCMilliseconds(), 3)} UTC`
  }
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}.${pad(d.getMilliseconds(), 3)}`
}

export default function BatchTimestampTool() {
  const { t } = useI18n()
  const [mode, setMode] = useState<Mode>('ts-to-date')
  const [unit, setUnit] = useState<Unit>('auto')
  const [tz, setTz] = useState<Tz>('local')
  const [input, setInput] = useState('1700000000\n1700000000123\n1733400000')
  const [copied, setCopied] = useState(false)

  const rows = useMemo(() => {
    const lines = input.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
    return lines.map((raw) => {
      if (mode === 'ts-to-date') {
        if (!/^-?\d+(\.\d+)?$/.test(raw)) {
          return { raw, result: t('无效时间戳', 'Invalid timestamp', 'Ungültiger Zeitstempel'), ok: false }
        }
        const num = Number(raw)
        const isMs = unit === 'ms' || (unit === 'auto' && Math.abs(num) >= 1e12)
        const d = new Date(isMs ? num : num * 1000)
        if (Number.isNaN(d.getTime())) {
          return { raw, result: t('超出时间范围', 'Out of range', 'Außerhalb des Zeitbereichs'), ok: false }
        }
        return { raw, result: formatDate(d, tz), ok: true }
      } else {
        const d = new Date(raw)
        if (Number.isNaN(d.getTime())) {
          return { raw, result: t('无效日期格式', 'Invalid date format', 'Ungültiges Datumsformat'), ok: false }
        }
        const ms = d.getTime()
        const out = unit === 'ms' ? String(ms) : String(Math.floor(ms / 1000))
        return { raw, result: out, ok: true }
      }
    })
  }, [input, mode, unit, tz])

  const outputText = useMemo(() => rows.map((r) => r.result).join('\n'), [rows])

  const copyAll = async () => {
    if (!outputText) return
    await navigator.clipboard.writeText(outputText)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  const exportCsv = () => {
    if (rows.length === 0) return
    const csv = [t('输入,转换结果', 'Input,Result', 'Eingabe,Ergebnis'), ...rows.map((r) => `"${r.raw.replace(/"/g, '""')}","${r.result.replace(/"/g, '""')}"`)].join('\n')
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'batch-timestamp.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  const toggleMode = () => {
    setMode((m) => (m === 'ts-to-date' ? 'date-to-ts' : 'ts-to-date'))
    if (mode === 'ts-to-date') {
      setInput('2024-11-15 08:00:00\n2025-01-01T00:00:00Z')
    } else {
      setInput('1700000000\n1700000000123\n1733400000')
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-white p-3 dark:border-neutral-800 dark:bg-neutral-900">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={toggleMode}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
          >
            <ArrowRightLeft className="h-3.5 w-3.5" />
            {mode === 'ts-to-date' ? t('时间戳 → 日期时间', 'Timestamp → Date', 'Zeitstempel → Datum') : t('日期时间 → 时间戳', 'Date → Timestamp', 'Datum → Zeitstempel')}
          </button>
          <select
            value={unit}
            onChange={(e) => setUnit(e.target.value as Unit)}
            className="rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 py-1.5 text-xs dark:border-neutral-700 dark:bg-neutral-800"
          >
            {mode === 'ts-to-date' && <option value="auto">{t('自动识别 (秒/毫秒)', 'Auto (s/ms)', 'Auto (s/ms)')}</option>}
            <option value="s">{t('秒 (10位)', 'Seconds (10-digit)', 'Sekunden (10-stellig)')}</option>
            <option value="ms">{t('毫秒 (13位)', 'Milliseconds (13-digit)', 'Millisekunden (13-stellig)')}</option>
          </select>
          {mode === 'ts-to-date' && (
            <select
              value={tz}
              onChange={(e) => setTz(e.target.value as Tz)}
              className="rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 py-1.5 text-xs dark:border-neutral-700 dark:bg-neutral-800"
            >
              <option value="local">{t('本地时区', 'Local Timezone', 'Lokale Zeitzone')}</option>
              <option value="utc">{t('UTC 时区', 'UTC Timezone', 'UTC-Zeitzone')}</option>
            </select>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={copyAll}
            className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 px-2.5 py-1.5 text-xs hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-800"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
            {t('复制结果', 'Copy Results', 'Ergebnisse kopieren')}
          </button>
          <button
            onClick={exportCsv}
            className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 px-2.5 py-1.5 text-xs hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-800"
          >
            <Download className="h-3.5 w-3.5" />
            {t('导出 CSV', 'Export CSV', 'CSV exportieren')}
          </button>
          <button
            onClick={() => setInput('')}
            className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 px-2.5 py-1.5 text-xs text-rose-600 hover:bg-rose-50 dark:border-neutral-700 dark:hover:bg-rose-950/30"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {t('清空', 'Clear', 'Leeren')}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="flex flex-col rounded-xl border border-neutral-200 bg-white p-3 dark:border-neutral-800 dark:bg-neutral-900">
          <div className="mb-2 flex items-center justify-between text-xs text-neutral-500">
            <span>{t('输入列表（每行一条）', 'Input List (one per line)', 'Eingabeliste (eine pro Zeile)')}</span>
            <span>{rows.length} {t('条', 'items', 'Einträge')}</span>
          </div>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={14}
            placeholder={mode === 'ts-to-date' ? t('每行输入一个时间戳，如 1700000000', 'Enter one timestamp per line, e.g. 1700000000', 'Einen Zeitstempel pro Zeile eingeben, z. B. 1700000000') : t('每行输入一个日期时间，如 2025-01-01 12:00:00', 'Enter one date/time per line, e.g. 2025-01-01 12:00:00', 'Ein Datum/Uhrzeit pro Zeile eingeben, z. B. 2025-01-01 12:00:00')}
            className="w-full flex-1 resize-none rounded-lg border border-neutral-200 bg-neutral-50 p-3 font-mono text-xs focus:border-blue-500 focus:outline-none dark:border-neutral-700 dark:bg-neutral-950"
          />
        </div>

        <div className="flex flex-col rounded-xl border border-neutral-200 bg-white p-3 dark:border-neutral-800 dark:bg-neutral-900">
          <div className="mb-2 text-xs text-neutral-500">{t('转换结果', 'Conversion Results', 'Konvertierungsergebnisse')}</div>
          <div className="max-h-[340px] flex-1 overflow-auto rounded-lg border border-neutral-200 bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-950">
            <table className="w-full text-left font-mono text-xs">
              <thead className="sticky top-0 bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
                <tr>
                  <th className="px-3 py-2">#</th>
                  <th className="px-3 py-2">{t('输入', 'Input', 'Eingabe')}</th>
                  <th className="px-3 py-2">{t('结果', 'Result', 'Ergebnis')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                {rows.map((r, i) => (
                  <tr key={i} className="hover:bg-neutral-100/60 dark:hover:bg-neutral-800/40">
                    <td className="px-3 py-1.5 text-neutral-400">{i + 1}</td>
                    <td className="px-3 py-1.5">{r.raw}</td>
                    <td className={`px-3 py-1.5 ${r.ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'}`}>
                      {r.result}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-neutral-200/80 bg-neutral-50/80 p-3.5 text-xs text-neutral-600 dark:border-neutral-800 dark:bg-neutral-900/50 dark:text-neutral-400">
        <p className="font-medium text-neutral-800 dark:text-neutral-200">{t('使用说明', 'Usage', 'Anleitung')}</p>
        <p className="mt-1">{t('适合排查日志或处理数据时批量转换多行时间戳与日期时间。支持自动识别 10 位秒级与 13 位毫秒级时间戳，支持本地/UTC 时区切换及导出 CSV。', 'Batch convert multi-line timestamps and dates for log debugging or data processing. Supports auto-detecting 10-digit (s) and 13-digit (ms) timestamps, local/UTC timezone switching, and CSV export.', 'Stapelkonvertierung mehrzeiliger Zeitstempel und Daten für Log-Debugging oder Datenverarbeitung. Unterstützt automatische Erkennung von 10-stelligen (s) und 13-stelligen (ms) Zeitstempeln, Lokal-/UTC-Zeitzonenwechsel und CSV-Export.')}</p>
      </div>
    </div>
  )
}
