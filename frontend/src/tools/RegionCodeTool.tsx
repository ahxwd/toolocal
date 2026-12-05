import { useMemo, useState } from 'react'
import { Search, Check, Copy, Download, LayoutGrid, Table2, MapPin } from 'lucide-react'
import pcaCode from 'china-division/dist/pca-code.json'
import { ToolCard, btnSecondary, inputCls, selectCls } from '../components/ToolLayout'
import { REGION_DATA, RegionItem, PLATE_CODE_MAP } from '../data/regions'

interface PcaNode {
  code: string
  name: string
  children?: PcaNode[]
}

interface UnifiedRegion {
  code: string
  province: string
  city: string
  district: string
  abbr: string
  level: RegionItem['level'] | '区县'
  areaCode: string
  zipCode: string
  plateCode: string
}

const ALL_REGIONS: UnifiedRegion[] = (() => {
  const prefByPrefix = new Map<string, RegionItem>()
  const provAbbr = new Map<string, string>()
  for (const r of REGION_DATA) {
    prefByPrefix.set(r.code.slice(0, 4), r)
    provAbbr.set(r.province, r.abbr)
  }

  const list: UnifiedRegion[] = REGION_DATA.map((r) => ({
    code: r.code,
    province: r.province,
    city: r.city,
    district: '',
    abbr: r.abbr,
    level: r.level,
    areaCode: r.areaCode,
    zipCode: r.zipCode,
    plateCode: PLATE_CODE_MAP[r.code] || r.abbr,
  }))

  for (const prov of pcaCode as PcaNode[]) {
    const abbr = provAbbr.get(prov.name) || ''
    for (const city of prov.children || []) {
      const cityName = city.name === '市辖区' ? prov.name : city.name
      const parentPref = prefByPrefix.get(city.code.slice(0, 4)) || prefByPrefix.get(prov.code + '00')
      for (const area of city.children || []) {
        list.push({
          code: area.code,
          province: prov.name,
          city: cityName,
          district: area.name,
          abbr: parentPref?.abbr || abbr,
          level: '区县',
          areaCode: parentPref?.areaCode || '-',
          zipCode: parentPref?.zipCode || '-',
          plateCode: (parentPref && PLATE_CODE_MAP[parentPref.code]) || abbr || '-',
        })
      }
    }
  }
  return list
})()

