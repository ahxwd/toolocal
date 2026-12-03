import { useEffect, useState } from 'react'
import { Download, RefreshCw, FolderDown } from 'lucide-react'
import { ToolCard, btnPrimary, btnSecondary, inputCls } from '../components/ToolLayout'

interface DownloadItem {
  name: string
  size: number
  modTime: string
  url: string
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`
}

export function DownloadsTool() {
  const [items, setItems] = useState<DownloadItem[]>([])
  const [dir, setDir] = useState('')
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/downloads')
      const data = await res.json()
      setItems(data.items || [])
      setDir(data.dir || '')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const filtered = items.filter((i) => i.name.toLowerCase().includes(query.trim().toLowerCase()))

  return (
    <ToolCard
      title="常用工具下载"
      description="内网常用安装包、客户端与脚本工具集中下载（由服务端配置目录自动同步）"
      actions={
        <button onClick={load} disabled={loading} className={btnSecondary}>
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          刷新列表
        </button>
      }
      guide={
        <div className="space-y-1">
          <p>• <strong>维护方式</strong>：管理员只需将工具包放入配置文件 <code>downloads_dir</code> 指定的目录（当前：<code>{dir || './data/downloads'}</code>），页面刷新即可自动展示。</p>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="搜索工具文件名..."
          className={`${inputCls} max-w-sm`}
        />

        {filtered.length > 0 ? (
          <div className="divide-y divide-neutral-200/50 rounded-xl border border-neutral-200/50 dark:divide-neutral-800/40 dark:border-neutral-800/40">
            {filtered.map((item) => (
              <div key={item.name} className="flex flex-wrap items-center justify-between gap-3 p-3.5">
                <div className="flex items-center gap-3 min-w-0">
                  <FolderDown className="h-5 w-5 shrink-0 text-neutral-400" />
                  <div className="min-w-0">
                    <div className="truncate font-mono text-sm font-medium">{item.name}</div>
                    <div className="text-xs text-neutral-500">
                      {formatSize(item.size)} · 更新于 {item.modTime}
                    </div>
                  </div>
                </div>
                <a href={item.url} download={item.name} className={btnPrimary}>
                  <Download className="h-3.5 w-3.5" />
                  下载
                </a>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex h-32 items-center justify-center rounded-xl border border-dashed border-neutral-200/60 text-sm text-neutral-400 dark:border-neutral-800/50">
            {loading ? '加载中...' : '当前目录下暂无可下载的工具文件'}
          </div>
        )}
      </div>
    </ToolCard>
  )
}
