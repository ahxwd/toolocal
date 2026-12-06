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
  const [tab, setTab] = useState<'shares' | 'commands' | 'downloads' | 'watermark'>('shares')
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
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  // Shares & Audit
  const [shares, setShares] = useState<ShareItem[]>([])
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
      const res = await fetch('api/admin/ping')
      if (res.status === 403) {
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
  }

  const saveListConfig = async () => {
    setListSaving(true); setErr(''); setMsg('')
    const res = await fetch('api/admin/ui/list-config', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ list_mode: listMode, page_size: pageSize }),
    })
    setListSaving(false)
    if (res.ok) {
      setMsg(t('列表展示设置已保存，对全部用户生效', 'List display settings saved for all users', 'Listeneinstellungen gespeichert'))
    } else {
      setErr(t('保存列表设置失败', 'Failed to save list settings', 'Speichern fehlgeschlagen'))
    }
  }

  const saveWatermark = async () => {
    setWmSaving(true)
    setErr('')
    setMsg('')
    try {
      const res = await fetch('api/admin/watermark', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(wmConfig),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || t('保存水印配置失败', 'Failed to save watermark config', 'Wasserzeichen-Konfiguration konnte nicht gespeichert werden'))
      if (data?.config) setWmConfig(data.config)
      window.dispatchEvent(new Event('watermark-updated'))
      setMsg(t('防泄漏水印配置已保存并实时生效', 'Anti-leak watermark config saved and applied', 'Anti-Leak-Wasserzeichen-Konfiguration gespeichert und aktiv'))
    } catch (e: any) {
      setErr(e.message || t('保存水印配置失败', 'Failed to save watermark config', 'Wasserzeichen-Konfiguration konnte nicht gespeichert werden'))
    } finally {
      setWmSaving(false)
    }
  }

  useEffect(() => {
    if (!allowed) return
    if (tab === 'shares') loadShares()
    else if (tab === 'commands') loadCommands()
    else if (tab === 'downloads') loadDownloads()
    else if (tab === 'watermark') loadWatermark()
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

  const editShare = async (s: ShareItem) => {
    const nextCode = window.prompt(t('修改提取码（留空表示无提取码）：', 'Extract code (empty for none):', 'Abrufcode:'), s.extract_code || '')
    if (nextCode === null) return
    const nextMaxStr = window.prompt(t('修改最大下载次数（0 表示不限）：', 'Max downloads (0 for unlimited):', 'Max. Downloads:'), String(s.max_downloads || 0))
    if (nextMaxStr === null) return
    const nextExp = window.prompt(t('修改到期时间（如 2026-12-31 23:59:59，留空表示永久）：', 'Expires at (empty for never):', 'Ablaufzeit:'), s.expires_at || '')
    if (nextExp === null) return

    setErr(''); setMsg('')
    const res = await fetch(`api/admin/shares/${encodeURIComponent(s.code)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        extract_code: nextCode.trim(),
        max_downloads: Math.max(0, parseInt(nextMaxStr, 10) || 0),
        expires_at: nextExp.trim(),
      }),
    })
    if (res.ok) {
      setMsg(t(`已更新分享 ${s.code}`, `Updated share ${s.code}`, `Freigabe ${s.code} aktualisiert`))
      loadShares()
    } else {
      setErr(t('更新分享失败', 'Failed to update share', 'Aktualisierung fehlgeschlagen'))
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
              { id: 'commands' as const, label: t('文档命令管理', 'Commands', 'Befehle') },
              { id: 'downloads' as const, label: t('软件目录管理', 'Software', 'Software') },
              { id: 'watermark' as const, label: t('防泄漏水印', 'Watermark', 'Wasserzeichen') },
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
              else if (tab === 'commands') loadCommands()
              else if (tab === 'downloads') loadDownloads()
              else if (tab === 'watermark') loadWatermark()
              else loadDownloads()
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
                  {shares.map((s) => {
                    const expired = s.expires_at ? new Date(s.expires_at).getTime() < Date.now() : false
                    const revoked = (s as ShareItem & { status?: string }).status === 'revoked'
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
                          <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                            isValid
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : 'bg-neutral-200 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400'
                          }`}>
                            {statusLabel}
                          </span>
                        </td>
                        <td className="px-3 py-2">
                          <div className="flex items-center justify-end gap-1.5">
                            <CopyButton text={fullUrl} label={t('链接', 'Link', 'Link')} />
                            {!revoked && (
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

        {tab === 'commands' && (
          <div className="space-y-4">
            <div className="theme-surface rounded-xl border border-neutral-200/60 bg-neutral-50/50 p-4 space-y-3 dark:border-neutral-800/50 dark:bg-neutral-900/40">
              <div className="text-xs font-semibold text-neutral-600 dark:text-neutral-300">{t('新增自定义命令（将合并显示在「文档 · 常用命令」中）', 'Add Custom Command (merged into Docs · Common Commands)', 'Benutzerdefinierten Befehl hinzufügen (wird in Häufige Befehle angezeigt)')}</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <select value={newCmd.cat} onChange={(e) => setNewCmd({ ...newCmd, cat: e.target.value })} className={selectCls}>
                  <option value="linux">Linux</option>
                  <option value="sql">{t('关系型数据库 SQL', 'Relational DB SQL', 'Relationale DB SQL')}</option>
                  <option value="kafka">Kafka</option>
                  <option value="es">Elasticsearch</option>
                  <option value="k8s">Kubernetes</option>
                </select>
                <input value={newCmd.title} onChange={(e) => setNewCmd({ ...newCmd, title: e.target.value })} placeholder={t('命令标题...', 'Command title...', 'Befehlstitel...')} className={inputCls} />
                <input value={newCmd.desc} onChange={(e) => setNewCmd({ ...newCmd, desc: e.target.value })} placeholder={t('简短说明...', 'Short description...', 'Kurzbeschreibung...')} className={inputCls} />
              </div>
              <textarea rows={2} value={newCmd.cmd} onChange={(e) => setNewCmd({ ...newCmd, cmd: e.target.value })} placeholder={t('命令内容...', 'Command content...', 'Befehlsinhalt...')} className={textareaCls} />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input value={newCmd.params} onChange={(e) => setNewCmd({ ...newCmd, params: e.target.value })} placeholder={t('参数说明（可选）', 'Parameter notes (optional)', 'Parameterhinweise (optional)')} className={inputCls} />
                <input value={newCmd.metrics} onChange={(e) => setNewCmd({ ...newCmd, metrics: e.target.value })} placeholder={t('输出指标解读（可选）', 'Output metrics notes (optional)', 'Ausgabemetriken (optional)')} className={inputCls} />
              </div>
              <button type="button" onClick={addCommand} className={btnPrimary}>
                <Plus className="h-3.5 w-3.5" />
                {t('添加命令', 'Add Command', 'Befehl hinzufügen')}
              </button>
            </div>

            <div className="space-y-2">
              {cmds.map((c) => (
                <div key={c.id} className="theme-surface flex items-center justify-between gap-3 rounded-xl border border-neutral-200/60 p-3 dark:border-neutral-800/50">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="rounded bg-neutral-200/70 px-1.5 py-0.5 font-mono uppercase dark:bg-neutral-800">{c.cat}</span>
                      <span className="font-semibold text-sm">{c.title}</span>
                      <span className="text-neutral-400 truncate">{c.desc}</span>
                    </div>
                    <pre className="mt-1 font-mono text-xs text-neutral-600 dark:text-neutral-300 truncate">{c.cmd}</pre>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteCommand(c.id)}
                    className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-rose-50 px-2.5 text-xs text-rose-600 hover:bg-rose-100 dark:bg-rose-950/40 dark:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {t('删除', 'Delete', 'Löschen')}
                  </button>
                </div>
              ))}
              {cmds.length === 0 && <div className="py-6 text-center text-xs text-neutral-400">{t('暂无自定义命令（内置 39 条命令始终保留）', 'No custom commands yet (built-in commands are always kept)', 'Noch keine benutzerdefinierten Befehle')}</div>}
            </div>
          </div>
        )}

        {tab === 'downloads' && (
          <div className="space-y-4">
            <div className="theme-surface flex flex-wrap items-center gap-2.5 rounded-xl border border-neutral-200/60 bg-neutral-50/50 p-4 dark:border-neutral-800/50 dark:bg-neutral-900/40">
              <input value={dlCat} onChange={(e) => setDlCat(e.target.value)} placeholder={t('分类目录名（如 运维工具）', 'Category folder (e.g. Ops Tools)', 'Kategorieordner (z.B. Ops-Tools)')} className={`${inputCls} w-44`} />
              <input value={dlDesc} onChange={(e) => setDlDesc(e.target.value)} placeholder={t('文件说明（可选，如版本/用途）', 'File description (optional, version/usage)', 'Dateibeschreibung (optional, Version/Zweck)')} className={`${inputCls} min-w-[220px] flex-1`} />
              <input type="file" onChange={(e) => setDlFile(e.target.files?.[0] || null)} className="text-xs text-neutral-600 dark:text-neutral-300" />
              <button type="button" onClick={uploadSoftware} className={btnPrimary}>
                <Upload className="h-3.5 w-3.5" />
                {t('上传到软件目录', 'Upload to Software Dir', 'In Softwareverzeichnis hochladen')}
              </button>
            </div>

            <div className="divide-y divide-neutral-200/50 rounded-xl border border-neutral-200/60 dark:divide-neutral-800/50 dark:border-neutral-800/50">
              {dlFiles.map((f) => {
                const isExpanded = !!expandedDl[f.relPath]
                const isEditing = editingDl?.relPath === f.relPath
                return (
                  <div key={f.relPath} className="p-3 text-xs space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="font-mono font-semibold text-sm truncate">{f.relPath}</div>
                        <div className="text-neutral-400">
                          {f.category} · {formatSize(f.size)} · {f.modTime}
                          {f.description ? t(' · 含说明', ' · Has notes', ' · Mit Notiz') : ''}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {f.description && (
                          <button
                            type="button"
                            onClick={() => setExpandedDl((prev) => ({ ...prev, [f.relPath]: !prev[f.relPath] }))}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-neutral-200/60 bg-white px-2.5 text-xs text-neutral-600 hover:bg-neutral-50 dark:border-neutral-700/50 dark:bg-neutral-800 dark:text-neutral-300"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            {isExpanded ? t('收起说明', 'Hide Notes', 'Notiz ausblenden') : t('展开说明', 'Show Notes', 'Notiz anzeigen')}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setEditingDl(isEditing ? null : { relPath: f.relPath, desc: f.description || '' })}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-neutral-200/60 bg-white px-2.5 text-xs text-neutral-700 hover:bg-neutral-50 dark:border-neutral-700/50 dark:bg-neutral-800 dark:text-neutral-200"
                        >
                          {isEditing ? t('取消编辑', 'Cancel', 'Abbrechen') : f.description ? t('编辑说明', 'Edit Notes', 'Notiz bearbeiten') : t('添加说明', 'Add Notes', 'Notiz hinzufügen')}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteSoftware(f.relPath)}
                          className="inline-flex h-8 items-center gap-1 rounded-lg bg-rose-50 px-2.5 text-xs text-rose-600 hover:bg-rose-100 dark:bg-rose-950/40 dark:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          {t('删除', 'Delete', 'Löschen')}
                        </button>
                      </div>
                    </div>

                    {isExpanded && f.description && !isEditing && (
                      <div className="rounded-lg bg-neutral-100/70 px-3 py-2 text-xs text-neutral-700 whitespace-pre-wrap dark:bg-neutral-800/60 dark:text-neutral-300">
                        {f.description}
                      </div>
                    )}

                    {isEditing && (
                      <div className="flex flex-col sm:flex-row gap-2 pt-1">
                        <input
                          value={editingDl.desc}
                          onChange={(e) => setEditingDl({ relPath: f.relPath, desc: e.target.value })}
                          placeholder={t('输入文件说明（留空保存即清除说明）', 'Enter file description (leave empty to clear)', 'Dateibeschreibung eingeben (leer lassen zum Löschen)')}
                          className={`${inputCls} flex-1`}
                        />
                        <button
                          type="button"
                          onClick={() => saveSoftwareDesc(f.relPath, editingDl.desc)}
                          className={btnPrimary}
                        >
                          {t('保存说明', 'Save Notes', 'Notiz speichern')}
                        </button>
                      </div>
                    )}
                  </div>
                )
              })}
              {dlFiles.length === 0 && <div className="py-8 text-center text-xs text-neutral-400">{t('软件目录下暂无文件', 'No files in software directory', 'Keine Dateien im Softwareverzeichnis')}</div>}
            </div>
          </div>
        )}

        {tab === 'watermark' && (
          <div className="max-w-xl space-y-4 rounded-xl border border-neutral-200/70 bg-neutral-50/50 p-5 dark:border-neutral-800 dark:bg-neutral-900/40">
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

            <div className="flex items-center justify-end gap-2 pt-2">
              <button type="button" onClick={loadWatermark} className={btnSecondary}>
                {t('重置', 'Reset', 'Zurücksetzen')}
              </button>
              <button type="button" onClick={saveWatermark} disabled={wmSaving} className={btnPrimary}>
                {wmSaving ? t('保存中...', 'Saving...', 'Speichern...') : t('保存并应用', 'Save & Apply', 'Speichern & Anwenden')}
              </button>
            </div>

            <div className="mt-6 space-y-3 rounded-xl border border-neutral-200/70 p-4 dark:border-neutral-800/60">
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
              <button type="button" onClick={saveListConfig} disabled={listSaving} className={btnPrimary}>
                {listSaving ? t('保存中...', 'Saving...', 'Speichert...') : t('保存列表设置', 'Save List Settings', 'Einstellungen speichern')}
              </button>
            </div>
          </div>
        )}
      </div>
    </ToolCard>
  )
}
