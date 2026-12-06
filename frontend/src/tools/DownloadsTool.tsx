import { useEffect, useMemo, useState } from 'react'
import { Download, RefreshCw, FolderDown, FolderOpen, Link2 } from 'lucide-react'
import { ToolCard, btnPrimary, btnSecondary, inputCls } from '../components/ToolLayout'
import { useI18n } from '../i18n'

interface DownloadItem {
  name: string
  relPath: string
  category: string
  description: string
  size: number
  modTime: string
  url: string
  has_password?: boolean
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
  const { t } = useI18n()
  const [items, setItems] = useState<DownloadItem[]>([])
  const [categories, setCategories] = useState<DownloadCategory[]>([])
  const [dir, setDir] = useState('')
  const [query, setQuery] = useState('')
  const [selectedCat, setSelectedCat] = useState<string>('全部')
  const [fileTypeFilter, setFileTypeFilter] = useState<'all' | 'script' | 'archive' | 'installer' | 'doc'>('all')
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [copiedCurl, setCopiedCurl] = useState<string | null>(null)
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null)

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
      setLoadError(`${t('加载工具列表失败', 'Failed to load tool list', 'Fehler beim Laden der Liste')}: ${e.message}`)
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
      title={t('资源仓库（软件 / 脚本 / 小工具）', 'Resource Hub (Software / Scripts / Tools)', 'Ressourcen-Hub (Software / Skripte / Tools)')}
      description={t(
        '内网常用安装包、Linux 运维脚本与小工具集中下载，支持目录分类、类型筛选与一键 curl 获取',
        'Centralized download hub for installers, Linux ops scripts, and utilities with category/type filters and one-click curl',
        'Zentraler Download-Hub für Installer, Linux-Ops-Skripte und Tools mit Kategorie-/Typfilter und Ein-Klick-curl'
      )}
      actions={
        <button onClick={load} disabled={loading} className={btnSecondary}>
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          {t('刷新列表', 'Refresh', 'Aktualisieren')}
        </button>
      }
      guide={
        <div className="space-y-1.5">
          <p>
            • <strong>{t('子文件夹分类', 'Subfolder Categories', 'Unterordner-Kategorien')}</strong>：{t('在', 'Create subfolders under', 'Erstellen Sie Unterordner unter')} <code>{dir || './data/downloads'}</code> {t('下创建子文件夹（如', '(e.g.', '(z. B.')}{' '}
            <code>{t('开发工具/', 'dev-tools/', 'dev-tools/')}</code>、<code>{t('运维工具/', 'ops-tools/', 'ops-tools/')}</code>{t('），放入的文件会自动归类到对应分类。', '); files placed inside are automatically categorized.', '); Dateien darin werden automatisch kategorisiert.')}
          </p>
          <p>
            • <strong>{t('配置说明', 'Descriptions', 'Beschreibungen')}</strong>：{t('编辑该目录下的', 'Edit', 'Bearbeiten Sie')} <code>meta.json</code> {t('（或在文件旁放置同名的', '(or place a matching', '(oder legen Sie eine gleichnamige')}{' '}
            <code>{t('文件名.desc.txt', 'filename.desc.txt', 'dateiname.desc.txt')}</code>{t('）即可为分类和单个文件添加中文说明，刷新页面立即生效。', ') in the directory to add descriptions for categories and files; refresh to apply.', ') im Verzeichnis ab, um Beschreibungen hinzuzufügen; zum Übernehmen aktualisieren.')}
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
              placeholder={t('搜索文件名、分类或说明...', 'Search filename, category, or description...', 'Dateiname, Kategorie oder Beschreibung suchen...')}
              className={`${inputCls} max-w-xs`}
            />
            <div className="flex flex-wrap items-center gap-1">
              {(
                [
                  { id: 'all', label: t('全部类型', 'All Types', 'Alle Typen') },
                  { id: 'script', label: t('脚本', 'Scripts', 'Skripte') },
                  { id: 'archive', label: t('压缩包', 'Archives', 'Archive') },
                  { id: 'installer', label: t('安装包', 'Installers', 'Installer') },
                  { id: 'doc', label: t('文档', 'Docs', 'Doku') },
                ] as const
              ).map((ft) => (
                <button
                  key={ft.id}
                  type="button"
                  onClick={() => setFileTypeFilter(ft.id)}
                  className={`rounded-lg px-2 py-1 text-xs transition ${
                    fileTypeFilter === ft.id
                      ? 'bg-blue-600 text-white'
                      : 'theme-input border border-neutral-200/60 bg-white text-neutral-600 hover:bg-neutral-100 dark:border-neutral-700/50 dark:bg-neutral-800/80 dark:text-neutral-300'
                  }`}
                >
                  {ft.label}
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
                {t('全部', 'All', 'Alle')} ({items.length})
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
                              {formatSize(item.size)} · {t('更新于', 'Updated', 'Aktualisiert')} {item.modTime}
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              let targetUrl = new URL(item.url, window.location.href).href
                              if (item.has_password) {
                                const pwd = window.prompt(t('该资源已设置阅读/下载密码，请输入密码：', 'Enter password for this resource:', 'Passwort eingeben:'))
                                if (pwd === null) return
                                targetUrl += `?pwd=${encodeURIComponent(pwd)}`
                              }
                              navigator.clipboard.writeText(targetUrl)
                              setCopiedUrl(item.relPath)
                              setTimeout(() => setCopiedUrl(null), 1500)
                            }}
                            className={btnSecondary}
                            title={t('复制资源直链，方便 curl / wget 下载', 'Copy direct link for curl / wget', 'Direktlink für curl / wget kopieren')}
                          >
                            <Link2 className="h-3.5 w-3.5" />
                            {copiedUrl === item.relPath ? t('已复制直链', 'Copied Link', 'Link kopiert') : t('复制直链', 'Copy Link', 'Link kopieren')}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              let absUrl = new URL(item.url, window.location.href).href
                              if (item.has_password) {
                                const pwd = window.prompt(t('该资源已设置阅读/下载密码，请输入密码：', 'Enter password for this resource:', 'Passwort eingeben:'))
                                if (pwd === null) return
                                absUrl += `?pwd=${encodeURIComponent(pwd)}`
                              }
                              navigator.clipboard.writeText(`curl -L -o "${item.name}" "${absUrl}"`)
                              setCopiedCurl(item.relPath)
                              setTimeout(() => setCopiedCurl(null), 1500)
                            }}
                            className={btnSecondary}
                            title={t('复制终端 curl 下载命令', 'Copy curl download command', 'curl-Download-Befehl kopieren')}
                          >
                            {copiedCurl === item.relPath ? t('已复制 curl', 'Copied curl', 'curl kopiert') : t('复制 curl', 'Copy curl', 'curl kopieren')}
                          </button>
                          {item.has_password ? (
                            <button
                              type="button"
                              onClick={() => {
                                const pwd = window.prompt(t('该资源已设置阅读/下载密码，请输入密码：', 'Enter password for this resource:', 'Passwort eingeben:'))
                                if (pwd === null) return
                                const a = document.createElement('a')
                                a.href = `${item.url}?pwd=${encodeURIComponent(pwd)}`
                                a.download = item.name
                                a.click()
                              }}
                              className={btnPrimary}
                            >
                              <Download className="h-3.5 w-3.5" />
                              {t('下载', 'Download', 'Herunterladen')}
                            </button>
                          ) : (
                            <a href={item.url} download={item.name} className={btnPrimary}>
                              <Download className="h-3.5 w-3.5" />
                              {t('下载', 'Download', 'Herunterladen')}
                            </a>
                          )}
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
            {loading ? t('加载中...', 'Loading...', 'Wird geladen...') : t('当前目录下暂无可下载的工具文件', 'No downloadable files found in the current directory', 'Keine herunterladbaren Dateien im aktuellen Verzeichnis gefunden')}
          </div>
        )}
      </div>
    </ToolCard>
  )
}
