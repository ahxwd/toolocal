import { useMemo, useRef, useState } from 'react'
import { BlobReader, BlobWriter, ZipWriter } from '@zip.js/zip.js'
import { Archive, Eye, EyeOff, FilePlus2, FolderInput, Lock, Trash2, X } from 'lucide-react'
import { useI18n } from '../i18n'

interface ZipEntry {
  id: string
  file: File
  archivePath: string
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

const MAX_FILES = 20000
const MAX_TOTAL_BYTES = 1024 * 1024 * 1024 // 1 GB
const PAGE_SIZE = 50

export function ZipCreatorTool() {
  const { t } = useI18n()
  const [entries, setEntries] = useState<ZipEntry[]>([])
  const [zipName, setZipName] = useState('archive.zip')
  const [compressionLevel, setCompressionLevel] = useState<number>(6)
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [useZipCrypto, setUseZipCrypto] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [packing, setPacking] = useState(false)
  const [progress, setProgress] = useState(0)
  const [lastResult, setLastResult] = useState<{ size: number; name: string; encrypted: boolean } | null>(null)
  const [page, setPage] = useState(1)
  const [limitError, setLimitError] = useState('')

  const fileInputRef = useRef<HTMLInputElement>(null)
  const folderInputRef = useRef<HTMLInputElement>(null)

  const totalSize = useMemo(
    () => entries.reduce((sum, item) => sum + item.file.size, 0),
    [entries]
  )

  const addFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return
    setLimitError('')
    const incoming = Array.from(fileList)
    const accepted: ZipEntry[] = []
    let currentCount = entries.length
    let currentBytes = totalSize
    let skipped = 0

    for (let i = 0; i < incoming.length; i++) {
      const file = incoming[i]
      if (currentCount + 1 > MAX_FILES || currentBytes + file.size > MAX_TOTAL_BYTES) {
        skipped++
        continue
      }
      currentCount++
      currentBytes += file.size
      const rel = (file as File & { webkitRelativePath?: string }).webkitRelativePath
      accepted.push({
        id: `${Date.now()}-${i}-${file.name}`,
        file,
        archivePath: rel && rel.length > 0 ? rel : file.name,
      })
    }

    if (accepted.length > 0) {
      setEntries((prev) => [...prev, ...accepted])
      setLastResult(null)
    }
    if (skipped > 0) {
      setLimitError(
        t(
          `已超出上限（最多 ${MAX_FILES} 个文件且总大小不超过 1 GB），已跳过 ${skipped} 个文件。`,
          `Limit exceeded (max ${MAX_FILES} files and 1 GB total). Skipped ${skipped} file(s).`,
          `Limit überschritten (max. ${MAX_FILES} Dateien und 1 GB gesamt). ${skipped} Datei(en) übersprungen.`
        )
      )
    }
  }

