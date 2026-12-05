import { useMemo, useRef, useState } from 'react'
import { BlobReader, BlobWriter, ZipWriter } from '@zip.js/zip.js'
import { Archive, Eye, EyeOff, FilePlus2, FolderInput, Lock, Trash2, X } from 'lucide-react'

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

export function ZipCreatorTool() {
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

  const fileInputRef = useRef<HTMLInputElement>(null)
  const folderInputRef = useRef<HTMLInputElement>(null)

  const addFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return
    const next: ZipEntry[] = Array.from(fileList).map((file, i) => {
      const rel = (file as File & { webkitRelativePath?: string }).webkitRelativePath
      return {
        id: `${Date.now()}-${i}-${file.name}`,
        file,
        archivePath: rel && rel.length > 0 ? rel : file.name,
      }
    })
    setEntries((prev) => [...prev, ...next])
    setLastResult(null)
  }

  const totalSize = useMemo(
    () => entries.reduce((sum, item) => sum + item.file.size, 0),
    [entries]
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
          <h2 className="text-lg font-semibold text-slate-800">ZIP 打包工具</h2>
          <span className="text-xs text-slate-500">（纯浏览器本地压缩与加密，不上传文件）</span>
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
            添加文件
          </button>
          <button
            type="button"
            onClick={() => folderInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          >
            <FolderInput className="w-3.5 h-3.5" />
            添加文件夹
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
              清空
            </button>
          )}
        </div>
      </div>

      {/* Settings & Action Bar */}
      <div className="flex flex-wrap items-end justify-between gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200">
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">输出文件名</label>
            <input
              type="text"
              value={zipName}
              onChange={(e) => setZipName(e.target.value)}
              placeholder="archive.zip"
              className="w-44 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">压缩级别</label>
            <select
              value={compressionLevel}
              onChange={(e) => setCompressionLevel(Number(e.target.value))}
              className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-blue-500"
            >
              <option value={0}>0 - 仅打包不压缩 (最快)</option>
              <option value={1}>1 - 快速压缩</option>
              <option value={6}>6 - 标准压缩 (推荐)</option>
              <option value={9}>9 - 极限压缩 (最慢)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              <span className="inline-flex items-center gap-1">
                <Lock className="w-3 h-3" />
                解压密码（可选）
              </span>
            </label>
            <div className="relative flex items-center">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="留空则不加密"
                autoComplete="new-password"
                className="w-44 pl-2.5 pr-7 py-1.5 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-blue-500"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-2 text-slate-400 hover:text-slate-600"
                title={showPassword ? '隐藏密码' : '显示密码'}
              >
                {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
          {password.length > 0 && (
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">加密算法</label>
              <select
                value={useZipCrypto ? 'zipcrypto' : 'aes'}
                onChange={(e) => setUseZipCrypto(e.target.value === 'zipcrypto')}
                className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-blue-500"
              >
                <option value="aes">AES-256（高强度，推荐）</option>
                <option value="zipcrypto">ZipCrypto（兼容旧版解压工具）</option>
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
          {packing ? `正在打包 ${progress}%...` : `生成并下载 ZIP (${entries.length} 个文件)`}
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
            打包完成：<strong>{lastResult.name}</strong>
            {lastResult.encrypted ? '（已加密）' : ''}
            （原始大小 {formatSize(totalSize)} → 压缩后 {formatSize(lastResult.size)}）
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
            <p className="text-sm font-medium text-slate-700">拖拽文件到此处，或点击上方按钮添加文件 / 文件夹</p>
            <p className="text-xs text-slate-400">支持保留文件夹目录结构、密码加密（AES-256 / ZipCrypto），或直接在列表中修改压缩包内路径</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="px-3.5 py-2.5 font-medium">#</th>
                  <th className="px-3.5 py-2.5 font-medium">压缩包内路径（可编辑）</th>
                  <th className="px-3.5 py-2.5 font-medium">原始大小</th>
                  <th className="px-3.5 py-2.5 font-medium text-right">移除</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {entries.map((item, idx) => (
                  <tr key={item.id} className="hover:bg-slate-50/60">
                    <td className="px-3.5 py-2 text-slate-400">{idx + 1}</td>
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
          </div>
        )}
      </div>

      <div className="theme-surface rounded-xl border border-neutral-200/40 bg-neutral-100/50 p-4 text-sm text-neutral-600 dark:border-neutral-800/30 dark:bg-neutral-900/30 dark:text-neutral-400">
        <div className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
          使用说明与样例
        </div>
        <div className="space-y-1">
          <p>• <strong>适合做什么</strong>：在浏览器本地将多个文件或整个文件夹打包为 ZIP 压缩包，并支持设置解压密码，全程不上传服务器。</p>
          <p>• <strong>怎么用</strong>：点击选择文件或文件夹（或直接拖入），按需设置压缩文件名与密码，点击“生成并下载 ZIP”即可导出。</p>
        </div>
      </div>
    </div>
  )
}
