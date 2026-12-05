import { useRef, useState } from 'react'
import { QRCodeCanvas } from 'qrcode.react'
import { ToolCard, btnPrimary, textareaCls } from '../components/ToolLayout'
import { useI18n } from '../i18n'

export function QrCodeTool() {
  const { t } = useI18n()
  const [text, setText] = useState('https://toolocal.internal')
  const [size, setSize] = useState(220)
  const [level, setLevel] = useState<'L' | 'M' | 'Q' | 'H'>('M')
  const [fgColor, setFgColor] = useState('#000000')
  const [bgColor, setBgColor] = useState('#ffffff')
  const wrapRef = useRef<HTMLDivElement>(null)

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
            rows={6}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={t('输入要生成二维码的文本或网址...', 'Enter text or URL for QR code...', 'Text oder URL für QR-Code eingeben...')}
            className={textareaCls}
          />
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
          <div ref={wrapRef} className="rounded-xl p-3 shadow-xs" style={{ backgroundColor: bgColor }}>
            <QRCodeCanvas value={text || ' '} size={size} level={level} fgColor={fgColor} bgColor={bgColor} />
          </div>
          <button onClick={downloadPng} className={btnPrimary}>{t('下载 PNG', 'Download PNG', 'PNG herunterladen')}</button>
        </div>
      </div>
    </ToolCard>
  )
}
