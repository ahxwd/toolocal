import { useMemo, useRef, useState } from 'react'
import { marked } from 'marked'
import { Check, Code2, Copy, Download, Eye, FileCode2, FileUp, ListTree, Sparkles, Trash2 } from 'lucide-react'
import { useI18n } from '../i18n'

const SAMPLE_MD = `# Markdown 转 HTML 示例

这是一个**纯浏览器本地运行**的 Markdown 转 HTML 工具，无需上传任何数据到服务器。

## 支持的特性

- **GFM 语法**：支持表格、任务列表、删除线、代码块
- **实时预览**：左侧编辑 Markdown，右侧即时查看 HTML 源码或渲染效果
- **完整文档导出**：可选择导出 HTML 片段或带基础样式的完整 \`<!DOCTYPE html>\` 文档

### 任务列表
- [x] 解析 Markdown 标题与列表
- [x] 支持 \`行内代码\` 与多行代码块
- [ ] 一键复制或下载 \`.html\` 文件

### 表格示例

| 工具名称 | 运行方式 | 隐私安全 |
| :--- | :---: | ---: |
| Markdown 转 HTML | 纯前端 | 100% 本地 |
| 批量重命名 | 纯前端 | 100% 本地 |
| ZIP 打包工具 | 纯前端 | 100% 本地 |

\`\`\`javascript
function greet(name) {
  return \`Hello, \${name}!\`;
}
console.log(greet('Toolocal'));
\`\`\`

> 提示：点击右上角「下载 HTML」即可直接保存为网页文件。
`

