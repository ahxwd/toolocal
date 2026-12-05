import { useState } from 'react'
import { ToolCard, CopyButton, btnPrimary, textareaCls } from '../components/ToolLayout'

export function ImageBase64Tool() {
  const [dataUrl, setDataUrl] = useState('')
  const [b64Input, setB64Input] = useState('')

  const handleFile = (file?: File) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDataUrl(reader.result)
      }
    }
    reader.readAsDataURL(file)
  }

  const previewSrc = b64Input.trim()
    ? b64Input.trim().startsWith('data:image')
      ? b64Input.trim()
      : `data:image/png;base64,${b64Input.trim()}`
    : ''

  return (
    <ToolCard
      title="图片与 Base64 互转"
      description="纯本地处理：图片文件转 Base64 编码，或将 Base64 字符串还原为图片预览下载"
      guide={
        <div className="space-y-1">
          <p>• <strong>适合做什么</strong>：将小图标、Logo 转为 Data URI 内嵌到 CSS/HTML 中，或将接口返回的 Base64 图片字符串还原为可视图片。</p>
          <p>• <strong>怎么用</strong>：左侧选择本地图片即可生成 Base64 编码；右侧粘贴 Base64 字符串（支持带或不带 <code>data:image/...</code> 前缀）即可实时预览并下载图片。</p>
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-sm font-semibold">1. 图片转 Base64</h3>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => handleFile(e.target.files?.[0])}
            className="text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-indigo-700 hover:file:bg-indigo-100 dark:text-slate-300"
          />
          <div className="flex justify-end">
            <CopyButton text={dataUrl} label="复制 DataURL" />
          </div>
          <textarea
            rows={8}
            value={dataUrl}
            readOnly
            placeholder="选择图片后将在此生成 Base64..."
            className={textareaCls}
          />
        </div>

        <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-sm font-semibold">2. Base64 转图片</h3>
          <textarea
            rows={6}
            value={b64Input}
            onChange={(e) => setB64Input(e.target.value)}
            placeholder="粘贴 Base64 字符串（支持带或不带 data:image/... 前缀）..."
            className={textareaCls}
          />
          {previewSrc && (
            <div className="flex flex-col items-start gap-3">
              <img src={previewSrc} alt="preview" className="max-h-48 rounded-lg border border-slate-200 object-contain dark:border-slate-700" />
              <a href={previewSrc} download="decoded-image.png" className={btnPrimary}>
                下载图片
              </a>
            </div>
          )}
        </div>
      </div>
    </ToolCard>
  )
}
