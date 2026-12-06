import { useEffect, useMemo, useRef, useState } from 'react'
import { Download, Upload, Crop, X } from 'lucide-react'
import { ToolCard, btnPrimary, btnSecondary, inputCls, textareaCls } from '../components/ToolLayout'
import { useI18n } from '../i18n'

interface Rect {
  x: number
  y: number
  width: number
  height: number
}

export function ImageRectCropTool() {
  const { t } = useI18n()
  const [imageUrl, setImageUrl] = useState<string>('')
  const [imageName, setImageName] = useState<string>('cropped.png')
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number } | null>(null)
  const [rect, setRect] = useState<Rect>({ x: 0, y: 0, width: 1, height: 1 })
  const [jsonInput, setJsonInput] = useState<string>(
    JSON.stringify({ x: 0, y: 0, width: 1, height: 1 }, null, 2)
  )
  const [jsonError, setJsonError] = useState<string>('')
  const [isDragging, setIsDragging] = useState(false)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)

  const imgRef = useRef<HTMLImageElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const handleFile = (file: File) => {
    if (!file || (file.type && !file.type.startsWith('image/'))) return
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const w = img.naturalWidth
      const h = img.naturalHeight
      imgRef.current = img
      setNaturalSize({ w, h })
      setImageName(file.name.replace(/\.[^.]+$/, '') + '-crop.png')
      setImageUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev)
        return url
      })
      const initRect: Rect = {
        x: 0,
        y: 0,
        width: 1,
        height: 1,
      }
      setRect(initRect)
      setJsonInput(JSON.stringify(initRect, null, 2))
      setJsonError('')
    }
    img.onerror = () => URL.revokeObjectURL(url)
    img.src = url
  }

  const updateRectFromFields = (patch: Partial<Rect>) => {
    const next = { ...rect, ...patch }
    setRect(next)
    setJsonInput(JSON.stringify(next, null, 2))
    setJsonError('')
  }

  const handleJsonChange = (val: string) => {
    setJsonInput(val)
    try {
      const parsed = JSON.parse(val)
      const target = parsed?.rect && typeof parsed.rect === 'object' ? parsed.rect : parsed
      const x = Number(target.x)
      const y = Number(target.y)
      const width = Number(target.width)
      const height = Number(target.height)
      if ([x, y, width, height].some((n) => Number.isNaN(n))) {
        setJsonError(t('JSON 需包含数字类型的 x, y, width, height 字段', 'JSON must contain numeric x, y, width, height', 'JSON muss numerische x, y, width, height enthalten'))
        return
      }
      setRect({ x, y, width, height })
      setJsonError('')
    } catch {
      setJsonError(t('JSON 格式有误', 'Invalid JSON format', 'Ungültiges JSON-Format'))
    }
  }

  // 在 Canvas 上实时抠出目标区域（rect 为 0~1 归一化坐标）
  useEffect(() => {
    const canvas = canvasRef.current
    const img = imgRef.current
    if (!canvas || !img || !naturalSize) return
    if (rect.width <= 0 || rect.height <= 0) {
      const ctx = canvas.getContext('2d')
      ctx?.clearRect(0, 0, canvas.width, canvas.height)
      return
    }
    const clamp01 = (v: number) => Math.max(0, Math.min(1, v))
    const cx = clamp01(rect.x)
    const cy = clamp01(rect.y)
    const cw = Math.min(clamp01(rect.width), 1 - cx)
    const ch = Math.min(clamp01(rect.height), 1 - cy)
    const sx = cx * naturalSize.w
    const sy = cy * naturalSize.h
    const sw = cw * naturalSize.w
    const sh = ch * naturalSize.h
    const w = Math.max(1, Math.round(sw))
    const h = Math.max(1, Math.round(sh))
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, w, h)
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h)
  }, [rect, naturalSize])

  const overlayStyle = useMemo(() => {
    if (!naturalSize || naturalSize.w <= 0 || naturalSize.h <= 0) return null
    return {
      left: `${rect.x * 100}%`,
      top: `${rect.y * 100}%`,
      width: `${rect.width * 100}%`,
      height: `${rect.height * 100}%`,
    }
  }, [rect, naturalSize])

  const cropPixelSize = useMemo(() => {
    if (!naturalSize) return { w: 0, h: 0 }
    return {
      w: Math.max(0, Math.round(rect.width * naturalSize.w)),
      h: Math.max(0, Math.round(rect.height * naturalSize.h)),
    }
  }, [rect, naturalSize])

  const downloadCropped = () => {
    const canvas = canvasRef.current
    if (!canvas || rect.width <= 0 || rect.height <= 0) return
    const link = document.createElement('a')
    link.download = imageName
    link.href = canvas.toDataURL('image/png')
    link.click()
  }

  return (
    <ToolCard
      title={t('图片区域抠图', 'Image Rect Crop', 'Bildbereich-Zuschnitt')}
      description={t(
        '上传图片并输入 rect (x, y, width, height) 数值或 JSON 对象，实时预览目标框并自动抠出导出',
        'Upload an image and enter rect (x, y, width, height) values or JSON to preview and crop the target box',
        'Bild hochladen und rect (x, y, width, height) oder JSON eingeben, um den Bereich zuzuschneiden'
      )}
    >
      {/* 上传区 */}
      <label
        onDragOver={(e) => {
          e.preventDefault()
          setIsDragging(true)
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setIsDragging(false)
          if (e.dataTransfer.files?.[0]) handleFile(e.dataTransfer.files[0])
        }}
        className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border-2 border-dashed px-4 py-3 transition-colors ${
          isDragging
            ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/20'
            : 'border-neutral-300 hover:border-indigo-400 hover:bg-neutral-50 dark:border-neutral-700 dark:hover:border-indigo-500 dark:hover:bg-neutral-800/40'
        }`}
      >
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400">
            <Upload className="h-4 w-4" />
          </div>
          <div>
            <div className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
              {naturalSize
                ? t(`已加载图片：${naturalSize.w} × ${naturalSize.h} px（点击或拖拽可更换）`, `Loaded: ${naturalSize.w} × ${naturalSize.h} px (click or drop to replace)`, `Geladen: ${naturalSize.w} × ${naturalSize.h} px`)
                : t('点击选择图片，或将图片拖拽到此处', 'Click to select image, or drag & drop here', 'Klicken oder Bild hierher ziehen')}
            </div>
            <div className="text-xs text-neutral-500 dark:text-neutral-400">
              {t('纯本地 Canvas 处理，不上传服务器', 'Processed locally via Canvas, never uploaded', 'Lokal per Canvas verarbeitet')}
            </div>
          </div>
        </div>
        <span className="shrink-0 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white">
          {t('选择图片', 'Select Image', 'Bild wählen')}
        </span>
        <input
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.[0]) {
              handleFile(e.target.files[0])
              e.target.value = ''
            }
          }}
        />
      </label>

      {/* Rect 参数输入：4个数值 + JSON 双向同步 */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="flex flex-col gap-3 rounded-xl border border-neutral-200/70 bg-neutral-50/60 p-4 dark:border-neutral-800/60 dark:bg-neutral-900/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
              {t('Rect 归一化坐标 (0~1)', 'Normalized Rect (0~1)', 'Normalisiertes Rect (0~1)')}
            </span>
            {naturalSize && (
              <button
                type="button"
                onClick={() => updateRectFromFields({ x: 0, y: 0, width: 1, height: 1 })}
                className={btnSecondary}
              >
                {t('重置为全图', 'Reset Full', 'Zurücksetzen')}
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {(['x', 'y', 'width', 'height'] as const).map((field) => (
              <label key={field} className="flex flex-col gap-1 text-xs text-neutral-500">
                <span className="font-mono font-semibold">{field}</span>
                <input
                  type="number"
                  min={0}
                  max={1}
                  step="0.01"
                  value={rect[field]}
                  onChange={(e) => updateRectFromFields({ [field]: Number(e.target.value) || 0 })}
                  className={inputCls}
                />
              </label>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2 rounded-xl border border-neutral-200/70 bg-neutral-50/60 p-4 dark:border-neutral-800/60 dark:bg-neutral-900/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
              {t('JSON 对象输入（双向同步）', 'JSON Input (Two-way Sync)', 'JSON-Eingabe')}
            </span>
            {jsonError && <span className="text-xs text-rose-500">{jsonError}</span>}
          </div>
          <textarea
            rows={4}
            value={jsonInput}
            onChange={(e) => handleJsonChange(e.target.value)}
            placeholder='{"x": 100, "y": 80, "width": 300, "height": 200}'
            className={`${textareaCls} font-mono text-xs`}
          />
        </div>
      </div>

      {/* 预览与抠图结果 */}
      {imageUrl && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="flex flex-col gap-2 rounded-xl border border-neutral-200/70 p-3 dark:border-neutral-800/60">
            <div className="text-xs font-semibold text-neutral-500">
              {t('原图与目标框选预览', 'Original Image & Target Box', 'Originalbild & Zielbereich')}
            </div>
            <div className="relative inline-block max-w-full overflow-hidden rounded-lg border border-neutral-200 bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-950">
              <img
                src={imageUrl}
                alt="Original"
                onClick={() => setPreviewUrl(imageUrl)}
                title={t('点击放大预览', 'Click to zoom', 'Zum Vergrößern klicken')}
                className="block max-h-[420px] w-full cursor-zoom-in object-contain"
              />
              {overlayStyle && rect.width > 0 && rect.height > 0 && (
                <div
                  style={overlayStyle}
                  className="pointer-events-none absolute border-2 border-rose-500 bg-rose-500/15 shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]"
                />
              )}
            </div>
          </div>

          <div className="flex flex-col gap-2 rounded-xl border border-neutral-200/70 p-3 dark:border-neutral-800/60">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-500">
                <Crop className="h-3.5 w-3.5 text-indigo-500" />
                <span>
                  {t('抠图结果', 'Cropped Result', 'Ergebnis')} ({cropPixelSize.w} × {cropPixelSize.h} px)
                </span>
              </div>
              <button
                type="button"
                onClick={downloadCropped}
                disabled={rect.width <= 0 || rect.height <= 0}
                className={btnPrimary}
              >
                <Download className="h-3.5 w-3.5" />
                {t('下载 PNG', 'Download PNG', 'PNG laden')}
              </button>
            </div>
            <div className="flex min-h-[200px] items-center justify-center overflow-auto rounded-lg border border-neutral-200 bg-neutral-100 p-2 dark:border-neutral-800 dark:bg-neutral-950">
              {rect.width > 0 && rect.height > 0 ? (
                <canvas
                  ref={canvasRef}
                  onClick={() => {
                    if (canvasRef.current) setPreviewUrl(canvasRef.current.toDataURL('image/png'))
                  }}
                  title={t('点击放大预览', 'Click to zoom', 'Zum Vergrößern klicken')}
                  className="max-h-[400px] max-w-full cursor-zoom-in rounded border border-neutral-200/60 bg-white dark:border-neutral-800"
                />
              ) : (
                <span className="text-xs text-neutral-400">
                  {t('width 和 height 必须大于 0', 'width and height must be > 0', 'width und height müssen > 0 sein')}
                </span>
              )}
            </div>
          </div>
        </div>
      )}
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
    </ToolCard>
  )
}
