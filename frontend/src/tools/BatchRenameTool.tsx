import { useMemo, useRef, useState } from 'react'
import JSZip from 'jszip'
import { AlertTriangle, Archive, Download, FileEdit, FolderPlus, Trash2, X } from 'lucide-react'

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

export function BatchRenameTool() {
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
  const [caseMode, setCaseMode] = useState<CaseMode>('none')
  const [extMode, setExtMode] = useState<ExtMode>('keep')
  const [customExt, setCustomExt] = useState('')
  const [isDragging, setIsDragging] = useState(false)
  const [packing, setPacking] = useState(false)

  const inputRef = useRef<HTMLInputElement>(null)

  const addFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return
    const next: FileEntry[] = Array.from(fileList).map((file, i) => ({
      id: `${Date.now()}-${i}-${file.name}`,
      file,
    }))
    setFiles((prev) => [...prev, ...next])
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
        stem = numberPos === 'prefix' ? `${numStr}_${stem}` : `${stem}_${numStr}`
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
    caseMode,
    extMode,
    customExt,
  ])

  const conflictCount = renamedList.filter((i) => i.hasConflict).length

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
          <h2 className="text-lg font-semibold text-slate-800">文件批量重命名</h2>
          <span className="text-xs text-slate-500">（纯本地处理，不上传服务器）</span>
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
            添加文件
          </button>
          {files.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => setFiles([])}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                清空列表
              </button>
              <button
                type="button"
                disabled={packing}
                onClick={handleDownloadZip}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60"
              >
                <Archive className="w-3.5 h-3.5" />
                {packing ? '打包中...' : `打包下载 ZIP (${files.length})`}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Rules Panel */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200">
        {/* Find & Replace */}
        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-700">1. 查找与替换</div>
          <input
            type="text"
            value={findText}
            onChange={(e) => setFindText(e.target.value)}
            placeholder="查找内容..."
            className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-blue-500"
          />
          <input
            type="text"
            value={replaceText}
            onChange={(e) => setReplaceText(e.target.value)}
            placeholder="替换为..."
            className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-blue-500"
          />
          <div className="flex items-center gap-3 text-xs text-slate-600">
            <label className="inline-flex items-center gap-1 cursor-pointer">
              <input type="checkbox" checked={useRegex} onChange={(e) => setUseRegex(e.target.checked)} />
              正则
            </label>
            <label className="inline-flex items-center gap-1 cursor-pointer">
              <input type="checkbox" checked={ignoreCase} onChange={(e) => setIgnoreCase(e.target.checked)} />
              忽略大小写
            </label>
          </div>
        </div>

        {/* Prefix & Suffix */}
        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-700">2. 前缀 / 后缀</div>
          <input
            type="text"
            value={prefix}
            onChange={(e) => setPrefix(e.target.value)}
            placeholder="添加前缀..."
            className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-blue-500"
          />
          <input
            type="text"
            value={suffix}
            onChange={(e) => setSuffix(e.target.value)}
            placeholder="添加后缀..."
            className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-blue-500"
          />
        </div>

        {/* Numbering */}
        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-700">3. 自动编号</div>
          <select
            value={numberPos}
            onChange={(e) => setNumberPos(e.target.value as NumberPos)}
            className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-blue-500"
          >
            <option value="none">不添加编号</option>
            <option value="prefix">编号作为前缀 (001_name)</option>
            <option value="suffix">编号作为后缀 (name_001)</option>
          </select>
          <div className="grid grid-cols-3 gap-1.5">
            <div>
              <label className="block text-[11px] text-slate-500 mb-0.5">起始</label>
              <input
                type="number"
                value={startNum}
                onChange={(e) => setStartNum(Number(e.target.value) || 0)}
                className="w-full px-2 py-1 text-xs rounded-lg border border-slate-200 bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 mb-0.5">步长</label>
              <input
                type="number"
                min={1}
                value={stepNum}
                onChange={(e) => setStepNum(Math.max(1, Number(e.target.value) || 1))}
                className="w-full px-2 py-1 text-xs rounded-lg border border-slate-200 bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 mb-0.5">位数</label>
              <input
                type="number"
                min={1}
                max={8}
                value={padDigits}
                onChange={(e) => setPadDigits(Math.max(1, Number(e.target.value) || 1))}
                className="w-full px-2 py-1 text-xs rounded-lg border border-slate-200 bg-white"
              />
            </div>
          </div>
        </div>

        {/* Case & Extension */}
        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-700">4. 大小写与扩展名</div>
          <select
            value={caseMode}
            onChange={(e) => setCaseMode(e.target.value as CaseMode)}
            className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-blue-500"
          >
            <option value="none">文件名大小写：保持不变</option>
            <option value="lower">全部小写 (lowercase)</option>
            <option value="upper">全部大写 (UPPERCASE)</option>
            <option value="title">首字母大写 (Title Case)</option>
          </select>
          <select
            value={extMode}
            onChange={(e) => setExtMode(e.target.value as ExtMode)}
            className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-blue-500"
          >
            <option value="keep">扩展名：保持不变</option>
            <option value="lower">扩展名转小写</option>
            <option value="upper">扩展名转大写</option>
            <option value="custom">自定义扩展名</option>
          </select>
          {extMode === 'custom' && (
            <input
              type="text"
              value={customExt}
              onChange={(e) => setCustomExt(e.target.value)}
              placeholder="例如：webp"
              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-blue-500"
            />
          )}
        </div>
      </div>

      {conflictCount > 0 && (
        <div className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800">
          <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
          <span>检测到 {conflictCount} 个重命名冲突（目标文件名重复），建议启用「自动编号」避免打包覆盖。</span>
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
            <p className="text-sm font-medium text-slate-700">拖拽多个文件到此处，或点击选择文件</p>
            <p className="text-xs text-slate-400">支持任意类型文件，重命名后可一键打包为 ZIP 下载</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="px-3.5 py-2.5 font-medium">#</th>
                  <th className="px-3.5 py-2.5 font-medium">原文件名</th>
                  <th className="px-3.5 py-2.5 font-medium">新文件名（预览）</th>
                  <th className="px-3.5 py-2.5 font-medium">大小</th>
                  <th className="px-3.5 py-2.5 font-medium text-right">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {renamedList.map((item, idx) => (
                  <tr key={item.id} className={item.hasConflict ? 'bg-amber-50/60' : 'hover:bg-slate-50/60'}>
                    <td className="px-3.5 py-2 text-slate-400">{idx + 1}</td>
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
                        title="单独下载"
                        onClick={() => handleDownloadSingle(item.file, item.newName)}
                        className="p-1 text-slate-500 hover:text-blue-600 rounded"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        title="移除"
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
          </div>
        )}
      </div>

      <div className="theme-surface rounded-xl border border-neutral-200/40 bg-neutral-100/50 p-4 text-sm text-neutral-600 dark:border-neutral-800/30 dark:bg-neutral-900/30 dark:text-neutral-400">
        <div className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
          使用说明与样例
        </div>
        <div className="space-y-1">
          <p>• <strong>适合做什么</strong>：对大量本地图片、文档或素材文件进行批量重命名（支持查找替换、正则、加前后缀、自动编号及大小写转换）。</p>
          <p>• <strong>怎么用</strong>：添加本地文件后配置重命名规则，下方列表会实时预览新文件名，确认无误后点击打包下载或导出重命名脚本。</p>
        </div>
      </div>
    </div>
  )
}
