import { useMemo, useState } from 'react'
import { ToolCard, CopyButton, btnPrimary, btnSecondary, textareaCls } from '../components/ToolLayout'

export function WordCountTool() {
  const [text, setText] = useState('')

  const stats = useMemo(() => {
    const chars = text.length
    const charsNoSpace = text.replace(/\s/g, '').length
    const lines = text ? text.split(/\r\n|\r|\n/).length : 0
    const chinese = (text.match(/[\u4e00-\u9fa5]/g) || []).length
    const words = (text.trim().match(/[a-zA-Z0-9_]+|[\u4e00-\u9fa5]/g) || []).length
    return { chars, charsNoSpace, lines, chinese, words }
  }, [text])

  return (
    <ToolCard title="字数统计" description="实时统计字符数、中文字数、词数与行数">
      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[
          { label: '总字符数', val: stats.chars },
          { label: '不含空白', val: stats.charsNoSpace },
          { label: '中文字数', val: stats.chinese },
          { label: '词/字数', val: stats.words },
          { label: '总行数', val: stats.lines },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-slate-200 bg-white p-3 text-center dark:border-slate-800 dark:bg-slate-900">
            <div className="text-xs text-slate-500">{s.label}</div>
            <div className="mt-1 font-mono text-xl font-bold text-indigo-600 dark:text-indigo-400">{s.val}</div>
          </div>
        ))}
      </div>
      <textarea rows={8} value={text} onChange={(e) => setText(e.target.value)} placeholder="在此输入或粘贴文本..." className={textareaCls} />
    </ToolCard>
  )
}

export function DedupTool() {
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')

  const deduplicate = (trimLine: boolean) => {
    const lines = input.split(/\r?\n/)
    const seen = new Set<string>()
    const res: string[] = []
    for (const l of lines) {
      const key = trimLine ? l.trim() : l
      if (key === '' && trimLine) continue
      if (!seen.has(key)) {
        seen.add(key)
        res.push(key)
      }
    }
    setOutput(res.join('\n'))
  }

  return (
    <ToolCard
      title="文本去重"
      description="按行去除重复文本，保持原有顺序"
      actions={
        <>
          <button onClick={() => deduplicate(true)} className={btnPrimary}>去重（忽略首尾空格/空行）</button>
          <button onClick={() => deduplicate(false)} className={btnSecondary}>严格按行去重</button>
        </>
      }
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="flex flex-col gap-2">
          <div className="flex h-9 items-center justify-between">
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">输入文本</span>
          </div>
          <textarea rows={8} value={input} onChange={(e) => setInput(e.target.value)} placeholder="每行一条数据..." className={textareaCls} />
        </div>
        <div className="flex flex-col gap-2">
          <div className="flex h-9 items-center justify-between">
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">去重结果</span>
            <CopyButton text={output} />
          </div>
          <textarea rows={8} value={output} readOnly placeholder="去重后的结果将显示在这里..." className={textareaCls} />
        </div>
      </div>
    </ToolCard>
  )
}
