import { useState } from 'react'
import { ToolCard, CopyButton, btnPrimary, btnSecondary, textareaCls } from '../components/ToolLayout'
import { useI18n } from '../i18n'

export function UrlTool() {
  const { t } = useI18n()
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [mode, setMode] = useState<'component' | 'uri'>('component')
  const [error, setError] = useState('')

  const encode = () => {
    setError('')
    setOutput(mode === 'component' ? encodeURIComponent(input) : encodeURI(input))
  }

  const decode = () => {
    setError('')
    try {
      setOutput(mode === 'component' ? decodeURIComponent(input) : decodeURI(input))
    } catch {
      setError(t('解码失败：包含无效的 URL 编码序列', 'Decode failed: invalid URL encoding sequence', 'Dekodierung fehlgeschlagen: Ungültige URL-Kodierungssequenz'))
    }
  }

  const parseQuery = () => {
    setError('')
    try {
      const qIdx = input.indexOf('?')
      const queryStr = qIdx >= 0 ? input.slice(qIdx + 1) : input
      const params = new URLSearchParams(queryStr)
      const lines: string[] = []
      params.forEach((v, k) => lines.push(`${k} = ${v}`))
      setOutput(lines.length > 0 ? lines.join('\n') : t('未检测到 Query 参数', 'No query parameters detected', 'Keine Query-Parameter erkannt'))
    } catch {
      setError(t('解析 Query 参数失败', 'Failed to parse query parameters', 'Fehler beim Parsen der Query-Parameter'))
    }
  }

  const extractUrls = () => {
    setError('')
    const matches = input.match(/https?:\/\/[^\s"'<>)\]]+/gi) || []
    const unique = Array.from(new Set(matches))
    setOutput(unique.length > 0 ? unique.join('\n') : t('未提取到任何 URL', 'No URLs extracted', 'Keine URLs extrahiert'))
  }

  return (
    <ToolCard
      title={t('URL 编解码', 'URL Encode / Decode', 'URL-Kodierung / -Dekodierung')}
      description={t(
        '支持 encodeURIComponent / encodeURI 转换及 Query 参数解析',
        'Supports encodeURIComponent / encodeURI conversion and query parameter parsing',
        'Unterstützt encodeURIComponent / encodeURI-Konvertierung und Query-Parameter-Analyse'
      )}
      guide={
        <div className="space-y-1">
          <p>• <strong>{t('适合做什么', 'Use Case', 'Anwendungsfall')}</strong>：{t(
            '对包含中文、空格或特殊符号的 URL 参数进行安全编码/解码，以及拆解长链接中的 Query 参数键值对。',
            'Safely encode/decode URL parameters containing non-ASCII characters, spaces, or special symbols, and parse query parameter key-value pairs.',
            'URL-Parameter mit Sonderzeichen, Leerzeichen oder Umlauten sicher kodieren/dekodieren und Query-Parameter in Schlüssel-Wert-Paare zerlegen.'
          )}</p>
          <p>• <strong>{t('怎么用', 'How to Use', 'Anleitung')}</strong>：{t(
            '粘贴 URL 或文本，选择 encodeURIComponent（编码参数值）或 encodeURI（保留协议与路径符号）即可一键编解码并查看参数表。',
            'Paste a URL or text, choose encodeURIComponent (encode parameter values) or encodeURI (preserve protocol and path delimiters), then click to encode, decode, or parse.',
            'URL oder Text einfügen, encodeURIComponent (Parameterwerte kodieren) oder encodeURI (Protokoll- und Pfadtrennzeichen beibehalten) wählen und Aktion ausführen.'
          )}</p>
        </div>
      }
      actions={
        <>
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value as 'component' | 'uri')}
            className="rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-xs dark:border-neutral-700 dark:bg-neutral-800"
          >
            <option value="component">{t('Component 模式 (编码全部符号)', 'Component Mode (encode all symbols)', 'Component-Modus (alle Symbole kodieren)')}</option>
            <option value="uri">{t('URI 模式 (保留 : / ? & =)', 'URI Mode (preserve : / ? & =)', 'URI-Modus (: / ? & = beibehalten)')}</option>
          </select>
          <button onClick={encode} className={btnPrimary}>{t('编码 (Encode)', 'Encode', 'Kodieren')}</button>
          <button onClick={decode} className={btnSecondary}>{t('解码 (Decode)', 'Decode', 'Dekodieren')}</button>
          <button onClick={parseQuery} className={btnSecondary}>{t('解析参数', 'Parse Query', 'Query parsen')}</button>
          <button onClick={extractUrls} className={btnSecondary}>{t('提取 URL', 'Extract URLs', 'URLs extrahieren')}</button>
          <button onClick={() => { setInput(''); setOutput(''); setError('') }} className={btnSecondary}>{t('清空', 'Clear', 'Leeren')}</button>
        </>
      }
    >
      {error && (
        <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/50 dark:text-rose-300">
          {error}
        </div>
      )}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="flex flex-col gap-2">
          <div className="flex h-9 items-center justify-between">
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">{t('输入内容', 'Input', 'Eingabe')}</span>
          </div>
          <textarea rows={8} value={input} onChange={(e) => setInput(e.target.value)} placeholder={t('输入 URL 或参数...', 'Enter URL or parameters...', 'URL oder Parameter eingeben...')} className={textareaCls} />
        </div>
        <div className="flex flex-col gap-2">
          <div className="flex h-9 items-center justify-between">
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">{t('输出结果', 'Output', 'Ausgabe')}</span>
            <CopyButton text={output} />
          </div>
          <textarea rows={8} value={output} readOnly placeholder={t('编解码结果将显示在这里...', 'Encoded/decoded result will appear here...', 'Das Ergebnis erscheint hier...')} className={textareaCls} />
        </div>
      </div>
    </ToolCard>
  )
}