function wrapHtmlDocument(bodyHtml: string): string {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Markdown Export</title>
  <style>
    body {
      max-width: 820px;
      margin: 40px auto;
      padding: 0 20px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      line-height: 1.7;
      color: #1e293b;
    }
    h1, h2, h3, h4 { margin-top: 1.5em; margin-bottom: 0.5em; font-weight: 600; }
    h1 { font-size: 1.875rem; border-bottom: 1px solid #e2e8f0; padding-bottom: 0.3em; }
    h2 { font-size: 1.5rem; border-bottom: 1px solid #e2e8f0; padding-bottom: 0.25em; }
    code { background: #f1f5f9; padding: 0.15em 0.4em; border-radius: 4px; font-size: 0.9em; }
    pre { background: #0f172a; color: #e2e8f0; padding: 14px 16px; border-radius: 8px; overflow-x: auto; }
    pre code { background: none; padding: 0; color: inherit; }
    blockquote { margin: 1em 0; padding: 0.5em 1em; border-left: 4px solid #3b82f6; background: #f8fafc; color: #475569; }
    table { border-collapse: collapse; width: 100%; margin: 1em 0; }
    th, td { border: 1px solid #cbd5e1; padding: 8px 12px; text-align: left; }
    th { background: #f8fafc; font-weight: 600; }
    img { max-width: 100%; height: auto; }
  </style>
</head>
<body>
${bodyHtml}
</body>
</html>`
}

export function MarkdownHtmlTool() {
  const { t } = useI18n()
  const [markdown, setMarkdown] = useState(SAMPLE_MD)
  const [viewMode, setViewMode] = useState<'code' | 'preview'>('code')
  const [gfm, setGfm] = useState(true)
  const [breaks, setBreaks] = useState(false)
  const [fullDoc, setFullDoc] = useState(false)
  const [copied, setCopied] = useState(false)
  const [showOutline, setShowOutline] = useState(true)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const leftRef = useRef<HTMLTextAreaElement>(null)
  const rightCodeRef = useRef<HTMLTextAreaElement>(null)
  const rightPreviewRef = useRef<HTMLDivElement>(null)
  const syncSourceRef = useRef<'left' | 'right' | null>(null)

  const headings = useMemo(() => {
    const lines = markdown.split('\n')
    const list: { id: number; level: number; text: string; lineIndex: number }[] = []
    let inFence = false
    lines.forEach((line, idx) => {
      if (/^\s*(```|~~~)/.test(line)) {
        inFence = !inFence
        return
      }
      if (inFence) return
      const m = line.match(/^(#{1,6})\s+(.+?)\s*#*\s*$/)
      if (m) {
        list.push({ id: list.length, level: m[1].length, text: m[2], lineIndex: idx })
      }
    })
    return list
  }, [markdown])

  const syncScroll = (source: 'left' | 'right') => {
    if (syncSourceRef.current && syncSourceRef.current !== source) {
      syncSourceRef.current = null
      return
    }
    const leftEl = leftRef.current
    const rightEl = viewMode === 'code' ? rightCodeRef.current : rightPreviewRef.current
    if (!leftEl || !rightEl) return
    const src = source === 'left' ? leftEl : rightEl
    const dst = source === 'left' ? rightEl : leftEl
    const srcMax = src.scrollHeight - src.clientHeight
    const dstMax = dst.scrollHeight - dst.clientHeight
    if (srcMax <= 0 || dstMax <= 0) return
    syncSourceRef.current = source
    dst.scrollTop = (src.scrollTop / srcMax) * dstMax
  }

  const jumpToHeading = (headingIndex: number, lineIndex: number) => {
    const leftEl = leftRef.current
    if (leftEl) {
      const totalLines = Math.max(1, markdown.split('\n').length)
      const maxScroll = Math.max(0, leftEl.scrollHeight - leftEl.clientHeight)
      leftEl.scrollTop = (lineIndex / totalLines) * maxScroll
    }
    if (viewMode === 'preview' && rightPreviewRef.current) {
      const els = rightPreviewRef.current.querySelectorAll('h1, h2, h3, h4, h5, h6')
      const target = els[headingIndex] as HTMLElement | undefined
      if (target) {
        rightPreviewRef.current.scrollTop = target.offsetTop - rightPreviewRef.current.offsetTop
      }
    } else if (viewMode === 'code' && rightCodeRef.current && leftEl) {
      const maxLeft = Math.max(1, leftEl.scrollHeight - leftEl.clientHeight)
      const maxRight = Math.max(0, rightCodeRef.current.scrollHeight - rightCodeRef.current.clientHeight)
      rightCodeRef.current.scrollTop = (leftEl.scrollTop / maxLeft) * maxRight
    }
  }

  const bodyHtml = useMemo(() => {
    try {
      return marked.parse(markdown, { gfm, breaks, async: false }) as string
    } catch {
      return `<p>${t('Markdown 解析失败', 'Failed to parse Markdown', 'Markdown-Analyse fehlgeschlagen')}</p>`
    }
  }, [markdown, gfm, breaks, t])

  const outputHtml = useMemo(() => {
    return fullDoc ? wrapHtmlDocument(bodyHtml) : bodyHtml
  }, [bodyHtml, fullDoc])

  const handleCopy = async () => {
    await navigator.clipboard.writeText(outputHtml)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  const handleDownload = () => {
    const blob = new Blob([outputHtml], { type: 'text/html;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'converted.html'
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setMarkdown(reader.result)
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <FileCode2 className="w-5 h-5 text-blue-600" />
          <h2 className="text-lg font-semibold text-slate-800">{t('Markdown 转 HTML 转换器', 'Markdown to HTML Converter', 'Markdown-zu-HTML-Konverter')}</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".md,.markdown,.txt"
            onChange={handleUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          >
            <FileUp className="w-3.5 h-3.5" />
            {t('导入 .md', 'Import .md', '.md importieren')}
          </button>
          <button
            type="button"
            onClick={() => setMarkdown(SAMPLE_MD)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {t('示例', 'Sample', 'Beispiel')}
          </button>
          <button
            type="button"
            onClick={() => setMarkdown('')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          >
            <Trash2 className="w-3.5 h-3.5" />
            {t('清空', 'Clear', 'Leeren')}
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? t('已复制', 'Copied', 'Kopiert') : t('复制 HTML', 'Copy HTML', 'HTML kopieren')}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100"
          >
            <Download className="w-3.5 h-3.5" />
            {t('下载 HTML', 'Download HTML', 'HTML herunterladen')}
          </button>
        </div>
      </div>

      {/* Options bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
        <div className="flex flex-wrap items-center gap-4">
          <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={gfm}
              onChange={(e) => setGfm(e.target.checked)}
              className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <span>{t('GFM 语法（表格 / 任务列表）', 'GFM (Tables / Task lists)', 'GFM (Tabellen / Aufgabenlisten)')}</span>
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={breaks}
              onChange={(e) => setBreaks(e.target.checked)}
              className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <span>{t('单换行转 <br>', 'Line breaks to <br>', 'Zeilenumbrüche zu <br>')}</span>
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={fullDoc}
              onChange={(e) => setFullDoc(e.target.checked)}
              className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <span>{t('导出完整 HTML 文档（含基础样式）', 'Export full HTML document (with styles)', 'Vollständiges HTML-Dokument exportieren')}</span>
          </label>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowOutline((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-medium transition-colors ${
              showOutline
                ? 'border-blue-500 bg-blue-50 text-blue-700'
                : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900'
            }`}
          >
            <ListTree className="w-3.5 h-3.5" />
            {t('大纲', 'Outline', 'Gliederung')} ({headings.length})
          </button>

          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
          <button
            type="button"
            onClick={() => setViewMode('code')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
              viewMode === 'code' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            {t('HTML 源码', 'HTML Source', 'HTML-Quellcode')}
          </button>
          <button
            type="button"
            onClick={() => setViewMode('preview')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
              viewMode === 'preview' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            {t('实时预览', 'Live Preview', 'Live-Vorschau')}
          </button>
          </div>
        </div>
      </div>

      {/* Split editor & output */}
      <div className="flex flex-col lg:flex-row gap-4">
        {showOutline && (
          <div className="lg:w-56 shrink-0 flex flex-col rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="flex items-center justify-between px-3.5 py-2 bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
              <span className="font-medium text-slate-700">{t('文档大纲', 'Outline', 'Gliederung')}</span>
              <span>{headings.length}</span>
            </div>
            <div className="h-[200px] lg:h-[520px] overflow-y-auto p-2 space-y-0.5">
              {headings.length === 0 ? (
                <div className="px-2 py-4 text-xs text-slate-400 text-center">
                  {t('暂无标题', 'No headings', 'Keine Überschriften')}
                </div>
              ) : (
                headings.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => jumpToHeading(h.id, h.lineIndex)}
                    style={{ paddingLeft: `${Math.min(h.level - 1, 4) * 10 + 8}px` }}
                    className="w-full text-left truncate rounded-md py-1.5 pr-2 text-xs text-slate-700 hover:bg-slate-100 hover:text-blue-600 transition-colors"
                    title={h.text}
                  >
                    {h.text}
                  </button>
                ))
              )}
            </div>
          </div>
        )}

        <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="flex flex-col rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="flex items-center justify-between px-3.5 py-2 bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
              <span className="font-medium text-slate-700">{t('Markdown 输入', 'Markdown Input', 'Markdown-Eingabe')}</span>
              <span>{markdown.length} {t('字符', 'chars', 'Zeichen')} · {markdown.split('\n').length} {t('行', 'lines', 'Zeilen')}</span>
            </div>
            <textarea
              ref={leftRef}
              value={markdown}
              onChange={(e) => setMarkdown(e.target.value)}
              onScroll={() => syncScroll('left')}
              placeholder={t('在此输入或粘贴 Markdown 内容...', 'Enter or paste Markdown here...', 'Markdown hier eingeben oder einfügen...')}
              spellCheck={false}
              className="w-full h-[520px] p-3.5 text-sm font-mono text-slate-800 bg-white resize-none focus:outline-none"
            />
          </div>

          <div className="flex flex-col rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="flex items-center justify-between px-3.5 py-2 bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
              <span className="font-medium text-slate-700">
                {viewMode === 'code' ? t('HTML 输出源码', 'HTML Output Source', 'HTML-Ausgabequellcode') : t('HTML 渲染预览', 'HTML Rendered Preview', 'HTML-Vorschau')}
              </span>
              <span>{outputHtml.length} {t('字符', 'chars', 'Zeichen')}</span>
            </div>
            {viewMode === 'code' ? (
              <textarea
                ref={rightCodeRef}
                value={outputHtml}
                onScroll={() => syncScroll('right')}
                readOnly
                spellCheck={false}
                className="w-full h-[520px] p-3.5 text-sm font-mono text-slate-800 bg-slate-50/40 resize-none focus:outline-none"
              />
            ) : (
              <div
                ref={rightPreviewRef}
                onScroll={() => syncScroll('right')}
                className="h-[520px] p-4 overflow-y-auto text-sm text-slate-800 leading-relaxed space-y-3 [&_h1]:text-2xl [&_h1]:font-bold [&_h1]:border-b [&_h1]:border-slate-200 [&_h1]:pb-1.5 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:border-b [&_h2]:border-slate-200 [&_h2]:pb-1 [&_h3]:text-base [&_h3]:font-semibold [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_blockquote]:border-l-4 [&_blockquote]:border-blue-500 [&_blockquote]:pl-3 [&_blockquote]:text-slate-600 [&_blockquote]:bg-slate-50 [&_blockquote]:py-1 [&_code]:bg-slate-100 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_code]:text-xs [&_pre]:bg-slate-900 [&_pre]:text-slate-100 [&_pre]:p-3 [&_pre]:rounded-lg [&_pre]:overflow-x-auto [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_table]:w-full [&_table]:border-collapse [&_th]:border [&_th]:border-slate-300 [&_th]:bg-slate-50 [&_th]:px-2.5 [&_th]:py-1.5 [&_th]:text-left [&_td]:border [&_td]:border-slate-300 [&_td]:px-2.5 [&_td]:py-1.5"
                dangerouslySetInnerHTML={{ __html: bodyHtml }}
              />
            )}
          </div>
        </div>
      </div>

      <div className="theme-surface rounded-xl border border-neutral-200/40 bg-neutral-100/50 p-4 text-sm text-neutral-600 dark:border-neutral-800/30 dark:bg-neutral-900/30 dark:text-neutral-400">
        <div className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
          {t('使用说明与样例', 'Guide & Examples', 'Anleitung & Beispiele')}
        </div>
        <div className="space-y-1">
          <p>• <strong>{t('适合做什么', 'Use Case', 'Anwendungsfall')}</strong>：{t('将 Markdown 文档实时渲染为排版美观的富文本预览，或导出为可直接发布到博客、邮件、静态站点的 HTML 代码。', 'Render Markdown into styled rich-text preview in real time, or export HTML for blogs, emails, and static sites.', 'Markdown in Echtzeit als Rich-Text rendern oder als HTML für Blogs, E-Mails und statische Websites exportieren.')}</p>
          <p>• <strong>{t('怎么用', 'How to Use', 'Anleitung')}</strong>：{t('在左侧编辑或粘贴 Markdown，按需勾选 GFM 表格与换行选项，右侧可切换“实时预览”或“HTML 源码”并一键复制/下载。', 'Edit or paste Markdown on the left, toggle GFM/line-break options, and switch between Live Preview and HTML Source on the right.', 'Markdown links bearbeiten oder einfügen, GFM-/Zeilenumbruch-Optionen wählen und rechts zwischen Vorschau und HTML-Quellcode wechseln.')}</p>
        </div>
      </div>
    </div>
  )
}
