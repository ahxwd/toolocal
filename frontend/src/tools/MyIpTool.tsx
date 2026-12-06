import { useEffect, useState } from 'react'
import { Globe, RefreshCw } from 'lucide-react'
import { ToolCard, CopyButton, btnSecondary } from '../components/ToolLayout'
import { useI18n } from '../i18n'

interface MyIpInfo {
  ip: string
  remote_addr: string
  x_forwarded_for: string
  x_real_ip: string
  user_agent: string
}

export function MyIpTool() {
  const { t } = useI18n()
  const [info, setInfo] = useState<MyIpInfo | null>(null)
  const [loading, setLoading] = useState(false)

  const fetchIp = async () => {
    setLoading(true)
    try {
      const res = await fetch('api/my-ip')
      if (res.ok) {
        setInfo(await res.json())
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchIp()
  }, [])

  return (
    <ToolCard
      title={t('本机 IP 查看', 'My IP Address', 'Meine IP-Adresse')}
      description={t(
        '查看当前浏览器访问本系统时服务端识别到的真实客户端 IP 与代理请求头信息',
        'View your client IP address and proxy headers as seen by the server',
        'Zeigt Ihre vom Server erkannte Client-IP-Adresse und Proxy-Header an'
      )}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs text-neutral-500">
          {t('基于受信任代理配置自动解析真实来源 IP', 'Resolved using server trusted proxy rules', 'Ermittelt über vertrauenswürdige Proxy-Regeln')}
        </span>
        <button type="button" onClick={fetchIp} disabled={loading} className={btnSecondary}>
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          {t('刷新', 'Refresh', 'Aktualisieren')}
        </button>
      </div>

      {info && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-indigo-200/70 bg-indigo-50/60 p-5 dark:border-indigo-500/20 dark:bg-indigo-500/10">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-white">
                <Globe className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xs font-medium text-indigo-700 dark:text-indigo-300">
                  {t('当前访问 IP', 'Your IP Address', 'Ihre IP-Adresse')}
                </div>
                <div className="mt-0.5 font-mono text-2xl font-bold tracking-tight text-indigo-950 dark:text-indigo-100">
                  {info.ip || '-'}
                </div>
              </div>
            </div>
            <CopyButton text={info.ip || ''} label={t('复制 IP', 'Copy IP', 'IP kopieren')} />
          </div>

          <div className="grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2">
            <div className="rounded-xl border border-neutral-200/70 bg-neutral-50/70 p-3 dark:border-neutral-800/60 dark:bg-neutral-900/40">
              <div className="text-neutral-400">RemoteAddr</div>
              <div className="mt-1 font-mono font-medium text-neutral-800 dark:text-neutral-200">{info.remote_addr || '-'}</div>
            </div>
            <div className="rounded-xl border border-neutral-200/70 bg-neutral-50/70 p-3 dark:border-neutral-800/60 dark:bg-neutral-900/40">
              <div className="text-neutral-400">X-Forwarded-For</div>
              <div className="mt-1 font-mono font-medium text-neutral-800 dark:text-neutral-200">{info.x_forwarded_for || '-'}</div>
            </div>
            <div className="rounded-xl border border-neutral-200/70 bg-neutral-50/70 p-3 dark:border-neutral-800/60 dark:bg-neutral-900/40">
              <div className="text-neutral-400">X-Real-IP</div>
              <div className="mt-1 font-mono font-medium text-neutral-800 dark:text-neutral-200">{info.x_real_ip || '-'}</div>
            </div>
            <div className="rounded-xl border border-neutral-200/70 bg-neutral-50/70 p-3 dark:border-neutral-800/60 dark:bg-neutral-900/40">
              <div className="text-neutral-400">User-Agent</div>
              <div className="mt-1 truncate font-mono font-medium text-neutral-800 dark:text-neutral-200" title={info.user_agent}>
                {info.user_agent || '-'}
              </div>
            </div>
          </div>
        </div>
      )}
    </ToolCard>
  )
}
