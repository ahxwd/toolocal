import { useEffect, useState } from 'react'
import { Monitor, Globe, Image as ImageIcon, Upload, Trash2, RefreshCw } from 'lucide-react'
import { ToolCard, CopyButton } from '../components/ToolLayout'

interface BrowserInfo {
  name: string
  version: string
  engine: string
  os: string
  userAgent: string
  language: string
  platform: string
  cores: string
  cookieEnabled: boolean
  onLine: boolean
}

interface ScreenInfo {
  screenWidth: number
  screenHeight: number
  availWidth: number
  availHeight: number
  viewportWidth: number
  viewportHeight: number
  dpr: number
  physicalWidth: number
  physicalHeight: number
  colorDepth: number
  orientation: string
}

interface UploadedImageInfo {
  id: string
  name: string
  size: number
  type: string
  width: number
  height: number
  aspectRatio: string
  megapixels: string
  previewUrl: string
}

function parseBrowserInfo(): BrowserInfo {
  const ua = navigator.userAgent
  let name = '未知浏览器'
  let version = '-'
  let engine = '未知'
  let os = '未知系统'

  // 识别操作系统
  if (/Windows NT 10\.0/.test(ua)) os = 'Windows 10 / 11'
  else if (/Windows NT 6\.3/.test(ua)) os = 'Windows 8.1'
  else if (/Windows NT 6\.2/.test(ua)) os = 'Windows 8'
  else if (/Windows NT 6\.1/.test(ua)) os = 'Windows 7'
  else if (/Mac OS X ([\d_]+)/.test(ua)) {
    const m = ua.match(/Mac OS X ([\d_]+)/)
    os = `macOS ${m ? m[1].replace(/_/g, '.') : ''}`
  } else if (/Android ([\d.]+)/.test(ua)) {
    const m = ua.match(/Android ([\d.]+)/)
    os = `Android ${m ? m[1] : ''}`
  } else if (/iPhone OS ([\d_]+)|iPad; CPU OS ([\d_]+)/.test(ua)) {
    const m = ua.match(/(?:iPhone OS|CPU OS) ([\d_]+)/)
    os = `iOS ${m ? m[1].replace(/_/g, '.') : ''}`
  } else if (/Linux/.test(ua)) {
    os = 'Linux'
  }

  // 识别浏览器及版本（注意顺序：Edge/OPR 在 Chrome 之前）
  const edgeMatch = ua.match(/Edg(?:e|A|iOS)?\/([\d.]+)/)
  const oprMatch = ua.match(/(?:OPR|Opera)\/([\d.]+)/)
  const firefoxMatch = ua.match(/Firefox\/([\d.]+)/)
  const chromeMatch = ua.match(/(?:Chrome|CriOS)\/([\d.]+)/)
  const safariMatch = ua.match(/Version\/([\d.]+).*Safari/)

  if (edgeMatch) {
    name = 'Microsoft Edge'
    version = edgeMatch[1]
    engine = 'Blink'
  } else if (oprMatch) {
    name = 'Opera'
    version = oprMatch[1]
    engine = 'Blink'
  } else if (firefoxMatch) {
    name = 'Mozilla Firefox'
    version = firefoxMatch[1]
    engine = 'Gecko'
  } else if (chromeMatch && !/Safari/.test(ua) === false) {
    name = 'Google Chrome'
    version = chromeMatch[1]
    engine = 'Blink'
  } else if (safariMatch) {
    name = 'Apple Safari'
    version = safariMatch[1]
    engine = 'WebKit'
  }

  return {
    name,
    version,
    engine,
    os,
    userAgent: ua,
    language: navigator.language || '-',
    platform: navigator.platform || '-',
    cores: navigator.hardwareConcurrency ? `${navigator.hardwareConcurrency} 核` : '-',
    cookieEnabled: navigator.cookieEnabled,
    onLine: navigator.onLine,
  }
}

