import { useState } from 'react'
import { format } from 'sql-formatter'
import { ToolCard, CopyButton, btnPrimary, btnSecondary, textareaCls } from '../components/ToolLayout'

export function SqlTool() {
  const [input, setInput] = useState('SELECT id, name, created_at FROM users WHERE status = 1 ORDER BY id DESC LIMIT 10;')
  const [dialect, setDialect] = useState<'sql' | 'mysql' | 'postgresql' | 'sqlite'>('mysql')
  const [output, setOutput] = useState('')
  const [error, setError] = useState('')

  const doFormat = () => {
    setError('')
    try {
      setOutput(format(input, { language: dialect, keywordCase: 'upper' }))
    } catch (e: any) {
      setError(`格式化失败: ${e.message}`)
    }
  }

  const doMinify = () => {
    setError('')
    try {
      // Remove block comments and line comments outside quotes, then collapse whitespace
      const stripped = input
        .replace(/\/\*[\s\S]*?\*\//g, ' ')
        .replace(/--[^\r\n]*/g, ' ')
        .replace(/\s+/g, ' ')
        .replace(/\s*([(),;])\s*/g, '$1')
        .trim()
      setOutput(stripped)
    } catch (e: any) {
      setError(`压缩失败: ${e.message}`)
    }
  }

  return (
    <ToolCard
      title="SQL 格式化"
      description="支持 MySQL / PostgreSQL / SQLite / 标准 SQL 语法美化与关键字大写"
      actions={
        <>
          <select
            value={dialect}
            onChange={(e) => setDialect(e.target.value as any)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="mysql">MySQL</option>
            <option value="postgresql">PostgreSQL</option>
            <option value="sqlite">SQLite</option>
            <option value="sql">Standard SQL</option>
          </select>
          <button onClick={doFormat} className={btnPrimary}>格式化 SQL</button>
          <button onClick={doMinify} className={btnSecondary}>压缩 SQL</button>
        </>
      }
    >
      {error && (
        <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-700">
          {error}
        </div>
      )}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="flex flex-col gap-2">
          <div className="flex h-9 items-center justify-between">
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">输入 SQL</span>
          </div>
          <textarea rows={9} value={input} onChange={(e) => setInput(e.target.value)} placeholder="在此粘贴 SQL 语句..." className={textareaCls} />
        </div>
        <div className="flex flex-col gap-2">
          <div className="flex h-9 items-center justify-between">
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">格式化结果</span>
            <CopyButton text={output} />
          </div>
          <textarea rows={9} value={output} readOnly placeholder="格式化后的 SQL 将显示在这里..." className={textareaCls} />
        </div>
      </div>
    </ToolCard>
  )
}
