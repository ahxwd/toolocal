import { useMemo, useState } from 'react'
import { HardDrive, AlertTriangle, CheckCircle2, Trash2 } from 'lucide-react'
import { ToolCard, btnSecondary, textareaCls } from '../components/ToolLayout'
import { useI18n } from '../i18n'

interface SmartAttr {
  id: string
  name: string
  cnName: string
  rule: string
  value: string
  worst: string
  thresh: string
  whenFailed: string
  raw: string
  critical?: boolean
  warn?: boolean
}

const INFO_KEY_I18N: Record<string, [string, string, string]> = {
  'Model Family': ['产品系列', 'Model Family', 'Modellfamilie'],
  'Device Model': ['设备型号', 'Device Model', 'Gerätemodell'],
  'Model Number': ['设备型号', 'Model Number', 'Modellnummer'],
  Product: ['产品名称', 'Product', 'Produkt'],
  'Serial Number': ['序列号', 'Serial Number', 'Seriennummer'],
  'Firmware Version': ['固件版本', 'Firmware Version', 'Firmware-Version'],
  'User Capacity': ['用户容量', 'User Capacity', 'Benutzerkapazität'],
  'Total NVM Capacity': ['NVMe 总容量', 'Total NVM Capacity', 'NVM-Gesamtkapazität'],
  'Rotation Rate': ['转速 / 介质', 'Rotation Rate', 'Drehzahl / Medium'],
  'SATA Version is': ['SATA 接口版本', 'SATA Version', 'SATA-Version'],
  'Transport protocol': ['传输协议', 'Transport Protocol', 'Übertragungsprotokoll'],
}

const ATTR_MAP: Record<string, { cn: string; rule: string; critical?: boolean }> = {
  Raw_Read_Error_Rate: { cn: '底层数据读取错误率', rule: '参考 VALUE > THRESH（部分厂商 RAW 编码非零属正常）' },
  Throughput_Performance: { cn: '吞吐量性能', rule: 'VALUE 高于 THRESH 为正常' },
  Spin_Up_Time: { cn: '主轴起转时间', rule: 'RAW 越小越好（单位 ms），VALUE > THRESH' },
  Start_Stop_Count: { cn: '主轴启停次数', rule: '累计计数，观察是否异常频繁' },
  Reallocated_Sector_Ct: { cn: '重映射扇区数（坏道替换）', rule: 'RAW 应为 0（>0 表示已出现物理坏道）', critical: true },
  Seek_Error_Rate: { cn: '磁头寻道错误率', rule: '参考 VALUE > THRESH（希捷盘 RAW 编码较大属正常）' },
  Power_On_Hours: { cn: '累计通电时间（小时）', rule: '累计通电小时数，评估硬盘使用年限' },
  Spin_Retry_Count: { cn: '主轴起转重试次数', rule: 'RAW 应为 0（>0 可能是电机或供电异常）', critical: true },
  Calibration_Retry_Count: { cn: '磁头校准重试次数', rule: 'RAW 应为 0' },
  Power_Cycle_Count: { cn: '通电/断电周期次数', rule: '累计通电次数，仅供参考' },
  Power_Off_Retract_Count: { cn: '意外断电磁头缩回次数', rule: '越少越好，频繁异常断电会伤盘' },
  Load_Cycle_Count: { cn: '磁头加载/卸载循环次数', rule: '机械盘一般设计上限 30万~60万次' },
  Temperature_Celsius: { cn: '硬盘温度 (°C)', rule: '建议保持在 25°C ~ 50°C，超过 55°C 需加强散热' },
  Airflow_Temperature_Cel: { cn: '气流/盘体温度 (°C)', rule: '建议保持在 25°C ~ 50°C' },
  Hardware_ECC_Recovered: { cn: '硬件 ECC 纠错次数', rule: 'VALUE > THRESH 即可，部分厂商 RAW 较大属正常' },
  Reallocated_Event_Count: { cn: '重映射事件计数', rule: 'RAW 应为 0（>0 说明发生过坏道迁移）', critical: true },
  Current_Pending_Sector: { cn: '当前待映射扇区数（不稳定扇区）', rule: 'RAW 应为 0（>0 表示存在疑似坏道，极高风险）', critical: true },
  Offline_Uncorrectable: { cn: '脱机不可纠正扇区数', rule: 'RAW 应为 0（>0 表示存在无法修复的坏道）', critical: true },
  UDMA_CRC_Error_Count: { cn: 'UDMA CRC 通信错误', rule: 'RAW 应为 0（>0 多为 SATA 线/背板接触不良）', critical: true },
  Multi_Zone_Error_Rate: { cn: '多区域写入错误率', rule: 'RAW 越低越好，VALUE > THRESH' },
  Reported_Uncorrect: { cn: '报告的不可纠正错误', rule: 'RAW 应为 0（>0 需尽快备份并更换）', critical: true },
  Command_Timeout: { cn: '命令超时次数', rule: 'RAW 应为 0（>0 可能是供电/线缆或盘体响应异常）', critical: true },
  High_Fly_Writes: { cn: '高飞写入次数', rule: 'RAW 越低越好' },
  Wear_Leveling_Count: { cn: 'SSD 磨损均衡计数', rule: 'VALUE 越接近 100 越新，降至 THRESH 以下寿命耗尽' },
  Used_Rsvd_Blk_Cnt_Tot: { cn: '已用保留块总数', rule: '越低越好，持续增长说明闪存块在损耗' },
  Unused_Rsvd_Blk_Cnt_Tot: { cn: '未用保留块总数', rule: '越高越好，归零则无备用块可用' },
  Program_Fail_Cnt_Total: { cn: '闪存编程失败总次数', rule: 'RAW 应为 0（>0 说明闪存写入异常）', critical: true },
  Erase_Fail_Count_Total: { cn: '闪存擦除失败总次数', rule: 'RAW 应为 0（>0 说明闪存擦除异常）', critical: true },
  SSD_Life_Left: { cn: 'SSD 剩余寿命 (%)', rule: 'VALUE 表示剩余寿命百分比，低于 10% 建议更换' },
  Media_Wearout_Indicator: { cn: 'SSD 介质磨损指标', rule: '从 100 递减到 1，越接近 1 磨损越严重' },
  Total_LBAs_Written: { cn: '累计写入 LBA 扇区数', rule: '按每扇区 512B 估算总写入量 (TBW)' },
  Total_LBAs_Read: { cn: '累计读取 LBA 扇区数', rule: '按每扇区 512B 估算总读取量' },
}

