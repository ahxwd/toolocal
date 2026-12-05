import { useState } from 'react'
import { ToolCard, CopyButton, btnPrimary, btnSecondary, textareaCls } from '../components/ToolLayout'
import { useI18n } from '../i18n'

export function Base64Tool() {
  const { t } = useI18n()
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [urlSafe, setUrlSafe] = useState(false)
  const [error, setError] = useState('')

  const encode = () => {
    setError('')
    try {
      const bytes = new TextEncoder().encode(input)
      let bin = ''
      bytes.forEach((b) => (bin += String.fromCharCode(b)))
      let res = btoa(bin)
      if (urlSafe) res = res.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
      setOutput(res)
    } catch (e: any) {
      setError(t(`编码失败: ${e.message}`, `Encoding failed: ${e.message}`, `Kodierung fehlgeschlagen: ${e.message}`))
    }
  }

  const decode = () => {
    setError('')
    try {
      let s = input.trim().replace(/-/g, '+').replace(/_/g, '/')
      while (s.length % 4) s += '='
      const bin = atob(s)
      const bytes = new Uint8Array(bin.length)
      for (let i = 0; i < bin.length; i++) {
        bytes[i] = bin.charCodeAt(i)
      }
      setOutput(new TextDecoder().decode(bytes))
    } catch (e: any) {
      setError(t('解码失败: 请检查是否为有效的 Base64 字符串', 'Decoding failed: please check if it is a valid Base64 string', 'Dekodierung fehlgeschlagen: Bitte prüfen Sie, ob es sich um einen gültigen Base64-String handelt'))
    }
  }

  return (
    <ToolCard
      title={t('Base64 编解码', 'Base64 Encoder / Decoder', 'Base64 Kodierer / Dekodierer')}
      description={t('支持 UTF-8 中文文本的 Base64 编码与解码', 'Base64 encoding and decoding with UTF-8 text support', 'Base64-Kodierung und -Dekodierung mit UTF-8-Unterstützung')}
      guide={
        <div className="space-y-1">
          <p>• <strong>{t('编码样例', 'Example', 'Beispiel')}</strong>{t('：输入 ', ': input ', ': Eingabe ')}<code>你好 Toolocal</code> → {t('输出', 'output', 'Ausgabe')} <code>5L2g5aW9IFRvb2xvY2Fs</code></p>
          <p>• <strong>{t('说明', 'Note', 'Hinweis')}</strong>{t('：采用浏览器原生 ', ': uses native browser ', ': verwendet natives ')}<code>TextEncoder</code>{t(' 处理 UTF-8 字符，避免中文乱码。', ' to handle UTF-8 characters and avoid mojibake.', ' zur Verarbeitung von UTF-8-Zeichen.')}</p>
        </div>
      }
      actions={
        <>
          <label className="flex items-center gap-1.5 text-xs text-neutral-600 dark:text-neutral-400 cursor-pointer mr-2">
            <input type="checkbox" checked={urlSafe} onChange={(e) => setUrlSafe(e.target.checked)} /> URL-Safe
          </label>
          <button onClick={encode} className={btnPrimary}>{t('编码 (Encode)', 'Encode', 'Kodieren')}</button>
          <button onClick={decode} className={btnSecondary}>{t('解码 (Decode)', 'Decode', 'Dekodieren')}</button>
          <button onClick={() => { setInput(''); setOutput(''); setError('') }} className={btnSecondary}>{t('清空', 'Clear', 'Leeren')}</button>
        </>
      }
    >
      {error && (
        <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/50 dark:text-rose-300">
          {error}
        </div>
      )}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="flex flex-col gap-2">
          <div className="flex h-9 items-center justify-between">
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">{t('输入', 'Input', 'Eingabe')}</span>
            <span className="text-xs text-neutral-400">{input.length} {t('字符', 'chars', 'Zeichen')}</span>
          </div>
          <textarea
            rows={8}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t('输入要编码的文本或要解码的 Base64...', 'Enter text to encode or Base64 to decode...', 'Text zum Kodieren oder Base64 zum Dekodieren eingeben...')}
            className={textareaCls}
          />
        </div>
        <div className="flex flex-col gap-2">
          <div className="flex h-9 items-center justify-between">
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">{t('输出', 'Output', 'Ausgabe')}</span>
            <CopyButton text={output} />
          </div>
          <textarea rows={8} value={output} readOnly placeholder={t('处理结果将显示在这里...', 'Result will appear here...', 'Ergebnis wird hier angezeigt...')} className={textareaCls} />
        </div>
      </div>
    </ToolCard>
  )
}
