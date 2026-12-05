import { useMemo, useRef, useState } from 'react'
import { QRCodeCanvas } from 'qrcode.react'
import { X, ZoomIn } from 'lucide-react'
import { ToolCard, btnPrimary, textareaCls } from '../components/ToolLayout'
import { useI18n } from '../i18n'

const MAX_BYTES: Record<'L' | 'M' | 'Q' | 'H', number> = {
  L: 2953,
  M: 2331,
  Q: 1663,
  H: 1273,
}

export function QrCodeTool() {
  const { t } = useI18n()
  const [text, setText] = useState('https://toolocal.internal')
  const [size, setSize] = useState(220)
  const [level, setLevel] = useState<'L' | 'M' | 'Q' | 'H'>('M')
  const [fgColor, setFgColor] = useState('#000000')
  const [bgColor, setBgColor] = useState('#ffffff')
  const [zoomed, setZoomed] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)

  const byteLength = useMemo(() => new TextEncoder().encode(text).length, [text])
  const maxBytes = MAX_BYTES[level]
  const isOverLimit = byteLength > maxBytes

  const downloadPng = () => {
    const canvas = wrapRef.current?.querySelector('canvas')
    if (!canvas) return
    const url = canvas.toDataURL('image/png')
    const a = document.createElement('a')
    a.href = url
    a.download = 'qrcode.png'
    a.click()
  }

  return (
    <ToolCard
      title={t('二维码生成', 'QR Code Generator', 'QR-Code-Generator')}
      description={t('将文本或链接实时生成高清二维码并支持下载', 'Generate high-resolution QR codes from text or URLs in real time and download as PNG', 'Hochauflösende QR-Codes aus Text oder URLs in Echtzeit erstellen und als PNG herunterladen')}
      guide={
        <div className="space-y-1">
          <p>• <strong>{t('适合做什么', 'Use Cases', 'Anwendungsfälle')}</strong>：{t('将网址、Wi-Fi 信息、短文本或内网服务地址快速生成二维码，方便手机扫码访问。', 'Quickly turn URLs, Wi-Fi info, short text, or internal service addresses into QR codes for mobile scanning.', 'URLs, WLAN-Daten, Kurztexte oder interne Dienstadressen schnell in QR-Codes für mobiles Scannen umwandeln.')}</p>
          <p>• <strong>{t('怎么用', 'How to Use', 'Verwendung')}</strong>：{t('在左侧输入框填写文本或 URL，右侧会实时生成对应二维码，点击下载按钮即可保存为 PNG 图片。', 'Enter text or a URL on the left to generate the QR code on the right, then click Download to save as PNG.', 'Links Text oder URL eingeben, um rechts den QR-Code zu erzeugen, und zum Speichern als PNG auf Herunterladen klicken.')}</p>
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="flex flex-col gap-3">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={t('输入要生成二维码的文本或网址...', 'Enter text or URL for QR code...', 'Text oder URL für QR-Code eingeben...')}
            className={`${textareaCls} h-40 resize-none`}
          />
          <div className={`flex items-center justify-between text-xs ${isOverLimit ? 'text-rose-600 font-medium' : 'text-neutral-500'}`}>
            <span>
              {t(`当前 ${byteLength} / 最大 ${maxBytes} 字节（容错率 ${level}）`, `${byteLength} / ${maxBytes} bytes (Level ${level})`, `${byteLength} / ${maxBytes} Bytes (Stufe ${level})`)}
            </span>
            {isOverLimit && (
              <span>{t('超出上限，请精简文本或调低容错率', 'Over limit, shorten text or lower level', 'Limit überschritten')}</span>
            )}
          </div>
          <label className="flex items-center gap-3 text-sm">
            <span>{t('尺寸', 'Size', 'Größe')}: {size}px</span>
            <input type="range" min={128} max={360} value={size} onChange={(e) => setSize(Number(e.target.value))} />
          </label>
          <div className="flex flex-wrap items-center gap-4 text-sm">
            <label className="flex items-center gap-2">
              <span>{t('容错率', 'Error Correction', 'Fehlerkorrektur')}:</span>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value as any)}
                className="rounded-lg border border-neutral-200 bg-white px-2 py-1 text-xs dark:border-neutral-700 dark:bg-neutral-800"
              >
                <option value="L">L (7%)</option>
                <option value="M">M (15%)</option>
                <option value="Q">Q (25%)</option>
                <option value="H">H (30%)</option>
              </select>
            </label>
            <label className="flex items-center gap-1.5">
              <span>{t('前景色', 'Foreground', 'Vordergrund')}:</span>
              <input type="color" value={fgColor} onChange={(e) => setFgColor(e.target.value)} className="h-7 w-9 cursor-pointer rounded border-0 bg-transparent" />
            </label>
            <label className="flex items-center gap-1.5">
              <span>{t('背景色', 'Background', 'Hintergrund')}:</span>
              <input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} className="h-7 w-9 cursor-pointer rounded border-0 bg-transparent" />
            </label>
          </div>
        </div>
        <div className="flex flex-col items-center justify-center gap-4 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          {isOverLimit ? (
            <div className="flex h-[220px] w-[220px] items-center justify-center rounded-xl border border-dashed border-rose-300 bg-rose-50/50 p-4 text-center text-xs text-rose-600 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
              {t(`内容已超过当前容错率 (${level}) 最大 ${maxBytes} 字节限制，无法生成`, `Exceeds ${maxBytes} bytes limit for level ${level}`, `Überschreitet ${maxBytes} Bytes`)}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setZoomed(true)}
              title={t('点击放大二维码方便手机扫码', 'Click to zoom in for mobile scanning', 'Zum Vergrößern klicken')}
              className="group relative cursor-zoom-in rounded-xl p-3 shadow-xs transition hover:ring-2 hover:ring-indigo-500/40"
              style={{ backgroundColor: bgColor }}
            >
              <div ref={wrapRef}>
                <QRCodeCanvas value={text || ' '} size={size} level={level} fgColor={fgColor} bgColor={bgColor} />
              </div>
              <span className="absolute right-2 bottom-2 flex items-center gap-1 rounded-md bg-black/60 px-1.5 py-0.5 text-[10px] text-white opacity-0 transition group-hover:opacity-100">
                <ZoomIn className="h-3 w-3" />
                {t('放大', 'Zoom', 'Zoom')}
              </span>
            </button>
          )}
          <button onClick={downloadPng} disabled={isOverLimit} className={btnPrimary}>{t('下载 PNG', 'Download PNG', 'PNG herunterladen')}</button>
        </div>
      </div>

      {zoomed && !isOverLimit && (
        <div
          onClick={() => setZoomed(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex flex-col items-center gap-3 rounded-2xl bg-white p-6 shadow-2xl dark:bg-neutral-900"
          >
            <button
              type="button"
              onClick={() => setZoomed(false)}
              className="absolute top-3 right-3 rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700 dark:hover:bg-neutral-800 dark:hover:text-neutral-200"
              title={t('关闭', 'Close', 'Schließen')}
            >
              <X className="h-5 w-5" />
            </button>
            <div className="rounded-xl p-4" style={{ backgroundColor: bgColor }}>
              <QRCodeCanvas
                value={text || ' '}
                size={
                  typeof window !== 'undefined'
                    ? Math.max(280, Math.min(760, window.innerWidth - 64, window.innerHeight - 140))
                    : 720
                }
                level={level}
                fgColor={fgColor}
                bgColor={bgColor}
                marginSize={4}
              />
            </div>
            <p className="text-xs text-neutral-500">
              {t('请使用手机扫描二维码（点击空白处关闭）', 'Scan with your phone (click outside to close)', 'Mit dem Handy scannen')}
            </p>
          </div>
        </div>
      )}
    </ToolCard>
  )
}
