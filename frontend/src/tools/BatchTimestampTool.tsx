import { useMemo, useState } from 'react'
import { Copy, Check, Trash2, ArrowRightLeft, Download } from 'lucide-react'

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
          return { raw, result: '无效时间戳', ok: false }
        }
        const num = Number(raw)
        const isMs = unit === 'ms' || (unit === 'auto' && Math.abs(num) >= 1e12)
        const d = new Date(isMs ? num : num * 1000)
        if (Number.isNaN(d.getTime())) {
          return { raw, result: '超出时间范围', ok: false }
        }
        return { raw, result: formatDate(d, tz), ok: true }
      } else {
        const d = new Date(raw)
        if (Number.isNaN(d.getTime())) {
          return { raw, result: '无效日期格式', ok: false }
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
    const csv = ['输入,转换结果', ...rows.map((r) => `"${r.raw.replace(/"/g, '""')}","${r.result.replace(/"/g, '""')}"`)].join('\n')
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
            {mode === 'ts-to-date' ? '时间戳 → 日期时间' : '日期时间 → 时间戳'}
          </button>
          <select
            value={unit}
            onChange={(e) => setUnit(e.target.value as Unit)}
            className="rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 py-1.5 text-xs dark:border-neutral-700 dark:bg-neutral-800"
          >
            {mode === 'ts-to-date' && <option value="auto">自动识别 (秒/毫秒)</option>}
            <option value="s">秒 (10位)</option>
            <option value="ms">毫秒 (13位)</option>
          </select>
          {mode === 'ts-to-date' && (
            <select
              value={tz}
              onChange={(e) => setTz(e.target.value as Tz)}
              className="rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 py-1.5 text-xs dark:border-neutral-700 dark:bg-neutral-800"
            >
              <option value="local">本地时区</option>
              <option value="utc">UTC 时区</option>
            </select>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={copyAll}
            className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 px-2.5 py-1.5 text-xs hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-800"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
            复制结果
          </button>
          <button
            onClick={exportCsv}
            className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 px-2.5 py-1.5 text-xs hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-800"
          >
            <Download className="h-3.5 w-3.5" />
            导出 CSV
          </button>
          <button
            onClick={() => setInput('')}
            className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 px-2.5 py-1.5 text-xs text-rose-600 hover:bg-rose-50 dark:border-neutral-700 dark:hover:bg-rose-950/30"
          >
            <Trash2 className="h-3.5 w-3.5" />
            清空
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="flex flex-col rounded-xl border border-neutral-200 bg-white p-3 dark:border-neutral-800 dark:bg-neutral-900">
          <div className="mb-2 flex items-center justify-between text-xs text-neutral-500">
            <span>输入列表（每行一条）</span>
            <span>{rows.length} 条</span>
          </div>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={14}
            placeholder={mode === 'ts-to-date' ? '每行输入一个时间戳，如 1700000000' : '每行输入一个日期时间，如 2025-01-01 12:00:00'}
            className="w-full flex-1 resize-none rounded-lg border border-neutral-200 bg-neutral-50 p-3 font-mono text-xs focus:border-blue-500 focus:outline-none dark:border-neutral-700 dark:bg-neutral-950"
          />
        </div>

        <div className="flex flex-col rounded-xl border border-neutral-200 bg-white p-3 dark:border-neutral-800 dark:bg-neutral-900">
          <div className="mb-2 text-xs text-neutral-500">转换结果</div>
          <div className="max-h-[340px] flex-1 overflow-auto rounded-lg border border-neutral-200 bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-950">
            <table className="w-full text-left font-mono text-xs">
              <thead className="sticky top-0 bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
                <tr>
                  <th className="px-3 py-2">#</th>
                  <th className="px-3 py-2">输入</th>
                  <th className="px-3 py-2">结果</th>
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
        <p className="font-medium text-neutral-800 dark:text-neutral-200">使用说明</p>
        <p className="mt-1">适合排查日志或处理数据时批量转换多行时间戳与日期时间。支持自动识别 10 位秒级与 13 位毫秒级时间戳，支持本地/UTC 时区切换及导出 CSV。</p>
      </div>
    </div>
  )
}