const SAMPLE_OUTPUT = `smartctl 7.2 2020-12-30 r5155 [x86_64-linux-5.15.0] (local build)
=== START OF INFORMATION SECTION ===
Model Family:     Seagate IronWolf
Device Model:     ST4000VN008-2DR166
Serial Number:    ZGY8XXXX
Firmware Version: SC60
User Capacity:    4,000,787,030,016 bytes [4.00 TB]
Rotation Rate:    5900 rpm
SATA Version is:  SATA 3.1, 6.0 Gb/s (current: 6.0 Gb/s)

=== START OF READ SMART DATA SECTION ===
SMART overall-health self-assessment test result: PASSED

ID# ATTRIBUTE_NAME          FLAG     VALUE WORST THRESH TYPE      UPDATED  WHEN_FAILED RAW_VALUE
  1 Raw_Read_Error_Rate     0x000f   082   064   044    Pre-fail  Always       -       158492010
  3 Spin_Up_Time            0x0003   096   095   000    Pre-fail  Always       -       0
  4 Start_Stop_Count        0x0032   100   100   020    Old_age   Always       -       42
  5 Reallocated_Sector_Ct   0x0033   100   100   010    Pre-fail  Always       -       0
  7 Seek_Error_Rate         0x000f   085   060   045    Pre-fail  Always       -       312948102
  9 Power_On_Hours          0x0032   083   083   000    Old_age   Always       -       15240
 10 Spin_Retry_Count        0x0013   100   100   097    Pre-fail  Always       -       0
 12 Power_Cycle_Count       0x0032   100   100   020    Old_age   Always       -       38
187 Reported_Uncorrect      0x0032   100   100   000    Old_age   Always       -       0
194 Temperature_Celsius     0x0022   034   045   000    Old_age   Always       -       34 (0 21 0 0 0)
197 Current_Pending_Sector  0x0012   100   100   000    Old_age   Always       -       0
198 Offline_Uncorrectable   0x0010   100   100   000    Old_age   Always       -       0
199 UDMA_CRC_Error_Count    0x003e   200   200   000    Old_age   Always       -       0`

