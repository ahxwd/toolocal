import { useEffect, useState } from 'react'
import { Trash2, RefreshCw, Eye, Plus, Upload, ShieldAlert } from 'lucide-react'
import { ToolCard, CopyButton, StatusBanner, btnPrimary, btnSecondary, inputCls, selectCls, textareaCls } from '../components/ToolLayout'
import { WatermarkConfig } from '../components/WatermarkOverlay'
import { useI18n } from '../i18n'

interface ShareItem {
  id: number
  code: string
  original_name: string
  size: number
  max_downloads: number
  download_count: number
  extract_code: string
  expires_at: string | null
  created_at: string
  disk_status?: 'exists' | 'archived' | 'missing'
}

interface AuditLog {
  id: number
  code: string
  ip: string
  ua: string
  status: string
  created_at: string
}

interface CmdRecord {
  id: number
  cat: string
  title: string
  cmd: string
  desc: string
  params: string
  metrics: string
}

interface DownloadFile {
  name: string
  relPath: string
  category: string
  description: string
  size: number
  modTime: string
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function AdminTool() {
  const { t } = useI18n()
  const [allowed, setAllowed] = useState<boolean | null>(null)
  const [clientIp, setClientIp] = useState('')
  const [tab, setTab] = useState<'shares' | 'announcement' | 'watermark'>('shares')
  const [announcements, setAnnouncements] = useState<{ id: number; title: string; content: string; expires_at: string | null; created_at: string }[]>([])
  const [annTitle, setAnnTitle] = useState('')
  const [annContent, setAnnContent] = useState('')
  const [annExpiresAt, setAnnExpiresAt] = useState('')
  const [editingAnnId, setEditingAnnId] = useState<number | null>(null)
  const [annQuery, setAnnQuery] = useState('')
  const [annTimeFilter, setAnnTimeFilter] = useState<'all' | 'today' | '7d' | '30d' | 'custom'>('all')
  const [annStartDate, setAnnStartDate] = useState('')
  const [annEndDate, setAnnEndDate] = useState('')
  const [wmConfig, setWmConfig] = useState<WatermarkConfig>({
    enabled: true,
    text_prefix: 'TooLocal',
    opacity: 0.08,
    font_size: 14,
    show_time: false,
  })
  const [wmSaving, setWmSaving] = useState(false)
  const [listMode, setListMode] = useState<'pagination' | 'lazy'>('pagination')
  const [pageSize, setPageSize] = useState(20)
  const [listSaving, setListSaving] = useState(false)
  const [sysSettings, setSysSettings] = useState({
    timezone: 'Asia/Shanghai',
    auth_enabled: false,
    announcement_max_length: 500,
    access_password: '',
    share_code_length: 4,
    share_kdf_iterations: 10000,
    allow_ips_text: '',
    upload_allow_ips_text: '',
    admin_allow_ips_text: '',
    trusted_proxies_text: '',
  })
  const [runtimeInfo, setRuntimeInfo] = useState({ port: 8080, base_path: '', downloads_dir: '' })
  const [sysSaving, setSysSaving] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  // Shares & Audit
  const [shares, setShares] = useState<ShareItem[]>([])
  const [shareQuery, setShareQuery] = useState('')
  const [shareTimeFilter, setShareTimeFilter] = useState<'all' | 'today' | '7d' | '30d' | 'custom'>('all')
  const [shareStartDate, setShareStartDate] = useState('')
  const [shareEndDate, setShareEndDate] = useState('')
  const [editingShare, setEditingShare] = useState<ShareItem | null>(null)
  const [editExtractCode, setEditExtractCode] = useState('')
  const [editMaxDownloads, setEditMaxDownloads] = useState('0')
  const [editIsPermanent, setEditIsPermanent] = useState(true)
  const [editExpiresAt, setEditExpiresAt] = useState('')
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([])
  const [auditCode, setAuditCode] = useState('')

  // Commands
  const [cmds, setCmds] = useState<CmdRecord[]>([])
  const [newCmd, setNewCmd] = useState({ cat: 'linux', title: '', cmd: '', desc: '', params: '', metrics: '' })

  // Downloads
  const [dlFiles, setDlFiles] = useState<DownloadFile[]>([])
  const [dlCategories, setDlCategories] = useState<Record<string, string>>({})
  const [dlCat, setDlCat] = useState('运维工具')
  const [dlDesc, setDlDesc] = useState('')
  const [dlFile, setDlFile] = useState<File | null>(null)
  const [expandedDl, setExpandedDl] = useState<Record<string, boolean>>({})
  const [editingDl, setEditingDl] = useState<{ relPath: string; desc: string } | null>(null)

  const checkAccess = async () => {
    try {
      const base = window.location.pathname.replace(/\/admin\/?$/, '/')
      const pingUrl = `${base.endsWith('/') ? base : `${base}/`}api/admin/ping`
      const res = await fetch(pingUrl)
      if (!res.ok) {
        setAllowed(false)
        return
      }
      const data = await res.json()
      setAllowed(true)
      setClientIp(data.ip || '')
    } catch {
      setAllowed(false)
    }
  }

  const loadShares = async () => {
    const [sRes, aRes] = await Promise.all([fetch('api/admin/shares'), fetch(`api/admin/audit?code=${encodeURIComponent(auditCode)}`)])
    if (sRes.ok) setShares((await sRes.json()).items || [])
    if (aRes.ok) setAuditLogs((await aRes.json()).items || [])
  }

  const loadCommands = async () => {
    const res = await fetch('api/commands')
    if (res.ok) setCmds((await res.json()).items || [])
  }

  const loadDownloads = async () => {
    const res = await fetch('api/downloads')
    if (res.ok) {
      const data = await res.json()
      setDlFiles(data.items || [])
      const cats: Record<string, string> = {}
      for (const c of data.categories || []) {
        if (c.name && c.description) cats[c.name] = c.description
      }
      setDlCategories(cats)
    }
  }

  useEffect(() => {
    checkAccess()
  }, [])

  const loadWatermark = async () => {
    try {
      const res = await fetch('api/watermark')
      const data = await res.json()
      if (data?.config) setWmConfig(data.config)
    } catch {
      // ignore
    }
    try {
      const lcRes = await fetch('api/ui/list-config')
      if (lcRes.ok) {
        const lc = await lcRes.json()
        if (lc.list_mode === 'lazy' || lc.list_mode === 'pagination') setListMode(lc.list_mode)
        if (typeof lc.page_size === 'number') setPageSize(lc.page_size)
      }
    } catch {
      // ignore
    }
    try {
      const sysRes = await fetch('api/admin/settings')
      if (sysRes.ok) {
        const sysData = await sysRes.json()
        const s = sysData?.settings
        if (s) {
          setSysSettings({
            timezone: s.timezone || 'Asia/Shanghai',
            auth_enabled: !!s.auth_enabled,
            announcement_max_length: s.announcement_max_length ?? 500,
            access_password: '',
            share_code_length: s.share_code_length ?? 4,
            share_kdf_iterations: s.share_kdf_iterations ?? 10000,
            allow_ips_text: (s.allow_ips || []).join('\n'),
            upload_allow_ips_text: (s.upload_allow_ips || []).join('\n'),
            admin_allow_ips_text: (s.admin_allow_ips || []).join('\n'),
            trusted_proxies_text: (s.trusted_proxies || []).join('\n'),
          })
        }
        if (sysData?.runtime) {
          setRuntimeInfo(sysData.runtime)
        }
      }
    } catch {
      // ignore
    }
  }

  const parseLines = (text: string) =>
    text.split('\n').map((s) => s.trim()).filter(Boolean)

  const saveAllSettings = async () => {
    setSysSaving(true); setErr(''); setMsg('')
    try {
      const [wmRes, lcRes, sysRes] = await Promise.all([
        fetch('api/admin/watermark', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(wmConfig),
        }),
        fetch('api/admin/ui/list-config', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ list_mode: listMode, page_size: pageSize }),
        }),
        fetch('api/admin/settings', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            timezone: sysSettings.timezone || 'Asia/Shanghai',
            auth_enabled: sysSettings.auth_enabled,
            announcement_max_length: Number(sysSettings.announcement_max_length) || 500,
            access_password: sysSettings.access_password,
            share_code_length: Number(sysSettings.share_code_length) || 4,
            share_kdf_iterations: Number(sysSettings.share_kdf_iterations) || 10000,
            list_mode: listMode,
            page_size: pageSize,
            allow_ips: parseLines(sysSettings.allow_ips_text),
            upload_allow_ips: parseLines(sysSettings.upload_allow_ips_text),
            admin_allow_ips: parseLines(sysSettings.admin_allow_ips_text),
            trusted_proxies: parseLines(sysSettings.trusted_proxies_text),
          }),
        }),
      ])

      const wmData = await wmRes.json()
      if (!wmRes.ok) throw new Error(wmData.error || t('保存水印配置失败', 'Failed to save watermark config', 'Wasserzeichen-Konfiguration konnte nicht gespeichert werden'))
      if (wmData?.config) setWmConfig(wmData.config)
      window.dispatchEvent(new Event('watermark-updated'))

      if (!lcRes.ok) throw new Error(t('保存列表设置失败', 'Failed to save list settings', 'Speichern fehlgeschlagen'))

      const sysData = await sysRes.json()
      if (!sysRes.ok) throw new Error(sysData.error || t('保存系统设置失败', 'Failed to save system settings', 'Systemeinstellungen konnten nicht gespeichert werden'))
      setSysSettings((prev) => ({ ...prev, access_password: '' }))

      setMsg(t('所有系统设置已保存并生效', 'All system settings saved and applied', 'Alle Systemeinstellungen gespeichert und aktiv'))
    } catch (e: any) {
      setErr(e.message || t('保存系统设置失败', 'Failed to save system settings', 'Systemeinstellungen konnten nicht gespeichert werden'))
    } finally {
      setSysSaving(false)
    }
  }

  const loadAnnouncements = async () => {
    const res = await fetch('api/admin/announcements')
    if (res.ok) setAnnouncements((await res.json()).items || [])
  }

  const publishAnnouncement = async () => {
    setErr('')
    setMsg('')
    if (!annContent.trim()) {
      setErr(t('公告内容不能为空', 'Announcement content cannot be empty', 'Inhalt darf nicht leer sein'))
      return
    }
    const url = editingAnnId ? `api/admin/announcements/${editingAnnId}` : 'api/admin/announcements'
    const method = editingAnnId ? 'PUT' : 'POST'
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: annTitle.trim(),
        content: annContent.trim(),
        expires_at: annExpiresAt.trim(),
      }),
    })
    if (!res.ok) {
      setErr(await res.text())
      return
    }
    setAnnTitle('')
    setAnnContent('')
    setAnnExpiresAt('')
    setEditingAnnId(null)
    setMsg(editingAnnId ? t('公告已更新', 'Announcement updated', 'Ankündigung aktualisiert') : t('公告已发布', 'Announcement published', 'Ankündigung veröffentlicht'))
    loadAnnouncements()
  }

  const startEditAnnouncement = (a: { id: number; title: string; content: string; expires_at: string | null }) => {
    setEditingAnnId(a.id)
    setAnnTitle(a.title || '')
    setAnnContent(a.content || '')
    if (a.expires_at) {
      const d = new Date(a.expires_at)
      if (!isNaN(d.getTime())) {
        const pad = (n: number) => String(n).padStart(2, '0')
        setAnnExpiresAt(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`)
      } else {
        setAnnExpiresAt('')
      }
    } else {
      setAnnExpiresAt('')
    }
  }

  const deleteAnnouncement = async (id: number) => {
    if (!window.confirm(t('确定删除该公告？', 'Delete this announcement?', 'Diese Ankündigung löschen?'))) return
    const res = await fetch(`api/admin/announcements/${id}`, { method: 'DELETE' })
    if (res.ok) {
      if (editingAnnId === id) {
        setEditingAnnId(null)
        setAnnTitle('')
        setAnnContent('')
        setAnnExpiresAt('')
      }
      setMsg(t('公告已删除', 'Announcement deleted', 'Ankündigung gelöscht'))
      loadAnnouncements()
    }
  }

  useEffect(() => {
    if (!allowed) return
    if (tab === 'shares') loadShares()
    else if (tab === 'announcement') loadAnnouncements()
    else loadWatermark()
  }, [allowed, tab, auditCode])

  const cancelShare = async (code: string) => {
    setErr(''); setMsg('')
    const res = await fetch(`api/admin/shares/${encodeURIComponent(code)}`, { method: 'DELETE' })
    if (res.ok) {
      setMsg(t(`已取消分享 ${code}`, `Revoked share ${code}`, `Freigabe ${code} widerrufen`))
      loadShares()
    } else {
      setErr(t('取消分享失败', 'Failed to revoke share', 'Widerrufen der Freigabe fehlgeschlagen'))
    }
  }

  const toLocalDatetimeInput = (iso?: string | null) => {
    const d = iso ? new Date(iso) : new Date(Date.now() + 24 * 60 * 60 * 1000)
    if (Number.isNaN(d.getTime())) return ''
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
  }

  const editShare = (s: ShareItem) => {
    setEditingShare(s)
    setEditExtractCode(s.extract_code || '')
    setEditMaxDownloads(String(s.max_downloads || 0))
    const permanent = !s.expires_at
    setEditIsPermanent(permanent)
    setEditExpiresAt(toLocalDatetimeInput(s.expires_at))
  }

  const saveShareEdit = async () => {
    if (!editingShare) return
    setErr(''); setMsg('')
    let expiresAtPayload = ''
    if (!editIsPermanent) {
      if (!editExpiresAt.trim()) {
        setErr(t('请选择到期时间', 'Please select an expiration time', 'Bitte Ablaufzeit wählen'))
        return
      }
      const parsed = new Date(editExpiresAt)
      if (Number.isNaN(parsed.getTime())) {
        setErr(t('到期时间格式无效', 'Invalid expiration time', 'Ungültige Ablaufzeit'))
        return
      }
      expiresAtPayload = parsed.toISOString()
    }
    const res = await fetch(`api/admin/shares/${encodeURIComponent(editingShare.code)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        extract_code: editExtractCode.trim(),
        max_downloads: Math.max(0, parseInt(editMaxDownloads, 10) || 0),
        expires_at: expiresAtPayload,
      }),
    })
    if (res.ok) {
      setMsg(t(`已更新分享 ${editingShare.code}`, `Updated share ${editingShare.code}`, `Freigabe ${editingShare.code} aktualisiert`))
      setEditingShare(null)
      loadShares()
    } else {
      const data = await res.json().catch(() => ({}))
      setErr(data.error || t('更新分享失败', 'Failed to update share', 'Aktualisierung fehlgeschlagen'))
    }
  }

  const addCommand = async () => {
    setErr(''); setMsg('')
    if (!newCmd.title.trim() || !newCmd.cmd.trim()) {
      setErr(t('命令标题与内容不能为空', 'Command title and content cannot be empty', 'Befehlstitel und -inhalt dürfen nicht leer sein'))
      return
    }
    const res = await fetch('api/admin/commands', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newCmd),
    })
    if (res.ok) {
      setMsg(t('已添加命令', 'Command added', 'Befehl hinzugefügt'))
      setNewCmd({ cat: 'linux', title: '', cmd: '', desc: '', params: '', metrics: '' })
      loadCommands()
    } else {
      setErr(t('添加命令失败', 'Failed to add command', 'Befehl konnte nicht hinzugefügt werden'))
    }
  }

  const deleteCommand = async (id: number) => {
    setErr(''); setMsg('')
    const res = await fetch(`api/admin/commands/${id}`, { method: 'DELETE' })
    if (res.ok) {
      setMsg(t('已删除命令', 'Command deleted', 'Befehl gelöscht'))
      loadCommands()
    } else {
      setErr(t('删除命令失败', 'Failed to delete command', 'Befehl konnte nicht gelöscht werden'))
    }
  }

  const uploadSoftware = async () => {
    if (!dlFile) {
      setErr(t('请先选择要上传的软件文件', 'Please select a file to upload', 'Bitte wählen Sie zuerst eine Datei zum Hochladen aus'))
      return
    }
    setErr(''); setMsg('')
    const form = new FormData()
    form.append('file', dlFile)
    form.append('category', dlCat.trim() || '默认')
    if (dlDesc.trim()) {
      form.append('description', dlDesc.trim())
    }
    const res = await fetch('api/admin/downloads/upload', { method: 'POST', body: form })
    if (res.ok) {
      setMsg(t(`已上传 ${dlFile.name}`, `Uploaded ${dlFile.name}`, `${dlFile.name} hochgeladen`))
      setDlFile(null)
      setDlDesc('')
      loadDownloads()
    } else {
      const d = await res.json().catch(() => ({}))
      setErr(d.error || t('上传失败', 'Upload failed', 'Hochladen fehlgeschlagen'))
    }
  }

  const saveSoftwareDesc = async (relPath: string, desc: string) => {
    setErr(''); setMsg('')
    const filesMap: Record<string, string> = {}
    for (const item of dlFiles) {
      if (item.description) filesMap[item.relPath] = item.description
    }
    const trimmed = desc.trim()
    if (trimmed) {
      filesMap[relPath] = trimmed
    } else {
      delete filesMap[relPath]
    }
    const res = await fetch('api/admin/downloads/meta', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ categories: dlCategories, files: filesMap }),
    })
    if (res.ok) {
      setMsg(t(`已更新 ${relPath} 的说明`, `Updated description for ${relPath}`, `Beschreibung für ${relPath} aktualisiert`))
      setEditingDl(null)
      setExpandedDl((prev) => ({ ...prev, [relPath]: Boolean(trimmed) }))
      loadDownloads()
    } else {
      const d = await res.json().catch(() => ({}))
      setErr(d.error || t('更新说明失败', 'Failed to update description', 'Beschreibung konnte nicht aktualisiert werden'))
    }
  }

  const deleteSoftware = async (relPath: string) => {
    setErr(''); setMsg('')
    const res = await fetch(`api/admin/downloads?path=${encodeURIComponent(relPath)}`, { method: 'DELETE' })
    if (res.ok) {
      setMsg(t(`已删除 ${relPath}`, `Deleted ${relPath}`, `${relPath} gelöscht`))
      loadDownloads()
    } else {
      setErr(t('删除失败', 'Delete failed', 'Löschen fehlgeschlagen'))
    }
  }

  if (allowed === null) {
    return (
      <ToolCard title={t('系统管理', 'System Admin', 'Systemverwaltung')} description={t('校验管理访问权限中...', 'Verifying admin access...', 'Administratorzugriff wird überprüft...')}>
        <div className="py-10 text-center text-sm text-neutral-400">{t('正在检查 IP 白名单权限...', 'Checking IP allowlist...', 'IP-Zulassungsliste wird geprüft...')}</div>
      </ToolCard>
    )
  }

  if (!allowed) {
    return (
      <ToolCard title={t('系统管理', 'System Admin', 'Systemverwaltung')} description={t('基于 config.yaml admin_allow_ips 的内网管理台', 'Intranet admin console based on config.yaml admin_allow_ips', 'Intranet-Admin-Konsole basierend auf config.yaml admin_allow_ips')}>
        <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300">
          <ShieldAlert className="h-5 w-5 shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold">{t('当前 IP 无管理页访问权限', 'Current IP has no admin access', 'Aktuelle IP hat keinen Admin-Zugriff')}</div>
            <p className="mt-1 text-xs opacity-90">
              {t(
                '本页面不做账号登录鉴权，请在服务端的 config.yaml 中配置 admin_allow_ips 白名单（留空默认仅允许本机 127.0.0.1 / ::1 访问）。',
                'This page does not use account login. Configure admin_allow_ips in server config.yaml (empty allows localhost 127.0.0.1 / ::1 only).',
                'Diese Seite verwendet keine Kontoanmeldung. Konfigurieren Sie admin_allow_ips in config.yaml auf dem Server (leer erlaubt nur localhost 127.0.0.1 / ::1).'
              )}
            </p>
          </div>
        </div>
      </ToolCard>
    )
  }

  return (
    <ToolCard
      title={t('系统管理', 'System Admin', 'Systemverwaltung')}
      description={t(
        `直链分享状态与访问审计、文档命令及软件目录管理（当前管理 IP: ${clientIp || '本机'}）`,
        `Direct link shares & audit, doc commands, and software directory (Admin IP: ${clientIp || 'localhost'})`,
        `Direktlink-Freigaben & Audit, Befehle und Softwareverzeichnis (Admin-IP: ${clientIp || 'localhost'})`
      )}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex bg-neutral-100 dark:bg-neutral-800 p-1 rounded-lg">
            {[
              { id: 'shares' as const, label: t('直链分享与审计', 'Shares & Audit', 'Freigaben & Audit') },
              { id: 'announcement' as const, label: t('公告', 'Announcement', 'Ankündigung') },
              { id: 'watermark' as const, label: t('系统设置', 'System Settings', 'Systemeinstellungen') },
            ].map((tabItem) => (
              <button
                key={tabItem.id}
                type="button"
                onClick={() => { setTab(tabItem.id); setErr(''); setMsg('') }}
                className={`px-3 py-1 text-xs rounded-md font-medium transition ${
                  tab === tabItem.id ? 'bg-white dark:bg-neutral-700 text-neutral-900 dark:text-white shadow-xs' : 'text-neutral-500 dark:text-neutral-400'
                }`}
              >
                {tabItem.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              if (tab === 'shares') loadShares()
              else if (tab === 'announcement') loadAnnouncements()
              else loadWatermark()
            }}
            className={btnSecondary}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {t('刷新', 'Refresh', 'Aktualisieren')}
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        <StatusBanner type="error" message={err} />
        <StatusBanner type="success" message={msg} />

        {tab === 'shares' && (
          <div className="space-y-5">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <input
                value={shareQuery}
                onChange={(e) => setShareQuery(e.target.value)}
                placeholder={t('按文件名或短码搜索...', 'Search by filename or code...', 'Nach Dateiname oder Code suchen...')}
                className={`${inputCls} w-full sm:w-64`}
              />
              <select
                value={shareTimeFilter}
                onChange={(e) => setShareTimeFilter(e.target.value as 'all' | 'today' | '7d' | '30d' | 'custom')}
                className={`${selectCls} w-auto`}
              >
                <option value="all">{t('全部时间', 'All Time', 'Alle Zeiten')}</option>
                <option value="today">{t('今天', 'Today', 'Heute')}</option>
                <option value="7d">{t('最近 7 天', 'Last 7 Days', 'Letzte 7 Tage')}</option>
                <option value="30d">{t('最近 30 天', 'Last 30 Days', 'Letzte 30 Tage')}</option>
                <option value="custom">{t('自定义时间', 'Custom Range', 'Benutzerdefiniert')}</option>
              </select>
              {shareTimeFilter === 'custom' && (
                <div className="flex items-center gap-1.5">
                  <input
                    type="date"
                    value={shareStartDate}
                    onChange={(e) => setShareStartDate(e.target.value)}
                    className={`${inputCls} w-auto`}
                  />
                  <span className="text-xs text-neutral-400">~</span>
                  <input
                    type="date"
                    value={shareEndDate}
                    onChange={(e) => setShareEndDate(e.target.value)}
                    className={`${inputCls} w-auto`}
                  />
                </div>
              )}
            </div>
            <div className="overflow-x-auto rounded-xl border border-neutral-200/60 dark:border-neutral-800/50">
              <table className="w-full text-left text-xs">
                <thead className="theme-surface bg-neutral-50 text-neutral-500 dark:bg-neutral-900 dark:text-neutral-400">
                  <tr>
                    <th className="px-3 py-2.5">{t('短码', 'Code', 'Code')}</th>
                    <th className="px-3 py-2.5">{t('文件名', 'Filename', 'Dateiname')}</th>
                    <th className="px-3 py-2.5">{t('大小', 'Size', 'Größe')}</th>
                    <th className="px-3 py-2.5">{t('下载次数', 'Downloads', 'Downloads')}</th>
                    <th className="px-3 py-2.5">{t('提取码', 'Extract Code', 'Abrufcode')}</th>
                    <th className="px-3 py-2.5">{t('状态', 'Status', 'Status')}</th>
                    <th className="px-3 py-2.5 text-right">{t('操作', 'Actions', 'Aktionen')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200/50 dark:divide-neutral-800/50">
                  {shares
                    .filter((s) => {
                      const q = shareQuery.trim().toLowerCase()
                      if (q && !s.original_name.toLowerCase().includes(q) && !s.code.toLowerCase().includes(q)) {
                        return false
                      }
                      if (shareTimeFilter !== 'all') {
                        const created = new Date(s.created_at).getTime()
                        const now = Date.now()
                        if (shareTimeFilter === 'today') {
                          const start = new Date()
                          start.setHours(0, 0, 0, 0)
                          if (created < start.getTime()) return false
                        } else if (shareTimeFilter === '7d' && now - created > 7 * 86400_000) {
                          return false
                        } else if (shareTimeFilter === '30d' && now - created > 30 * 86400_000) {
                          return false
                        } else if (shareTimeFilter === 'custom') {
                          if (shareStartDate) {
                            const startMs = new Date(`${shareStartDate}T00:00:00`).getTime()
                            if (created < startMs) return false
                          }
                          if (shareEndDate) {
                            const endMs = new Date(`${shareEndDate}T23:59:59.999`).getTime()
                            if (created > endMs) return false
                          }
                        }
                      }
                      return true
                    })
                    .map((s) => {
                    const status = (s as ShareItem & { status?: string }).status
                    const expired = status === 'expired' || (s.expires_at ? new Date(s.expires_at).getTime() < Date.now() : false)
                    const revoked = status === 'revoked'
                    const exhausted = s.max_downloads > 0 && s.download_count >= s.max_downloads
                    const statusLabel = revoked
                      ? t('已取消', 'Revoked', 'Widerrufen')
                      : expired
                      ? t('已过期', 'Expired', 'Abgelaufen')
                      : exhausted
                      ? t('已耗尽', 'Exhausted', 'Erschöpft')
                      : t('有效', 'Active', 'Aktiv')
                    const isValid = !revoked && !expired && !exhausted
                    const fullUrl = new URL(`d/${s.code}`, window.location.href).href
                    return (
                      <tr key={s.code} className="hover:bg-neutral-50/70 dark:hover:bg-neutral-800/40">
                        <td className="px-3 py-2 font-mono font-semibold">{s.code}</td>
                        <td className="px-3 py-2 max-w-[200px] truncate" title={s.original_name}>{s.original_name}</td>
                        <td className="px-3 py-2 font-mono">{formatSize(s.size)}</td>
                        <td className="px-3 py-2 font-mono">{s.download_count} / {s.max_downloads || '∞'}</td>
                        <td className="px-3 py-2 font-mono">{s.extract_code || t('无', 'None', 'Keine')}</td>
                        <td className="px-3 py-2">
                          <div className="flex flex-wrap items-center gap-1">
                            <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                              isValid
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                : 'bg-neutral-200 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400'
                            }`}>
                              {statusLabel}
                            </span>
                            {!s.expires_at && (
                              <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-medium text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                                {t('永久', 'Permanent', 'Dauerhaft')}
                              </span>
                            )}
                            {s.disk_status === 'archived' && (
                              <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                                {t('已归档', 'Archived', 'Archiviert')}
                              </span>
                            )}
                            {s.disk_status === 'missing' && (
                              <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-medium text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                                {t('磁盘已清理', 'Disk Cleaned', 'Gelöscht')}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-3 py-2">
                          <div className="flex items-center justify-end gap-1.5">
                            <CopyButton text={fullUrl} label={t('链接', 'Link', 'Link')} />
                            {s.disk_status !== 'missing' && (
                              <button
                                type="button"
                                onClick={() => editShare(s)}
                                className="rounded px-2 py-1 text-[11px] font-medium text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-950/40"
                              >
                                {t('编辑', 'Edit', 'Bearbeiten')}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setAuditCode(auditCode === s.code ? '' : s.code)}
                              className={`${btnSecondary} h-8 px-2 text-xs`}
                              title={t('查看该分享的访问审计', 'View access audit for this share', 'Zugriffsaudit für diese Freigabe anzeigen')}
                            >
                              <Eye className="h-3.5 w-3.5" />
                              {t('审计', 'Audit', 'Audit')}
                            </button>
                            <button
                              type="button"
                              onClick={() => cancelShare(s.code)}
                              className="inline-flex h-8 items-center gap-1 rounded-lg bg-rose-50 px-2 text-xs text-rose-600 hover:bg-rose-100 dark:bg-rose-950/40 dark:text-rose-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              {t('取消', 'Revoke', 'Widerrufen')}
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                  {shares.length === 0 && (
                    <tr><td colSpan={7} className="px-3 py-8 text-center text-neutral-400">{t('暂无直链分享记录', 'No direct link shares yet', 'Noch keine Direktlink-Freigaben')}</td></tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-neutral-600 dark:text-neutral-300">
                  {t('访问者审计日志', 'Visitor Audit Log', 'Besucher-Audit-Protokoll')} {auditCode ? t(`（筛选短码: ${auditCode}）`, `(Filter: ${auditCode})`, `(Filter: ${auditCode})`) : t('（全部最近 200 条）', '(Latest 200)', '(Letzte 200)')}
                </span>
                {auditCode && (
                  <button type="button" onClick={() => setAuditCode('')} className="text-indigo-500 hover:underline">
                    {t('查看全部', 'Show All', 'Alle anzeigen')}
                  </button>
                )}
              </div>
              <div className="max-h-64 overflow-auto rounded-xl border border-neutral-200/60 dark:border-neutral-800/50">
                <table className="w-full text-left text-xs">
                  <thead className="theme-surface sticky top-0 bg-neutral-50 text-neutral-500 dark:bg-neutral-900 dark:text-neutral-400">
                    <tr>
                      <th className="px-3 py-2">{t('时间', 'Time', 'Zeit')}</th>
                      <th className="px-3 py-2">{t('短码', 'Code', 'Code')}</th>
                      <th className="px-3 py-2">{t('访问 IP', 'Visitor IP', 'Besucher-IP')}</th>
                      <th className="px-3 py-2">{t('结果', 'Result', 'Ergebnis')}</th>
                      <th className="px-3 py-2">User-Agent</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200/50 dark:divide-neutral-800/50 font-mono">
                    {auditLogs.map((l) => (
                      <tr key={l.id}>
                        <td className="px-3 py-1.5 whitespace-nowrap">{new Date(l.created_at).toLocaleString('zh-CN', { hour12: false })}</td>
                        <td className="px-3 py-1.5 font-semibold">{l.code}</td>
                        <td className="px-3 py-1.5">{l.ip}</td>
                        <td className="px-3 py-1.5">{l.status}</td>
                        <td className="px-3 py-1.5 max-w-[260px] truncate" title={l.ua}>{l.ua}</td>
                      </tr>
                    ))}
                    {auditLogs.length === 0 && (
                      <tr><td colSpan={5} className="px-3 py-6 text-center text-neutral-400">{t('暂无访问审计记录', 'No audit logs yet', 'Noch keine Audit-Einträge')}</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {tab === 'announcement' && (
          <div className="space-y-6">
            <div className="space-y-3 rounded-xl border border-neutral-200/70 p-4 dark:border-neutral-800/60">
              <h3 className="text-sm font-semibold">
                {editingAnnId ? t('编辑历史公告', 'Edit Announcement', 'Ankündigung bearbeiten') : t('发布新公告', 'Publish Announcement', 'Ankündigung veröffentlichen')}
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-neutral-500">{t('公告标题（可选）', 'Title (optional)', 'Titel (optional)')}</label>
                  <input
                    value={annTitle}
                    onChange={(e) => setAnnTitle(e.target.value)}
                    placeholder={t('例如：系统维护通知', 'e.g. Maintenance Notice', 'z. B. Wartungshinweis')}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-neutral-500">{t('有效期至（留空表示永久）', 'Expires At (empty = permanent)', 'Gültig bis (leer = dauerhaft)')}</label>
                  <input
                    type="datetime-local"
                    value={annExpiresAt}
                    onChange={(e) => setAnnExpiresAt(e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>
              <div>
                <div className="mb-1 flex items-center justify-between text-xs text-neutral-500">
                  <span>{t('公告内容', 'Content', 'Inhalt')}</span>
                  <span className="font-mono">{annContent.length} / {sysSettings.announcement_max_length}</span>
                </div>
                <textarea
                  rows={4}
                  maxLength={sysSettings.announcement_max_length}
                  value={annContent}
                  onChange={(e) => setAnnContent(e.target.value)}
                  placeholder={t('输入公告内容...', 'Enter announcement content...', 'Inhalt eingeben...')}
                  className={textareaCls}
                />
              </div>
              <div className="flex justify-end gap-2">
                {editingAnnId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingAnnId(null)
                      setAnnTitle('')
                      setAnnContent('')
                      setAnnExpiresAt('')
                    }}
                    className={btnSecondary}
                  >
                    {t('取消编辑', 'Cancel', 'Abbrechen')}
                  </button>
                )}
                <button type="button" onClick={publishAnnouncement} className={btnPrimary}>
                  {editingAnnId ? t('保存修改', 'Save Changes', 'Änderungen speichern') : t('发布公告', 'Publish', 'Veröffentlichen')}
                </button>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold">{t('历史公告记录', 'Announcement History', 'Verlauf')}</h3>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    value={annQuery}
                    onChange={(e) => setAnnQuery(e.target.value)}
                    placeholder={t('搜索标题或内容...', 'Search title or content...', 'Titel oder Inhalt suchen...')}
                    className={`${inputCls} w-full sm:w-52`}
                  />
                  <select
                    value={annTimeFilter}
                    onChange={(e) => setAnnTimeFilter(e.target.value as 'all' | 'today' | '7d' | '30d' | 'custom')}
                    className={`${selectCls} w-auto`}
                  >
                    <option value="all">{t('全部时间', 'All Time', 'Alle Zeiten')}</option>
                    <option value="today">{t('今天', 'Today', 'Heute')}</option>
                    <option value="7d">{t('最近 7 天', 'Last 7 Days', 'Letzte 7 Tage')}</option>
                    <option value="30d">{t('最近 30 天', 'Last 30 Days', 'Letzte 30 Tage')}</option>
                    <option value="custom">{t('自定义时间', 'Custom Range', 'Benutzerdefiniert')}</option>
                  </select>
                  {annTimeFilter === 'custom' && (
                    <div className="flex items-center gap-1.5">
                      <input type="date" value={annStartDate} onChange={(e) => setAnnStartDate(e.target.value)} className={`${inputCls} w-auto`} />
                      <span className="text-xs text-neutral-400">~</span>
                      <input type="date" value={annEndDate} onChange={(e) => setAnnEndDate(e.target.value)} className={`${inputCls} w-auto`} />
                    </div>
                  )}
                </div>
              </div>
              {announcements.length === 0 ? (
                <div className="rounded-xl border border-dashed border-neutral-200 p-6 text-center text-xs text-neutral-400 dark:border-neutral-800">
                  {t('暂无历史公告', 'No announcements yet', 'Noch keine Ankündigungen')}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                  {announcements
                    .filter((a) => {
                      const q = annQuery.trim().toLowerCase()
                      if (q && !a.title.toLowerCase().includes(q) && !a.content.toLowerCase().includes(q)) return false
                      if (annTimeFilter !== 'all') {
                        const created = new Date(a.created_at).getTime()
                        const now = Date.now()
                        if (annTimeFilter === 'today') {
                          const start = new Date()
                          start.setHours(0, 0, 0, 0)
                          if (created < start.getTime()) return false
                        } else if (annTimeFilter === '7d' && now - created > 7 * 86400_000) {
                          return false
                        } else if (annTimeFilter === '30d' && now - created > 30 * 86400_000) {
                          return false
                        } else if (annTimeFilter === 'custom') {
                          if (annStartDate && created < new Date(`${annStartDate}T00:00:00`).getTime()) return false
                          if (annEndDate && created > new Date(`${annEndDate}T23:59:59.999`).getTime()) return false
                        }
                      }
                      return true
                    })
                    .map((a) => {
                    const isExpired = a.expires_at ? new Date(a.expires_at).getTime() < Date.now() : false
                    return (
                      <div key={a.id} className="flex flex-col justify-between gap-2 rounded-xl border border-neutral-200/70 bg-neutral-50/40 p-3.5 text-xs dark:border-neutral-800/60 dark:bg-neutral-900/40">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-semibold text-neutral-900 dark:text-neutral-100">{a.title || t('系统公告', 'Announcement', 'Ankündigung')}</span>
                            <span className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium ${
                              isExpired ? 'bg-neutral-200 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                            }`}>
                              {isExpired ? t('已过期', 'Expired', 'Abgelaufen') : a.expires_at ? `${t('至', 'Until', 'Bis')} ${new Date(a.expires_at).toLocaleString()}` : t('永久', 'Permanent', 'Dauerhaft')}
                            </span>
                          </div>
                          <p className="mt-1.5 line-clamp-3 whitespace-pre-wrap text-neutral-600 dark:text-neutral-300">{a.content}</p>
                        </div>
                        <div className="flex items-center justify-between border-t border-neutral-200/60 pt-2 text-[11px] text-neutral-400 dark:border-neutral-800/60">
                          <span>{new Date(a.created_at).toLocaleString()}</span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => startEditAnnouncement(a)}
                              className="rounded px-1.5 py-0.5 font-medium text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-950/40"
                            >
                              {t('编辑', 'Edit', 'Bearbeiten')}
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteAnnouncement(a.id)}
                              className="rounded px-1.5 py-0.5 font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                            >
                              {t('删除', 'Delete', 'Löschen')}
                            </button>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'watermark' && (
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
            <div className="space-y-6">
              <div className="space-y-4 rounded-xl border border-neutral-200/70 bg-neutral-50/50 p-5 dark:border-neutral-800 dark:bg-neutral-900/40">
                <div>
                  <h3 className="text-sm font-semibold">{t('全站防泄漏水印配置', 'Site-wide Anti-leak Watermark', 'Websiteweites Anti-Leak-Wasserzeichen')}</h3>
              <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                {t('开启后，所有访问网站的页面将自动叠加包含当前访问者 IP 的斜向透明水印。', 'When enabled, all pages automatically overlay a diagonal transparent watermark containing the visitor IP.', 'Wenn aktiviert, zeigen alle Seiten ein diagonales transparentes Wasserzeichen mit der Besucher-IP.')}
              </p>
            </div>

            <label className="flex items-center justify-between rounded-lg border border-neutral-200 bg-white p-3 dark:border-neutral-800 dark:bg-neutral-900">
              <span className="text-sm font-medium">{t('启用全站防泄漏水印', 'Enable Anti-leak Watermark', 'Anti-Leak-Wasserzeichen aktivieren')}</span>
              <input
                type="checkbox"
                checked={wmConfig.enabled}
                onChange={(e) => setWmConfig({ ...wmConfig, enabled: e.target.checked })}
                className="h-4 w-4 accent-indigo-600"
              />
            </label>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-300">
                {t('水印前缀文本（留空则仅显示访问者 IP）', 'Watermark prefix text (leave empty to show visitor IP only)', 'Wasserzeichen-Präfixtext (leer lassen für nur Besucher-IP)')}
              </label>
              <input
                type="text"
                value={wmConfig.text_prefix}
                onChange={(e) => setWmConfig({ ...wmConfig, text_prefix: e.target.value })}
                placeholder={t('例如：TooLocal 或 内部保密', 'e.g. TooLocal or Confidential', 'z.B. TooLocal oder Vertraulich')}
                className={inputCls}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-300">
                  {t('透明度', 'Opacity', 'Deckkraft')} ({wmConfig.opacity.toFixed(2)})
                </label>
                <input
                  type="range"
                  min="0.02"
                  max="0.30"
                  step="0.01"
                  value={wmConfig.opacity}
                  onChange={(e) => setWmConfig({ ...wmConfig, opacity: parseFloat(e.target.value) })}
                  className="w-full accent-indigo-600"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-300">
                  {t('字体大小', 'Font Size', 'Schriftgröße')} ({wmConfig.font_size} px)
                </label>
                <input
                  type="range"
                  min="10"
                  max="28"
                  step="1"
                  value={wmConfig.font_size}
                  onChange={(e) => setWmConfig({ ...wmConfig, font_size: parseInt(e.target.value, 10) })}
                  className="w-full accent-indigo-600"
                />
              </div>
            </div>

            <label className="flex items-center justify-between rounded-lg border border-neutral-200 bg-white p-3 dark:border-neutral-800 dark:bg-neutral-900">
              <span className="text-sm font-medium">{t('水印中附带当前时间', 'Include current time in watermark', 'Aktuelle Uhrzeit im Wasserzeichen anzeigen')}</span>
              <input
                type="checkbox"
                checked={wmConfig.show_time}
                onChange={(e) => setWmConfig({ ...wmConfig, show_time: e.target.checked })}
                className="h-4 w-4 accent-indigo-600"
              />
            </label>

              </div>

              <div className="space-y-4 rounded-xl border border-neutral-200/70 bg-neutral-50/50 p-5 dark:border-neutral-800 dark:bg-neutral-900/40">
                <h3 className="text-sm font-semibold">{t('列表展示模式（对全部用户生效）', 'List Display Mode (Global)', 'Listenanzeigemodus (Global)')}</h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
                <label className="flex flex-col gap-1">
                  <span className="text-neutral-500">{t('展示模式', 'Mode', 'Modus')}</span>
                  <select
                    value={listMode}
                    onChange={(e) => setListMode(e.target.value as 'pagination' | 'lazy')}
                    className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs dark:border-neutral-700 dark:bg-neutral-900"
                  >
                    <option value="pagination">{t('分页（上一页 / 下一页）', 'Pagination', 'Seitennummerierung')}</option>
                    <option value="lazy">{t('懒加载（滚动自动加载）', 'Lazy Load (Auto-scroll)', 'Lazy Load (Auto)')}</option>
                  </select>
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-neutral-500">{t('每页 / 每次加载条数', 'Page Size', 'Seitengröße')}</span>
                  <input
                    type="number"
                    min={5}
                    max={200}
                    value={pageSize}
                    onChange={(e) => setPageSize(Math.max(5, Math.min(200, Number(e.target.value) || 20)))}
                    className={inputCls}
                  />
                </label>
              </div>
              </div>
            </div>

            <div className="space-y-4 rounded-xl border border-neutral-200/70 bg-neutral-50/50 p-5 dark:border-neutral-800 dark:bg-neutral-900/40">
              <div>
                <h3 className="text-sm font-semibold">{t('安全与访问控制', 'Security & Access Control', 'Sicherheit & Zugriffskontrolle')}</h3>
                <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                  {t('原 config.yaml 中的安全、白名单与分享参数已迁移至此统一管理。', 'Security, allowlist and share settings from config.yaml are managed here.', 'Sicherheits-, Allowlist- und Freigabeeinstellungen aus config.yaml werden hier verwaltet.')}
                </p>
              </div>

              <label className="flex items-center justify-between rounded-lg border border-neutral-200 bg-white p-3 dark:border-neutral-800 dark:bg-neutral-900">
                <span className="text-sm font-medium">{t('启用全局登入口令验证', 'Enable Global Access Password', 'Globales Zugangspasswort aktivieren')}</span>
                <input
                  type="checkbox"
                  checked={sysSettings.auth_enabled}
                  onChange={(e) => setSysSettings({ ...sysSettings, auth_enabled: e.target.checked })}
                  className="h-4 w-4 accent-indigo-600"
                />
              </label>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-300">
                  {t('修改全局访问口令（留空则保持不变）', 'Update Access Password (leave blank to keep unchanged)', 'Zugangspasswort ändern (leer lassen für unverändert)')}
                </label>
                <input
                  type="password"
                  value={sysSettings.access_password}
                  onChange={(e) => setSysSettings({ ...sysSettings, access_password: e.target.value })}
                  placeholder={t('输入新口令...', 'Enter new password...', 'Neues Passwort eingeben...')}
                  className={inputCls}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-300">
                  {t('公告最大长度 (字符)', 'Announcement Max Length', 'Max. Ankündigungslänge')}
                </label>
                <input
                  type="number"
                  min={50}
                  max={5000}
                  value={sysSettings.announcement_max_length}
                  onChange={(e) => setSysSettings({ ...sysSettings, announcement_max_length: Number(e.target.value) || 500 })}
                  className={inputCls}
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-300">
                  {t('系统时区', 'System Timezone', 'Systemzeitzone')}
                </label>
                <select
                  value={sysSettings.timezone}
                  onChange={(e) => setSysSettings({ ...sysSettings, timezone: e.target.value })}
                  className={inputCls}
                >
                  <option value="Asia/Shanghai">Asia/Shanghai (UTC+8)</option>
                  <option value="UTC">UTC (UTC+0)</option>
                  <option value="Asia/Tokyo">Asia/Tokyo (UTC+9)</option>
                  <option value="Europe/London">Europe/London</option>
                  <option value="Europe/Berlin">Europe/Berlin</option>
                  <option value="America/New_York">America/New_York</option>
                </select>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-300">
                    {t('直链短链位数 (3 ~ 12)', 'Share Code Length (3 ~ 12)', 'Share-Code-Länge (3 ~ 12)')}
                  </label>
                  <input
                    type="number"
                    min={3}
                    max={12}
                    value={sysSettings.share_code_length}
                    onChange={(e) => setSysSettings({ ...sysSettings, share_code_length: Number(e.target.value) || 4 })}
                    className={inputCls}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-300">
                    {t('PBKDF2 加密迭代次数', 'PBKDF2 Iterations', 'PBKDF2-Iterationen')}
                  </label>
                  <input
                    type="number"
                    min={1000}
                    max={100000}
                    step={1000}
                    value={sysSettings.share_kdf_iterations}
                    onChange={(e) => setSysSettings({ ...sysSettings, share_kdf_iterations: Number(e.target.value) || 10000 })}
                    className={inputCls}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-300">
                    {t('全局可访问 IP 白名单（每行一个 IP/CIDR）', 'Global Allow IPs (one per line)', 'Globale Allow-IPs (eine pro Zeile)')}
                  </label>
                  <textarea
                    rows={3}
                    value={sysSettings.allow_ips_text}
                    onChange={(e) => setSysSettings({ ...sysSettings, allow_ips_text: e.target.value })}
                    placeholder="192.168.1.0/24"
                    className={inputCls}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-300">
                    {t('直链上传 IP 白名单（每行一个 IP/CIDR）', 'Upload Allow IPs (one per line)', 'Upload-Allow-IPs (eine pro Zeile)')}
                  </label>
                  <textarea
                    rows={3}
                    value={sysSettings.upload_allow_ips_text}
                    onChange={(e) => setSysSettings({ ...sysSettings, upload_allow_ips_text: e.target.value })}
                    placeholder="127.0.0.1"
                    className={inputCls}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-300">
                    {t('管理页 IP 白名单（每行一个 IP/CIDR）', 'Admin Allow IPs (one per line)', 'Admin-Allow-IPs (eine pro Zeile)')}
                  </label>
                  <textarea
                    rows={3}
                    value={sysSettings.admin_allow_ips_text}
                    onChange={(e) => setSysSettings({ ...sysSettings, admin_allow_ips_text: e.target.value })}
                    placeholder="127.0.0.1"
                    className={inputCls}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-300">
                    {t('受信任反向代理 IP（每行一个 IP/CIDR）', 'Trusted Proxies (one per line)', 'Vertrauenswürdige Proxies (eine pro Zeile)')}
                  </label>
                  <textarea
                    rows={3}
                    value={sysSettings.trusted_proxies_text}
                    onChange={(e) => setSysSettings({ ...sysSettings, trusted_proxies_text: e.target.value })}
                    placeholder="127.0.0.1&#10;::1"
                    className={inputCls}
                  />
                </div>
              </div>

              <div className="rounded-lg border border-neutral-200/70 bg-white/70 p-3 text-xs text-neutral-500 dark:border-neutral-800 dark:bg-neutral-900/60 dark:text-neutral-400">
                <div className="font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                  {t('运行环境信息（只读）', 'Runtime Info (Read-only)', 'Laufzeitinformationen (Schreibgeschützt)')}
                </div>
                <div>Port: {runtimeInfo.port} | Base Path: {runtimeInfo.base_path || '/'} | Downloads: {runtimeInfo.downloads_dir}</div>
              </div>
            </div>

            <div className="lg:col-span-2 flex items-center justify-end gap-2 pt-2">
              <button type="button" onClick={loadWatermark} className={btnSecondary}>
                {t('重置', 'Reset', 'Zurücksetzen')}
              </button>
              <button type="button" onClick={saveAllSettings} disabled={sysSaving} className={btnPrimary}>
                {sysSaving ? t('保存中...', 'Saving...', 'Speichert...') : t('保存所有设置', 'Save All Settings', 'Alle Einstellungen speichern')}
              </button>
            </div>
          </div>
        )}
      </div>

      {editingShare && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-700 dark:bg-slate-900">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {t(`编辑分享 ${editingShare.code}`, `Edit Share ${editingShare.code}`, `Freigabe ${editingShare.code} bearbeiten`)}
            </h3>
            <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
              {editingShare.original_name}
            </p>

            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  {t('提取码（留空表示无提取码）', 'Extract code (empty for none)', 'Abrufcode (leer = keiner)')}
                </label>
                <input
                  type="text"
                  value={editExtractCode}
                  onChange={(e) => setEditExtractCode(e.target.value)}
                  placeholder={t('留空表示无提取码', 'Empty for none', 'Leer für keinen')}
                  className={inputCls}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  {t('最大下载次数（0 表示不限）', 'Max downloads (0 for unlimited)', 'Max. Downloads (0 = unbegrenzt)')}
                </label>
                <input
                  type="number"
                  min={0}
                  value={editMaxDownloads}
                  onChange={(e) => setEditMaxDownloads(e.target.value)}
                  className={inputCls}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  {t('有效期类型', 'Expiration Type', 'Ablauftyp')}
                </label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setEditIsPermanent(true)}
                    className={`flex-1 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                      editIsPermanent
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {t('永久有效', 'Permanent', 'Dauerhaft')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditIsPermanent(false)
                      if (!editExpiresAt) setEditExpiresAt(toLocalDatetimeInput(null))
                    }}
                    className={`flex-1 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                      !editIsPermanent
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {t('临时有效', 'Temporary', 'Temporär')}
                  </button>
                </div>
              </div>

              {!editIsPermanent && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    {t('到期时间', 'Expires At', 'Ablaufzeit')}
                  </label>
                  <input
                    type="datetime-local"
                    value={editExpiresAt}
                    onChange={(e) => setEditExpiresAt(e.target.value)}
                    className={inputCls}
                  />
                </div>
              )}
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingShare(null)}
                className={btnSecondary}
              >
                {t('取消', 'Cancel', 'Abbrechen')}
              </button>
              <button
                type="button"
                onClick={saveShareEdit}
                className={btnPrimary}
              >
                {t('保存', 'Save', 'Speichern')}
              </button>
            </div>
          </div>
        </div>
      )}
    </ToolCard>
  )
}
