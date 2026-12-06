import { useMemo, useState } from 'react'
import { HardDrive } from 'lucide-react'
import { ToolCard, inputCls } from '../components/ToolLayout'
import { useI18n } from '../i18n'

type RaidLevel = 'raid0' | 'raid1' | 'raid5' | 'raid6' | 'raid10'
type SizeUnit = 'TB' | 'GB'

interface RaidSpec {
  id: RaidLevel
  name: string
  minDisks: number
  evenOnly?: boolean
  formulaZh: string
  formulaEn: string
  faultToleranceZh: string
  faultToleranceEn: string
  perfZh: string
  perfEn: string
  scenarioZh: string
  scenarioEn: string
}

const RAID_SPECS: RaidSpec[] = [
  {
    id: 'raid0',
    name: 'RAID 0',
    minDisks: 2,
    formulaZh: 'N × 单盘容量（无冗余，利用率 100%）',
    formulaEn: 'N × Disk Size (No redundancy, 100% efficiency)',
    faultToleranceZh: '0 块（任意 1 块损坏即丢失全部数据）',
    faultToleranceEn: '0 disks (any single failure loses all data)',
    perfZh: '读写极快（并行条带化）',
    perfEn: 'Highest read/write (striping)',
    scenarioZh: '临时缓存、视频剪辑暂存盘、非关键高性能计算',
    scenarioEn: 'Temp cache, video scratch disk, non-critical HPC',
  },
  {
    id: 'raid1',
    name: 'RAID 1',
    minDisks: 2,
    formulaZh: '1 × 单盘容量（镜像，N 盘互为镜像，利用率 1/N）',
    formulaEn: '1 × Disk Size (Mirroring, 1/N efficiency)',
    faultToleranceZh: 'N - 1 块（只要有 1 块存活即可工作）',
    faultToleranceEn: 'N - 1 disks (survives as long as 1 disk lives)',
    perfZh: '读快写一般（写入需同步所有镜像盘）',
    perfEn: 'Fast read, normal write',
    scenarioZh: '系统盘、小型数据库、高可靠性引导盘',
    scenarioEn: 'OS boot volume, small databases, high-reliability system disk',
  },
  {
    id: 'raid5',
    name: 'RAID 5',
    minDisks: 3,
    formulaZh: '(N - 1) × 单盘容量（1 块盘容量用于奇偶校验）',
    formulaEn: '(N - 1) × Disk Size (1 disk parity)',
    faultToleranceZh: '1 块',
    faultToleranceEn: '1 disk',
    perfZh: '读快、随机写较慢（需计算并写入校验）',
    perfEn: 'Fast read, slower random write (parity overhead)',
    scenarioZh: '通用文件服务器、NAS 存储、读多写少业务',
    scenarioEn: 'General file servers, NAS, read-heavy workloads',
  },
  {
    id: 'raid6',
    name: 'RAID 6',
    minDisks: 4,
    formulaZh: '(N - 2) × 单盘容量（2 块盘容量用于双奇偶校验）',
    formulaEn: '(N - 2) × Disk Size (2 disks dual parity)',
    faultToleranceZh: '2 块（允许同时损坏任意 2 块盘）',
    faultToleranceEn: '2 disks (survives any 2 simultaneous failures)',
    perfZh: '读快、写比 RAID 5 更慢（双校验计算）',
    perfEn: 'Fast read, slower write than RAID 5 (dual parity)',
    scenarioZh: '大容量归档存储、8 盘以上阵列（防重建期二次坏盘）',
    scenarioEn: 'Large archive arrays, 8+ disk arrays (safer rebuild)',
  },
  {
    id: 'raid10',
    name: 'RAID 10',
    minDisks: 4,
    evenOnly: true,
    formulaZh: '(N / 2) × 单盘容量（先镜像再条带化，利用率 50%）',
    formulaEn: '(N / 2) × Disk Size (Mirror + Stripe, 50% efficiency)',
    faultToleranceZh: '每组镜像最多坏 1 块（最少保证 1 块，最多 N/2 块）',
    faultToleranceEn: '1 per mirror pair (min 1, up to N/2 disks)',
    perfZh: '读写均很快，重建速度远快于 RAID 5/6',
    perfEn: 'Very fast read/write, much faster rebuild than RAID 5/6',
    scenarioZh: '核心数据库（MySQL/PostgreSQL）、高 IOPS 虚拟化存储',
    scenarioEn: 'Core databases (MySQL/PG), high-IOPS virtualization',
  },
]

