import { useMemo, useState } from 'react'
import cronstrue from 'cronstrue/i18n'
import parser from 'cron-parser'
import { ToolCard, inputCls, btnSecondary } from '../components/ToolLayout'

const PRESETS = [
  { expr: '*/5 * * * *', label: '每 5 分钟' },
  { expr: '0 * * * *', label: '每小时整点' },
  { expr: '0 0 * * *', label: '每天零点' },
  { expr: '0 9 * * 1-5', label: '工作日早 9 点' },
  { expr: '0 0 * * 1', label: '每周一零点' },
  { expr: '0 0 1 * *', label: '每月 1 号零点' },
]

export function CronTool() {
  const [expr, setExpr] = useState('0 */2 * * *')

  const parsed = useMemo(() => {
    try {
      const desc = cronstrue.toString(expr, { locale: 'zh_CN' })
      const interval = parser.parseExpression(expr)
      const nextRuns: string[] = []
      for (let i = 0; i < 3; i++) {
        nextRuns.push(interval.next().toDate().toLocaleString('zh-CN', { hour12: false }))
      }
      return { desc, nextRuns, error: '' }
    } catch (e: any) {
      return { desc: '', nextRuns: [], error: e.message || 'Cron 表达式无效' }
    }
  }, [expr])

  return (
    <ToolCard title="Cron 表达式解析" description="解析 5 位或 6 位 Cron 表达式的中文含义并预测最近 3 次执行时间">
      <div className="flex flex-col gap-5">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {/* 左侧：表达式输入 */}
          <div className="theme-surface flex flex-col gap-2 rounded-xl border border-neutral-200/50 bg-neutral-50/50 p-4 dark:border-neutral-800/40 dark:bg-neutral-900/40">
            <label className="text-xs font-medium text-neutral-500">Cron 表达式</label>
            <input
              value={expr}
              onChange={(e) => setExpr(e.target.value)}
              placeholder="例如: 0 */2 * * *"
              className={`${inputCls} font-mono text-base`}
            />
            {parsed.error && (
              <div className="mt-1 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-600 dark:bg-rose-950/50 dark:text-rose-300">
                {parsed.error}
              </div>
            )}
          </div>

          {/* 右侧：语义化说明 + 最近 3 次执行时间（上下展示） */}
          <div className="theme-surface flex flex-col gap-3 rounded-xl border border-neutral-200/50 bg-neutral-50/50 p-4 dark:border-neutral-800/40 dark:bg-neutral-900/40">
            <div>
              <div className="text-xs font-medium text-neutral-500">语义化说明</div>
              <div className="mt-1 text-base font-semibold text-indigo-600 dark:text-indigo-400">
                {parsed.error ? '—' : parsed.desc}
              </div>
            </div>
            <div className="border-t border-neutral-200/50 pt-3 dark:border-neutral-800/40">
              <div className="mb-1.5 text-xs font-medium text-neutral-500">最近 3 次执行时间</div>
              {parsed.error ? (
                <div className="text-xs text-neutral-400">请输入有效的 Cron 表达式</div>
              ) : (
                <ul className="space-y-1 font-mono text-sm text-neutral-700 dark:text-neutral-300">
                  {parsed.nextRuns.map((t, i) => (
                    <li key={i}>{i + 1}. {t}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>

        {/* 最底部：常用表达式 */}
        <div className="border-t border-neutral-200/50 pt-4 dark:border-neutral-800/40">
          <div className="mb-2.5 text-xs font-medium text-neutral-500">常用表达式</div>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <button
                key={p.expr}
                type="button"
                onClick={() => setExpr(p.expr)}
                className={`${btnSecondary} h-8 px-2.5 text-xs`}
              >
                <span className="font-mono font-semibold">{p.expr}</span>
                <span className="text-neutral-400">· {p.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </ToolCard>
  )
}
