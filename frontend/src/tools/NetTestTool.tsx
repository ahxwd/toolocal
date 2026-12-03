import { useState } from 'react'
import { Play, Square, CheckCircle2, XCircle, Loader2 } from 'lucide-react'
import { ToolCard, btnPrimary, btnSecondary, inputCls } from '../components/ToolLayout'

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

function expandTargets(raw: string): string[] {
  const tokens = raw
    .split(/[\s,;\n]+/)
    .map((s) => s.trim())
    .filter(Boolean)
  const out: string[] = []
  for (const tok of tokens) {
    if (tok.includes('/')) {
      const [ipStr, prefixStr] = tok.split('/')
      const ip = ipToInt(ipStr)
      const prefix = Number(prefixStr)
      if (ip !== null && Number.isInteger(prefix) && prefix >= 24 && prefix <= 32) {
        const mask = (~0 << (32 - prefix)) >>> 0
        const start = (ip & mask) >>> 0
        const end = (start | (~mask >>> 0)) >>> 0
        for (let i = start; i <= end && out.length < 256; i++) {
          out.push(intToIp(i >>> 0))
        }
        continue
      }
    } else if (tok.includes('-')) {
      const [sStr, eStr] = tok.split('-')
      const s = ipToInt(sStr)
      const e = ipToInt(eStr)
      if (s !== null && e !== null && s <= e) {
        for (let i = s; i <= e && out.length < 256; i++) {
          out.push(intToIp(i >>> 0))
        }
        continue
      }
    }
    if (out.length < 256) out.push(tok)
  }
  return Array.from(new Set(out))
}

interface ProbeResult {
  target: string
  port?: number
  status: 'pending' | 'reachable' | 'unreachable'
  rttMs: number
  detail: string
}

async function probeHost(target: string, port: number | undefined, timeoutMs: number, signal: AbortSignal): Promise<ProbeResult> {
  const start = performance.now()
  const controller = new AbortController()
  const onAbort = () => controller.abort()
  signal.addEventListener('abort', onAbort)
  const timer = setTimeout(() => controller.abort(), timeoutMs)

  const scheme = port === 443 || port === 8443 ? 'https' : 'http'
  const url = port ? `${scheme}://${target}:${port}/` : `http://${target}/`

  try {
    await fetch(url, { mode: 'no-cors', cache: 'no-store', signal: controller.signal })
    const rttMs = Math.round(performance.now() - start)
    return { target, port, status: 'reachable', rttMs, detail: 'HTTP 响应正常' }
  } catch (err: any) {
    const rttMs = Math.round(performance.now() - start)
    if (signal.aborted) {
      return { target, port, status: 'unreachable', rttMs, detail: '已取消' }
    }
    if (err?.name === 'AbortError') {
      return { target, port, status: 'unreachable', rttMs, detail: `超时 (>${timeoutMs}ms)` }
    }
    // Fast failure (< timeoutMs * 0.8) usually means host is reachable (TCP RST / CORS / TLS error)
    if (rttMs < timeoutMs * 0.8) {
      return { target, port, status: 'reachable', rttMs, detail: '主机可达 (连接快速响应/拒绝)' }
    }
    return { target, port, status: 'unreachable', rttMs, detail: '不可达 / 超时' }
  } finally {
    clearTimeout(timer)
    signal.removeEventListener('abort', onAbort)
  }
}

