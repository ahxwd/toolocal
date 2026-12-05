import { useState, useMemo } from 'react'
import { Copy, Check, Download } from 'lucide-react'
import { ToolCard, btnPrimary } from '../components/ToolLayout'

function ipToInt(ip: string): number | null {
  const parts = ip.trim().split('.')
  if (parts.length !== 4) return null
  let res = 0
  for (const p of parts) {
    if (!/^\d+$/.test(p)) return null
    const n = Number(p)
    if (n < 0 || n > 255) return null
    res = (res << 8) | n
  }
  return res >>> 0
}

function intToIp(n: number): string {
  return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.')
}

function intToBin(n: number): string {
  return [
    ((n >>> 24) & 255).toString(2).padStart(8, '0'),
    ((n >>> 16) & 255).toString(2).padStart(8, '0'),
    ((n >>> 8) & 255).toString(2).padStart(8, '0'),
    (n & 255).toString(2).padStart(8, '0'),
  ].join('.')
}

function isPrivateIp(n: number): boolean {
  const a = (n >>> 24) & 255
  const b = (n >>> 16) & 255
  if (a === 10) return true
  if (a === 172 && b >= 16 && b <= 31) return true
  if (a === 192 && b === 168) return true
  if (a === 127) return true
  return false
}

export function IpTool() {
  const [tab, setTab] = useState<'calc' | 'gen'>('calc')

  // Calculator state
  const [cidrInput, setCidrInput] = useState('192.168.1.10/24')
  const [copiedField, setCopiedField] = useState<string | null>(null)

  // Generator state
  const [genMode, setGenMode] = useState<'cidr' | 'range'>('cidr')
  const [genCidr, setGenCidr] = useState('192.168.1.0/28')
  const [startIp, setStartIp] = useState('192.168.1.1')
  const [endIp, setEndIp] = useState('192.168.1.20')
  const [excludeNetBcast, setExcludeNetBcast] = useState(false)
  const [copiedGen, setCopiedGen] = useState(false)

  const calcResult = useMemo(() => {
    const [ipStr, prefixStr] = cidrInput.trim().split('/')
    const ip = ipToInt(ipStr || '')
    const prefix = prefixStr === undefined ? 24 : Number(prefixStr)
    if (ip === null || !Number.isInteger(prefix) || prefix < 0 || prefix > 32) {
      return { error: '请输入有效的 IPv4 CIDR，例如 192.168.1.10/24' }
    }
    const mask = prefix === 0 ? 0 : (~0 << (32 - prefix)) >>> 0
    const wildcard = (~mask) >>> 0
    const network = (ip & mask) >>> 0
    const broadcast = (network | wildcard) >>> 0
    const total = Math.pow(2, 32 - prefix)
    const usable = prefix >= 31 ? (prefix === 32 ? 1 : 2) : Math.max(0, total - 2)
    const firstUsable = prefix >= 31 ? network : (network + 1) >>> 0
    const lastUsable = prefix >= 31 ? broadcast : (broadcast - 1) >>> 0

    return {
      error: null,
      ip: intToIp(ip),
      prefix,
      mask: intToIp(mask),
      wildcard: intToIp(wildcard),
      network: intToIp(network),
      broadcast: intToIp(broadcast),
      firstUsable: intToIp(firstUsable),
      lastUsable: intToIp(lastUsable),
      total: total.toLocaleString(),
      usable: usable.toLocaleString(),
      type: isPrivateIp(ip) ? '内网 / 私有地址' : '公网地址',
      ipBin: intToBin(ip),
      maskBin: intToBin(mask),
    }
  }, [cidrInput])

  const genResult = useMemo(() => {
    let start: number | null = null
    let end: number | null = null

    if (genMode === 'cidr') {
      const [ipStr, prefixStr] = genCidr.trim().split('/')
      const ip = ipToInt(ipStr || '')
      const prefix = prefixStr === undefined ? 24 : Number(prefixStr)
      if (ip === null || !Number.isInteger(prefix) || prefix < 0 || prefix > 32) {
        return { error: '请输入有效的 CIDR，例如 192.168.1.0/28', ips: [] as string[] }
      }
      const mask = prefix === 0 ? 0 : (~0 << (32 - prefix)) >>> 0
      const wildcard = (~mask) >>> 0
      start = (ip & mask) >>> 0
      end = (start | wildcard) >>> 0
      if (excludeNetBcast && prefix < 31) {
        start = (start + 1) >>> 0
        end = (end - 1) >>> 0
      }
    } else {
      start = ipToInt(startIp)
      end = ipToInt(endIp)
      if (start === null || end === null) {
        return { error: '请输入有效的起始和结束 IPv4 地址', ips: [] as string[] }
      }
      if (start > end) {
        return { error: '起始 IP 不能大于结束 IP', ips: [] as string[] }
      }
    }

    const count = end - start + 1
    if (count > 65536) {
      return { error: `生成的 IP 数量过多 (${count.toLocaleString()})，单次最多支持 65,536 个 (/16)`, ips: [] as string[] }
    }

    const ips: string[] = []
    for (let i = start; i <= end; i++) {
      ips.push(intToIp(i >>> 0))
    }
    return { error: null, ips }
  }, [genMode, genCidr, startIp, endIp, excludeNetBcast])

  const copyField = (k: string, v: string) => {
    navigator.clipboard.writeText(v)
    setCopiedField(k)
    setTimeout(() => setCopiedField(null), 1500)
  }

  const downloadIps = () => {
    const blob = new Blob([genResult.ips.join('\n')], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'ip-list.txt'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <ToolCard
      title="IP 计算器与网段生成"
      description="IPv4 子网掩码计算、CIDR 解析以及批量生成 IP 段列表"
      guide={
        <div className="space-y-1">
          <p>• <strong>适合做什么</strong>：规划内网子网、核对 CIDR 网段的可用 IP 范围与广播地址，或批量生成连续 IP 列表用于白名单配置。</p>
          <p>• <strong>怎么用</strong>：在“子网计算”模式输入 IP/掩码或 CIDR（如 <code>192.168.1.0/24</code>）即可查看详细网段信息；切换“网段生成”可按起止 IP 批量导出列表。</p>
        </div>
      }
      actions={
        <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
          <button
            onClick={() => setTab('calc')}
            className={`px-3 py-1 text-xs rounded-md font-medium transition-colors ${
              tab === 'calc' ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-sm' : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            子网计算器
          </button>
          <button
            onClick={() => setTab('gen')}
            className={`px-3 py-1 text-xs rounded-md font-medium transition-colors ${
              tab === 'gen' ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-sm' : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            IP 段生成
          </button>
        </div>
      }
    >
      {tab === 'calc' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2 items-center">
            <input
              type="text"
              value={cidrInput}
              onChange={(e) => setCidrInput(e.target.value)}
              placeholder="例如 192.168.1.10/24"
              className="flex-1 min-w-[220px] px-3 py-2 text-sm font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button onClick={() => setCidrInput((v) => v.trim())} className={btnPrimary}>
              开始计算
            </button>
            {['192.168.1.0/24', '10.0.0.1/16', '172.16.0.1/12', '8.8.8.8/32'].map((ex) => (
              <button
                key={ex}
                onClick={() => setCidrInput(ex)}
                className="px-2.5 py-1.5 text-xs font-mono bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg"
              >
                {ex}
              </button>
            ))}
          </div>

          {calcResult.error ? (
            <div className="p-3 text-sm text-red-600 bg-red-50 dark:bg-red-900/20 rounded-xl">{calcResult.error}</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {[
                { k: 'network', label: '网络地址 (Network)', val: calcResult.network! },
                { k: 'broadcast', label: '广播地址 (Broadcast)', val: calcResult.broadcast! },
                { k: 'mask', label: '子网掩码 (Netmask)', val: `${calcResult.mask!} (/${calcResult.prefix})` },
                { k: 'wildcard', label: '通配符掩码 (Wildcard)', val: calcResult.wildcard! },
                { k: 'range', label: '可用 IP 范围', val: `${calcResult.firstUsable} - ${calcResult.lastUsable}` },
                { k: 'hosts', label: '可用主机数 / 总数', val: `${calcResult.usable} / ${calcResult.total}` },
                { k: 'type', label: '地址类型', val: calcResult.type! },
                { k: 'ipBin', label: 'IP 二进制', val: calcResult.ipBin! },
                { k: 'maskBin', label: '掩码二进制', val: calcResult.maskBin! },
              ].map((item) => (
                <div
                  key={item.k}
                  className="flex items-center justify-between p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl"
                >
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">{item.label}</div>
                    <div className="text-sm font-mono font-medium text-slate-800 dark:text-slate-200 mt-0.5">{item.val}</div>
                  </div>
                  <button
                    onClick={() => copyField(item.k, item.val)}
                    className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg"
                    title="复制"
                  >
                    {copiedField === item.k ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
              <button
                onClick={() => setGenMode('cidr')}
                className={`px-3 py-1 text-xs rounded-md ${genMode === 'cidr' ? 'bg-white dark:bg-slate-700 font-medium shadow-sm' : ''}`}
              >
                按 CIDR 网段
              </button>
              <button
                onClick={() => setGenMode('range')}
                className={`px-3 py-1 text-xs rounded-md ${genMode === 'range' ? 'bg-white dark:bg-slate-700 font-medium shadow-sm' : ''}`}
              >
                按起止 IP
              </button>
            </div>

            {genMode === 'cidr' ? (
              <>
                <input
                  type="text"
                  value={genCidr}
                  onChange={(e) => setGenCidr(e.target.value)}
                  placeholder="192.168.1.0/28"
                  className="px-3 py-1.5 text-sm font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
                <label className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={excludeNetBcast}
                    onChange={(e) => setExcludeNetBcast(e.target.checked)}
                    className="rounded"
                  />
                  排除网络地址和广播地址
                </label>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={startIp}
                  onChange={(e) => setStartIp(e.target.value)}
                  placeholder="起始 IP"
                  className="w-36 px-3 py-1.5 text-sm font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
                <span className="text-slate-400">-</span>
                <input
                  type="text"
                  value={endIp}
                  onChange={(e) => setEndIp(e.target.value)}
                  placeholder="结束 IP"
                  className="w-36 px-3 py-1.5 text-sm font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>
            )}
          </div>

          {genResult.error ? (
            <div className="p-3 text-sm text-red-600 bg-red-50 dark:bg-red-900/20 rounded-xl">{genResult.error}</div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>共生成 {genResult.ips.length.toLocaleString()} 个 IP</span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(genResult.ips.join('\n'))
                      setCopiedGen(true)
                      setTimeout(() => setCopiedGen(false), 1500)
                    }}
                    className="flex items-center gap-1 px-2.5 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg text-slate-700 dark:text-slate-200"
                  >
                    {copiedGen ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedGen ? '已复制' : '复制全部'}
                  </button>
                  <button
                    onClick={downloadIps}
                    className="flex items-center gap-1 px-2.5 py-1 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 rounded-lg"
                  >
                    <Download className="w-3.5 h-3.5" />
                    导出 TXT
                  </button>
                </div>
              </div>
              <textarea
                readOnly
                value={genResult.ips.join('\n')}
                className="w-full h-72 p-3 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none"
              />
            </div>
          )}
        </div>
      )}
    </ToolCard>
  )
}
