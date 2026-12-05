import { useRef, useState } from 'react'
import { QRCodeCanvas } from 'qrcode.react'
import { ToolCard, btnPrimary, textareaCls } from '../components/ToolLayout'

export function QrCodeTool() {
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
      title="二维码生成"
      description="将文本或链接实时生成高清二维码并支持下载"
      guide={
        <div className="space-y-1">
          <p>• <strong>适合做什么</strong>：将网址、Wi-Fi 信息、短文本或内网服务地址快速生成二维码，方便手机扫码访问。</p>
          <p>• <strong>怎么用</strong>：在左侧输入框填写文本或 URL，右侧会实时生成对应二维码，点击下载按钮即可保存为 PNG 图片。</p>
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="flex flex-col gap-3">
          <textarea
            rows={6}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="输入要生成二维码的文本或网址..."
            className={textareaCls}
          />
          <label className="flex items-center gap-3 text-sm">
            <span>尺寸: {size}px</span>
            <input type="range" min={128} max={360} value={size} onChange={(e) => setSize(Number(e.target.value))} />
          </label>
          <div className="flex flex-wrap items-center gap-4 text-sm">
            <label className="flex items-center gap-2">
              <span>容错率:</span>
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
              <span>前景色:</span>
              <input type="color" value={fgColor} onChange={(e) => setFgColor(e.target.value)} className="h-7 w-9 cursor-pointer rounded border-0 bg-transparent" />
            </label>
            <label className="flex items-center gap-1.5">
              <span>背景色:</span>
              <input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} className="h-7 w-9 cursor-pointer rounded border-0 bg-transparent" />
            </label>
          </div>
        </div>
        <div className="flex flex-col items-center justify-center gap-4 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div ref={wrapRef} className="rounded-xl p-3 shadow-xs" style={{ backgroundColor: bgColor }}>
            <QRCodeCanvas value={text || ' '} size={size} level={level} fgColor={fgColor} bgColor={bgColor} />
          </div>
          <button onClick={downloadPng} className={btnPrimary}>下载 PNG</button>
        </div>
      </div>
    </ToolCard>
  )
}
