import { useMemo, useState } from 'react'
import { ToolCard, inputCls, textareaCls } from '../components/ToolLayout'

export function RegexTool() {
  const [pattern, setPattern] = useState('([a-zA-Z0-9._-]+)@([a-zA-Z0-9.-]+\\.[a-zA-Z]{2,})')
  const [flags, setFlags] = useState('g')
  const [text, setText] = useState('联系邮箱: admin@example.com, support@toolocal.local')

  const [tab, setTab] = useState<'match' | 'replace'>('match')
  const [replaceTpl, setReplaceTpl] = useState('$1 [at] $2')

  const result = useMemo(() => {
    if (!pattern) return { matches: [], replaced: text, error: '' }
    try {
      const re = new RegExp(pattern, flags)
      const matches: { match: string; index: number; groups: string[]; named?: Record<string, string> }[] = []
      if (flags.includes('g')) {
        let m: RegExpExecArray | null
        let guard = 0
        while ((m = re.exec(text)) !== null && guard < 500) {
          guard++
          matches.push({
            match: m[0],
            index: m.index,
            groups: m.slice(1),
            named: m.groups,
          })
          if (m[0].length === 0) re.lastIndex++
        }
      } else {
        const m = re.exec(text)
        if (m) {
          matches.push({
            match: m[0],
            index: m.index,
            groups: m.slice(1),
            named: m.groups,
          })
        }
      }
      const replaced = text.replace(new RegExp(pattern, flags), replaceTpl)
      return { matches, replaced, error: '' }
    } catch (e: any) {
      return { matches: [], replaced: text, error: e.message }
    }
  }, [pattern, flags, text, replaceTpl])

  const toggleFlag = (f: string) => {
    setFlags((prev) => (prev.includes(f) ? prev.replace(f, '') : prev + f))
  }

  const PRESETS = [
    { label: '邮箱', pattern: '([a-zA-Z0-9._-]+)@([a-zA-Z0-9.-]+\\.[a-zA-Z]{2,})' },
    { label: '手机号', pattern: '1[3-9]\\d{9}' },
    { label: 'IPv4', pattern: '\\b(?:\\d{1,3}\\.){3}\\d{1,3}\\b' },
    { label: 'URL', pattern: 'https?:\\/\\/[\\w\\-]+(\\.[\\w\\-]+)+([\\w\\-.,@?^=%&:/~+#]*[\\w\\-@?^=%&/~+#])?' },
  ]

  return (
    <ToolCard
      title="正则表达式测试"
      description="实时匹配测试、捕获组提取与标志位切换"
      guide={
        <div className="space-y-1">
          <p>• <strong>适合做什么</strong>：编写和调试表单校验、日志提取、文本清洗所需的正则表达式，直观验证匹配范围与捕获组结果。</p>
          <p>• <strong>怎么用</strong>：在顶部输入正则表达式并按需切换 <code>g / i / m</code> 等标志位，在下方输入测试文本即可实时高亮匹配项并列出捕获组。</p>
        </div>
      }
      actions={
        <div className="flex flex-wrap items-center gap-1.5">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => setPattern(p.pattern)}
              className="theme-input rounded-lg border border-neutral-200/60 bg-white px-2.5 py-1 text-xs font-medium text-neutral-600 transition hover:bg-neutral-100 dark:border-neutral-700/50 dark:bg-neutral-800/80 dark:text-neutral-300 dark:hover:bg-neutral-700"
            >
              {p.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => { setPattern(''); setText('') }}
            className="theme-input rounded-lg border border-neutral-200/60 bg-white px-2.5 py-1 text-xs font-medium text-neutral-500 transition hover:bg-neutral-100 dark:border-neutral-700/50 dark:bg-neutral-800/80 dark:text-neutral-400 dark:hover:bg-neutral-700"
          >
            清空
          </button>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex-1 min-w-[240px]">
            <input
              value={pattern}
              onChange={(e) => setPattern(e.target.value)}
              placeholder="输入正则表达式..."
              className={`${inputCls} font-mono`}
            />
          </div>
          <div className="flex items-center gap-1.5">
            {['g', 'i', 'm', 's', 'u'].map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => toggleFlag(f)}
                className={`rounded-lg border px-2.5 py-1.5 font-mono text-xs font-semibold transition ${
                  flags.includes(f)
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300'
                    : 'theme-input border-neutral-200 bg-white text-neutral-500 dark:border-neutral-700 dark:bg-neutral-800'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {result.error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/50 dark:text-rose-300">
            正则语法错误: {result.error}
          </div>
        )}

        <textarea
          rows={7}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="在此输入待测试文本..."
          className={textareaCls}
        />

        <div className="theme-surface rounded-xl border border-neutral-200/60 bg-white p-4 dark:border-neutral-800/50 dark:bg-neutral-900">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex bg-neutral-100 dark:bg-neutral-800 p-1 rounded-lg">
              <button
                type="button"
                onClick={() => setTab('match')}
                className={`px-3 py-1 text-xs rounded-md font-medium transition-colors ${
                  tab === 'match' ? 'bg-white dark:bg-neutral-700 text-neutral-900 dark:text-white shadow-sm' : 'text-neutral-500 dark:text-neutral-400'
                }`}
              >
                匹配结果（共 {result.matches.length} 处）
              </button>
              <button
                type="button"
                onClick={() => setTab('replace')}
                className={`px-3 py-1 text-xs rounded-md font-medium transition-colors ${
                  tab === 'replace' ? 'bg-white dark:bg-neutral-700 text-neutral-900 dark:text-white shadow-sm' : 'text-neutral-500 dark:text-neutral-400'
                }`}
              >
                正则替换预览
              </button>
            </div>
          </div>
          {tab === 'match' ? (
            result.matches.length === 0 ? (
              <p className="text-sm text-neutral-400">暂无匹配项</p>
            ) : (
              <div className="flex flex-col gap-2 max-h-64 overflow-y-auto">
                {result.matches.map((m, idx) => (
                  <div
                    key={idx}
                    className="theme-input flex flex-wrap items-center gap-2 rounded-lg bg-neutral-50 px-3 py-2 font-mono text-xs dark:bg-neutral-800/60"
                  >
                    <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-indigo-700 dark:bg-indigo-900/60 dark:text-indigo-300">
                      #{idx + 1} @{m.index}
                    </span>
                    <span className="font-semibold text-neutral-900 dark:text-neutral-100">{m.match}</span>
                    {m.groups.length > 0 && (
                      <span className="text-neutral-500">
                        分组: [{m.groups.map((g, i) => `$${i + 1}="${g ?? ''}"`).join(', ')}]
                      </span>
                    )}
                    {m.named && Object.keys(m.named).length > 0 && (
                      <span className="text-emerald-600 dark:text-emerald-400">
                        命名组: {JSON.stringify(m.named)}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )
          ) : (
            <div className="space-y-3">
              <input
                value={replaceTpl}
                onChange={(e) => setReplaceTpl(e.target.value)}
                placeholder="输入替换模板（支持 $1, $2, $&, $<name>）..."
                className={`${inputCls} font-mono`}
              />
              <textarea rows={5} readOnly value={result.replaced} className={textareaCls} />
            </div>
          )}
        </div>
      </div>
    </ToolCard>
  )
}
