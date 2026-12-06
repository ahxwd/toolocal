import { useState } from 'react'
import { X } from 'lucide-react'
import { ToolCard, CopyButton, btnPrimary, textareaCls } from '../components/ToolLayout'
import { useI18n } from '../i18n'

export function ImageBase64Tool() {
  const { t } = useI18n()
  const [dataUrl, setDataUrl] = useState('')
  const [b64Input, setB64Input] = useState('')
  const [zoomed, setZoomed] = useState(false)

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
      title={t('图片与 Base64 互转', 'Image & Base64 Converter', 'Bild & Base64 Konverter')}
      description={t('纯本地处理：图片文件转 Base64 编码，或将 Base64 字符串还原为图片预览下载', 'Purely local: convert image files to Base64 or decode Base64 strings back to downloadable images', 'Rein lokal: Bilddateien in Base64 umwandeln oder Base64-Strings als Bild vorschauen und herunterladen')}
      guide={
        <div className="space-y-1">
          <p>• <strong>{t('适合做什么', 'Best for', 'Ideal für')}</strong>：{t('将小图标、Logo 转为 Data URI 内嵌到 CSS/HTML 中，或将接口返回的 Base64 图片字符串还原为可视图片。', 'Convert small icons or logos into Data URIs for CSS/HTML embedding, or decode Base64 image strings from APIs into visible images.', 'Kleine Icons oder Logos als Data-URI in CSS/HTML einbetten oder Base64-Bildstrings aus APIs wieder als sichtbares Bild darstellen.')}</p>
          <p>• <strong>{t('怎么用', 'How to use', 'Anleitung')}</strong>：{t('左侧选择本地图片即可生成 Base64 编码；右侧粘贴 Base64 字符串（支持带或不带 data:image/... 前缀）即可实时预览并下载图片。', 'Select a local image on the left to generate Base64; paste a Base64 string on the right (with or without data:image/... prefix) to preview and download.', 'Links ein lokales Bild wählen, um Base64 zu erzeugen; rechts einen Base64-String einfügen (mit oder ohne data:image/...-Präfix), um ihn live anzuzeigen und herunterzuladen.')}</p>
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-sm font-semibold">{t('1. 图片转 Base64', '1. Image to Base64', '1. Bild zu Base64')}</h3>
          <div className="flex min-h-9 flex-wrap items-center justify-between gap-2">
            <input
              type="file"
              accept="image/*"
              onChange={(e) => handleFile(e.target.files?.[0])}
              className="min-w-0 flex-1 text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-indigo-700 hover:file:bg-indigo-100 dark:text-slate-300"
            />
            <CopyButton text={dataUrl} label={t('复制 DataURL', 'Copy DataURL', 'DataURL kopieren')} />
          </div>
          <textarea
            value={dataUrl}
            readOnly
            placeholder={t('选择图片后将在此生成 Base64...', 'Base64 output will appear here after selecting an image...', 'Base64-Ausgabe erscheint hier nach Auswahl eines Bildes...')}
            className={`${textareaCls} h-48 resize-none overflow-y-auto`}
          />
        </div>

        <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-sm font-semibold">{t('2. Base64 转图片', '2. Base64 to Image', '2. Base64 zu Bild')}</h3>
          <div className="flex min-h-9 items-center justify-between gap-2">
            <span className="text-xs text-slate-500">{t('粘贴 Base64 字符串，下方将自动生成图片预览', 'Paste Base64 string to preview image below', 'Base64-String einfügen für Bildvorschau unten')}</span>
          </div>
          <textarea
            value={b64Input}
            onChange={(e) => setB64Input(e.target.value)}
            placeholder={t('粘贴 Base64 字符串（支持带或不带 data:image/... 前缀）...', 'Paste Base64 string (with or without data:image/... prefix)...', 'Base64-String einfügen (mit oder ohne data:image/...-Präfix)...')}
            className={`${textareaCls} h-48 resize-none overflow-y-auto`}
          />
        </div>
      </div>

      {previewSrc && (
        <div className="mt-6 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex w-full items-center justify-between gap-2">
            <h3 className="text-sm font-semibold">{t('Base64 转图片结果', 'Decoded Image Result', 'Dekodiertes Bild')}</h3>
            <a href={previewSrc} download="decoded-image.png" className={btnPrimary}>
              {t('下载图片', 'Download Image', 'Bild herunterladen')}
            </a>
          </div>
          <div className="flex w-full justify-center">
            <img
              src={previewSrc}
              alt="preview"
              onClick={() => setZoomed(true)}
              title={t('点击放大预览', 'Click to zoom', 'Zum Vergrößern klicken')}
              className="h-48 w-full max-w-sm cursor-zoom-in rounded-lg border border-slate-200 bg-slate-50 object-contain dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
        </div>
      )}

      {zoomed && previewSrc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={() => setZoomed(false)}
        >
          <button
            type="button"
            onClick={() => setZoomed(false)}
            className="absolute right-4 top-4 rounded-full bg-white/15 p-2 text-white hover:bg-white/25"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={previewSrc}
            alt="preview zoomed"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] max-w-[90vw] rounded-lg object-contain shadow-2xl"
          />
        </div>
      )}
    </ToolCard>
  )
}
