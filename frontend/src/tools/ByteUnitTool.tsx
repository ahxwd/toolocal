import { useMemo, useState } from 'react'
import { ToolCard, CopyButton, inputCls } from '../components/ToolLayout'
import { useI18n } from '../i18n'

interface UnitDef {
  id: string
  label: string
  group: 'bit' | 'si' | 'iec'
  bytes: number
}

const UNITS: (UnitDef & { zh: string; en: string; de: string })[] = [
  { id: 'bit', label: 'bit', zh: 'bit (比特)', en: 'bit', de: 'bit (Bit)', group: 'bit', bytes: 1 / 8 },
  { id: 'Kb', label: 'Kb', zh: 'Kb (千比特)', en: 'Kb (Kilobit)', de: 'Kb (Kilobit)', group: 'bit', bytes: 1000 / 8 },
  { id: 'Mb', label: 'Mb', zh: 'Mb (兆比特)', en: 'Mb (Megabit)', de: 'Mb (Megabit)', group: 'bit', bytes: 1e6 / 8 },
  { id: 'Gb', label: 'Gb', zh: 'Gb (吉比特)', en: 'Gb (Gigabit)', de: 'Gb (Gigabit)', group: 'bit', bytes: 1e9 / 8 },
  { id: 'Tb', label: 'Tb', zh: 'Tb (太比特)', en: 'Tb (Terabit)', de: 'Tb (Terabit)', group: 'bit', bytes: 1e12 / 8 },

  { id: 'B', label: 'B', zh: 'B (字节)', en: 'B (Byte)', de: 'B (Byte)', group: 'si', bytes: 1 },
  { id: 'KB', label: 'KB', zh: 'KB (10³ B)', en: 'KB (10³ B)', de: 'KB (10³ B)', group: 'si', bytes: 1e3 },
  { id: 'MB', label: 'MB', zh: 'MB (10⁶ B)', en: 'MB (10⁶ B)', de: 'MB (10⁶ B)', group: 'si', bytes: 1e6 },
  { id: 'GB', label: 'GB', zh: 'GB (10⁹ B)', en: 'GB (10⁹ B)', de: 'GB (10⁹ B)', group: 'si', bytes: 1e9 },
  { id: 'TB', label: 'TB', zh: 'TB (10¹² B)', en: 'TB (10¹² B)', de: 'TB (10¹² B)', group: 'si', bytes: 1e12 },
  { id: 'PB', label: 'PB', zh: 'PB (10¹⁵ B)', en: 'PB (10¹⁵ B)', de: 'PB (10¹⁵ B)', group: 'si', bytes: 1e15 },
  { id: 'EB', label: 'EB', zh: 'EB (10¹⁸ B)', en: 'EB (10¹⁸ B)', de: 'EB (10¹⁸ B)', group: 'si', bytes: 1e18 },

  { id: 'KiB', label: 'KiB', zh: 'KiB (2¹⁰ B)', en: 'KiB (2¹⁰ B)', de: 'KiB (2¹⁰ B)', group: 'iec', bytes: 1024 },
  { id: 'MiB', label: 'MiB', zh: 'MiB (2²⁰ B)', en: 'MiB (2²⁰ B)', de: 'MiB (2²⁰ B)', group: 'iec', bytes: 1024 ** 2 },
  { id: 'GiB', label: 'GiB', zh: 'GiB (2³⁰ B)', en: 'GiB (2³⁰ B)', de: 'GiB (2³⁰ B)', group: 'iec', bytes: 1024 ** 3 },
  { id: 'TiB', label: 'TiB', zh: 'TiB (2⁴⁰ B)', en: 'TiB (2⁴⁰ B)', de: 'TiB (2⁴⁰ B)', group: 'iec', bytes: 1024 ** 4 },
  { id: 'PiB', label: 'PiB', zh: 'PiB (2⁵⁰ B)', en: 'PiB (2⁵⁰ B)', de: 'PiB (2⁵⁰ B)', group: 'iec', bytes: 1024 ** 5 },
  { id: 'EiB', label: 'EiB', zh: 'EiB (2⁶⁰ B)', en: 'EiB (2⁶⁰ B)', de: 'EiB (2⁶⁰ B)', group: 'iec', bytes: 1024 ** 6 },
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
  const { t } = useI18n()
  const [value, setValue] = useState('1')
  const [unitId, setUnitId] = useState('GiB')

  const totalBytes = useMemo(() => {
    const num = parseFloat(value)
    if (Number.isNaN(num)) return 0
    const unit = UNITS.find((u) => u.id === unitId)
    return num * (unit?.bytes ?? 1)
  }, [value, unitId])

  const groups: { key: UnitDef['group']; title: string }[] = [
    { key: 'iec', title: t('二进制单位 (IEC / 1024 进制)', 'Binary Units (IEC / Base 1024)', 'Binäre Einheiten (IEC / Basis 1024)') },
    { key: 'si', title: t('十进制单位 (SI / 1000 进制)', 'Decimal Units (SI / Base 1000)', 'Dezimaleinheiten (SI / Basis 1000)') },
    { key: 'bit', title: t('比特单位 (网络带宽常用)', 'Bit Units (Network Bandwidth)', 'Bit-Einheiten (Netzwerkbandbreite)') },
  ]

  return (
    <ToolCard
      title={t('字节单位转换', 'Byte Unit Converter', 'Byte-Einheitenumrechner')}
      description={t(
        '支持 B、KB/MB/GB/TB (1000进制)、KiB/MiB/GiB/TiB (1024进制) 及 bit 带宽单位实时互转',
        'Real-time conversion between B, KB/MB/GB/TB (base 1000), KiB/MiB/GiB/TiB (base 1024), and bit units',
        'Echtzeit-Umrechnung zwischen B, KB/MB/GB/TB (Basis 1000), KiB/MiB/GiB/TiB (Basis 1024) und Bit-Einheiten'
      )}
      guide={
        <div className="space-y-1">
          <p>• <strong>{t('适合做什么', 'Use Case', 'Anwendungsfall')}</strong>：{t('在磁盘容量（1000 进制）、内存/文件系统大小（1024 进制）以及网络带宽（bit/bps）之间进行精确换算。', 'Accurately convert between disk capacity (base 1000), memory/filesystem size (base 1024), and network bandwidth (bit/bps).', 'Präzise Umrechnung zwischen Festplattenkapazität (Basis 1000), Speicher-/Dateisystemgröße (Basis 1024) und Netzwerkbandbreite (bit/bps).')}</p>
          <p>• <strong>{t('怎么用', 'How to Use', 'Verwendung')}</strong>：{t('在任意单位输入框中填入数值，其余所有单位的结果会同步实时计算并展示。', 'Enter a value and choose its unit; all other units are calculated and displayed in real time.', 'Geben Sie einen Wert ein und wählen Sie die Einheit; alle anderen Einheiten werden in Echtzeit berechnet und angezeigt.')}</p>
        </div>
      }
    >
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <input
          type="number"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={t('输入数值...', 'Enter value...', 'Wert eingeben...')}
          className={`${inputCls} max-w-xs font-mono`}
        />
        <select
          value={unitId}
          onChange={(e) => setUnitId(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
        >
          {UNITS.map((u) => (
            <option key={u.id} value={u.id}>
              {t(u.zh, u.en, u.de)}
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
                    <span className="text-xs text-neutral-500 dark:text-neutral-400">{t(u.zh, u.en, u.de)}</span>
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
