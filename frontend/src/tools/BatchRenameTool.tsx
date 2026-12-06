import { useMemo, useRef, useState } from 'react'
import JSZip from 'jszip'
import { AlertTriangle, Archive, Download, FileEdit, FileSpreadsheet, FolderPlus, Trash2, X } from 'lucide-react'
import { useI18n } from '../i18n'

interface FileEntry {
  id: string
  file: File
}

type CaseMode = 'none' | 'lower' | 'upper' | 'title'
type NumberPos = 'none' | 'prefix' | 'suffix'
type ExtMode = 'keep' | 'lower' | 'upper' | 'custom'

function splitName(filename: string): { stem: string; ext: string } {
  const idx = filename.lastIndexOf('.')
  if (idx <= 0) return { stem: filename, ext: '' }
  return { stem: filename.slice(0, idx), ext: filename.slice(idx + 1) }
}

function toTitleCase(str: string): string {
  return str.replace(/\w\S*/g, (txt) => txt.charAt(0).toUpperCase() + txt.slice(1).toLowerCase())
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

const MAX_FILES = 20000
const MAX_TOTAL_BYTES = 1024 * 1024 * 1024 // 1 GB
const PAGE_SIZE = 50

export function BatchRenameTool() {
  const { t } = useI18n()
  const [files, setFiles] = useState<FileEntry[]>([])
  const [findText, setFindText] = useState('')
  const [replaceText, setReplaceText] = useState('')
  const [useRegex, setUseRegex] = useState(false)
  const [ignoreCase, setIgnoreCase] = useState(false)
  const [prefix, setPrefix] = useState('')
  const [suffix, setSuffix] = useState('')
  const [numberPos, setNumberPos] = useState<NumberPos>('none')
  const [startNum, setStartNum] = useState(1)
  const [stepNum, setStepNum] = useState(1)
  const [padDigits, setPadDigits] = useState(3)
  const [separator, setSeparator] = useState('_')
  const [caseMode, setCaseMode] = useState<CaseMode>('none')
  const [extMode, setExtMode] = useState<ExtMode>('keep')
  const [customExt, setCustomExt] = useState('')
  const [isDragging, setIsDragging] = useState(false)
  const [packing, setPacking] = useState(false)
  const [page, setPage] = useState(1)
  const [limitError, setLimitError] = useState('')

  const inputRef = useRef<HTMLInputElement>(null)

  const totalBytes = useMemo(() => files.reduce((sum, f) => sum + f.file.size, 0), [files])

  const addFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return
    setLimitError('')
    const incoming = Array.from(fileList)
    const accepted: FileEntry[] = []
    let currentCount = files.length
    let currentBytes = totalBytes
    let skipped = 0

    for (let i = 0; i < incoming.length; i++) {
      const file = incoming[i]
      if (currentCount + 1 > MAX_FILES || currentBytes + file.size > MAX_TOTAL_BYTES) {
        skipped++
        continue
      }
      currentCount++
      currentBytes += file.size
      accepted.push({
        id: `${Date.now()}-${i}-${file.name}`,
        file,
      })
    }

    if (accepted.length > 0) {
      setFiles((prev) => [...prev, ...accepted])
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

  const removeFile = (id: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== id))
  }

  const renamedList = useMemo(() => {
    const counts = new Map<string, number>()

    const items = files.map((entry, idx) => {
      const { stem: origStem, ext: origExt } = splitName(entry.file.name)
      let stem = origStem

      if (findText) {
        try {
          if (useRegex) {
            const re = new RegExp(findText, ignoreCase ? 'gi' : 'g')
            stem = stem.replace(re, replaceText)
          } else if (ignoreCase) {
            const escaped = findText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
            stem = stem.replace(new RegExp(escaped, 'gi'), replaceText)
          } else {
            stem = stem.split(findText).join(replaceText)
          }
        } catch {
          // Invalid regex: keep stem unchanged
        }
      }

      if (prefix) stem = `${prefix}${stem}`
      if (suffix) stem = `${stem}${suffix}`

      if (numberPos !== 'none') {
        const numVal = startNum + idx * stepNum
        const numStr = String(numVal).padStart(Math.max(1, padDigits), '0')
        stem = numberPos === 'prefix' ? `${numStr}${separator}${stem}` : `${stem}${separator}${numStr}`
      }

      if (caseMode === 'lower') stem = stem.toLowerCase()
      else if (caseMode === 'upper') stem = stem.toUpperCase()
      else if (caseMode === 'title') stem = toTitleCase(stem)

      let ext = origExt
      if (extMode === 'lower') ext = origExt.toLowerCase()
      else if (extMode === 'upper') ext = origExt.toUpperCase()
      else if (extMode === 'custom') ext = customExt.replace(/^\.+/, '')

      const newName = ext ? `${stem}.${ext}` : stem
      counts.set(newName, (counts.get(newName) ?? 0) + 1)

      return {
        ...entry,
        oldName: entry.file.name,
        newName,
      }
    })

    return items.map((item) => ({
      ...item,
      hasConflict: (counts.get(item.newName) ?? 0) > 1,
    }))
  }, [
    files,
    findText,
    replaceText,
    useRegex,
    ignoreCase,
    prefix,
    suffix,
    numberPos,
    startNum,
    stepNum,
    padDigits,
    separator,
    caseMode,
    extMode,
    customExt,
  ])

  const conflictCount = renamedList.filter((i) => i.hasConflict).length
  const totalPages = Math.max(1, Math.ceil(renamedList.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const pagedList = useMemo(
    () => renamedList.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE),
    [renamedList, currentPage]
  )

  const handleDownloadZip = async () => {
    if (renamedList.length === 0) return
    setPacking(true)
    try {
      const zip = new JSZip()
      for (const item of renamedList) {
        zip.file(item.newName, item.file)
      }
      const blob = await zip.generateAsync({ type: 'blob' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'renamed-files.zip'
      a.click()
      URL.revokeObjectURL(url)
    } finally {
      setPacking(false)
    }
  }

  const handleExportCsv = () => {
    if (renamedList.length === 0) return
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`
    const header = [
      t('原文件名', 'Original Name', 'Originalname'),
      t('新文件名', 'New Name', 'Neuer Name'),
      t('文件大小', 'Size', 'Größe'),
      t('状态', 'Status', 'Status'),
    ]
      .map(esc)
      .join(',')
    const rows = renamedList.map((item) =>
      [
        item.oldName,
        item.newName,
        formatSize(item.file.size),
        item.hasConflict ? t('重名冲突', 'Conflict', 'Konflikt') : t('正常', 'OK', 'OK'),
      ]
        .map(esc)
        .join(',')
    )
    const csv = `\uFEFF${header}\n${rows.join('\n')}`
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'rename-result.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleDownloadSingle = (file: File, newName: string) => {
    const url = URL.createObjectURL(file)
    const a = document.createElement('a')
    a.href = url
    a.download = newName
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <FileEdit className="w-5 h-5 text-blue-600" />
          <h2 className="text-lg font-semibold text-slate-800">{t('文件批量重命名', 'Batch File Rename', 'Stapel-Umbenennung')}</h2>
          <span className="text-xs text-slate-500">{t('（纯本地处理，不上传服务器）', '(Local processing only, never uploaded)', '(Nur lokale Verarbeitung, kein Upload)')}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={inputRef}
            type="file"
            multiple
            onChange={(e) => {
              addFiles(e.target.files)
              e.target.value = ''
            }}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          >
            <FolderPlus className="w-3.5 h-3.5" />
            {t('添加文件', 'Add Files', 'Dateien hinzufügen')}
          </button>
          {files.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => setFiles([])}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {t('清空列表', 'Clear List', 'Liste leeren')}
              </button>
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                {t('导出 CSV', 'Export CSV', 'CSV exportieren')}
              </button>
              <button
                type="button"
                disabled={packing}
                onClick={handleDownloadZip}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60"
              >
                <Archive className="w-3.5 h-3.5" />
                {packing ? t('打包中...', 'Packing...', 'Packen...') : t(`打包下载 ZIP (${files.length})`, `Download ZIP (${files.length})`, `ZIP herunterladen (${files.length})`)}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Rules Panel */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200">
        {/* Find & Replace */}
        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-700">{t('1. 查找与替换', '1. Find & Replace', '1. Suchen & Ersetzen')}</div>
          <input
            type="text"
            value={findText}
            onChange={(e) => setFindText(e.target.value)}
            placeholder={t('查找内容...', 'Find...', 'Suchen...')}
            className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-blue-500"
          />
          <input
            type="text"
            value={replaceText}
            onChange={(e) => setReplaceText(e.target.value)}
            placeholder={t('替换为...', 'Replace with...', 'Ersetzen durch...')}
            className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-blue-500"
          />
          <div className="flex items-center gap-3 text-xs text-slate-600">
            <label className="inline-flex items-center gap-1 cursor-pointer">
              <input type="checkbox" checked={useRegex} onChange={(e) => setUseRegex(e.target.checked)} />
              {t('正则', 'Regex', 'Regex')}
            </label>
            <label className="inline-flex items-center gap-1 cursor-pointer">
              <input type="checkbox" checked={ignoreCase} onChange={(e) => setIgnoreCase(e.target.checked)} />
              {t('忽略大小写', 'Ignore Case', 'Groß-/Kleinschreibung ignorieren')}
            </label>
          </div>
        </div>

        {/* Prefix & Suffix */}
        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-700">{t('2. 前缀 / 后缀', '2. Prefix / Suffix', '2. Präfix / Suffix')}</div>
          <input
            type="text"
            value={prefix}
            onChange={(e) => setPrefix(e.target.value)}
            placeholder={t('添加前缀...', 'Add prefix...', 'Präfix hinzufügen...')}
            className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-blue-500"
          />
          <input
            type="text"
            value={suffix}
            onChange={(e) => setSuffix(e.target.value)}
            placeholder={t('添加后缀...', 'Add suffix...', 'Suffix hinzufügen...')}
            className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-blue-500"
          />
        </div>

        {/* Numbering */}
        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-700">{t('3. 自动编号', '3. Auto Numbering', '3. Automatische Nummerierung')}</div>
          <select
            value={numberPos}
            onChange={(e) => setNumberPos(e.target.value as NumberPos)}
            className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-blue-500"
          >
            <option value="none">{t('不添加编号', 'No numbering', 'Keine Nummerierung')}</option>
            <option value="prefix">{t('编号作为前缀 (001_name)', 'Number as prefix (001_name)', 'Nummer als Präfix (001_name)')}</option>
            <option value="suffix">{t('编号作为后缀 (name_001)', 'Number as suffix (name_001)', 'Nummer als Suffix (name_001)')}</option>
          </select>
          <div className="grid grid-cols-4 gap-1.5">
            <div>
              <label className="block text-[11px] text-slate-500 mb-0.5">{t('起始', 'Start', 'Start')}</label>
              <input
                type="number"
                value={startNum}
                onChange={(e) => setStartNum(Number(e.target.value) || 0)}
                className="w-full px-2 py-1 text-xs rounded-lg border border-slate-200 bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 mb-0.5">{t('步长', 'Step', 'Schritt')}</label>
              <input
                type="number"
                min={1}
                value={stepNum}
                onChange={(e) => setStepNum(Math.max(1, Number(e.target.value) || 1))}
                className="w-full px-2 py-1 text-xs rounded-lg border border-slate-200 bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 mb-0.5">{t('位数', 'Digits', 'Stellen')}</label>
              <input
                type="number"
                min={1}
                max={8}
                value={padDigits}
                onChange={(e) => setPadDigits(Math.max(1, Number(e.target.value) || 1))}
                className="w-full px-2 py-1 text-xs rounded-lg border border-slate-200 bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 mb-0.5">{t('分隔符', 'Separator', 'Trennzeichen')}</label>
              <input
                type="text"
                value={separator}
                onChange={(e) => setSeparator(e.target.value)}
                placeholder="_"
                className="w-full px-2 py-1 text-xs rounded-lg border border-slate-200 bg-white"
              />
            </div>
          </div>
        </div>

        {/* Case & Extension */}
        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-700">{t('4. 大小写与扩展名', '4. Case & Extension', '4. Groß-/Kleinschreibung & Endung')}</div>
          <select
            value={caseMode}
            onChange={(e) => setCaseMode(e.target.value as CaseMode)}
            className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-blue-500"
          >
            <option value="none">{t('文件名大小写：保持不变', 'Filename case: keep', 'Dateiname: unverändert')}</option>
            <option value="lower">{t('全部小写 (lowercase)', 'All lowercase', 'Alles klein (lowercase)')}</option>
            <option value="upper">{t('全部大写 (UPPERCASE)', 'All UPPERCASE', 'Alles groß (UPPERCASE)')}</option>
            <option value="title">{t('首字母大写 (Title Case)', 'Title Case', 'Wortanfänge groß (Title Case)')}</option>
          </select>
          <select
            value={extMode}
            onChange={(e) => setExtMode(e.target.value as ExtMode)}
            className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-blue-500"
          >
            <option value="keep">{t('扩展名：保持不变', 'Extension: keep', 'Endung: unverändert')}</option>
            <option value="lower">{t('扩展名转小写', 'Extension lowercase', 'Endung klein')}</option>
            <option value="upper">{t('扩展名转大写', 'Extension UPPERCASE', 'Endung groß')}</option>
            <option value="custom">{t('自定义扩展名', 'Custom extension', 'Benutzerdefinierte Endung')}</option>
          </select>
          {extMode === 'custom' && (
            <input
              type="text"
              value={customExt}
              onChange={(e) => setCustomExt(e.target.value)}
              placeholder={t('例如：webp', 'e.g. webp', 'z. B. webp')}
              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-blue-500"
            />
          )}
        </div>
      </div>

      {limitError && (
        <div className="flex items-center justify-between gap-2 px-3.5 py-2 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{limitError}</span>
          </div>
          <button type="button" onClick={() => setLimitError('')} className="text-rose-500 hover:text-rose-700">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {conflictCount > 0 && (
        <div className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800">
          <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
          <span>{t(`检测到 ${conflictCount} 个重命名冲突（目标文件名重复），建议启用「自动编号」避免打包覆盖。`, `${conflictCount} filename conflict(s) detected. Enable Auto Numbering to avoid overwriting.`, `${conflictCount} Namenskonflikt(e) erkannt. Aktivieren Sie die automatische Nummerierung, um Überschreiben zu vermeiden.`)}</span>
        </div>
      )}

      {/* Dropzone / File Table */}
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
        {renamedList.length === 0 ? (
          <div
            onClick={() => inputRef.current?.click()}
            className="py-16 text-center cursor-pointer space-y-2"
          >
            <FolderPlus className="w-10 h-10 mx-auto text-slate-400" />
            <p className="text-sm font-medium text-slate-700">{t('拖拽多个文件到此处，或点击选择文件', 'Drag & drop files here, or click to select', 'Dateien hierher ziehen oder klicken zum Auswählen')}</p>
            <p className="text-xs text-slate-400">{t(`支持任意类型文件，单次最多 ${MAX_FILES} 个文件且总大小不超过 1 GB`, `Supports any file type, max ${MAX_FILES} files and 1 GB total`, `Unterstützt jeden Dateityp, max. ${MAX_FILES} Dateien und 1 GB gesamt`)}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="px-3.5 py-2.5 font-medium">#</th>
                  <th className="px-3.5 py-2.5 font-medium">{t('原文件名', 'Original Name', 'Originalname')}</th>
                  <th className="px-3.5 py-2.5 font-medium">{t('新文件名（预览）', 'New Name (Preview)', 'Neuer Name (Vorschau)')}</th>
                  <th className="px-3.5 py-2.5 font-medium">{t('大小', 'Size', 'Größe')}</th>
                  <th className="px-3.5 py-2.5 font-medium text-right">{t('操作', 'Actions', 'Aktionen')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pagedList.map((item, idx) => (
                  <tr key={item.id} className={item.hasConflict ? 'bg-amber-50/60' : 'hover:bg-slate-50/60'}>
                    <td className="px-3.5 py-2 text-slate-400">{(currentPage - 1) * PAGE_SIZE + idx + 1}</td>
                    <td className="px-3.5 py-2 font-mono text-slate-600 break-all">{item.oldName}</td>
                    <td className="px-3.5 py-2 font-mono font-medium break-all">
                      <span className={item.hasConflict ? 'text-amber-700' : item.oldName !== item.newName ? 'text-blue-600' : 'text-slate-700'}>
                        {item.newName}
                      </span>
                    </td>
                    <td className="px-3.5 py-2 text-slate-500 whitespace-nowrap">{formatSize(item.file.size)}</td>
                    <td className="px-3.5 py-2 text-right whitespace-nowrap space-x-1">
                      <button
                        type="button"
                        title={t('单独下载', 'Download', 'Herunterladen')}
                        onClick={() => handleDownloadSingle(item.file, item.newName)}
                        className="p-1 text-slate-500 hover:text-blue-600 rounded"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        title={t('移除', 'Remove', 'Entfernen')}
                        onClick={() => removeFile(item.id)}
                        className="p-1 text-slate-400 hover:text-red-600 rounded"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50/80 px-3.5 py-2 text-xs text-slate-600">
              <span>
                {t(
                  `共 ${renamedList.length} / ${MAX_FILES} 个文件，总大小 ${formatSize(totalBytes)} / 1 GB`,
                  `${renamedList.length} / ${MAX_FILES} files, ${formatSize(totalBytes)} / 1 GB total`,
                  `${renamedList.length} / ${MAX_FILES} Dateien, ${formatSize(totalBytes)} / 1 GB gesamt`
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
          {t('使用说明与样例', 'Usage & Examples', 'Anleitung & Beispiele')}
        </div>
        <div className="space-y-1">
          <p>• <strong>{t('适合做什么', 'Use Cases', 'Anwendungsfälle')}</strong>{t('：对大量本地图片、文档或素材文件进行批量重命名（支持查找替换、正则、加前后缀、自动编号及大小写转换）。', ': batch rename local images, documents, or assets (find & replace, regex, prefix/suffix, auto numbering, and case conversion).', ': lokale Bilder, Dokumente oder Assets im Stapel umbenennen (Suchen & Ersetzen, Regex, Präfix/Suffix, Nummerierung, Groß-/Kleinschreibung).')}</p>
          <p>• <strong>{t('怎么用', 'How to Use', 'Verwendung')}</strong>{t('：添加本地文件后配置重命名规则，下方列表会实时预览新文件名，确认无误后点击打包下载或导出重命名脚本。', ': add local files, configure rename rules, preview new filenames in real time, then download as ZIP or individually.', ': lokale Dateien hinzufügen, Regeln konfigurieren, Vorschau prüfen und als ZIP oder einzeln herunterladen.')}</p>
        </div>
      </div>
    </div>
  )
}
