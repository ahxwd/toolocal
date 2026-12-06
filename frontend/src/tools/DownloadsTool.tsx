import { useEffect, useMemo, useRef, useState } from 'react'
import { marked } from 'marked'
import { Download, RefreshCw, FolderDown, FolderOpen, Link2, Eye, X, Pencil, Trash2, ShieldCheck, Upload } from 'lucide-react'
import { ToolCard, CopyButton, btnPrimary, btnSecondary, inputCls } from '../components/ToolLayout'
import { useI18n } from '../i18n'
import { checkIsAdmin } from '../utils/adminPing'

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

const TEXT_EXTS = new Set([
  'txt', 'md', 'markdown', 'sh', 'bash', 'py', 'js', 'ts', 'tsx', 'jsx',
  'json', 'yaml', 'yml', 'toml', 'ini', 'conf', 'cfg', 'log', 'sql', 'xml', 'csv', 'go', 'rs', 'java', 'c', 'cpp', 'h', 'css', 'html'
])
const IMAGE_EXTS = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp', 'ico'])

function getFileExt(name: string): string {
  const idx = name.lastIndexOf('.')
  return idx >= 0 ? name.slice(idx + 1).toLowerCase() : ''
}

function getPreviewKind(name: string): 'markdown' | 'text' | 'image' | 'pdf' | null {
  const ext = getFileExt(name)
  if (ext === 'md' || ext === 'markdown') return 'markdown'
  if (TEXT_EXTS.has(ext)) return 'text'
  if (IMAGE_EXTS.has(ext)) return 'image'
  if (ext === 'pdf') return 'pdf'
  return null
}