function getScreenInfo(): ScreenInfo {
  const dpr = window.devicePixelRatio || 1
  const sw = window.screen.width
  const sh = window.screen.height
  return {
    screenWidth: sw,
    screenHeight: sh,
    availWidth: window.screen.availWidth,
    availHeight: window.screen.availHeight,
    viewportWidth: window.innerWidth,
    viewportHeight: window.innerHeight,
    dpr,
    physicalWidth: Math.round(sw * dpr),
    physicalHeight: Math.round(sh * dpr),
    colorDepth: window.screen.colorDepth,
    orientation: window.screen.orientation?.type || '-',
  }
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b)
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export function BrowserScreenImageTool() {
  const [browserInfo, setBrowserInfo] = useState<BrowserInfo>(() => parseBrowserInfo())
  const [screenInfo, setScreenInfo] = useState<ScreenInfo>(() => getScreenInfo())
  const [images, setImages] = useState<UploadedImageInfo[]>([])
  const [isDragging, setIsDragging] = useState(false)

  useEffect(() => {
    const handleResize = () => {
      setScreenInfo(getScreenInfo())
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  useEffect(() => {
    return () => {
      images.forEach((img) => URL.revokeObjectURL(img.previewUrl))
    }
  }, [images])

  const processFiles = (files: FileList | File[]) => {
    const fileArray = Array.from(files).filter((f) => f.type.startsWith('image/'))
    fileArray.forEach((file) => {
      const previewUrl = URL.createObjectURL(file)
      const img = new Image()
      img.onload = () => {
        const w = img.naturalWidth
        const h = img.naturalHeight
        const divisor = gcd(w, h) || 1
        const ratioW = w / divisor
        const ratioH = h / divisor
        const megapixels = ((w * h) / 1_000_000).toFixed(2)
        const item: UploadedImageInfo = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          name: file.name,
          size: file.size,
          type: file.type || '未知',
          width: w,
          height: h,
          aspectRatio: `${ratioW}:${ratioH}`,
          megapixels,
          previewUrl,
        }
        setImages((prev) => [item, ...prev])
      }
      img.onerror = () => {
        URL.revokeObjectURL(previewUrl)
      }
      img.src = previewUrl
    })
  }

  const removeImage = (id: string) => {
    setImages((prev) => {
      const target = prev.find((i) => i.id === id)
      if (target) URL.revokeObjectURL(target.previewUrl)
      return prev.filter((i) => i.id !== id)
    })
  }

  const clearImages = () => {
    images.forEach((i) => URL.revokeObjectURL(i.previewUrl))
    setImages([])
  }

  const browserSummaryText = [
    `浏览器: ${browserInfo.name} ${browserInfo.version}`,
    `内核: ${browserInfo.engine}`,
    `操作系统: ${browserInfo.os}`,
    `语言: ${browserInfo.language}`,
    `User-Agent: ${browserInfo.userAgent}`,
  ].join('\n')

  const screenSummaryText = [
    `屏幕分辨率: ${screenInfo.screenWidth} × ${screenInfo.screenHeight}`,
    `可用区域: ${screenInfo.availWidth} × ${screenInfo.availHeight}`,
    `浏览器视口: ${screenInfo.viewportWidth} × ${screenInfo.viewportHeight}`,
    `设备像素比 (DPR): ${screenInfo.dpr}`,
    `物理像素估算: ${screenInfo.physicalWidth} × ${screenInfo.physicalHeight}`,
    `色彩深度: ${screenInfo.colorDepth} bit`,
  ].join('\n')

  return (
    <ToolCard
      title="浏览器 / 屏幕 / 图片分辨率"
      description="纯本地检测：获取当前浏览器版本与环境信息、屏幕及视口分辨率，以及上传图片获取真实像素分辨率"
      guide={
        <div className="space-y-1">
          <p>• <strong>浏览器信息</strong>：自动解析当前浏览器的名称、版本号、渲染引擎、操作系统及完整 User-Agent。</p>
          <p>• <strong>屏幕分辨率</strong>：实时展示显示器逻辑分辨率、DPR 缩放比、物理像素估算及浏览器视口大小（调整窗口大小时自动更新）。</p>
          <p>• <strong>图片分辨率</strong>：支持点击或拖拽上传多张图片，纯本地解析图片的真实宽高像素、宽高比、百万像素数与文件大小。</p>
        </div>
      }
    >
      <div className="space-y-6">
        {/* 浏览器与屏幕信息两栏 */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* 1. 浏览器版本信息 */}
          <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Globe className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                <h3 className="text-sm font-semibold">1. 浏览器版本信息</h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setBrowserInfo(parseBrowserInfo())}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  刷新
                </button>
                <CopyButton text={browserSummaryText} label="复制信息" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-sm">
              <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800/60">
                <div className="text-xs text-slate-500 dark:text-slate-400">浏览器</div>
                <div className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">{browserInfo.name}</div>
              </div>
              <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800/60">
                <div className="text-xs text-slate-500 dark:text-slate-400">版本号</div>
                <div className="mt-0.5 font-mono font-semibold text-indigo-600 dark:text-indigo-400">{browserInfo.version}</div>
              </div>
              <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800/60">
                <div className="text-xs text-slate-500 dark:text-slate-400">操作系统</div>
                <div className="mt-0.5 font-medium text-slate-800 dark:text-slate-200">{browserInfo.os}</div>
              </div>
              <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800/60">
                <div className="text-xs text-slate-500 dark:text-slate-400">渲染引擎 / 线程</div>
                <div className="mt-0.5 font-medium text-slate-800 dark:text-slate-200">
                  {browserInfo.engine} · {browserInfo.cores}
                </div>
              </div>
              <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800/60">
                <div className="text-xs text-slate-500 dark:text-slate-400">系统语言</div>
                <div className="mt-0.5 font-medium text-slate-800 dark:text-slate-200">{browserInfo.language}</div>
              </div>
              <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800/60">
                <div className="text-xs text-slate-500 dark:text-slate-400">Cookie / 网络</div>
                <div className="mt-0.5 font-medium text-slate-800 dark:text-slate-200">
                  {browserInfo.cookieEnabled ? 'Cookie 已启用' : 'Cookie 禁用'} · {browserInfo.onLine ? '在线' : '离线'}
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-700 dark:bg-slate-800/40">
              <div className="mb-1 flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">User-Agent</span>
                <CopyButton text={browserInfo.userAgent} label="复制 UA" />
              </div>
              <p className="break-all font-mono text-xs text-slate-700 dark:text-slate-300">{browserInfo.userAgent}</p>
            </div>
          </div>

          {/* 2. 屏幕分辨率信息 */}
          <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Monitor className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <h3 className="text-sm font-semibold">2. 屏幕分辨率信息</h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setScreenInfo(getScreenInfo())}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  刷新
                </button>
                <CopyButton text={screenSummaryText} label="复制信息" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-sm">
              <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800/60">
                <div className="text-xs text-slate-500 dark:text-slate-400">屏幕分辨率 (逻辑)</div>
                <div className="mt-0.5 font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                  {screenInfo.screenWidth} × {screenInfo.screenHeight}
                </div>
              </div>
              <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800/60">
                <div className="text-xs text-slate-500 dark:text-slate-400">物理像素估算 (× DPR)</div>
                <div className="mt-0.5 font-mono font-semibold text-slate-900 dark:text-slate-100">
                  {screenInfo.physicalWidth} × {screenInfo.physicalHeight}
                </div>
              </div>
              <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800/60">
                <div className="text-xs text-slate-500 dark:text-slate-400">浏览器视口 (Viewport)</div>
                <div className="mt-0.5 font-mono font-medium text-slate-800 dark:text-slate-200">
                  {screenInfo.viewportWidth} × {screenInfo.viewportHeight}
                </div>
              </div>
              <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800/60">
                <div className="text-xs text-slate-500 dark:text-slate-400">可用工作区</div>
                <div className="mt-0.5 font-mono font-medium text-slate-800 dark:text-slate-200">
                  {screenInfo.availWidth} × {screenInfo.availHeight}
                </div>
              </div>
              <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800/60">
                <div className="text-xs text-slate-500 dark:text-slate-400">设备像素比 (DPR)</div>
                <div className="mt-0.5 font-mono font-medium text-slate-800 dark:text-slate-200">{screenInfo.dpr}</div>
              </div>
              <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800/60">
                <div className="text-xs text-slate-500 dark:text-slate-400">色彩深度 / 方向</div>
                <div className="mt-0.5 font-medium text-slate-800 dark:text-slate-200">
                  {screenInfo.colorDepth} bit · {screenInfo.orientation}
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-dashed border-slate-200 p-2.5 text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
              提示：调整浏览器窗口大小时，“浏览器视口”数值会实时自动更新。
            </div>
          </div>
        </div>

        {/* 3. 图片上传获取分辨率 */}
        <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ImageIcon className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              <h3 className="text-sm font-semibold">3. 图片上传获取分辨率</h3>
            </div>
            {images.length > 0 && (
              <button
                type="button"
                onClick={clearImages}
                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-xs text-rose-600 hover:bg-rose-50 dark:border-rose-900/50 dark:text-rose-400 dark:hover:bg-rose-950/40"
              >
                <Trash2 className="h-3.5 w-3.5" />
                清空列表 ({images.length})
              </button>
            )}
          </div>

          <label
            onDragOver={(e) => {
              e.preventDefault()
              setIsDragging(true)
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault()
              setIsDragging(false)
              if (e.dataTransfer.files?.length) {
                processFiles(e.dataTransfer.files)
              }
            }}
            className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-6 text-center transition-colors ${
              isDragging
                ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/20'
                : 'border-slate-300 hover:border-indigo-400 hover:bg-slate-50 dark:border-slate-700 dark:hover:border-indigo-500 dark:hover:bg-slate-800/40'
            }`}
          >
            <Upload className="h-6 w-6 text-slate-400" />
            <div className="text-sm font-medium text-slate-700 dark:text-slate-200">
              点击选择图片，或将图片拖拽到此处
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              支持 PNG、JPG、WebP、GIF、SVG 等常见格式，支持多选，纯本地解析不上传服务器
            </div>
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files?.length) {
                  processFiles(e.target.files)
                  e.target.value = ''
                }
              }}
            />
          </label>

          {images.length > 0 && (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {images.map((img) => (
                <div
                  key={img.id}
                  className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/50"
                >
                  <img
                    src={img.previewUrl}
                    alt={img.name}
                    className="h-16 w-16 shrink-0 rounded-lg border border-slate-200 bg-white object-contain dark:border-slate-700 dark:bg-slate-900"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="truncate text-sm font-medium text-slate-900 dark:text-slate-100" title={img.name}>
                      {img.name}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                      <span className="font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                        {img.width} × {img.height} px
                      </span>
                      <span className="text-slate-500 dark:text-slate-400">比例 {img.aspectRatio}</span>
                      <span className="text-slate-500 dark:text-slate-400">{img.megapixels} MP</span>
                      <span className="text-slate-500 dark:text-slate-400">{formatBytes(img.size)}</span>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <CopyButton text={`${img.width}x${img.height}`} label="复制" />
                    <button
                      type="button"
                      onClick={() => removeImage(img.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-rose-600 dark:hover:bg-slate-700 dark:hover:text-rose-400"
                      title="移除"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </ToolCard>
  )
}
