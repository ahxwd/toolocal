import { useState } from 'react'
import { ToolCard, CopyButton, btnPrimary, btnSecondary, textareaCls } from '../components/ToolLayout'

export function UrlTool() {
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
      setError('解码失败：包含无效的 URL 编码序列')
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
      setOutput(lines.length > 0 ? lines.join('\n') : '未检测到 Query 参数')
    } catch {
      setError('解析 Query 参数失败')
    }
  }

  const extractUrls = () => {
    setError('')
    const matches = input.match(/https?:\/\/[^\s"'<>)\]]+/gi) || []
    const unique = Array.from(new Set(matches))
    setOutput(unique.length > 0 ? unique.join('\n') : '未提取到任何 URL')
  }

  return (
    <ToolCard
      title="URL 编解码"
      description="支持 encodeURIComponent / encodeURI 转换及 Query 参数解析"
      guide={
        <div className="space-y-1">
          <p>• <strong>适合做什么</strong>：对包含中文、空格或特殊符号的 URL 参数进行安全编码/解码，以及拆解长链接中的 Query 参数键值对。</p>
          <p>• <strong>怎么用</strong>：粘贴 URL 或文本，选择 <code>encodeURIComponent</code>（编码参数值）或 <code>encodeURI</code>（保留协议与路径符号）即可一键编解码并查看参数表。</p>
        </div>
      }
      actions={
        <>
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value as 'component' | 'uri')}
            className="rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-xs dark:border-neutral-700 dark:bg-neutral-800"
          >
            <option value="component">Component 模式 (编码全部符号)</option>
            <option value="uri">URI 模式 (保留 : / ? & =)</option>
          </select>
          <button onClick={encode} className={btnPrimary}>编码 (Encode)</button>
          <button onClick={decode} className={btnSecondary}>解码 (Decode)</button>
          <button onClick={parseQuery} className={btnSecondary}>解析参数</button>
          <button onClick={extractUrls} className={btnSecondary}>提取 URL</button>
          <button onClick={() => { setInput(''); setOutput(''); setError('') }} className={btnSecondary}>清空</button>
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
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">输入内容</span>
          </div>
          <textarea rows={8} value={input} onChange={(e) => setInput(e.target.value)} placeholder="输入 URL 或参数..." className={textareaCls} />
        </div>
        <div className="flex flex-col gap-2">
          <div className="flex h-9 items-center justify-between">
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">输出结果</span>
            <CopyButton text={output} />
          </div>
          <textarea rows={8} value={output} readOnly placeholder="编解码结果将显示在这里..." className={textareaCls} />
        </div>
      </div>
    </ToolCard>
  )
}