export function SmartctlTool() {
  const { t } = useI18n()
  const [input, setInput] = useState('')

  const parsed = useMemo(() => {
    if (!input.trim()) return null
    const lines = input.split(/\r?\n/)

    const info: Record<string, string> = {}
    let healthStatus: 'PASSED' | 'FAILED' | 'UNKNOWN' = 'UNKNOWN'
    const attrs: SmartAttr[] = []
    const nvmeItems: { label: string; value: string; warn?: boolean }[] = []

    const infoKeys = [
      'Model Family',
      'Device Model',
      'Model Number',
      'Product',
      'Serial Number',
      'Firmware Version',
      'User Capacity',
      'Total NVM Capacity',
      'Rotation Rate',
      'SATA Version is',
      'Transport protocol',
    ]

    for (const rawLine of lines) {
      const line = rawLine.trim()
      if (!line) continue

      // 健康状态识别
      if (/SMART overall-health self-assessment test result:\s*PASSED/i.test(line) || /SMART Health Status:\s*OK/i.test(line)) {
        healthStatus = 'PASSED'
      } else if (/SMART overall-health self-assessment test result:\s*FAILED/i.test(line) || /SMART Health Status:\s*(?!OK)/i.test(line)) {
        healthStatus = 'FAILED'
      }

      // 基本信息键值对
      for (const k of infoKeys) {
        if (line.startsWith(`${k}:`)) {
          info[k] = line.slice(k.length + 1).trim()
        }
      }

      // ATA SMART 属性行：ID# ATTRIBUTE_NAME FLAG VALUE WORST THRESH TYPE UPDATED WHEN_FAILED RAW_VALUE
      const ataMatch = line.match(/^(\d{1,3})\s+([A-Za-z0-9_/-]+)\s+0x[0-9a-fA-F]+\s+(\d+)\s+(\d+)\s+(\d+)\s+\S+\s+\S+\s+(\S+)\s+(.+)$/)
      if (ataMatch) {
        const [, id, name, value, worst, thresh, whenFailed, raw] = ataMatch
        const meta = ATTR_MAP[name]
        const rawNum = parseInt(raw.split(/\s+/)[0], 10)
        const isWarn =
          whenFailed !== '-' ||
          Boolean(meta?.critical && !Number.isNaN(rawNum) && rawNum > 0)
        attrs.push({
          id,
          name,
          cnName: meta?.cn || name,
          rule: meta?.rule || 'VALUE > THRESH 为正常',
          value,
          worst,
          thresh,
          whenFailed,
          raw,
          critical: meta?.critical,
          warn: isWarn,
        })
      }

      // NVMe SMART/Health 行
      const nvmeMatch = line.match(/^(Critical Warning|Temperature|Available Spare|Available Spare Threshold|Percentage Used|Data Units Read|Data Units Written|Power On Hours|Unsafe Shutdowns|Media and Data Integrity Errors):\s*(.+)$/i)
      if (nvmeMatch) {
        const [, k, v] = nvmeMatch
        const nvmeCn: Record<string, string> = {
          'Critical Warning': '严重警告标志',
          Temperature: '当前温度',
          'Available Spare': '可用备用空间',
          'Available Spare Threshold': '备用空间阈值',
          'Percentage Used': '已用寿命百分比',
          'Data Units Read': '累计读取数据量',
          'Data Units Written': '累计写入数据量',
          'Power On Hours': '累计通电时间（小时）',
          'Unsafe Shutdowns': '异常断电次数',
          'Media and Data Integrity Errors': '介质与数据完整性错误',
        }
        const num = parseInt(v.replace(/,/g, ''), 10)
        const warn =
          (/Critical Warning|Media and Data Integrity Errors/i.test(k) && !Number.isNaN(num) && num > 0) ||
          (/Percentage Used/i.test(k) && !Number.isNaN(num) && num >= 90)
        nvmeItems.push({ label: nvmeCn[k] || k, value: v, warn })
      }
    }

    const powerOnAttr = attrs.find((a) => a.id === '9' || a.name === 'Power_On_Hours')
    const powerOnHours = powerOnAttr ? parseInt(powerOnAttr.raw.split(/\s+/)[0], 10) : NaN
    const tempAttr = attrs.find((a) => a.id === '194' || a.id === '190')
    const tempVal = tempAttr ? tempAttr.raw.split(/\s+/)[0] : ''
    const warnings = attrs.filter((a) => a.warn)

    return {
      info,
      healthStatus,
      attrs,
      nvmeItems,
      powerOnHours: Number.isNaN(powerOnHours) ? null : powerOnHours,
      tempVal,
      warnings,
    }
  }, [input])

  return (
    <ToolCard
      title={t('smartctl 磁盘健康识别', 'smartctl SMART Analyzer', 'smartctl SMART-Analyse')}
      description={t(
        '粘贴 Linux 下 smartctl -a /dev/sdx（或 nvme）输出，自动识别并翻译磁盘信息、健康状态与关键 SMART 指标',
        'Paste smartctl -a /dev/sdx (or nvme) output to parse and translate disk health, info, and key SMART attributes',
        'smartctl -a /dev/sdx Ausgabe einfügen, um Zustand und SMART-Attribute zu analysieren'
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-neutral-500">
          {t('兼容 smartctl 6.x / 7.x 等不同版本输出格式（ATA / SATA / SAS / NVMe）', 'Compatible with smartctl 6.x / 7.x (ATA / SATA / SAS / NVMe)', 'Kompatibel mit smartctl 6.x / 7.x')}
        </span>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setInput(SAMPLE_OUTPUT)} className={btnSecondary}>
            {t('填入示例', 'Load Sample', 'Beispiel')}
          </button>
          {input && (
            <button type="button" onClick={() => setInput('')} className={btnSecondary}>
              <Trash2 className="h-3.5 w-3.5" />
              {t('清空', 'Clear', 'Leeren')}
            </button>
          )}
        </div>
      </div>

      <textarea
        rows={8}
        value={input}
        onChange={(e) => setInput(e.target.value)}
        placeholder={t('在此粘贴 smartctl -a /dev/sda 的完整输出...', 'Paste full smartctl -a /dev/sda output here...', 'smartctl -a /dev/sda Ausgabe hier einfügen...')}
        className={`${textareaCls} font-mono text-xs`}
      />

      {parsed && (
        <div className="flex flex-col gap-4">
          {/* 健康总览 */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div
              className={`rounded-xl border p-3.5 ${
                parsed.healthStatus === 'PASSED'
                  ? 'border-emerald-200/70 bg-emerald-50/70 dark:border-emerald-500/20 dark:bg-emerald-500/10'
                  : parsed.healthStatus === 'FAILED'
                  ? 'border-rose-300/70 bg-rose-50/80 dark:border-rose-500/30 dark:bg-rose-500/10'
                  : 'border-neutral-200/70 bg-neutral-50/80 dark:border-neutral-800/60 dark:bg-neutral-900/50'
              }`}
            >
              <div className="text-xs text-neutral-500 dark:text-neutral-400">{t('健康自检结果', 'Overall Health', 'Gesamtzustand')}</div>
              <div className="mt-1 flex items-center gap-1.5 text-lg font-bold">
                {parsed.healthStatus === 'PASSED' ? (
                  <>
                    <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                    <span className="text-emerald-800 dark:text-emerald-200">{t('通过 (PASSED)', 'PASSED', 'BESTANDEN')}</span>
                  </>
                ) : parsed.healthStatus === 'FAILED' ? (
                  <>
                    <AlertTriangle className="h-5 w-5 text-rose-600" />
                    <span className="text-rose-700 dark:text-rose-300">{t('异常 (FAILED)', 'FAILED', 'FEHLGESCHLAGEN')}</span>
                  </>
                ) : (
                  <span className="text-neutral-600 dark:text-neutral-300">{t('未识别到状态', 'Unknown', 'Unbekannt')}</span>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-neutral-200/70 bg-neutral-50/80 p-3.5 dark:border-neutral-800/60 dark:bg-neutral-900/50">
              <div className="text-xs text-neutral-500">{t('设备型号', 'Device Model', 'Modell')}</div>
              <div className="mt-1 truncate text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                {parsed.info['Device Model'] || parsed.info['Model Number'] || parsed.info['Product'] || '-'}
              </div>
              <div className="mt-0.5 truncate text-xs text-neutral-500">
                {parsed.info['User Capacity'] || parsed.info['Total NVM Capacity'] || ''}
              </div>
            </div>

            <div className="rounded-xl border border-neutral-200/70 bg-neutral-50/80 p-3.5 dark:border-neutral-800/60 dark:bg-neutral-900/50">
              <div className="text-xs text-neutral-500">{t('通电时间 / 温度', 'Power On / Temp', 'Betriebszeit / Temp.')}</div>
              <div className="mt-1 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                {parsed.powerOnHours !== null
                  ? `${parsed.powerOnHours} h (${(parsed.powerOnHours / 24).toFixed(0)} ${t('天', 'days', 'Tage')})`
                  : '-'}
              </div>
              <div className="mt-0.5 text-xs text-neutral-500">
                {parsed.tempVal ? `${t('当前温度', 'Temp', 'Temp.')}: ${parsed.tempVal} °C` : parsed.info['Rotation Rate'] || ''}
              </div>
            </div>

            <div className="rounded-xl border border-neutral-200/70 bg-neutral-50/80 p-3.5 dark:border-neutral-800/60 dark:bg-neutral-900/50">
              <div className="text-xs text-neutral-500">{t('关键指标告警', 'Critical Warnings', 'Warnungen')}</div>
              <div className={`mt-1 text-lg font-bold ${parsed.warnings.length > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                {parsed.warnings.length > 0
                  ? t(`${parsed.warnings.length} 项异常`, `${parsed.warnings.length} warnings`, `${parsed.warnings.length} Warnungen`)
                  : t('0 项异常', '0 warnings', '0 Warnungen')}
              </div>
            </div>
          </div>

          {/* 基本信息 */}
          {Object.keys(parsed.info).length > 0 && (
            <div className="rounded-xl border border-neutral-200/70 p-3.5 dark:border-neutral-800/60">
              <h3 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-neutral-500">
                <HardDrive className="h-3.5 w-3.5" />
                <span>{t('磁盘基本信息', 'Device Information', 'Geräteinformationen')}</span>
              </h3>
              <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2 lg:grid-cols-3">
                {Object.entries(parsed.info).map(([k, v]) => {
                  const label = INFO_KEY_I18N[k] ? t(...INFO_KEY_I18N[k]) : k
                  return (
                    <div key={k} className="rounded-lg bg-neutral-50 px-3 py-2 dark:bg-neutral-900/50">
                      <span className="text-neutral-400">{label}: </span>
                      <span className="font-medium text-neutral-800 dark:text-neutral-200">{v}</span>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* NVMe 指标 */}
          {parsed.nvmeItems.length > 0 && (
            <div className="rounded-xl border border-neutral-200/70 p-3.5 dark:border-neutral-800/60">
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-neutral-500">
                {t('NVMe 健康指标', 'NVMe Health Info', 'NVMe-Gesundheitsdaten')}
              </h3>
              <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2 lg:grid-cols-3">
                {parsed.nvmeItems.map((item) => (
                  <div
                    key={item.label}
                    className={`rounded-lg px-3 py-2 ${
                      item.warn ? 'bg-rose-50 text-rose-800 dark:bg-rose-500/10 dark:text-rose-300' : 'bg-neutral-50 dark:bg-neutral-900/50'
                    }`}
                  >
                    <span className="text-neutral-500 dark:text-neutral-400">{item.label}: </span>
                    <span className="font-semibold">{item.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ATA SMART 属性表 */}
          {parsed.attrs.length > 0 && (
            <div className="overflow-x-auto rounded-xl border border-neutral-200/70 dark:border-neutral-800/60">
              <table className="w-full min-w-[640px] text-left text-xs">
                <thead className="bg-neutral-50 text-neutral-500 dark:bg-neutral-900/60 dark:text-neutral-400">
                  <tr>
                    <th className="px-3 py-2.5 font-semibold">ID</th>
                    <th className="px-3 py-2.5 font-semibold">{t('中文释义', 'Meaning', 'Bedeutung')}</th>
                    <th className="px-3 py-2.5 font-semibold">{t('原始属性名', 'Attribute', 'Attribut')}</th>
                    <th className="px-3 py-2.5 font-semibold">{t('当前值 / 最差 / 阈值', 'Val / Worst / Thresh', 'Akt / Schl / Schw')}</th>
                    <th className="px-3 py-2.5 font-semibold">{t('原始值 (RAW)', 'Raw Value', 'Rohwert')}</th>
                    <th className="px-3 py-2.5 font-semibold">{t('评判规则', 'Judgment Rule', 'Bewertungsregel')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200/60 dark:divide-neutral-800/60">
                  {parsed.attrs.map((attr) => (
                    <tr
                      key={`${attr.id}-${attr.name}`}
                      className={attr.warn ? 'bg-rose-50/70 dark:bg-rose-500/10' : ''}
                    >
                      <td className="px-3 py-2 font-mono text-neutral-500">{attr.id}</td>
                      <td className="px-3 py-2 font-medium text-neutral-900 dark:text-neutral-100">
                        {attr.cnName}
                        {attr.warn && (
                          <span className="ml-1.5 rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700 dark:bg-rose-500/20 dark:text-rose-300">
                            {t('需关注', 'Alert', 'Warnung')}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2 font-mono text-neutral-500">{attr.name}</td>
                      <td className="px-3 py-2 font-mono text-neutral-600 dark:text-neutral-300">
                        {attr.value} / {attr.worst} / {attr.thresh}
                      </td>
                      <td className={`px-3 py-2 font-mono font-semibold ${attr.warn ? 'text-rose-600 dark:text-rose-400' : 'text-neutral-800 dark:text-neutral-200'}`}>
                        {attr.raw}
                      </td>
                      <td className="px-3 py-2 text-neutral-600 dark:text-neutral-400">
                        {attr.rule}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* 底部：smartctl 输出参数说明 */}
      <div className="mt-2 rounded-xl border border-neutral-200/70 bg-neutral-50/60 p-4 text-xs text-neutral-600 dark:border-neutral-800/60 dark:bg-neutral-900/30 dark:text-neutral-400">
        <h3 className="mb-2 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
          {t('输出结果参数说明', 'smartctl Output Parameters Guide', 'Parameter-Erklärung')}
        </h3>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div>• <strong>ID / ATTRIBUTE_NAME</strong>：{t('SMART 属性编号与英文名称。', 'SMART attribute ID and name.', 'SMART-Attribut-ID und Name.')}</div>
          <div>• <strong>VALUE（当前值）</strong>：{t('厂商归一化后的健康分（通常 1~253，越大越好）。', 'Normalized current score (higher is better).', 'Normalisierter aktueller Wert.')}</div>
          <div>• <strong>WORST（历史最差）</strong>：{t('硬盘运行以来出现过的最低 VALUE 分数。', 'Lowest VALUE ever recorded.', 'Niedrigster jemals gemessener Wert.')}</div>
          <div>• <strong>THRESH（阈值）</strong>：{t('厂商设定的故障临界值，若 VALUE 低于 THRESH 则判定为失败。', 'Failure threshold; VALUE below THRESH means failure.', 'Schwellenwert für Fehler.')}</div>
          <div>• <strong>WHEN_FAILED</strong>：{t('若曾低于阈值会显示 FAILING_NOW 或 In_the_past，正常为 "-"。', 'Shows FAILING_NOW or In_the_past if threshold breached; "-" is normal.', 'Zeigt Überschreitungen an.')}</div>
          <div>• <strong>RAW_VALUE（原始值）</strong>：{t('传感器实际计数（如温度、通电小时、坏道数等），最核心的排查依据。', 'Actual raw counter (temp, hours, bad sectors, etc.).', 'Tatsächlicher Rohwert.')}</div>
        </div>
      </div>
    </ToolCard>
  )
}