  const totalPages = Math.max(1, Math.ceil(entries.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const pagedEntries = useMemo(
    () => entries.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE),
    [entries, currentPage]
  )

  const updateArchivePath = (id: string, path: string) => {
    setEntries((prev) => prev.map((e) => (e.id === id ? { ...e, archivePath: path } : e)))
  }

  const removeEntry = (id: string) => {
    setEntries((prev) => prev.filter((e) => e.id !== id))
  }

  const handleCreateZip = async () => {
    if (entries.length === 0) return
    setPacking(true)
    setProgress(0)
    try {
      const hasPassword = password.length > 0
      const blobWriter = new BlobWriter('application/zip')
      const zipWriter = new ZipWriter(blobWriter, {
        level: compressionLevel,
        ...(hasPassword
          ? {
              password,
              zipCrypto: useZipCrypto,
            }
          : {}),
      })

      const totalBytes = Math.max(1, totalSize)
      let processedBytes = 0

      for (const item of entries) {
        const cleanPath = item.archivePath.replace(/^\/+/, '') || item.file.name
        const fileSize = item.file.size
        await zipWriter.add(cleanPath, new BlobReader(item.file), {
          onprogress: async (current) => {
            const pct = Math.min(99, Math.round(((processedBytes + current) / totalBytes) * 100))
            setProgress(pct)
          },
        })
        processedBytes += fileSize
        setProgress(Math.min(99, Math.round((processedBytes / totalBytes) * 100)))
      }

      const blob = await zipWriter.close()
      setProgress(100)

      const finalName = zipName.trim().endsWith('.zip') ? zipName.trim() : `${zipName.trim() || 'archive'}.zip`
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = finalName
      a.click()
      URL.revokeObjectURL(url)
      setLastResult({ size: blob.size, name: finalName, encrypted: hasPassword })
    } finally {
      setPacking(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Archive className="w-5 h-5 text-blue-600" />
          <h2 className="text-lg font-semibold text-slate-800">{t('ZIP 打包工具', 'ZIP Archive Creator', 'ZIP-Archiv-Ersteller')}</h2>
          <span className="text-xs text-slate-500">{t('（纯浏览器本地压缩与加密，不上传文件）', '(Purely local browser compression & encryption — no files uploaded)', '(Rein lokale Browser-Komprimierung & Verschlüsselung – kein Upload)')}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            onChange={(e) => {
              addFiles(e.target.files)
              e.target.value = ''
            }}
            className="hidden"
          />
          <input
            ref={folderInputRef}
            type="file"
            // @ts-expect-error webkitdirectory is supported in Chromium/Firefox/Safari
            webkitdirectory=""
            multiple
            onChange={(e) => {
              addFiles(e.target.files)
              e.target.value = ''
            }}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            {t('添加文件', 'Add Files', 'Dateien hinzufügen')}
          </button>
          <button
            type="button"
            onClick={() => folderInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          >
            <FolderInput className="w-3.5 h-3.5" />
            {t('添加文件夹', 'Add Folder', 'Ordner hinzufügen')}
          </button>
          {entries.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setEntries([])
                setLastResult(null)
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {t('清空', 'Clear', 'Leeren')}
            </button>
          )}
        </div>
      </div>

      {/* Settings & Action Bar */}
      <div className="flex flex-wrap items-end justify-between gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200">
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">{t('输出文件名', 'Output Filename', 'Ausgabedateiname')}</label>
            <input
              type="text"
              value={zipName}
              onChange={(e) => setZipName(e.target.value)}
              placeholder="archive.zip"
              className="w-44 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">{t('压缩级别', 'Compression Level', 'Komprimierungsstufe')}</label>
            <select
              value={compressionLevel}
              onChange={(e) => setCompressionLevel(Number(e.target.value))}
              className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-blue-500"
            >
              <option value={0}>{t('0 - 仅打包不压缩 (最快)', '0 - Store only, no compression (Fastest)', '0 - Nur speichern, keine Komprimierung (Schnellste)')}</option>
              <option value={1}>{t('1 - 快速压缩', '1 - Fast compression', '1 - Schnelle Komprimierung')}</option>
              <option value={6}>{t('6 - 标准压缩 (推荐)', '6 - Standard compression (Recommended)', '6 - Standardkomprimierung (Empfohlen)')}</option>
              <option value={9}>{t('9 - 极限压缩 (最慢)', '9 - Maximum compression (Slowest)', '9 - Maximale Komprimierung (Langsamste)')}</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              <span className="inline-flex items-center gap-1">
                <Lock className="w-3 h-3" />
                {t('解压密码（可选）', 'Password (Optional)', 'Passwort (Optional)')}
              </span>
            </label>
            <div className="relative flex items-center">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t('留空则不加密', 'Leave blank for no encryption', 'Leer lassen für keine Verschlüsselung')}
                autoComplete="new-password"
                className="w-44 pl-2.5 pr-7 py-1.5 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-blue-500"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-2 text-slate-400 hover:text-slate-600"
                title={showPassword ? t('隐藏密码', 'Hide password', 'Passwort verbergen') : t('显示密码', 'Show password', 'Passwort anzeigen')}
              >
                {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
          {password.length > 0 && (
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">{t('加密算法', 'Encryption Algorithm', 'Verschlüsselungsalgorithmus')}</label>
              <select
                value={useZipCrypto ? 'zipcrypto' : 'aes'}
                onChange={(e) => setUseZipCrypto(e.target.value === 'zipcrypto')}
                className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-blue-500"
              >
                <option value="aes">{t('AES-256（高强度，推荐）', 'AES-256 (Strong, Recommended)', 'AES-256 (Stark, Empfohlen)')}</option>
                <option value="zipcrypto">{t('ZipCrypto（兼容旧版解压工具）', 'ZipCrypto (Legacy compatibility)', 'ZipCrypto (Legacy-Kompatibilität)')}</option>
              </select>
            </div>
          )}
        </div>

        <button
          type="button"
          disabled={entries.length === 0 || packing}
          onClick={handleCreateZip}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
        >
          <Archive className="w-4 h-4" />
          {packing ? `${t('正在打包', 'Packing', 'Wird gepackt')} ${progress}%...` : `${t('生成并下载 ZIP', 'Create & Download ZIP', 'ZIP erstellen & herunterladen')} (${entries.length} ${t('个文件', 'files', 'Dateien')})`}
        </button>
      </div>

      {packing && (
        <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-blue-600 transition-all duration-150"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}

      {lastResult && (
        <div className="flex items-center justify-between px-3.5 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
          <span>
            {t('打包完成：', 'Archive ready: ', 'Archiv fertig: ')}<strong>{lastResult.name}</strong>
            {lastResult.encrypted ? t('（已加密）', ' (Encrypted)', ' (Verschlüsselt)') : ''}
            （{t('原始大小', 'Original', 'Original')} {formatSize(totalSize)} → {t('压缩后', 'Compressed', 'Komprimiert')} {formatSize(lastResult.size)}）
          </span>
        </div>
      )}

      {/* Dropzone & File List */}
      <div
        onDragOver={(e) => {
          e.preventDefault()
          setIsDragging(true)
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setIsDragging(false)
          addFiles(e.dataTransfer.files)
        }}
        className={`rounded-xl border-2 border-dashed transition-colors ${
          isDragging ? 'border-blue-500 bg-blue-50/50' : 'border-slate-200 bg-white'
        }`}
      >
        {entries.length === 0 ? (
          <div
            onClick={() => fileInputRef.current?.click()}
            className="py-16 text-center cursor-pointer space-y-2"
          >
            <Archive className="w-10 h-10 mx-auto text-slate-400" />
            <p className="text-sm font-medium text-slate-700">{t('拖拽文件到此处，或点击上方按钮添加文件 / 文件夹', 'Drag files here, or click the buttons above to add files / folders', 'Dateien hierher ziehen oder oben klicken, um Dateien / Ordner hinzuzufügen')}</p>
            <p className="text-xs text-slate-400">{t('支持保留文件夹目录结构、密码加密（AES-256 / ZipCrypto），或直接在列表中修改压缩包内路径', 'Supports folder structure preservation, password encryption (AES-256 / ZipCrypto), or editing archive paths directly', 'Unterstützt Ordnerstruktur, Passwortverschlüsselung (AES-256 / ZipCrypto) und direkte Pfadbearbeitung')}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="px-3.5 py-2.5 font-medium">#</th>
                  <th className="px-3.5 py-2.5 font-medium">{t('压缩包内路径（可编辑）', 'Archive Path (Editable)', 'Archivpfad (Bearbeitbar)')}</th>
                  <th className="px-3.5 py-2.5 font-medium">{t('原始大小', 'Original Size', 'Originalgröße')}</th>
                  <th className="px-3.5 py-2.5 font-medium text-right">{t('移除', 'Remove', 'Entfernen')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pagedEntries.map((item, idx) => (
                  <tr key={item.id} className="hover:bg-slate-50/60">
                    <td className="px-3.5 py-2 text-slate-400">{(currentPage - 1) * PAGE_SIZE + idx + 1}</td>
                    <td className="px-3.5 py-1.5">
                      <input
                        type="text"
                        value={item.archivePath}
                        onChange={(e) => updateArchivePath(item.id, e.target.value)}
                        className="w-full px-2 py-1 font-mono text-xs rounded border border-transparent hover:border-slate-200 focus:border-blue-500 focus:outline-none bg-transparent focus:bg-white"
                      />
                    </td>
                    <td className="px-3.5 py-2 text-slate-500 whitespace-nowrap">{formatSize(item.file.size)}</td>
                    <td className="px-3.5 py-2 text-right">
                      <button
                        type="button"
                        onClick={() => removeEntry(item.id)}
                        className="p-1 text-slate-400 hover:text-red-600 rounded"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {limitError && (
              <div className="flex items-center justify-between gap-2 border-t border-rose-200 bg-rose-50 px-3.5 py-2 text-xs text-rose-700">
                <span>{limitError}</span>
                <button type="button" onClick={() => setLimitError('')} className="text-rose-500 hover:text-rose-700">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50/80 px-3.5 py-2 text-xs text-slate-600">
              <span>
                {t(
                  `共 ${entries.length} / ${MAX_FILES} 个文件，总大小 ${formatSize(totalSize)} / 1 GB`,
                  `${entries.length} / ${MAX_FILES} files, ${formatSize(totalSize)} / 1 GB total`,
                  `${entries.length} / ${MAX_FILES} Dateien, ${formatSize(totalSize)} / 1 GB gesamt`
                )}
              </span>
              {totalPages > 1 && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="rounded border border-slate-200 bg-white px-2 py-1 hover:bg-slate-100 disabled:opacity-40"
                  >
                    {t('上一页', 'Prev', 'Zurück')}
                  </button>
                  <span className="font-mono">
                    {currentPage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={currentPage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="rounded border border-slate-200 bg-white px-2 py-1 hover:bg-slate-100 disabled:opacity-40"
                  >
                    {t('下一页', 'Next', 'Weiter')}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="theme-surface rounded-xl border border-neutral-200/40 bg-neutral-100/50 p-4 text-sm text-neutral-600 dark:border-neutral-800/30 dark:bg-neutral-900/30 dark:text-neutral-400">
        <div className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
          {t('使用说明与样例', 'Usage Guide & Examples', 'Anleitung & Beispiele')}
        </div>
        <div className="space-y-1">
          <p>• <strong>{t('适合做什么', 'Best for', 'Ideal für')}</strong>：{t('在浏览器本地将多个文件或整个文件夹打包为 ZIP 压缩包，并支持设置解压密码，全程不上传服务器。', 'Package multiple files or entire folders into a ZIP archive locally in your browser with optional password protection—nothing is uploaded.', 'Mehrere Dateien oder ganze Ordner lokal im Browser als ZIP-Archiv packen, optional mit Passwortschutz – kein Server-Upload.')}</p>
          <p>• <strong>{t('怎么用', 'How to use', 'Anleitung')}</strong>：{t('点击选择文件或文件夹（或直接拖入），按需设置压缩文件名与密码，点击“生成并下载 ZIP”即可导出。', 'Click to select files or folders (or drag and drop), set filename and password if needed, then click "Create & Download ZIP".', 'Dateien oder Ordner auswählen (oder per Drag & Drop), Dateiname und Passwort festlegen und auf „ZIP erstellen & herunterladen“ klicken.')}</p>
        </div>
      </div>
    </div>
  )
}
