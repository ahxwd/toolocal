import { useMemo, useState } from 'react'
import { Terminal, Link2, CheckCircle2 } from 'lucide-react'
import { ToolCard, CopyButton, StatusBanner, btnPrimary, inputCls, textareaCls } from '../components/ToolLayout'

function parseTargets(raw: string): string[] {
  return raw
    .split(/[\s,;\n]+/)
    .map((s) => s.trim())
    .filter(Boolean)
}

function parsePorts(raw: string): number[] {
  return raw
    .split(/[\s,;]+/)
    .map((p) => Number(p.trim()))
    .filter((p) => Number.isInteger(p) && p >= 1 && p <= 65535)
}

export function NetTestTool() {
  const [mode, setMode] = useState<'ping' | 'port'>('ping')
  const [platform, setPlatform] = useState<'linux' | 'windows'>('linux')
  const [targetInput, setTargetInput] = useState('10.54.33.28')
  const [portsInput, setPortsInput] = useState('22, 80, 443, 3306, 6379, 8080')
  const [timeoutSec, setTimeoutSec] = useState(2)

  const [sharing, setSharing] = useState(false)
  const [shareUrl, setShareUrl] = useState('')
  const [shareErr, setShareErr] = useState('')

  const targets = useMemo(() => parseTargets(targetInput), [targetInput])
  const ports = useMemo(() => parsePorts(portsInput), [portsInput])

  // 最简终端单行命令
  const simpleCommand = useMemo(() => {
    const t = targets[0] || '10.54.33.28'
    if (platform === 'linux') {
      if (mode === 'ping') {
        return targets.length <= 1
          ? `ping -c 3 -W ${timeoutSec} ${t}`
          : `for ip in ${targets.join(' ')}; do ping -c 1 -W ${timeoutSec} $ip >/dev/null && echo "OK $ip" || echo "FAIL $ip"; done`
      }
      const pList = ports.length > 0 ? ports.join(' ') : '80 443'
      return `for p in ${pList}; do timeout ${timeoutSec} bash -c "</dev/tcp/${t}/$p" 2>/dev/null && echo "OPEN ${t}:$p" || echo "CLOSED ${t}:$p"; done`
    }
    // Windows PowerShell
    if (mode === 'ping') {
      return targets.length <= 1
        ? `Test-Connection -ComputerName ${t} -Count 3`
        : `${targets.map((x) => `'${x}'`).join(',')} | ForEach-Object { if (Test-Connection $_ -Count 1 -Quiet) { "OK $_" } else { "FAIL $_" } }`
    }
    const pList = ports.length > 0 ? ports.join(',') : '80,443'
    return `${pList} | ForEach-Object { Test-NetConnection -ComputerName ${t} -Port $_ | Select-Object ComputerName,RemotePort,TcpTestSucceeded }`
  }, [mode, platform, targets, ports, timeoutSec])

  // 完整可下载执行的 Linux Bash 脚本
  const bashScript = useMemo(() => {
    const tList = targets.length > 0 ? targets.join(' ') : '10.54.33.28'
    const pList = ports.length > 0 ? ports.join(' ') : '80 443'
    if (mode === 'ping') {
      return `#!/usr/bin/env bash
TARGETS="${tList}"
for ip in $TARGETS; do
  if ping -c 2 -W ${timeoutSec} "$ip" >/dev/null 2>&1; then
    rtt=$(ping -c 1 -W ${timeoutSec} "$ip" | awk -F'time=' '/time=/{print $2}')
    echo "[OK]   $ip ($rtt)"
  else
    echo "[FAIL] $ip (超时或不可达)"
  fi
done
`
    }
    return `#!/usr/bin/env bash
TARGETS="${tList}"
PORTS="${pList}"
for ip in $TARGETS; do
  for port in $PORTS; do
    if timeout ${timeoutSec} bash -c "</dev/tcp/$ip/$port" 2>/dev/null; then
      echo "[OPEN]   $ip:$port"
    else
      echo "[CLOSED] $ip:$port"
    fi
  done
done
`
  }, [mode, targets, ports, timeoutSec])

  const generateDirectLink = async () => {
    setSharing(true)
    setShareErr('')
    setShareUrl('')
    try {
      const blob = new Blob([bashScript], { type: 'text/x-shellscript;charset=utf-8' })
      const form = new FormData()
      form.append('file', blob, `nettest_${mode}.sh`)
      form.append('ttl_minutes', '60')
      form.append('max_downloads', '0')
      const res = await fetch('api/files', { method: 'POST', body: form })
      const data = await res.json()
      if (!res.ok) {
        setShareErr(data.error || '生成直链失败')
      } else {
        setShareUrl(new URL(data.url, window.location.href).href)
      }
    } catch (e: any) {
      setShareErr(`生成直链失败: ${e.message}`)
    } finally {
      setSharing(false)
    }
  }

  return (
    <ToolCard
      title="Ping / 端口探测命令生成"
      description="生成在访问者本机/内网终端直接执行的 Ping 与 TCP 端口探测命令，并支持生成无提取码脚本直链"
      guide={
        <div className="space-y-1">
          <p>• <strong>适合做什么</strong>：排查内网服务连通性、防火墙端口是否放行时，快速生成适配 Linux/macOS/Windows 的探测命令或一键脚本。</p>
          <p>• <strong>怎么用</strong>：填写目标主机与端口列表，选择操作系统类型即可生成探测命令；也可生成临时脚本直链在目标机器上直接拉取执行。</p>
        </div>
      }
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex bg-neutral-100 dark:bg-neutral-800 p-1 rounded-lg">
            <button
              type="button"
              onClick={() => { setMode('ping'); setShareUrl('') }}
              className={`px-3 py-1 text-xs rounded-md font-medium transition-colors ${
                mode === 'ping' ? 'bg-white dark:bg-neutral-700 text-neutral-900 dark:text-white shadow-xs' : 'text-neutral-600 dark:text-neutral-400'
              }`}
            >
              Ping 连通性
            </button>
            <button
              type="button"
              onClick={() => { setMode('port'); setShareUrl('') }}
              className={`px-3 py-1 text-xs rounded-md font-medium transition-colors ${
                mode === 'port' ? 'bg-white dark:bg-neutral-700 text-neutral-900 dark:text-white shadow-xs' : 'text-neutral-600 dark:text-neutral-400'
              }`}
            >
              端口探测
            </button>
          </div>
          <div className="flex bg-neutral-100 dark:bg-neutral-800 p-1 rounded-lg">
            <button
              type="button"
              onClick={() => setPlatform('linux')}
              className={`px-3 py-1 text-xs rounded-md font-medium transition-colors ${
                platform === 'linux' ? 'bg-white dark:bg-neutral-700 text-neutral-900 dark:text-white shadow-xs' : 'text-neutral-600 dark:text-neutral-400'
              }`}
            >
              Linux / macOS
            </button>
            <button
              type="button"
              onClick={() => setPlatform('windows')}
              className={`px-3 py-1 text-xs rounded-md font-medium transition-colors ${
                platform === 'windows' ? 'bg-white dark:bg-neutral-700 text-neutral-900 dark:text-white shadow-xs' : 'text-neutral-600 dark:text-neutral-400'
              }`}
            >
              Windows
            </button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className={mode === 'port' ? 'md:col-span-1' : 'md:col-span-2'}>
            <label className="block text-xs font-medium text-neutral-500 mb-1">目标 IP / 域名（空格或逗号分隔多个）</label>
            <input
              value={targetInput}
              onChange={(e) => { setTargetInput(e.target.value); setShareUrl('') }}
              placeholder="如 10.54.33.28"
              className={`${inputCls} font-mono`}
            />
          </div>
          {mode === 'port' && (
            <div>
              <label className="block text-xs font-medium text-neutral-500 mb-1">端口列表（空格或逗号分隔）</label>
              <input
                value={portsInput}
                onChange={(e) => { setPortsInput(e.target.value); setShareUrl('') }}
                placeholder="22, 80, 443, 3306, 8080"
                className={`${inputCls} font-mono`}
              />
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-neutral-500 mb-1">单次超时 (秒)</label>
            <input
              type="number"
              min={1}
              max={10}
              value={timeoutSec}
              onChange={(e) => { setTimeoutSec(Math.max(1, Number(e.target.value) || 2)); setShareUrl('') }}
              className={`${inputCls} font-mono`}
            />
          </div>
        </div>

        {/* 最简终端命令 */}
        <div className="theme-surface rounded-xl border border-neutral-200/60 bg-neutral-50/60 p-4 dark:border-neutral-800/50 dark:bg-neutral-900/40 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-700 dark:text-neutral-200">
              <Terminal className="h-3.5 w-3.5" />
              最简终端命令（复制后直接在本地终端执行）
            </span>
            <CopyButton text={simpleCommand} label="复制命令" />
          </div>
          <pre className="theme-input overflow-x-auto rounded-lg border border-neutral-200/50 bg-white p-3 font-mono text-xs text-neutral-900 dark:border-neutral-800/50 dark:bg-neutral-950 dark:text-neutral-100">
            {simpleCommand}
          </pre>
        </div>

        {/* 无提取码直链脚本生成（Linux） */}
        <div className="theme-surface rounded-xl border border-neutral-200/60 bg-neutral-50/60 p-4 dark:border-neutral-800/50 dark:bg-neutral-900/40 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-semibold text-neutral-700 dark:text-neutral-200">Linux 探测脚本 & 无提取码直链</div>
              <div className="text-xs text-neutral-500 dark:text-neutral-400">
                生成无提取码直链（有效期 1 小时），方便在 Linux 服务器上直接 curl/wget 下载或管道执行
              </div>
            </div>
            <div className="flex items-center gap-2">
              <CopyButton text={bashScript} label="复制脚本" />
              <button type="button" onClick={generateDirectLink} disabled={sharing} className={btnPrimary}>
                <Link2 className="h-3.5 w-3.5" />
                {sharing ? '生成中...' : '生成无提取码直链'}
              </button>
            </div>
          </div>

          <StatusBanner type="error" message={shareErr} />

          {shareUrl && (
            <div className="rounded-lg border border-emerald-200/70 bg-emerald-50/60 p-3 space-y-2 dark:border-emerald-900/40 dark:bg-emerald-950/20">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" />
                无提取码直链已生成（1 小时内有效）
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input readOnly value={`curl -fsSL "${shareUrl}" | bash`} className={`${inputCls} flex-1 font-mono text-xs`} />
                <CopyButton text={`curl -fsSL "${shareUrl}" | bash`} label="复制 curl 执行" />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input readOnly value={`wget -qO- "${shareUrl}" | bash`} className={`${inputCls} flex-1 font-mono text-xs`} />
                <CopyButton text={`wget -qO- "${shareUrl}" | bash`} label="复制 wget 执行" />
              </div>
            </div>
          )}

          <details className="text-xs text-neutral-500">
            <summary className="cursor-pointer hover:text-neutral-700 dark:hover:text-neutral-300">查看完整 Bash 脚本内容</summary>
            <textarea rows={8} readOnly value={bashScript} className={`${textareaCls} mt-2`} />
          </details>
        </div>
      </div>
    </ToolCard>
  )
}