export function NetTestTool() {
  const [mode, setMode] = useState<'ping' | 'port'>('ping')
  const [targetInput, setTargetInput] = useState('127.0.0.1, 192.168.1.1')
  const [portsInput, setPortsInput] = useState('80, 443, 8080, 3000')
  const [timeoutMs, setTimeoutMs] = useState(1200)
  const [running, setRunning] = useState(false)
  const [results, setResults] = useState<ProbeResult[]>([])
  const [abortCtrl, setAbortCtrl] = useState<AbortController | null>(null)

  const startTest = async () => {
    const targets = expandTargets(targetInput)
    if (targets.length === 0) return

    const ports =
      mode === 'port'
        ? portsInput
            .split(/[\s,;]+/)
            .map((p) => Number(p.trim()))
            .filter((p) => Number.isInteger(p) && p >= 1 && p <= 65535)
        : [undefined]

    if (mode === 'port' && ports.length === 0) return

    const jobs: { target: string; port?: number }[] = []
    for (const t of targets) {
      for (const p of ports) {
        if (jobs.length < 256) jobs.push({ target: t, port: p })
      }
    }

    const ctrl = new AbortController()
    setAbortCtrl(ctrl)
    setRunning(true)
    setResults(jobs.map((j) => ({ target: j.target, port: j.port, status: 'pending', rttMs: 0, detail: '探测中...' })))

    const concurrency = 12
    let nextIdx = 0

    const worker = async () => {
      while (nextIdx < jobs.length && !ctrl.signal.aborted) {
        const idx = nextIdx++
        const job = jobs[idx]
        const res = await probeHost(job.target, job.port, timeoutMs, ctrl.signal)
        setResults((prev) => {
          const copy = [...prev]
          copy[idx] = res
          return copy
        })
      }
    }

    await Promise.all(Array.from({ length: Math.min(concurrency, jobs.length) }, () => worker()))
    setRunning(false)
    setAbortCtrl(null)
  }

  const stopTest = () => {
    abortCtrl?.abort()
    setRunning(false)
  }

  const reachableCount = results.filter((r) => r.status === 'reachable').length

  return (
    <ToolCard
      title="浏览器本地 Ping / 端口探测"
      description="纯浏览器本地发起连通性与端口探测（不经过后端服务器），支持单 IP、CIDR 网段（/24~/32）及起止 IP"
      actions={
        <div className="flex items-center gap-2">
          <div className="flex bg-neutral-100 dark:bg-neutral-800 p-1 rounded-lg">
            <button
              onClick={() => setMode('ping')}
              className={`px-3 py-1 text-xs rounded-md font-medium transition-colors ${
                mode === 'ping' ? 'bg-white dark:bg-neutral-700 text-indigo-600 dark:text-indigo-400 shadow-sm' : 'text-neutral-600 dark:text-neutral-400'
              }`}
            >
              Ping 连通性
            </button>
            <button
              onClick={() => setMode('port')}
              className={`px-3 py-1 text-xs rounded-md font-medium transition-colors ${
                mode === 'port' ? 'bg-white dark:bg-neutral-700 text-indigo-600 dark:text-indigo-400 shadow-sm' : 'text-neutral-600 dark:text-neutral-400'
              }`}
            >
              端口探测
            </button>
          </div>
          {!running ? (
            <button onClick={startTest} className={btnPrimary}>
              <Play className="w-3.5 h-3.5" />
              开始测试
            </button>
          ) : (
            <button onClick={stopTest} className={btnSecondary}>
              <Square className="w-3.5 h-3.5 text-rose-500" />
              停止
            </button>
          )}
        </div>
      }
    >
      <div className="space-y-4">
        <div className="rounded-lg bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/60 dark:border-amber-800/40 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
          提示：探测完全在您的浏览器本地发起（基于 HTTP/HTTPS fetch 计时探测）。受浏览器安全沙箱限制，无法发送原生 ICMP 包，且部分高危端口（如 22、25）可能被浏览器拦截。
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className={mode === 'port' ? 'md:col-span-1' : 'md:col-span-2'}>
            <label className="block text-xs font-medium text-neutral-500 mb-1">目标 IP / 网段（支持逗号分隔、CIDR 或起止 IP）</label>
            <input
              value={targetInput}
              onChange={(e) => setTargetInput(e.target.value)}
              placeholder="如 192.168.1.0/28 或 192.168.1.1-192.168.1.10"
              className={`${inputCls} font-mono`}
            />
          </div>
          {mode === 'port' && (
            <div>
              <label className="block text-xs font-medium text-neutral-500 mb-1">端口列表（逗号或空格分隔）</label>
              <input
                value={portsInput}
                onChange={(e) => setPortsInput(e.target.value)}
                placeholder="80, 443, 8080"
                className={`${inputCls} font-mono`}
              />
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-neutral-500 mb-1">单次超时 (ms)</label>
            <input
              type="number"
              min={200}
              max={5000}
              step={100}
              value={timeoutMs}
              onChange={(e) => setTimeoutMs(Number(e.target.value))}
              className={`${inputCls} font-mono`}
            />
          </div>
        </div>

        {results.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-neutral-500">
              <span>共 {results.length} 项，可达 {reachableCount} 项</span>
            </div>
            <div className="max-h-96 overflow-y-auto rounded-xl border border-neutral-200 dark:border-neutral-800 divide-y divide-neutral-100 dark:divide-neutral-800/60">
              {results.map((r, i) => (
                <div key={i} className="flex items-center justify-between px-3 py-2 text-xs font-mono">
                  <div className="flex items-center gap-2">
                    {r.status === 'pending' && <Loader2 className="w-3.5 h-3.5 animate-spin text-neutral-400" />}
                    {r.status === 'reachable' && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />}
                    {r.status === 'unreachable' && <XCircle className="w-3.5 h-3.5 text-rose-500" />}
                    <span className="font-medium text-neutral-800 dark:text-neutral-200">
                      {r.target}{r.port ? `:${r.port}` : ''}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={r.status === 'reachable' ? 'text-emerald-600 dark:text-emerald-400' : 'text-neutral-400'}>
                      {r.detail}
                    </span>
                    <span className="w-16 text-right text-neutral-500">{r.rttMs > 0 ? `${r.rttMs} ms` : '-'}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </ToolCard>
  )
}
