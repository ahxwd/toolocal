import { useMemo, useState } from 'react'
import { ToolCard, btnPrimary, textareaCls } from '../components/ToolLayout'

interface DiffLine {
  type: 'same' | 'add' | 'del'
  text: string
  oldNum?: number
  newNum?: number
}

function computeLineDiff(aText: string, bText: string): DiffLine[] {
  const a = aText.split(/\r?\n/)
  const b = bText.split(/\r?\n/)
  const m = a.length
  const n = b.length

  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0))
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (a[i] === b[j]) dp[i][j] = dp[i + 1][j + 1] + 1
      else dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1])
    }
  }

  const res: DiffLine[] = []
  let i = 0
  let j = 0
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      res.push({ type: 'same', text: a[i], oldNum: i + 1, newNum: j + 1 })
      i++
      j++
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      res.push({ type: 'del', text: a[i], oldNum: i + 1 })
      i++
    } else {
      res.push({ type: 'add', text: b[j], newNum: j + 1 })
      j++
    }
  }
  while (i < m) {
    res.push({ type: 'del', text: a[i], oldNum: i + 1 })
    i++
  }
  while (j < n) {
    res.push({ type: 'add', text: b[j], newNum: j + 1 })
    j++
  }
  return res
}

export function TextDiffTool() {
  const [left, setLeft] = useState('server:\n  port: 8080\n  env: dev\n  debug: true')
  const [right, setRight] = useState('server:\n  port: 9090\n  env: prod\n  workers: 4')
  const [mode, setMode] = useState<'line' | 'sorted'>('line')
  const [ignoreEmpty, setIgnoreEmpty] = useState(true)

  const diff = useMemo(() => computeLineDiff(left, right), [left, right])
  const added = diff.filter((d) => d.type === 'add').length
  const deleted = diff.filter((d) => d.type === 'del').length

  const sortedResult = useMemo(() => {
    const parseLines = (t: string) => {
      let arr = t.split(/\r?\n/).map((s) => s.trimEnd())
      if (ignoreEmpty) arr = arr.filter((s) => s.trim() !== '')
      return Array.from(new Set(arr)).sort((a, b) => a.localeCompare(b))
    }
    const leftSet = parseLines(left)
    const rightSet = parseLines(right)
    const rightLookup = new Set(rightSet)
    const leftLookup = new Set(leftSet)
    const common = leftSet.filter((x) => rightLookup.has(x))
    const leftOnly = leftSet.filter((x) => !rightLookup.has(x))
    const rightOnly = rightSet.filter((x) => !leftLookup.has(x))
    return { common, leftOnly, rightOnly }
  }, [left, right, ignoreEmpty])

  return (
    <ToolCard
      title="文本比对 (Diff)"
      description="按行实时比对两段文本的差异，高亮展示新增与删除内容"
      guide={
        <div className="space-y-1">
          <p>• <strong>使用说明</strong>：在左右两个输入框分别粘贴“原文本”和“新文本”，下方将自动计算并高亮差异行。</p>
          <p>• <strong>颜色标识</strong>：绿色 <code>+</code> 表示新增行，红色 <code>-</code> 表示删除行。</p>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-neutral-500">原文本</span>
            <textarea rows={8} value={left} onChange={(e) => setLeft(e.target.value)} className={textareaCls} />
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-neutral-500">新文本</span>
            <textarea rows={8} value={right} onChange={(e) => setRight(e.target.value)} className={textareaCls} />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex bg-neutral-100 dark:bg-neutral-800 p-1 rounded-lg">
            <button
              onClick={() => setMode('line')}
              className={`px-3 py-1 text-xs rounded-md font-medium transition-colors ${
                mode === 'line' ? 'bg-white dark:bg-neutral-700 text-indigo-600 dark:text-indigo-400 shadow-sm' : 'text-neutral-600 dark:text-neutral-400'
              }`}
            >
              按行顺序比对
            </button>
            <button
              onClick={() => setMode('sorted')}
              className={`px-3 py-1 text-xs rounded-md font-medium transition-colors ${
                mode === 'sorted' ? 'bg-white dark:bg-neutral-700 text-indigo-600 dark:text-indigo-400 shadow-sm' : 'text-neutral-600 dark:text-neutral-400'
              }`}
            >
              排序后集合比对（输出差异）
            </button>
          </div>
          <button onClick={() => { setLeft((v) => v); setRight((v) => v) }} className={btnPrimary}>
            开始比对
          </button>

          {mode === 'line' ? (
            <div className="flex items-center gap-4 text-xs font-medium">
              <span className="text-emerald-600 dark:text-emerald-400">+ {added} 行新增</span>
              <span className="text-rose-600 dark:text-rose-400">- {deleted} 行删除</span>
            </div>
          ) : (
            <label className="flex items-center gap-1.5 text-xs text-neutral-600 dark:text-neutral-300 cursor-pointer">
              <input type="checkbox" checked={ignoreEmpty} onChange={(e) => setIgnoreEmpty(e.target.checked)} className="rounded" />
              忽略空行
            </label>
          )}
        </div>

        {mode === 'line' ? (
          <div className="overflow-x-auto rounded-lg border border-neutral-200 bg-neutral-50/60 font-mono text-xs dark:border-neutral-800 dark:bg-neutral-950">
            {diff.map((line, idx) => (
              <div
                key={idx}
                className={`flex items-start px-3 py-1 ${
                  line.type === 'add'
                    ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                    : line.type === 'del'
                      ? 'bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300'
                      : 'text-neutral-600 dark:text-neutral-400'
                }`}
              >
                <span className="w-8 shrink-0 select-none text-neutral-400">{line.oldNum ?? ''}</span>
                <span className="w-8 shrink-0 select-none text-neutral-400">{line.newNum ?? ''}</span>
                <span className="w-5 shrink-0 select-none font-bold">
                  {line.type === 'add' ? '+' : line.type === 'del' ? '-' : ' '}
                </span>
                <span className="whitespace-pre-wrap break-all">{line.text}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-rose-600 dark:text-rose-400">仅左侧有 ({sortedResult.leftOnly.length})</span>
              <textarea readOnly rows={8} value={sortedResult.leftOnly.join('\n')} className={textareaCls} />
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">仅右侧有 ({sortedResult.rightOnly.length})</span>
              <textarea readOnly rows={8} value={sortedResult.rightOnly.join('\n')} className={textareaCls} />
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-neutral-500">两边共有 ({sortedResult.common.length})</span>
              <textarea readOnly rows={8} value={sortedResult.common.join('\n')} className={textareaCls} />
            </div>
          </div>
        )}
      </div>
    </ToolCard>
  )
}