export function DownloadsTool() {
  const { t } = useI18n()

  const translateCategory = (cat: string) => {
    const map: Record<string, string> = {
      默认分类: t('默认分类', 'Default', 'Standard'),
      运维工具: t('运维工具', 'Ops Tools', 'Ops-Tools'),
      开发工具: t('开发工具', 'Dev Tools', 'Entwickler-Tools'),
      系统工具: t('系统工具', 'System Tools', 'System-Tools'),
      网络工具: t('网络工具', 'Network Tools', 'Netzwerk-Tools'),
      常用脚本: t('常用脚本', 'Scripts', 'Skripte'),
      文档资料: t('文档资料', 'Documents', 'Dokumente'),
      安装包: t('安装包', 'Installers', 'Installationspakete'),
    }
    return map[cat] || cat
  }
  const [items, setItems] = useState<DownloadItem[]>([])
  const [categories, setCategories] = useState<DownloadCategory[]>([])
  const [dir, setDir] = useState('')
  const [query, setQuery] = useState('')
  const [selectedCat, setSelectedCat] = useState<string>('全部')
  const [fileTypeFilters, setFileTypeFilters] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [listMode, setListMode] = useState<'pagination' | 'lazy'>('pagination')
  const [pageSize, setPageSize] = useState(20)
  const [page, setPage] = useState(1)
  const [totalItems, setTotalItems] = useState(0)
  const [visibleCount, setVisibleCount] = useState(20)
  const lazySentinelRef = useRef<HTMLDivElement | null>(null)
  const [copiedCurl, setCopiedCurl] = useState<string | null>(null)
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [previewState, setPreviewState] = useState<{
    item: DownloadItem
    kind: 'markdown' | 'text' | 'image' | 'pdf'
    url: string
    textContent?: string
    loadedBytes?: number
    loading?: boolean
    loadingMore?: boolean
    error?: string
  } | null>(null)
  const [editState, setEditState] = useState<{
    item: DownloadItem
    newName: string
    description: string
    password: string
    showPassword: boolean
    content: string
    isText: boolean
    loadingContent: boolean
    saving: boolean
    replaceFile: File | null
    archives: { name: string; size: number; modTime: string }[]
    error?: string
  } | null>(null)
  const [uploadState, setUploadState] = useState<{
    category: string
    newCategory: string
    description: string
    file: File | null
    uploading: boolean
    error?: string
  } | null>(null)

  const load = async (targetPage = page, targetSize = pageSize, targetMode = listMode, targetCat = selectedCat, targetQ = query) => {
    setLoading(true)
    setLoadError('')
    try {
      const catParam = targetCat === '全部' ? 'all' : targetCat
      const url =
        targetMode === 'pagination'
          ? `api/downloads?page=${targetPage}&page_size=${targetSize}&cat=${encodeURIComponent(catParam)}&q=${encodeURIComponent(targetQ)}`
          : 'api/downloads'
      const res = await fetch(url)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      setItems(data.items || [])
      setCategories(data.categories || [])
      setDir(data.dir || '')
      setTotalItems(typeof data.total === 'number' ? data.total : (data.items || []).length)
    } catch (e: any) {
      setLoadError(`${t('加载工具列表失败', 'Failed to load tool list', 'Fehler beim Laden der Liste')}: ${e.message}`)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetch('api/ui/list-config')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const mode = d?.list_mode === 'lazy' || d?.list_mode === 'pagination' ? d.list_mode : listMode
        const size = typeof d?.page_size === 'number' && d.page_size >= 5 ? d.page_size : pageSize
        if (mode !== listMode) setListMode(mode)
        if (size !== pageSize) {
          setPageSize(size)
          setVisibleCount(size)
        }
        load(1, size, mode, selectedCat, query)
      })
      .catch(() => {
        load(1, pageSize, listMode, selectedCat, query)
      })
    checkIsAdmin().then((ok) => {
      if (ok) setIsAdmin(true)
    })
  }, [])

  useEffect(() => {
    if (listMode === 'pagination') {
      load(page, pageSize, listMode, selectedCat, query)
    }
  }, [page, pageSize, listMode, selectedCat, query])

  useEffect(() => {
    setPage(1)
    setVisibleCount(pageSize)
  }, [selectedCat, query, fileTypeFilters, pageSize])

  const openPreview = async (item: DownloadItem) => {
    const kind = getPreviewKind(item.name)
    if (!kind) return
    let url = `${item.url}?inline=1`
    if (item.has_password) {
      const pwd = window.prompt(t('该资源已设置阅读/下载密码，请输入密码：', 'Enter password:', 'Passwort eingeben:'))
      if (pwd === null) return
      url += `&pwd=${encodeURIComponent(pwd)}`
    }
    if (kind === 'image' || kind === 'pdf') {
      setPreviewState({ item, kind, url })
      return
    }
    setPreviewState({ item, kind, url, loading: true })
    try {
      const chunkSize = 65536
      const res = await fetch(url, {
        headers: item.size > chunkSize ? { Range: `bytes=0-${chunkSize - 1}` } : undefined,
      })
      if (!res.ok) {
        setPreviewState({ item, kind, url, error: res.status === 401 ? t('密码错误，无法预览', 'Wrong password', 'Falsches Passwort') : t('预览加载失败', 'Failed to load preview', 'Laden fehlgeschlagen') })
        return
      }
      const text = await res.text()
      const loaded = res.status === 206 ? Math.min(chunkSize, item.size) : item.size
      setPreviewState({ item, kind, url, textContent: text, loadedBytes: loaded })
    } catch {
      setPreviewState({ item, kind, url, error: t('网络请求失败', 'Network error', 'Netzwerkfehler') })
    }
  }

  const loadMorePreview = async () => {
    if (!previewState || previewState.loadingMore) return
    const start = previewState.loadedBytes || 0
    if (start >= previewState.item.size) return
    const chunkSize = 65536
    const end = Math.min(start + chunkSize - 1, previewState.item.size - 1)
    setPreviewState((prev) => (prev ? { ...prev, loadingMore: true } : null))
    try {
      const res = await fetch(previewState.url, {
        headers: { Range: `bytes=${start}-${end}` },
      })
      if (res.ok) {
        const chunk = await res.text()
        setPreviewState((prev) =>
          prev
            ? {
                ...prev,
                textContent: (prev.textContent || '') + chunk,
                loadedBytes: end + 1,
                loadingMore: false,
              }
            : null
        )
      }
    } catch {
      setPreviewState((prev) => (prev ? { ...prev, loadingMore: false } : null))
    }
  }

  const openAdminEdit = async (item: DownloadItem) => {
    const isText = getPreviewKind(item.name) === 'text'
    setEditState({
      item,
      newName: item.name,
      description: item.description || '',
      password: '',
      showPassword: false,
      content: '',
      isText,
      loadingContent: isText && item.size <= 512 * 1024,
      saving: false,
      replaceFile: null,
      archives: [],
    })
    fetch(`api/admin/downloads/meta?path=${encodeURIComponent(item.relPath)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && typeof d.password === 'string') {
          setEditState((prev) => (prev ? { ...prev, password: d.password } : null))
        }
      })
      .catch(() => {})
    fetch(`api/admin/downloads/archives?path=${encodeURIComponent(item.relPath)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.items) {
          setEditState((prev) => (prev ? { ...prev, archives: d.items } : null))
        }
      })
      .catch(() => {})
    if (isText && item.size <= 512 * 1024) {
      try {
        const res = await fetch(`${item.url}?inline=1`)
        if (res.ok) {
          const text = await res.text()
          setEditState((prev) => (prev ? { ...prev, content: text, loadingContent: false } : null))
          return
        }
      } catch {}
      setEditState((prev) => (prev ? { ...prev, loadingContent: false } : null))
    }
  }

  const saveAdminEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editState) return
    setEditState((prev) => (prev ? { ...prev, saving: true, error: undefined } : null))
    try {
      if (editState.replaceFile) {
        const fd = new FormData()
        fd.append('file', editState.replaceFile)
        fd.append('category', editState.item.category)
        const upRes = await fetch('api/admin/downloads/upload', { method: 'POST', body: fd })
        if (!upRes.ok) {
          const d = await upRes.json().catch(() => ({}))
          setEditState((prev) => (prev ? { ...prev, saving: false, error: d.error || '上传失败' } : null))
          return
        }
      }
      const payload: Record<string, unknown> = {
        relPath: editState.item.relPath,
        newName: editState.newName,
        description: editState.description,
        password: editState.password,
      }
      if (editState.isText && !editState.loadingContent && !editState.replaceFile) {
        payload.content = editState.content
      }
      const res = await fetch('api/admin/downloads/file', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (!res.ok) {
        const d = await res.json().catch(() => ({}))
        setEditState((prev) => (prev ? { ...prev, saving: false, error: d.error || '保存失败' } : null))
        return
      }
      setEditState(null)
      load()
    } catch {
      setEditState((prev) => (prev ? { ...prev, saving: false, error: '网络请求失败' } : null))
    }
  }

  const handleAdminDelete = async (item: DownloadItem) => {
    if (!window.confirm(t(`确定删除 ${item.name}？`, `Delete ${item.name}?`, `${item.name} löschen?`))) return
    const res = await fetch(`api/admin/downloads?path=${encodeURIComponent(item.relPath)}`, { method: 'DELETE' })
    if (res.ok) load()
  }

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
      if (fileTypeFilters.length > 0 && !fileTypeFilters.includes(getFileType(i.name))) return false
      if (!q) return true
      return (
        i.name.toLowerCase().includes(q) ||
        i.description.toLowerCase().includes(q) ||
        i.category.toLowerCase().includes(q)
      )
    })
  }, [items, query, selectedCat, fileTypeFilters])

  useEffect(() => {
    if (listMode !== 'lazy' || visibleCount >= filtered.length) return
    const el = lazySentinelRef.current
    if (!el) return
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleCount((c) => c + pageSize)
        }
      },
      { rootMargin: '200px' },
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [listMode, visibleCount, filtered.length, pageSize])

  const grouped = useMemo(() => {
    const source = listMode === 'lazy' ? filtered.slice(0, visibleCount) : filtered
    const map = new Map<string, DownloadItem[]>()
    for (const item of source) {
      const list = map.get(item.category) || []
      list.push(item)
      map.set(item.category, list)
    }
    return Array.from(map.entries())
  }, [filtered, listMode, visibleCount])

  const catDescMap = useMemo(() => {
    const m = new Map<string, string>()
    for (const c of categories) {
      if (c.description) m.set(c.name, c.description)
    }
    return m
  }, [categories])

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!uploadState?.file) return
    const targetCat = uploadState.category === '__new__' ? uploadState.newCategory.trim() : uploadState.category.trim()
    if (!targetCat) {
      setUploadState((p) => (p ? { ...p, error: t('请输入分类名称', 'Please enter category', 'Kategorie eingeben') } : null))
      return
    }
    setUploadState((p) => (p ? { ...p, uploading: true, error: undefined } : null))
    try {
      const fd = new FormData()
      fd.append('file', uploadState.file)
      fd.append('category', targetCat)
      const res = await fetch('api/admin/downloads/upload', { method: 'POST', body: fd })
      if (!res.ok) {
        const d = await res.json().catch(() => ({}))
        setUploadState((p) => (p ? { ...p, uploading: false, error: d.error || '上传失败' } : null))
        return
      }
      if (uploadState.description.trim()) {
        const relPath = targetCat === '默认' ? uploadState.file.name : `${targetCat}/${uploadState.file.name}`
        await fetch('api/admin/downloads/file', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ relPath, description: uploadState.description.trim() }),
        }).catch(() => {})
      }
      setUploadState(null)
      load()
    } catch {
      setUploadState((p) => (p ? { ...p, uploading: false, error: '网络请求失败' } : null))
    }
  }

  if (uploadState) {
    const selectedCatObj = categories.find((c) => c.name === uploadState.category)
    return (
      <ToolCard
        title={t('上传资源到仓库', 'Upload Resource', 'Ressource hochladen')}
        description={t('支持选择已有分类或新建分类目录，并配置资源说明', 'Choose existing category or create a new one with description', 'Kategorie wählen oder neu erstellen')}
        actions={
          <button type="button" onClick={() => setUploadState(null)} className={btnSecondary}>
            {t('← 返回软件列表', '← Back to Downloads', '← Zurück')}
          </button>
        }
      >
        <form onSubmit={handleUploadSubmit} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5">
              <span className="font-medium text-neutral-600 dark:text-neutral-300">{t('所属分类（目录）', 'Category', 'Kategorie')}</span>
              <select
                value={uploadState.category}
                onChange={(e) => setUploadState((p) => (p ? { ...p, category: e.target.value } : null))}
                className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs dark:border-neutral-700 dark:bg-neutral-900"
              >
                {categories.map((c) => (
                  <option key={c.name} value={c.name}>
                    {translateCategory(c.name)} ({c.count})
                  </option>
                ))}
                <option value="__new__">{t('+ 新建分类目录...', '+ New Category...', '+ Neue Kategorie...')}</option>
              </select>
              {selectedCatObj?.description && (
                <span className="text-[11px] text-neutral-400">{selectedCatObj.description}</span>
              )}
            </label>
            {uploadState.category === '__new__' && (
              <label className="flex flex-col gap-1.5">
                <span className="font-medium text-neutral-600 dark:text-neutral-300">{t('新分类名称', 'New Category Name', 'Neuer Kategoriename')}</span>
                <input
                  type="text"
                  required
                  value={uploadState.newCategory}
                  onChange={(e) => setUploadState((p) => (p ? { ...p, newCategory: e.target.value } : null))}
                  placeholder={t('例如：运维脚本/数据库', 'e.g. Scripts/DB', 'z. B. Skripte')}
                  className={inputCls}
                />
              </label>
            )}
          </div>
          <label className="flex flex-col gap-1.5">
            <span className="font-medium text-neutral-600 dark:text-neutral-300">{t('资源说明（可选）', 'Description (Optional)', 'Beschreibung (Optional)')}</span>
            <input
              type="text"
              value={uploadState.description}
              onChange={(e) => setUploadState((p) => (p ? { ...p, description: e.target.value } : null))}
              placeholder={t('简要说明该软件/脚本/文档的用途或版本', 'Brief description of this resource', 'Kurze Beschreibung')}
              className={inputCls}
            />
          </label>
          <div className="flex flex-col gap-1.5">
            <span className="font-medium text-neutral-600 dark:text-neutral-300">{t('选择文件', 'Select File', 'Datei wählen')}</span>
            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border-2 border-dashed border-indigo-300/80 bg-indigo-50/40 px-4 py-4 transition hover:border-indigo-400 hover:bg-indigo-50/70 dark:border-indigo-500/30 dark:bg-indigo-950/20">
              <div className="min-w-0">
                <div className="truncate text-xs font-medium text-indigo-900 dark:text-indigo-200">
                  {uploadState.file
                    ? `${uploadState.file.name} (${formatSize(uploadState.file.size)})`
                    : t('点击选择要上传的文件', 'Click to select file', 'Datei auswählen')}
                </div>
                <div className="text-[11px] text-indigo-600/80 dark:text-indigo-400/80">
                  {t('若存在同名文件，旧版本将自动归档', 'Existing file will be archived automatically', 'Alte Version wird archiviert')}
                </div>
              </div>
              <span className="shrink-0 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white">
                {t('浏览文件', 'Browse', 'Durchsuchen')}
              </span>
              <input
                type="file"
                className="hidden"
                onChange={(e) => setUploadState((p) => (p ? { ...p, file: e.target.files?.[0] || null } : null))}
              />
            </label>
          </div>
          {uploadState.error && <div className="text-rose-500">{uploadState.error}</div>}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setUploadState(null)} className={btnSecondary}>
              {t('取消', 'Cancel', 'Abbrechen')}
            </button>
            <button type="submit" disabled={!uploadState.file || uploadState.uploading} className={btnPrimary}>
              {uploadState.uploading ? t('上传中...', 'Uploading...', 'Lädt hoch...') : t('开始上传', 'Upload', 'Hochladen')}
            </button>
          </div>
        </form>
      </ToolCard>
    )
  }

  if (editState) {
    return (
      <ToolCard
        title={`${t('编辑资源', 'Edit Resource', 'Ressource bearbeiten')}: ${editState.item.name}`}
        description={t('修改文件名、资源说明、脚本/文本内容或重新上传替换文件', 'Edit filename, description, content, or replace file', 'Dateiname, Beschreibung, Inhalt bearbeiten oder Datei ersetzen')}
        actions={
          <button type="button" onClick={() => setEditState(null)} className={btnSecondary}>
            {t('← 返回软件列表', '← Back to Downloads', '← Zurück')}
          </button>
        }
      >
        <form onSubmit={saveAdminEdit} className="space-y-4 text-xs">
          <label className="flex flex-col gap-1.5">
            <span className="font-medium text-neutral-600 dark:text-neutral-300">{t('文件名 / 标题', 'Filename', 'Dateiname')}</span>
            <input
              type="text"
              value={editState.newName}
              onChange={(e) => setEditState((p) => (p ? { ...p, newName: e.target.value } : null))}
              className={inputCls}
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="font-medium text-neutral-600 dark:text-neutral-300">{t('资源说明', 'Description', 'Beschreibung')}</span>
            <input
              type="text"
              value={editState.description}
              onChange={(e) => setEditState((p) => (p ? { ...p, description: e.target.value } : null))}
              className={inputCls}
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="font-medium text-neutral-600 dark:text-neutral-300">
              {t('阅读 / 下载保护密码（留空表示不开启）', 'Read / Download Password (empty = none)', 'Passwort (leer = aus)')}
            </span>
            <div className="flex gap-2">
              <input
                type={editState.showPassword ? 'text' : 'password'}
                value={editState.password}
                onChange={(e) => setEditState((p) => (p ? { ...p, password: e.target.value } : null))}
                placeholder={t('留空则不设置密码保护', 'Leave empty for no password', 'Leer lassen für kein Passwort')}
                className={inputCls}
              />
              <button
                type="button"
                onClick={() => setEditState((p) => (p ? { ...p, showPassword: !p.showPassword } : null))}
                className={btnSecondary}
              >
                {editState.showPassword ? t('隐藏', 'Hide', 'Verbergen') : t('查看', 'Show', 'Anzeigen')}
              </button>
            </div>
          </label>
          {editState.isText && (
            <label className="flex flex-col gap-1.5">
              <span className="font-medium text-neutral-600 dark:text-neutral-300">{t('脚本 / 文本内容', 'File Content', 'Dateiinhalt')}</span>
              {editState.loadingContent ? (
                <div className="rounded-lg border border-neutral-200 p-4 text-center text-neutral-400 dark:border-neutral-800">
                  {t('正在加载文件内容...', 'Loading content...', 'Lädt...')}
                </div>
              ) : (
                <textarea
                  rows={16}
                  value={editState.content}
                  onChange={(e) => setEditState((p) => (p ? { ...p, content: e.target.value } : null))}
                  className="w-full rounded-lg border border-neutral-200 bg-neutral-50 p-3 font-mono text-xs text-neutral-800 outline-none focus:border-neutral-400 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-200"
                />
              )}
            </label>
          )}
          <div className="flex flex-col gap-1.5">
            <span className="font-medium text-neutral-600 dark:text-neutral-300">
              {t('重新上传替换文件（旧版本将自动归档，归档总上限 2GB）', 'Replace File (Old version auto-archived, 2GB cap)', 'Datei ersetzen')}
            </span>
            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border-2 border-dashed border-indigo-300/80 bg-indigo-50/40 px-4 py-3 transition hover:border-indigo-400 hover:bg-indigo-50/70 dark:border-indigo-500/30 dark:bg-indigo-950/20">
              <div className="min-w-0">
                <div className="truncate text-xs font-medium text-indigo-900 dark:text-indigo-200">
                  {editState.replaceFile
                    ? `${editState.replaceFile.name} (${formatSize(editState.replaceFile.size)})`
                    : t('点击选择新文件进行替换上传', 'Click to select replacement file', 'Ersatzdatei wählen')}
                </div>
                <div className="text-[11px] text-indigo-600/80 dark:text-indigo-400/80">
                  {t('同名覆盖时会自动将原文件归档至历史版本', 'Existing file will be archived automatically', 'Alte Version wird archiviert')}
                </div>
              </div>
              <span className="shrink-0 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white">
                {t('选择文件', 'Browse', 'Durchsuchen')}
              </span>
              <input
                type="file"
                className="hidden"
                onChange={(e) => setEditState((p) => (p ? { ...p, replaceFile: e.target.files?.[0] || null } : null))}
              />
            </label>
          </div>
          {editState.archives.length > 0 && (
            <div className="flex flex-col gap-2 rounded-xl border border-neutral-200/70 bg-neutral-50/60 p-3.5 dark:border-neutral-800/60 dark:bg-neutral-900/30">
              <span className="font-medium text-neutral-600 dark:text-neutral-300">
                {t(`历史归档版本 (${editState.archives.length})`, `Archived Versions (${editState.archives.length})`, `Archiv (${editState.archives.length})`)}
              </span>
              <div className="space-y-1.5">
                {editState.archives.map((arch) => (
                  <div key={arch.name} className="flex items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 dark:bg-neutral-900">
                    <div className="min-w-0">
                      <div className="truncate font-mono text-xs text-neutral-800 dark:text-neutral-200">{arch.name}</div>
                      <div className="text-[11px] text-neutral-400">{formatSize(arch.size)} · {arch.modTime}</div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!window.confirm(t(`确定恢复归档版本 ${arch.name}？当前版本将被归档。`, `Restore ${arch.name}?`, `${arch.name} wiederherstellen?`))) return
                        const res = await fetch('api/admin/downloads/archives/restore', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ relPath: editState.item.relPath, archiveName: arch.name }),
                        })
                        if (res.ok) {
                          setEditState(null)
                          load()
                        }
                      }}
                      className={btnSecondary}
                    >
                      {t('恢复此版本', 'Restore', 'Wiederherstellen')}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
          {editState.error && <div className="text-rose-500">{editState.error}</div>}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setEditState(null)} className={btnSecondary}>
              {t('取消', 'Cancel', 'Abbrechen')}
            </button>
            <button type="submit" disabled={editState.saving} className={btnPrimary}>
              {editState.saving ? t('保存中...', 'Saving...', 'Speichert...') : t('保存修改', 'Save', 'Speichern')}
            </button>
          </div>
        </form>
      </ToolCard>
    )
  }

  return (
    <ToolCard
      title={t('资源仓库（软件 / 脚本 / 小工具）', 'Resource Hub (Software / Scripts / Tools)', 'Ressourcen-Hub (Software / Skripte / Tools)')}
      description={t(
        '内网常用安装包、Linux 运维脚本与小工具集中下载，支持目录分类、类型筛选与一键 curl 获取',
        'Centralized download hub for installers, Linux ops scripts, and utilities with category/type filters and one-click curl',
        'Zentraler Download-Hub für Installer, Linux-Ops-Skripte und Tools mit Kategorie-/Typfilter und Ein-Klick-curl'
      )}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          {isAdmin && (
            <>
              <button
                type="button"
                onClick={() =>
                  setUploadState({
                    category: selectedCat !== '全部' ? selectedCat : categories[0]?.name || '__new__',
                    newCategory: '',
                    description: '',
                    file: null,
                    uploading: false,
                  })
                }
                className={btnPrimary}
              >
                <Upload className="h-3.5 w-3.5" />
                {t('上传资源', 'Upload', 'Hochladen')}
              </button>
              <a href="#admin" className={btnSecondary} title={t('进入后台管理', 'Open Admin Panel', 'Admin-Bereich')}>
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                {t('后台管理', 'Admin', 'Admin')}
              </a>
            </>
          )}
          <button onClick={() => load()} disabled={loading} className={btnSecondary}>
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            {t('刷新列表', 'Refresh', 'Aktualisieren')}
          </button>
        </div>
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
          <div className="flex flex-wrap items-center gap-3">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('搜索文件名、分类或说明...', 'Search filename, category, or description...', 'Dateiname, Kategorie oder Beschreibung suchen...')}
              className={`${inputCls} w-full sm:w-56`}
            />
            <div className="flex flex-wrap items-center gap-3">
              {(
                [
                  { id: 'script', label: t('脚本', 'Scripts', 'Skripte') },
                  { id: 'archive', label: t('压缩包', 'Archives', 'Archive') },
                  { id: 'installer', label: t('安装包', 'Installers', 'Installer') },
                  { id: 'doc', label: t('文档', 'Docs', 'Doku') },
                ] as const
              ).map((ft) => {
                const checked = fileTypeFilters.includes(ft.id)
                return (
                  <label key={ft.id} className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-neutral-700 dark:text-neutral-300 whitespace-nowrap">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setFileTypeFilters((prev) =>
                          checked ? prev.filter((x) => x !== ft.id) : [...prev, ft.id]
                        )
                      }
                      className="h-3.5 w-3.5 rounded border-neutral-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span>{ft.label}</span>
                  </label>
                )
              })}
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
                  {translateCategory(cat.name)} ({cat.count})
                </button>
              ))}
              {isAdmin && selectedCat !== '全部' && (
                <button
                  type="button"
                  onClick={async () => {
                    const cur = categories.find((c) => c.name === selectedCat)
                    const nextDesc = window.prompt(
                      t(`编辑分类「${selectedCat}」的说明：`, `Edit description for "${selectedCat}":`, `Beschreibung für "${selectedCat}":`),
                      cur?.description || ''
                    )
                    if (nextDesc === null) return
                    const res = await fetch('api/admin/downloads/category', {
                      method: 'PUT',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ category: selectedCat, description: nextDesc }),
                    })
                    if (res.ok) load()
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50/70 px-2.5 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-100 dark:border-indigo-500/30 dark:bg-indigo-950/30 dark:text-indigo-300"
                >
                  <Pencil className="h-3 w-3" />
                  {t('编辑分类说明', 'Edit Category', 'Kategorie bearbeiten')}
                </button>
              )}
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
                      <span className="text-sm font-semibold">{translateCategory(catName)}</span>
                      <span className="rounded bg-neutral-200/70 px-1.5 py-0.5 text-xs text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400">
                        {catItems.length}
                      </span>
                    </div>
                    {catDesc && <span className="text-xs text-neutral-500 dark:text-neutral-400">{catDesc}</span>}
                  </div>
                  <div className="divide-y divide-neutral-200/50 dark:divide-neutral-800/40">
                    {catItems.map((item) => (
                      <div key={item.relPath} className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex min-w-0 flex-1 items-start gap-3">
                          <FolderDown className="mt-0.5 h-5 w-5 shrink-0 text-neutral-400" />
                          <div className="min-w-0 flex-1">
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
                          {getPreviewKind(item.name) && (
                            <button
                              type="button"
                              onClick={() => openPreview(item)}
                              className={btnSecondary}
                              title={t('在线预览', 'Preview', 'Vorschau')}
                            >
                              <Eye className="h-3.5 w-3.5" />
                              {t('预览', 'Preview', 'Vorschau')}
                            </button>
                          )}
                          {isAdmin && (
                            <>
                              <button
                                type="button"
                                onClick={() => openAdminEdit(item)}
                                className={btnSecondary}
                                title={t('管理员：编辑文件/标题/脚本', 'Admin: Edit file', 'Datei bearbeiten')}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleAdminDelete(item)}
                                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50/70 px-2.5 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-400"
                                title={t('管理员：删除文件', 'Admin: Delete file', 'Datei löschen')}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}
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
            {listMode === 'pagination' && Math.ceil(totalItems / pageSize) > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-xs text-neutral-500">
                <span>
                  {t(
                    `第 ${Math.min(page, Math.ceil(totalItems / pageSize))} / ${Math.ceil(totalItems / pageSize)} 页（共 ${totalItems} 条）`,
                    `Page ${Math.min(page, Math.ceil(totalItems / pageSize))} / ${Math.ceil(totalItems / pageSize)} (${totalItems} total)`,
                    `Seite ${Math.min(page, Math.ceil(totalItems / pageSize))} / ${Math.ceil(totalItems / pageSize)}`,
                  )}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="rounded-lg border border-neutral-200 px-3 py-1 disabled:opacity-40 dark:border-neutral-700"
                  >
                    {t('上一页', 'Prev', 'Zurück')}
                  </button>
                  <button
                    type="button"
                    disabled={page >= Math.ceil(totalItems / pageSize)}
                    onClick={() => setPage((p) => Math.min(Math.ceil(totalItems / pageSize), p + 1))}
                    className="rounded-lg border border-neutral-200 px-3 py-1 disabled:opacity-40 dark:border-neutral-700"
                  >
                    {t('下一页', 'Next', 'Weiter')}
                  </button>
                </div>
              </div>
            )}
            {listMode === 'lazy' && visibleCount < filtered.length && (
              <div ref={lazySentinelRef} className="py-4 text-center text-xs text-neutral-400">
                {t('下滑加载更多...', 'Scroll for more...', 'Scrollen für mehr...')}
              </div>
            )}
          </div>
        ) : (
          <div className="flex h-32 items-center justify-center rounded-xl border border-dashed border-neutral-200/60 text-sm text-neutral-400 dark:border-neutral-800/50">
            {loading ? t('加载中...', 'Loading...', 'Wird geladen...') : t('当前目录下暂无可下载的工具文件', 'No downloadable files found in the current directory', 'Keine herunterladbaren Dateien im aktuellen Verzeichnis gefunden')}
          </div>
        )}
      </div>

      {previewState && (
        <div
          onClick={() => setPreviewState(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-2xl dark:border-neutral-800 dark:bg-neutral-900"
          >
            <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-3 dark:border-neutral-800">
              <div className="truncate text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                {previewState.item.name}
              </div>
              <div className="flex items-center gap-2">
                {(previewState.kind === 'text' || previewState.kind === 'markdown') && previewState.textContent !== undefined && (
                  <CopyButton text={previewState.textContent} label={t('复制内容', 'Copy', 'Kopieren')} />
                )}
                <button
                  type="button"
                  onClick={() => setPreviewState(null)}
                  className="rounded-lg p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700 dark:hover:bg-neutral-800 dark:hover:text-neutral-200"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-auto p-4">
              {previewState.loading ? (
                <div className="py-12 text-center text-sm text-neutral-400">{t('加载中...', 'Loading...', 'Wird geladen...')}</div>
              ) : previewState.error ? (
                <div className="py-12 text-center text-sm text-rose-500">{previewState.error}</div>
              ) : previewState.kind === 'markdown' ? (
                <div
                  className="prose prose-sm max-w-none rounded-xl bg-neutral-50/70 p-5 dark:prose-invert dark:bg-neutral-950"
                  dangerouslySetInnerHTML={{ __html: marked.parse(previewState.textContent || '') as string }}
                />
              ) : previewState.kind === 'text' ? (
                <div className="flex flex-col gap-3">
                  <pre className="overflow-x-auto rounded-xl bg-neutral-50 p-4 font-mono text-xs leading-relaxed text-neutral-800 dark:bg-neutral-950 dark:text-neutral-200">
                    {previewState.textContent}
                  </pre>
                  {previewState.loadedBytes !== undefined && previewState.loadedBytes < previewState.item.size && (
                    <div className="flex items-center justify-between rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-2.5 text-xs dark:border-neutral-800 dark:bg-neutral-950">
                      <span className="text-neutral-500">
                        {t(
                          `已加载 ${formatSize(previewState.loadedBytes)} / 共 ${formatSize(previewState.item.size)}`,
                          `Loaded ${formatSize(previewState.loadedBytes)} / ${formatSize(previewState.item.size)}`,
                          `${formatSize(previewState.loadedBytes)} / ${formatSize(previewState.item.size)}`
                        )}
                      </span>
                      <button type="button" onClick={loadMorePreview} disabled={previewState.loadingMore} className={btnSecondary}>
                        {previewState.loadingMore ? t('加载中...', 'Loading...', 'Lädt...') : t('加载更多 (+64 KB)', 'Load More (+64 KB)', 'Mehr laden (+64 KB)')}
                      </button>
                    </div>
                  )}
                </div>
              ) : previewState.kind === 'image' ? (
                <div className="flex justify-center">
                  <img src={previewState.url} alt={previewState.item.name} className="max-h-[70vh] rounded-lg object-contain" />
                </div>
              ) : (
                <iframe src={previewState.url} title={previewState.item.name} className="h-[70vh] w-full rounded-lg border-0" />
              )}
            </div>
          </div>
        </div>
      )}

    </ToolCard>
  )
}