export function RegionCodeTool() {
  const [query, setQuery] = useState('')
  const [province, setProvince] = useState('全部')
  const [cityFilter, setCityFilter] = useState('全部')
  const [levelFilter, setLevelFilter] = useState<'all' | 'city' | 'district'>('all')
  const [view, setView] = useState<'card' | 'table'>('card')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(24)
  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  const provinces = useMemo(() => {
    const set = new Set<string>()
    for (const item of ALL_REGIONS) set.add(item.province)
    return ['全部', ...Array.from(set)]
  }, [])

  const citiesInProvince = useMemo(() => {
    if (province === '全部') return ['全部']
    const set = new Set<string>()
    for (const r of ALL_REGIONS) {
      if (r.province === province) set.add(r.city)
    }
    return ['全部', ...Array.from(set)]
  }, [province])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return ALL_REGIONS.filter((item) => {
      if (province !== '全部' && item.province !== province) return false
      if (cityFilter !== '全部' && item.city !== cityFilter) return false
      if (levelFilter === 'city' && item.level === '区县') return false
      if (levelFilter === 'district' && item.level !== '区县') return false
      if (!q) return true
      const areaNoZero = item.areaCode.replace(/^0+/, '')
      return (
        item.district.toLowerCase().includes(q) ||
        item.city.toLowerCase().includes(q) ||
        item.province.toLowerCase().includes(q) ||
        item.abbr.includes(q) ||
        item.plateCode.toLowerCase().includes(q) ||
        item.code.includes(q) ||
        item.areaCode.includes(q) ||
        areaNoZero.includes(q) ||
        item.zipCode.includes(q)
      )
    })
  }, [query, province, cityFilter, levelFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const currentPage = Math.min(page, totalPages)
  const paged = useMemo(() => {
    const start = (currentPage - 1) * pageSize
    return filtered.slice(start, start + pageSize)
  }, [filtered, currentPage, pageSize])

  // 6 位行政区划代码智能反查（支持身份证前 6 位归属到地级市）
  const reverseLookup = useMemo(() => {
    const q = query.trim()
    if (!/^\d{6}$/.test(q)) return null
    const exact = REGION_DATA.find((r) => r.code === q)
    if (exact) return { exact, pref: exact, suffix: '00' }
    const prefCode = q.slice(0, 4) + '00'
    const pref = REGION_DATA.find((r) => r.code === prefCode)
    if (pref) return { exact: null, pref, suffix: q.slice(4) }
    const provPrefix = q.slice(0, 2)
    const prov = REGION_DATA.find((r) => r.code.startsWith(provPrefix))
    if (prov) return { exact: null, pref: null, provName: prov.province, suffix: q.slice(2) }
    return null
  }, [query])

  const copyVal = (key: string, val: string) => {
    navigator.clipboard.writeText(val)
    setCopiedKey(key)
    setTimeout(() => setCopiedKey(null), 1400)
  }

  const exportCsv = () => {
    const header = '省份,城市,级别,简称,车牌简称,行政区划代码,电话区号,邮政编码\n'
    const rows = filtered
      .map((r) => `${r.province},${r.city},${r.level},${r.abbr},${r.plateCode},${r.code},${r.areaCode},${r.zipCode}`)
      .join('\n')
    const blob = new Blob(['\uFEFF' + header + rows], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `region-codes-${province === '全部' ? 'all' : province}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const levelBadge = (level: UnifiedRegion['level']) => {
    if (level === '直辖市' || level === '省会') {
      return 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
    }
    if (level === '港澳台') {
      return 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
    }
    return 'bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400'
  }

  return (
    <ToolCard
      title="行政编码 / 区号查询"
      description={`离线查询全国 ${ALL_REGIONS.length} 个省市区县行政区划代码、电话区号及省级简称`}
      guide={
        <div className="space-y-1">
          <p>• <strong>适合做什么</strong>：离线核对全国省市区县的 6 位行政区划代码（身份证前六位）、长途电话区号及省级简称。</p>
          <p>• <strong>怎么用</strong>：在搜索框输入地名、6 位行政编码或电话区号即可实时模糊匹配，点击结果项可快速复制对应编码。</p>
        </div>
      }
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex bg-neutral-100 dark:bg-neutral-800 p-1 rounded-lg">
            <button
              type="button"
              onClick={() => setView('card')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-md font-medium transition ${
                view === 'card' ? 'bg-white dark:bg-neutral-700 text-neutral-900 dark:text-white shadow-xs' : 'text-neutral-500 dark:text-neutral-400'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              卡片
            </button>
            <button
              type="button"
              onClick={() => setView('table')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-md font-medium transition ${
                view === 'table' ? 'bg-white dark:bg-neutral-700 text-neutral-900 dark:text-white shadow-xs' : 'text-neutral-500 dark:text-neutral-400'
              }`}
            >
              <Table2 className="h-3.5 w-3.5" />
              表格
            </button>
          </div>
          <button type="button" onClick={exportCsv} disabled={filtered.length === 0} className={btnSecondary}>
            <Download className="h-3.5 w-3.5" />
            导出 CSV
          </button>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        {/* 筛选控制栏 */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => { setQuery(e.target.value); setPage(1) }}
              placeholder="搜城市、省份、简称、6位编码(如 440305)、区号(755)或邮编..."
              className={`${inputCls} pl-9`}
            />
          </div>
          <select
            value={province}
            onChange={(e) => { setProvince(e.target.value); setCityFilter('全部'); setPage(1) }}
            className={`${selectCls} min-w-[130px]`}
          >
            {provinces.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
          <select
            value={cityFilter}
            onChange={(e) => { setCityFilter(e.target.value); setPage(1) }}
            disabled={province === '全部'}
            className={`${selectCls} min-w-[130px] disabled:opacity-50`}
            title={province === '全部' ? '请先选择省份' : '筛选城市'}
          >
            {citiesInProvince.map((c) => (
              <option key={c} value={c}>{c === '全部' ? '全部城市' : c}</option>
            ))}
          </select>
          <select
            value={levelFilter}
            onChange={(e) => { setLevelFilter(e.target.value as any); setPage(1) }}
            className={`${selectCls} min-w-[120px]`}
          >
            <option value="all">全部级别</option>
            <option value="city">仅地级及以上</option>
            <option value="district">仅区/县级</option>
          </select>
          <span className="ml-auto text-xs text-neutral-500 dark:text-neutral-400">
            共 {filtered.length} 条
          </span>
        </div>

        {/* 6 位编码智能反查条 */}
        {reverseLookup && (
          <div className="theme-surface flex flex-wrap items-center gap-2 rounded-xl border border-indigo-200/70 bg-indigo-50/50 px-3.5 py-2.5 text-xs text-indigo-800 dark:border-indigo-900/50 dark:bg-indigo-950/30 dark:text-indigo-200">
            <MapPin className="h-4 w-4 shrink-0 text-indigo-500" />
            {reverseLookup.exact ? (
              <span>
                编码 <strong className="font-mono">{query.trim()}</strong> 精确匹配：
                <strong>{reverseLookup.exact.province} · {reverseLookup.exact.city}</strong>（区号 {reverseLookup.exact.areaCode}，邮编 {reverseLookup.exact.zipCode}）
              </span>
            ) : reverseLookup.pref ? (
              <span>
                编码 <strong className="font-mono">{query.trim()}</strong> 归属地级市：
                <strong>{reverseLookup.pref.province} · {reverseLookup.pref.city}</strong>（{reverseLookup.pref.code}），末两位 <code className="font-mono font-semibold">{reverseLookup.suffix}</code> 为下辖区/县代码
              </span>
            ) : (
              <span>
                编码 <strong className="font-mono">{query.trim()}</strong> 归属省级：
                <strong>{reverseLookup.provName}</strong>
              </span>
            )}
          </div>
        )}

        {filtered.length === 0 ? (
          <div className="flex h-36 items-center justify-center rounded-xl border border-dashed border-neutral-200/60 text-sm text-neutral-400 dark:border-neutral-800/50">
            未找到匹配的行政区划或区号信息
          </div>
        ) : view === 'card' ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {paged.map((item) => (
              <div
                key={item.code}
                className="theme-surface flex flex-col justify-between gap-3 rounded-xl border border-neutral-200/60 bg-white p-3.5 transition hover:border-neutral-300 dark:border-neutral-800/50 dark:bg-neutral-900/60 dark:hover:border-neutral-700"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
                        {item.district || item.city}
                      </span>
                      <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${levelBadge(item.level)}`}>
                        {item.level}
                      </span>
                    </div>
                    <div className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                      {item.district ? `${item.province} · ${item.city} · ${item.abbr}` : `${item.province} · ${item.abbr}`}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-1.5 pt-1">
                  {[
                    { k: `${item.code}-code`, label: '区划代码', val: item.code },
                    { k: `${item.code}-area`, label: '电话区号', val: item.areaCode },
                    { k: `${item.code}-zip`, label: '邮政编码', val: item.zipCode },
                    { k: `${item.code}-plate`, label: '车牌简称', val: item.plateCode },
                  ].map((chip) => {
                    const isCopied = copiedKey === chip.k
                    return (
                      <button
                        key={chip.k}
                        type="button"
                        onClick={() => copyVal(chip.k, chip.val)}
                        title={`点击复制 ${chip.val}`}
                        className="theme-input flex flex-col items-start rounded-lg border border-neutral-200/50 bg-neutral-50/70 px-2 py-1.5 text-left transition hover:border-neutral-300 dark:border-neutral-800/50 dark:bg-neutral-950/50"
                      >
                        <span className="flex w-full items-center justify-between text-[10px] text-neutral-400">
                          <span>{chip.label}</span>
                          {isCopied ? <Check className="h-2.5 w-2.5 text-emerald-500" /> : <Copy className="h-2.5 w-2.5 opacity-60" />}
                        </span>
                        <span className="mt-0.5 font-mono text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                          {isCopied ? '已复制' : chip.val}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="max-h-[560px] overflow-auto rounded-xl border border-neutral-200/60 dark:border-neutral-800/50">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="theme-surface sticky top-0 z-10 bg-neutral-50 text-xs text-neutral-500 dark:bg-neutral-900 dark:text-neutral-400">
                <tr>
                  <th className="px-3 py-2.5 font-medium">省份</th>
                  <th className="px-3 py-2.5 font-medium">城市</th>
                  <th className="px-3 py-2.5 font-medium">级别</th>
                  <th className="px-3 py-2.5 font-medium">简称</th>
                  <th className="px-3 py-2.5 font-medium">车牌简称</th>
                  <th className="px-3 py-2.5 font-medium">行政区划代码</th>
                  <th className="px-3 py-2.5 font-medium">电话区号</th>
                  <th className="px-3 py-2.5 font-medium">邮政编码</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200/50 dark:divide-neutral-800/50">
                {paged.map((item) => (
                  <tr key={item.code} className="hover:bg-neutral-50/70 dark:hover:bg-neutral-800/40">
                    <td className="px-3 py-2 text-neutral-600 dark:text-neutral-300">{item.province}</td>
                    <td className="px-3 py-2 font-medium">{item.district ? `${item.city} · ${item.district}` : item.city}</td>
                    <td className="px-3 py-2">
                      <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${levelBadge(item.level)}`}>
                        {item.level}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-neutral-500 dark:text-neutral-400">{item.abbr}</td>
                    {[
                      { k: `${item.code}-t-plate`, val: item.plateCode },
                      { k: `${item.code}-t-code`, val: item.code },
                      { k: `${item.code}-t-area`, val: item.areaCode },
                      { k: `${item.code}-t-zip`, val: item.zipCode },
                    ].map((cell) => (
                      <td key={cell.k} className="px-3 py-2 font-mono">
                        <button
                          type="button"
                          onClick={() => copyVal(cell.k, cell.val)}
                          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 hover:bg-neutral-200/60 dark:hover:bg-neutral-700/60"
                          title="点击复制"
                        >
                          <span>{cell.val}</span>
                          {copiedKey === cell.k ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3 opacity-40" />}
                        </button>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {filtered.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200/50 pt-3 text-xs text-neutral-500 dark:border-neutral-800/50 dark:text-neutral-400">
            <div className="flex items-center gap-2">
              <span>每页</span>
              <select
                value={pageSize}
                onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1) }}
                className={`${selectCls} h-8 px-2 text-xs`}
              >
                <option value={24}>24 条</option>
                <option value={48}>48 条</option>
                <option value={96}>96 条</option>
              </select>
              <span>第 {currentPage} / {totalPages} 页</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className={`${btnSecondary} h-8 px-2.5 text-xs`}
              >
                上一页
              </button>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className={`${btnSecondary} h-8 px-2.5 text-xs`}
              >
                下一页
              </button>
            </div>
          </div>
        )}
      </div>
    </ToolCard>
  )
}
