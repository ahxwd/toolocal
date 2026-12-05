import { useEffect, useMemo, useState } from 'react'
import { Download, RefreshCw, FolderDown, FolderOpen } from 'lucide-react'
import { ToolCard, btnPrimary, btnSecondary, inputCls } from '../components/ToolLayout'

interface DownloadItem {
  name: string
  relPath: string
  category: string
  description: string
  size: number
  modTime: string
  url: string
}

interface DownloadCategory {
  name: string
  description: string
  count: number
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`
}

export function DownloadsTool() {
  const [items, setItems] = useState<DownloadItem[]>([])
  const [categories, setCategories] = useState<DownloadCategory[]>([])
  const [dir, setDir] = useState('')
  const [query, setQuery] = useState('')
  const [selectedCat, setSelectedCat] = useState<string>('全部')
  const [fileTypeFilter, setFileTypeFilter] = useState<'all' | 'script' | 'archive' | 'installer' | 'doc'>('all')
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [copiedCurl, setCopiedCurl] = useState<string | null>(null)

  const load = async () => {
    setLoading(true)
    setLoadError('')
    try {
      const res = await fetch('api/downloads')
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      setItems(data.items || [])
      setCategories(data.categories || [])
      setDir(data.dir || '')
    } catch (e: any) {
      setLoadError(`加载工具列表失败: ${e.message}`)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const getFileType = (name: string): 'script' | 'archive' | 'installer' | 'doc' | 'other' => {
    const lower = name.toLowerCase()
    if (/\.(sh|bash|zsh|py|ps1|bat|cmd)$/.test(lower)) return 'script'
    if (/\.(zip|tar|gz|tgz|bz2|xz|7z|rar)$/.test(lower)) return 'archive'
    if (/\.(exe|msi|dmg|pkg|deb|rpm|appimage|apk)$/.test(lower)) return 'installer'
    if (/\.(md|txt|pdf|doc|docx|yaml|yml|json|conf)$/.test(lower)) return 'doc'
    return 'other'
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return items.filter((i) => {
      if (selectedCat !== '全部' && i.category !== selectedCat) return false
      if (fileTypeFilter !== 'all' && getFileType(i.name) !== fileTypeFilter) return false
      if (!q) return true
      return (
        i.name.toLowerCase().includes(q) ||
        i.description.toLowerCase().includes(q) ||
        i.category.toLowerCase().includes(q)
      )
    })
  }, [items, query, selectedCat, fileTypeFilter])

  const grouped = useMemo(() => {
    const map = new Map<string, DownloadItem[]>()
    for (const item of filtered) {
      const list = map.get(item.category) || []
      list.push(item)
      map.set(item.category, list)
    }
    return Array.from(map.entries())
  }, [filtered])

  const catDescMap = useMemo(() => {
    const m = new Map<string, string>()
    for (const c of categories) {
      if (c.description) m.set(c.name, c.description)
    }
    return m
  }, [categories])

  return (
    <ToolCard
      title="资源仓库（软件 / 脚本 / 小工具）"
      description="内网常用安装包、Linux 运维脚本与小工具集中下载，支持目录分类、类型筛选与一键 curl 获取"
      actions={
        <button onClick={load} disabled={loading} className={btnSecondary}>
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          刷新列表
        </button>
      }
      guide={
        <div className="space-y-1.5">
          <p>
            • <strong>子文件夹分类</strong>：在 <code>{dir || './data/downloads'}</code> 下创建子文件夹（如{' '}
            <code>开发工具/</code>、<code>运维工具/</code>），放入的文件会自动归类到对应分类。
          </p>
          <p>
            • <strong>配置说明</strong>：编辑该目录下的 <code>meta.json</code>（或在文件旁放置同名的{' '}
            <code>文件名.desc.txt</code>）即可为分类和单个文件添加中文说明，刷新页面立即生效。
          </p>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜索文件名、分类或说明..."
              className={`${inputCls} max-w-xs`}
            />
            <div className="flex flex-wrap items-center gap-1">
              {(
                [
                  { id: 'all', label: '全部类型' },
                  { id: 'script', label: '脚本' },
                  { id: 'archive', label: '压缩包' },
                  { id: 'installer', label: '安装包' },
                  { id: 'doc', label: '文档' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setFileTypeFilter(t.id)}
                  className={`rounded-lg px-2 py-1 text-xs transition ${
                    fileTypeFilter === t.id
                      ? 'bg-blue-600 text-white'
                      : 'theme-input border border-neutral-200/60 bg-white text-neutral-600 hover:bg-neutral-100 dark:border-neutral-700/50 dark:bg-neutral-800/80 dark:text-neutral-300'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
          {categories.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedCat('全部')}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                  selectedCat === '全部'
                    ? 'bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900'
                    : 'theme-input border border-neutral-200/60 bg-white text-neutral-600 hover:bg-neutral-100 dark:border-neutral-700/50 dark:bg-neutral-800/80 dark:text-neutral-300'
                }`}
              >
                全部 ({items.length})
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.name}
                  type="button"
                  onClick={() => setSelectedCat(cat.name)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                    selectedCat === cat.name
                      ? 'bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900'
                      : 'theme-input border border-neutral-200/60 bg-white text-neutral-600 hover:bg-neutral-100 dark:border-neutral-700/50 dark:bg-neutral-800/80 dark:text-neutral-300'
                  }`}
                >
                  {cat.name} ({cat.count})
                </button>
              ))}
            </div>
          )}
        </div>

        {grouped.length > 0 ? (
          <div className="flex flex-col gap-4">
            {grouped.map(([catName, catItems]) => {
              const catDesc = catDescMap.get(catName)
              return (
                <div
                  key={catName}
                  className="theme-surface overflow-hidden rounded-xl border border-neutral-200/60 dark:border-neutral-800/50"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200/50 bg-neutral-50/70 px-4 py-2.5 dark:border-neutral-800/40 dark:bg-neutral-900/40">
                    <div className="flex items-center gap-2">
                      <FolderOpen className="h-4 w-4 text-neutral-500" />
                      <span className="text-sm font-semibold">{catName}</span>
                      <span className="rounded bg-neutral-200/70 px-1.5 py-0.5 text-xs text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400">
                        {catItems.length}
                      </span>
                    </div>
                    {catDesc && <span className="text-xs text-neutral-500 dark:text-neutral-400">{catDesc}</span>}
                  </div>
                  <div className="divide-y divide-neutral-200/50 dark:divide-neutral-800/40">
                    {catItems.map((item) => (
                      <div key={item.relPath} className="flex flex-wrap items-center justify-between gap-3 p-3.5">
                        <div className="flex min-w-0 flex-1 items-start gap-3">
                          <FolderDown className="mt-0.5 h-5 w-5 shrink-0 text-neutral-400" />
                          <div className="min-w-0">
                            <div className="truncate font-mono text-sm font-medium">{item.name}</div>
                            {item.description && (
                              <div className="mt-0.5 text-xs text-neutral-600 dark:text-neutral-300">
                                {item.description}
                              </div>
                            )}
                            <div className="mt-0.5 text-xs text-neutral-400">
                              {formatSize(item.size)} · 更新于 {item.modTime}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              const absUrl = new URL(item.url, window.location.href).href
                              navigator.clipboard.writeText(`curl -L -o "${item.name}" "${absUrl}"`)
                              setCopiedCurl(item.relPath)
                              setTimeout(() => setCopiedCurl(null), 1500)
                            }}
                            className={btnSecondary}
                            title="复制终端 curl 下载命令"
                          >
                            {copiedCurl === item.relPath ? '已复制 curl' : '复制 curl'}
                          </button>
                          <a href={item.url} download={item.name} className={btnPrimary}>
                            <Download className="h-3.5 w-3.5" />
                            下载
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )
            })}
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