function formatCapacity(gbValue: number, unit: SizeUnit): { decimal: string; binary: string } {
  // 1 TB (decimal) = 1000 GB (decimal); 1 TiB = 1024 GiB, 1 TB = 0.9094947 TiB
  if (unit === 'TB') {
    const tb = gbValue / 1000
    const tib = tb * 0.9094947017729282
    return {
      decimal: `${tb.toFixed(2)} TB`,
      binary: `${tib.toFixed(2)} TiB`,
    }
  }
  const gib = gbValue * 0.9313225746154785
  return {
    decimal: `${gbValue.toFixed(2)} GB`,
    binary: `${gib.toFixed(2)} GiB`,
  }
}

export function RaidCalcTool() {
  const { t, lang } = useI18n()
  const [level, setLevel] = useState<RaidLevel>('raid5')
  const [diskCount, setDiskCount] = useState<number>(4)
  const [diskSize, setDiskSize] = useState<number>(4)
  const [unit, setUnit] = useState<SizeUnit>('TB')
  const [hotSpare, setHotSpare] = useState<number>(0)

  const spec = useMemo(() => RAID_SPECS.find((s) => s.id === level)!, [level])

  const result = useMemo(() => {
    const totalDisks = Math.max(0, Math.min(1024, Math.floor(diskCount)))
    const spares = Math.max(0, Math.min(totalDisks, Math.floor(hotSpare)))
    const activeDisks = totalDisks - spares
    const clampedSize = Math.max(0, Math.min(100000, diskSize))
    const perDiskGB = unit === 'TB' ? clampedSize * 1000 : clampedSize

    const rawGB = totalDisks * perDiskGB
    let error = ''

    if (activeDisks < spec.minDisks) {
      error = t(
        `${spec.name} 至少需要 ${spec.minDisks} 块有效数据盘（当前有效盘：${activeDisks} 块）`,
        `${spec.name} requires at least ${spec.minDisks} active disks (current: ${activeDisks})`,
        `${spec.name} benötigt mindestens ${spec.minDisks} aktive Festplatten (aktuell: ${activeDisks})`
      )
    } else if (spec.evenOnly && activeDisks % 2 !== 0) {
      error = t(
        `${spec.name} 需要偶数块有效数据盘（当前有效盘：${activeDisks} 块）`,
        `${spec.name} requires an even number of active disks (current: ${activeDisks})`,
        `${spec.name} benötigt eine gerade Anzahl aktiver Festplatten (aktuell: ${activeDisks})`
      )
    }

    let usableDisks = 0
    if (!error) {
      if (level === 'raid0') usableDisks = activeDisks
      else if (level === 'raid1') usableDisks = 1
      else if (level === 'raid5') usableDisks = activeDisks - 1
      else if (level === 'raid6') usableDisks = activeDisks - 2
      else if (level === 'raid10') usableDisks = activeDisks / 2
    }

    const usableGB = usableDisks * perDiskGB
    const parityGB = Math.max(0, rawGB - usableGB)
    const efficiency = rawGB > 0 ? (usableGB / rawGB) * 100 : 0

    return {
      error,
      activeDisks,
      spares,
      raw: formatCapacity(rawGB, unit),
      usable: formatCapacity(usableGB, unit),
      parity: formatCapacity(parityGB, unit),
      efficiency: efficiency.toFixed(1),
    }
  }, [diskCount, diskSize, hotSpare, level, spec, t, unit])

  return (
    <ToolCard
      title={t('RAID 容量计算器', 'RAID Capacity Calculator', 'RAID-Kapazitätsrechner')}
      description={t(
        '计算 RAID 0/1/5/6/10 的可用容量、冗余空间、空间利用率与容错能力（含十进制 TB 与二进制 TiB 换算）',
        'Calculate usable capacity, parity overhead, efficiency, and fault tolerance for RAID 0/1/5/6/10',
        'Berechnen Sie nutzbare Kapazität, Redundanz, Effizienz und Fehlertoleranz für RAID 0/1/5/6/10'
      )}
    >
      {/* RAID 级别选择 */}
      <div className="flex flex-wrap gap-2">
        {RAID_SPECS.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setLevel(s.id)}
            className={`rounded-lg px-3.5 py-2 text-sm font-medium transition ${
              level === s.id
                ? 'bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900'
                : 'border border-neutral-200/70 bg-white/80 text-neutral-700 hover:bg-neutral-100 dark:border-neutral-800/60 dark:bg-neutral-900/50 dark:text-neutral-300 dark:hover:bg-neutral-800/60'
            }`}
          >
            {s.name}
          </button>
        ))}
      </div>

      {/* 参数输入 */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
            {t('硬盘数量 (块)', 'Number of Disks', 'Anzahl Festplatten')}
          </label>
          <input
            type="number"
            min={1}
            max={128}
            value={diskCount}
            onChange={(e) => setDiskCount(Number(e.target.value) || 0)}
            className={inputCls}
          />
          <div className="flex flex-wrap gap-1.5">
            {[2, 3, 4, 6, 8, 12, 16].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setDiskCount(n)}
                className="rounded border border-neutral-200/70 px-2 py-0.5 text-xs text-neutral-600 hover:bg-neutral-100 dark:border-neutral-800/60 dark:text-neutral-400 dark:hover:bg-neutral-800/60"
              >
                {n}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
            {t('单盘容量', 'Disk Capacity', 'Kapazität pro Festplatte')}
          </label>
          <div className="flex gap-2">
            <input
              type="number"
              min={0.1}
              step="any"
              value={diskSize}
              onChange={(e) => setDiskSize(Number(e.target.value) || 0)}
              className={inputCls}
            />
            <select
              value={unit}
              onChange={(e) => setUnit(e.target.value as SizeUnit)}
              className="rounded-lg border border-neutral-200/80 bg-white px-2.5 py-2 text-sm text-neutral-800 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200"
            >
              <option value="TB">TB</option>
              <option value="GB">GB</option>
            </select>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-neutral-400">SSD:</span>
            {[240, 480, 960, 1920, 3840].map((s) => (
              <button
                key={`ssd-${s}`}
                type="button"
                onClick={() => {
                  setUnit('GB')
                  setDiskSize(s)
                }}
                className="rounded border border-neutral-200/70 px-2 py-0.5 text-xs text-neutral-600 hover:bg-neutral-100 dark:border-neutral-800/60 dark:text-neutral-400 dark:hover:bg-neutral-800/60"
              >
                {s}G
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-neutral-400">SATA:</span>
            {[4, 8, 16].map((s) => (
              <button
                key={`sata-${s}`}
                type="button"
                onClick={() => {
                  setUnit('TB')
                  setDiskSize(s)
                }}
                className="rounded border border-neutral-200/70 px-2 py-0.5 text-xs text-neutral-600 hover:bg-neutral-100 dark:border-neutral-800/60 dark:text-neutral-400 dark:hover:bg-neutral-800/60"
              >
                {s}T
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
            {t('热备盘数量 (Hot Spare)', 'Hot Spare Disks', 'Hot-Spare-Festplatten')}
          </label>
          <input
            type="number"
            min={0}
            max={16}
            value={hotSpare}
            onChange={(e) => setHotSpare(Math.max(0, Number(e.target.value) || 0))}
            className={inputCls}
          />
          <span className="text-xs text-neutral-400">
            {t('热备盘不计入可用容量，仅用于故障自动顶替', 'Hot spares do not add usable capacity', 'Hot-Spares zählen nicht zur Nutzkapazität')}
          </span>
        </div>
      </div>

      {/* 计算结果 */}
      {result.error ? (
        <div className="rounded-xl border border-amber-300/70 bg-amber-50/80 px-4 py-3 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
          {result.error}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-emerald-200/70 bg-emerald-50/70 p-4 dark:border-emerald-500/20 dark:bg-emerald-500/10">
            <div className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
              {t('可用容量 (Usable)', 'Usable Capacity', 'Nutzbare Kapazität')}
            </div>
            <div className="mt-1 text-2xl font-bold text-emerald-900 dark:text-emerald-100">{result.usable.decimal}</div>
            <div className="mt-0.5 text-xs text-emerald-700/80 dark:text-emerald-300/80">
              {t('系统实际识别约', 'OS reported:', 'Systemanzeige:')} {result.usable.binary}
            </div>
          </div>

          <div className="rounded-xl border border-neutral-200/70 bg-neutral-50/80 p-4 dark:border-neutral-800/60 dark:bg-neutral-900/50">
            <div className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
              {t('总物理容量 (Raw)', 'Raw Capacity', 'Bruttokapazität')}
            </div>
            <div className="mt-1 text-2xl font-bold text-neutral-900 dark:text-neutral-100">{result.raw.decimal}</div>
            <div className="mt-0.5 text-xs text-neutral-500">{result.raw.binary}</div>
          </div>

          <div className="rounded-xl border border-neutral-200/70 bg-neutral-50/80 p-4 dark:border-neutral-800/60 dark:bg-neutral-900/50">
            <div className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
              {t('冗余/校验开销', 'Parity / Redundancy', 'Redundanz / Parität')}
            </div>
            <div className="mt-1 text-2xl font-bold text-neutral-900 dark:text-neutral-100">{result.parity.decimal}</div>
            <div className="mt-0.5 text-xs text-neutral-500">
              {t('空间利用率', 'Efficiency', 'Effizienz')}: {result.efficiency}%
            </div>
          </div>

          <div className="rounded-xl border border-neutral-200/70 bg-neutral-50/80 p-4 dark:border-neutral-800/60 dark:bg-neutral-900/50">
            <div className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
              {t('容错能力', 'Fault Tolerance', 'Fehlertoleranz')}
            </div>
            <div className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              <HardDrive className="h-4 w-4 shrink-0 text-blue-500" />
              <span>{lang === 'zh' ? spec.faultToleranceZh : spec.faultToleranceEn}</span>
            </div>
            <div className="mt-1 text-xs text-neutral-500">
              {t('有效盘', 'Active:', 'Aktiv:')} {result.activeDisks}
              {result.spares > 0 ? ` + ${result.spares} ${t('热备', 'Spare', 'Spare')}` : ''}
            </div>
          </div>
        </div>
      )}

      {/* 底部：几种 RAID 的计算规则与适用场景 */}
      <div className="mt-2 flex flex-col gap-3 rounded-xl border border-neutral-200/70 bg-neutral-50/60 p-4 dark:border-neutral-800/60 dark:bg-neutral-900/30">
        <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
          {t('常见 RAID 计算规则与适用场景', 'RAID Calculation Rules & Use Cases', 'RAID-Regeln & Anwendungsfälle')}
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-xs">
            <thead>
              <tr className="border-b border-neutral-200/70 text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
                <th className="py-2 pr-3 font-semibold">{t('级别', 'Level', 'Level')}</th>
                <th className="py-2 pr-3 font-semibold">{t('最少盘数', 'Min Disks', 'Min.')}</th>
                <th className="py-2 pr-3 font-semibold">{t('可用容量计算规则', 'Capacity Formula', 'Berechnungsformel')}</th>
                <th className="py-2 pr-3 font-semibold">{t('容错与性能', 'Tolerance & Perf', 'Toleranz & Leistung')}</th>
                <th className="py-2 font-semibold">{t('适用场景', 'Use Cases', 'Szenarien')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200/50 dark:divide-neutral-800/50">
              {RAID_SPECS.map((s) => (
                <tr
                  key={s.id}
                  onClick={() => setLevel(s.id)}
                  className={`cursor-pointer transition hover:bg-neutral-100/70 dark:hover:bg-neutral-800/40 ${
                    level === s.id ? 'bg-neutral-100/80 dark:bg-neutral-800/50' : ''
                  }`}
                >
                  <td className="py-2.5 pr-3 font-semibold text-neutral-900 dark:text-neutral-100">{s.name}</td>
                  <td className="py-2.5 pr-3 text-neutral-600 dark:text-neutral-300">
                    {s.minDisks}
                    {s.evenOnly ? t(' (偶数)', ' (even)', ' (gerade)') : ''}
                  </td>
                  <td className="py-2.5 pr-3 text-neutral-700 dark:text-neutral-300">
                    {lang === 'zh' ? s.formulaZh : s.formulaEn}
                  </td>
                  <td className="py-2.5 pr-3 text-neutral-600 dark:text-neutral-400">
                    <div>{lang === 'zh' ? s.faultToleranceZh : s.faultToleranceEn}</div>
                    <div className="text-[11px] text-neutral-400">{lang === 'zh' ? s.perfZh : s.perfEn}</div>
                  </td>
                  <td className="py-2.5 text-neutral-600 dark:text-neutral-300">
                    {lang === 'zh' ? s.scenarioZh : s.scenarioEn}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </ToolCard>
  )
}
