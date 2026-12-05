import { useMemo, useState } from 'react'
import { ToolCard, CopyButton, inputCls } from '../components/ToolLayout'

interface UnitDef {
  id: string
  label: string
  group: 'bit' | 'si' | 'iec'
  bytes: number
}

const UNITS: UnitDef[] = [
  { id: 'bit', label: 'bit (比特)', group: 'bit', bytes: 1 / 8 },
  { id: 'Kb', label: 'Kb (千比特)', group: 'bit', bytes: 1000 / 8 },
  { id: 'Mb', label: 'Mb (兆比特)', group: 'bit', bytes: 1e6 / 8 },
  { id: 'Gb', label: 'Gb (吉比特)', group: 'bit', bytes: 1e9 / 8 },
  { id: 'Tb', label: 'Tb (太比特)', group: 'bit', bytes: 1e12 / 8 },

  { id: 'B', label: 'B (字节)', group: 'si', bytes: 1 },
  { id: 'KB', label: 'KB (10³ B)', group: 'si', bytes: 1e3 },
  { id: 'MB', label: 'MB (10⁶ B)', group: 'si', bytes: 1e6 },
  { id: 'GB', label: 'GB (10⁹ B)', group: 'si', bytes: 1e9 },
  { id: 'TB', label: 'TB (10¹² B)', group: 'si', bytes: 1e12 },
  { id: 'PB', label: 'PB (10¹⁵ B)', group: 'si', bytes: 1e15 },
  { id: 'EB', label: 'EB (10¹⁸ B)', group: 'si', bytes: 1e18 },

  { id: 'KiB', label: 'KiB (2¹⁰ B)', group: 'iec', bytes: 1024 },
  { id: 'MiB', label: 'MiB (2²⁰ B)', group: 'iec', bytes: 1024 ** 2 },
  { id: 'GiB', label: 'GiB (2³⁰ B)', group: 'iec', bytes: 1024 ** 3 },
  { id: 'TiB', label: 'TiB (2⁴⁰ B)', group: 'iec', bytes: 1024 ** 4 },
  { id: 'PiB', label: 'PiB (2⁵⁰ B)', group: 'iec', bytes: 1024 ** 5 },
  { id: 'EiB', label: 'EiB (2⁶⁰ B)', group: 'iec', bytes: 1024 ** 6 },
]

function formatNum(val: number): string {
  if (!Number.isFinite(val) || Number.isNaN(val)) return '0'
  if (val === 0) return '0'
  if (Math.abs(val) < 1e-6 || Math.abs(val) >= 1e15) {
    return val.toExponential(6).replace(/\.?0+e/, 'e')
  }
  const rounded = Number(val.toPrecision(10))
  return rounded.toString()
}

export function ByteUnitTool() {
  const [value, setValue] = useState('1')
  const [unitId, setUnitId] = useState('GiB')

  const totalBytes = useMemo(() => {
    const num = parseFloat(value)
    if (Number.isNaN(num)) return 0
    const unit = UNITS.find((u) => u.id === unitId)
    return num * (unit?.bytes ?? 1)
  }, [value, unitId])

  const groups: { key: UnitDef['group']; title: string }[] = [
    { key: 'iec', title: '二进制单位 (IEC / 1024 进制)' },
    { key: 'si', title: '十进制单位 (SI / 1000 进制)' },
    { key: 'bit', title: '比特单位 (网络带宽常用)' },
  ]

  return (
    <ToolCard
      title="字节单位转换"
      description="支持 B、KB/MB/GB/TB (1000进制)、KiB/MiB/GiB/TiB (1024进制) 及 bit 带宽单位实时互转"
      guide={
        <div className="space-y-1">
          <p>• <strong>适合做什么</strong>：在磁盘容量（1000 进制）、内存/文件系统大小（1024 进制）以及网络带宽（bit/bps）之间进行精确换算。</p>
          <p>• <strong>怎么用</strong>：在任意单位输入框中填入数值，其余所有单位的结果会同步实时计算并展示。</p>
        </div>
      }
    >
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <input
          type="number"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="输入数值..."
          className={`${inputCls} max-w-xs font-mono`}
        />
        <select
          value={unitId}
          onChange={(e) => setUnitId(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
        >
          {UNITS.map((u) => (
            <option key={u.id} value={u.id}>
              {u.label}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {groups.map((g) => (
          <div
            key={g.key}
            className="rounded-xl border border-slate-200 bg-slate-50/60 p-3 dark:border-slate-700/70 dark:bg-slate-800/40"
          >
            <div className="mb-2.5 text-xs font-semibold text-neutral-500 dark:text-neutral-400">
              {g.title}
            </div>
            <div className="flex flex-col gap-1.5">
              {UNITS.filter((u) => u.group === g.key).map((u) => {
                const converted = formatNum(totalBytes / u.bytes)
                const isSelected = u.id === unitId
                return (
                  <div
                    key={u.id}
                    className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 text-sm ${
                      isSelected
                        ? 'bg-blue-50 font-medium text-blue-700 dark:bg-blue-950/50 dark:text-blue-300'
                        : 'bg-white dark:bg-slate-900/60'
                    }`}
                  >
                    <span className="text-xs text-neutral-500 dark:text-neutral-400">{u.label}</span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs sm:text-sm">{converted}</span>
                      <CopyButton text={converted} />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        ))}
      </div>
    </ToolCard>
  )
}
