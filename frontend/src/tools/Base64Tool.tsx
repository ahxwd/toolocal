import { useState } from 'react'
import { ToolCard, CopyButton, btnPrimary, btnSecondary, textareaCls } from '../components/ToolLayout'

export function Base64Tool() {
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
      setError(`编码失败: ${e.message}`)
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
      setError(`解码失败: 请检查是否为有效的 Base64 字符串`)
    }
  }

  return (
    <ToolCard
      title="Base64 编解码"
      description="支持 UTF-8 中文文本的 Base64 编码与解码"
      guide={
        <div className="space-y-1">
          <p>• <strong>编码样例</strong>：输入 <code>你好 Toolocal</code> → 输出 <code>5L2g5aW9IFRvb2xvY2Fs</code></p>
          <p>• <strong>说明</strong>：采用浏览器原生 <code>TextEncoder</code> 处理 UTF-8 字符，避免中文乱码。</p>
        </div>
      }
      actions={
        <>
          <label className="flex items-center gap-1.5 text-xs text-neutral-600 dark:text-neutral-400 cursor-pointer mr-2">
            <input type="checkbox" checked={urlSafe} onChange={(e) => setUrlSafe(e.target.checked)} /> URL-Safe
          </label>
          <button onClick={encode} className={btnPrimary}>编码 (Encode)</button>
          <button onClick={decode} className={btnSecondary}>解码 (Decode)</button>
          <button onClick={() => { setInput(''); setOutput(''); setError('') }} className={btnSecondary}>清空</button>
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
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">输入</span>
            <span className="text-xs text-neutral-400">{input.length} 字符</span>
          </div>
          <textarea
            rows={8}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="输入要编码的文本或要解码的 Base64..."
            className={textareaCls}
          />
        </div>
        <div className="flex flex-col gap-2">
          <div className="flex h-9 items-center justify-between">
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">输出</span>
            <CopyButton text={output} />
          </div>
          <textarea rows={8} value={output} readOnly placeholder="处理结果将显示在这里..." className={textareaCls} />
        </div>
      </div>
    </ToolCard>
  )
}
