import { useState } from 'react'
import { UploadCloud, Download, Trash2, Archive, X, Play } from 'lucide-react'
import JSZip from 'jszip'
import { useI18n } from '../i18n'

interface CompressedItem {
  id: string
  name: string
  origSize: number
  compSize: number
  width: number
  height: number
  blob: Blob
  url: string
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`
}

export default function ImageCompressTool() {
  const { t } = useI18n()
  const [quality, setQuality] = useState(0.8)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [maxWidth, setMaxWidth] = useState(1920)
  const [format, setFormat] = useState<'image/webp' | 'image/jpeg' | 'image/png'>('image/webp')
  const [items, setItems] = useState<CompressedItem[]>([])
  const [sourceFiles, setSourceFiles] = useState<File[]>([])
  const [processing, setProcessing] = useState(false)

  const handleFileSelect = (files: FileList | null) => {
    if (!files || files.length === 0) return
    const valid = Array.from(files).filter((f) => f.type.startsWith('image/'))
    if (valid.length > 0) {
      setSourceFiles((prev) => [...prev, ...valid])
    }
  }

  const compressFiles = async () => {
    if (sourceFiles.length === 0) return
    setProcessing(true)
    const results: CompressedItem[] = []
    for (const file of sourceFiles) {
      try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const el = new Image()
          el.onload = () => resolve(el)
          el.onerror = reject
          el.src = URL.createObjectURL(file)
        })
        let w = img.naturalWidth
        let h = img.naturalHeight
        if (maxWidth > 0 && w > maxWidth) {
          h = Math.round((h * maxWidth) / w)
          w = maxWidth
        }
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')!
        ctx.drawImage(img, 0, 0, w, h)
        URL.revokeObjectURL(img.src)

        const blob = await new Promise<Blob>((resolve) => {
          canvas.toBlob((b) => resolve(b || file), format, quality)
        })
        const ext = format === 'image/webp' ? 'webp' : format === 'image/jpeg' ? 'jpg' : 'png'
        const baseName = file.name.replace(/\.[^.]+$/, '')
        results.push({
          id: `${Date.now()}-${Math.random()}`,
          name: `${baseName}.${ext}`,
          origSize: file.size,
          compSize: blob.size,
          width: w,
          height: h,
          blob,
          url: URL.createObjectURL(blob),
        })
      } catch {
        // skip invalid image
      }
    }
    items.forEach((it) => URL.revokeObjectURL(it.url))
    setItems(results)
    setProcessing(false)
  }

  const removeItem = (id: string) => {
    setItems((prev) => {
      const target = prev.find((it) => it.id === id)
      if (target) URL.revokeObjectURL(target.url)
      return prev.filter((it) => it.id !== id)
    })
  }

  const downloadZip = async () => {
    if (items.length === 0) return
    const zip = new JSZip()
    items.forEach((it) => zip.file(it.name, it.blob))
    const content = await zip.generateAsync({ type: 'blob' })
    const url = URL.createObjectURL(content)
    const a = document.createElement('a')
    a.href = url
    a.download = 'compressed-images.zip'
    a.click()
    URL.revokeObjectURL(url)
  }

  const clearAll = () => {
    items.forEach((it) => URL.revokeObjectURL(it.url))
    setItems([])
    setSourceFiles([])
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-white p-3 dark:border-neutral-800 dark:bg-neutral-900">
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <label className="flex items-center gap-2">
            <span className="text-neutral-500">{t('格式', 'Format', 'Format')}</span>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value as typeof format)}
              className="rounded-lg border border-neutral-200 bg-neutral-50 px-2 py-1 dark:border-neutral-700 dark:bg-neutral-800"
            >
              <option value="image/webp">{t('WebP (推荐)', 'WebP (Recommended)', 'WebP (Empfohlen)')}</option>
              <option value="image/jpeg">JPEG</option>
              <option value="image/png">PNG</option>
            </select>
          </label>
          <label className="flex items-center gap-2">
            <span className="text-neutral-500">{t('质量', 'Quality', 'Qualität')} {Math.round(quality * 100)}%</span>
            <input
              type="range"
              min={0.1}
              max={1}
              step={0.05}
              value={quality}
              onChange={(e) => setQuality(Number(e.target.value))}
              className="w-24 accent-blue-600"
            />
          </label>
          <label className="flex items-center gap-2">
            <span className="text-neutral-500">{t('最大宽度', 'Max Width', 'Max. Breite')}</span>
            <input
              type="number"
              min={0}
              step={100}
              value={maxWidth}
              onChange={(e) => setMaxWidth(Number(e.target.value) || 0)}
              className="w-20 rounded-lg border border-neutral-200 bg-neutral-50 px-2 py-1 dark:border-neutral-700 dark:bg-neutral-800"
            />
          </label>
        </div>
        <div className="flex items-center gap-2">
          {sourceFiles.length > 0 && (
            <button
              onClick={compressFiles}
              disabled={processing}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              <Play className="h-3.5 w-3.5" />
              {processing
                ? t('正在压缩...', 'Compressing...', 'Wird komprimiert...')
                : t(`开始压缩 (${sourceFiles.length})`, `Start Compress (${sourceFiles.length})`, `Komprimieren (${sourceFiles.length})`)}
            </button>
          )}
          {items.length > 0 && (
            <>
              <button
                onClick={downloadZip}
                className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
              >
                <Archive className="h-3.5 w-3.5" />
                {t('打包下载 ZIP', 'Download ZIP', 'Als ZIP herunterladen')}
              </button>
              <button
                onClick={clearAll}
                className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 px-2.5 py-1.5 text-xs text-rose-600 hover:bg-rose-50 dark:border-neutral-700 dark:hover:bg-rose-950/30"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {t('清空', 'Clear', 'Leeren')}
              </button>
            </>
          )}
        </div>
      </div>

      <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-neutral-300 bg-white p-8 text-center transition hover:border-blue-500 dark:border-neutral-700 dark:bg-neutral-900">
        <UploadCloud className="mb-2 h-8 w-8 text-blue-500" />
        <p className="text-sm font-medium">{processing ? t('正在压缩...', 'Compressing...', 'Wird komprimiert...') : t('点击或拖拽图片到此处（支持批量）', 'Click or drag images here (batch supported)', 'Klicken oder Bilder hierher ziehen (Stapelverarbeitung)')}</p>
        <p className="mt-1 text-xs text-neutral-500">{t('纯浏览器本地 Canvas 压缩，图片不会上传到服务器', 'Purely local browser Canvas compression — images are never uploaded', 'Rein lokale Browser-Canvas-Komprimierung – Bilder werden nie hochgeladen')}</p>
        <input
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => {
            handleFileSelect(e.target.files)
            e.target.value = ''
          }}
        />
      </label>

      {items.length > 0 && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((it) => {
            const ratio = it.origSize > 0 ? Math.round(((it.origSize - it.compSize) / it.origSize) * 100) : 0
            return (
              <div key={it.id} className="flex items-center gap-3 rounded-xl border border-neutral-200 bg-white p-3 dark:border-neutral-800 dark:bg-neutral-900">
                <img
                  src={it.url}
                  alt={it.name}
                  onClick={() => setPreviewUrl(it.url)}
                  title={t('点击放大预览', 'Click to zoom', 'Zum Vergrößern klicken')}
                  className="h-14 w-14 cursor-zoom-in rounded-lg object-cover bg-neutral-100 dark:bg-neutral-800"
                />
                <div className="min-w-0 flex-1 text-xs">
                  <p className="truncate font-medium">{it.name}</p>
                  <p className="mt-0.5 text-neutral-500">{it.width}×{it.height}</p>
                  <p className="mt-0.5">
                    <span className="text-neutral-400 line-through">{formatBytes(it.origSize)}</span>
                    {' → '}
                    <span className="font-medium text-emerald-600 dark:text-emerald-400">{formatBytes(it.compSize)}</span>
                    <span className="ml-1.5 rounded bg-emerald-500/10 px-1.5 py-0.5 text-[10px] text-emerald-600 dark:text-emerald-400">
                      {ratio >= 0 ? `-${ratio}%` : `+${Math.abs(ratio)}%`}
                    </span>
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <a
                    href={it.url}
                    download={it.name}
                    className="rounded-lg border border-neutral-200 p-2 hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-800"
                    title={t('下载', 'Download', 'Herunterladen')}
                  >
                    <Download className="h-4 w-4" />
                  </a>
                  <button
                    type="button"
                    onClick={() => removeItem(it.id)}
                    className="rounded-lg border border-neutral-200 p-2 text-rose-600 hover:bg-rose-50 dark:border-neutral-700 dark:hover:bg-rose-950/30"
                    title={t('删除', 'Delete', 'Löschen')}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <div className="rounded-xl border border-neutral-200/80 bg-neutral-50/80 p-3.5 text-xs text-neutral-600 dark:border-neutral-800 dark:bg-neutral-900/50 dark:text-neutral-400">
        <p className="font-medium text-neutral-800 dark:text-neutral-200">{t('使用说明', 'Usage Guide', 'Bedienungsanleitung')}</p>
        <p className="mt-1">{t('适合网页配图、文档插图等场景快速减小图片体积。支持调整压缩质量、限制最大宽度、转换为 WebP/JPEG/PNG 并一键打包下载。', 'Ideal for quickly reducing image file sizes for web graphics and documents. Supports quality adjustment, max width limits, WebP/JPEG/PNG conversion, and one-click ZIP download.', 'Ideal zum schnellen Verkleinern von Bildern für Webgrafiken und Dokumente. Unterstützt Qualitätsanpassung, maximale Breite, WebP/JPEG/PNG-Konvertierung und Ein-Klick-ZIP-Download.')}</p>
      </div>

      {previewUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={() => setPreviewUrl(null)}
        >
          <button
            type="button"
            onClick={() => setPreviewUrl(null)}
            className="absolute right-4 top-4 rounded-full bg-white/15 p-2 text-white hover:bg-white/25"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={previewUrl}
            alt="preview zoomed"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] max-w-[90vw] rounded-lg object-contain shadow-2xl"
          />
        </div>
      )}
    </div>
  )
}
