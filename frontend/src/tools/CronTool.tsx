import { useMemo, useState } from 'react'
import cronstrue from 'cronstrue/i18n'
import parser from 'cron-parser'
import { ToolCard, inputCls, btnSecondary } from '../components/ToolLayout'
import { useI18n } from '../i18n'

const PRESETS = [
  { expr: '*/5 * * * *', zh: '每 5 分钟', en: 'Every 5 minutes', de: 'Alle 5 Minuten' },
  { expr: '0 * * * *', zh: '每小时整点', en: 'Every hour', de: 'Jede Stunde' },
  { expr: '0 0 * * *', zh: '每天零点', en: 'Every day at midnight', de: 'Täglich um Mitternacht' },
  { expr: '0 9 * * 1-5', zh: '工作日早 9 点', en: 'Weekdays at 9:00 AM', de: 'Werktags um 9:00 Uhr' },
  { expr: '0 0 * * 1', zh: '每周一零点', en: 'Every Monday at midnight', de: 'Jeden Montag um Mitternacht' },
  { expr: '0 0 1 * *', zh: '每月 1 号零点', en: '1st of every month', de: 'Am 1. jedes Monats' },
]

export function CronTool() {
  const { lang, t } = useI18n()
  const [expr, setExpr] = useState('0 */2 * * *')
  const [includeSec, setIncludeSec] = useState(false)
  const [sec, setSec] = useState('0')
  const [min, setMin] = useState('0')
  const [hour, setHour] = useState('*/2')
  const [day, setDay] = useState('*')
  const [month, setMonth] = useState('*')
  const [week, setWeek] = useState('*')

  const syncFieldsFromExpr = (nextExpr: string) => {
    setExpr(nextExpr)
    const parts = nextExpr.trim().split(/\s+/)
    if (parts.length === 5) {
      setIncludeSec(false)
      setMin(parts[0]); setHour(parts[1]); setDay(parts[2]); setMonth(parts[3]); setWeek(parts[4])
    } else if (parts.length === 6) {
      setIncludeSec(true)
      setSec(parts[0]); setMin(parts[1]); setHour(parts[2]); setDay(parts[3]); setMonth(parts[4]); setWeek(parts[5])
    }
  }

  const buildFromFields = (
    s = sec,
    m = min,
    h = hour,
    d = day,
    mo = month,
    w = week,
    withSec = includeSec
  ) => {
    const parts = withSec ? [s || '0', m || '*', h || '*', d || '*', mo || '*', w || '*'] : [m || '*', h || '*', d || '*', mo || '*', w || '*']
    setExpr(parts.join(' '))
  }

  const parsed = useMemo(() => {
    try {
      const cronLocale = lang === 'en' ? 'en' : lang === 'de' ? 'de' : 'zh_CN'
      const dateLocale = lang === 'en' ? 'en-US' : lang === 'de' ? 'de-DE' : 'zh-CN'
      const desc = cronstrue.toString(expr, { locale: cronLocale })
      const interval = parser.parseExpression(expr)
      const nextRuns: string[] = []
      for (let i = 0; i < 3; i++) {
        nextRuns.push(interval.next().toDate().toLocaleString(dateLocale, { hour12: false, weekday: 'short', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }))
      }
      return { desc, nextRuns, error: '' }
    } catch (e: any) {
      return { desc: '', nextRuns: [], error: e.message || t('Cron 表达式无效', 'Invalid Cron expression', 'Ungültiger Cron-Ausdruck') }
    }
  }, [expr, lang, t])

  return (
    <ToolCard
      title={t('Cron 表达式解析', 'Cron Expression Parser', 'Cron-Ausdruck-Parser')}
      description={t(
        '解析 5 位或 6 位 Cron 表达式的中文含义并预测最近 3 次执行时间',
        'Parse 5- or 6-field Cron expressions into human-readable text and preview the next 3 runs',
        '5- oder 6-stellige Cron-Ausdrücke lesbar machen und die nächsten 3 Ausführungen vorhersagen'
      )}
      guide={
        <div className="space-y-1">
          <p>• <strong>{t('适合做什么', 'Use Case', 'Anwendungsfall')}</strong>：{t('编写或核对 Linux Crontab、Spring/Quartz 等定时任务表达式，避免因字段写错导致任务执行频率异常。', 'Write or verify Linux Crontab, Spring, or Quartz schedules to avoid misconfigured run frequencies.', 'Linux-Crontab-, Spring- oder Quartz-Zeitpläne schreiben und prüfen, um Fehlkonfigurationen zu vermeiden.')}</p>
          <p>• <strong>{t('怎么用', 'How to Use', 'Verwendung')}</strong>：{t('输入 5 位（分 时 日 月 周）或 6 位（秒 分 时 日 月 周）Cron 表达式，或点击常用模板，即可实时查看中文含义与未来 3 次触发时间。', 'Enter a 5-field (min hour day month week) or 6-field (sec min hour day month week) Cron expression, or pick a preset, to see its meaning and next 3 run times.', 'Geben Sie einen 5-stelligen (Min Std Tag Mon Woche) oder 6-stelligen (Sek Min Std Tag Mon Woche) Cron-Ausdruck ein oder wählen Sie eine Vorlage.')}</p>
        </div>
      }
    >
      <div className="flex flex-col gap-5">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {/* 左侧：表达式输入 */}
          <div className="theme-surface flex flex-col gap-2 rounded-xl border border-neutral-200/50 bg-neutral-50/50 p-4 dark:border-neutral-800/40 dark:bg-neutral-900/40">
            <label className="text-xs font-medium text-neutral-500">{t('Cron 表达式', 'Cron Expression', 'Cron-Ausdruck')}</label>
            <input
              value={expr}
              onChange={(e) => syncFieldsFromExpr(e.target.value)}
              placeholder={t('例如: 0 */2 * * *', 'e.g. 0 */2 * * *', 'z. B. 0 */2 * * *')}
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
              <div className="text-xs font-medium text-neutral-500">{t('语义化说明', 'Human-Readable', 'Beschreibung')}</div>
              <div className="mt-1 text-base font-semibold text-indigo-600 dark:text-indigo-400">
                {parsed.error ? '—' : parsed.desc}
              </div>
            </div>
            <div className="border-t border-neutral-200/50 pt-3 dark:border-neutral-800/40">
              <div className="mb-1.5 text-xs font-medium text-neutral-500">{t('最近 3 次执行时间', 'Next 3 Execution Times', 'Nächste 3 Ausführungen')}</div>
              {parsed.error ? (
                <div className="text-xs text-neutral-400">{t('请输入有效的 Cron 表达式', 'Please enter a valid Cron expression', 'Bitte gültigen Cron-Ausdruck eingeben')}</div>
              ) : (
                <ul className="space-y-1 font-mono text-sm text-neutral-700 dark:text-neutral-300">
                  {parsed.nextRuns.map((runTime, i) => (
                    <li key={i}>{i + 1}. {runTime}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>

        {/* 字段转 Cron 表达式 */}
        <div className="theme-surface rounded-xl border border-neutral-200/50 bg-neutral-50/50 p-4 dark:border-neutral-800/40 dark:bg-neutral-900/40">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-neutral-500">{t('字段生成表达式（分/时/日/月/周，支持秒位）', 'Build Expression from Fields (Min/Hour/Day/Month/Week, optional Sec)', 'Ausdruck aus Feldern erstellen (Min/Std/Tag/Mon/Woche, opt. Sek)')}</span>
            <label className="flex items-center gap-1.5 text-xs text-neutral-600 dark:text-neutral-300 cursor-pointer">
              <input
                type="checkbox"
                checked={includeSec}
                onChange={(e) => {
                  const next = e.target.checked
                  setIncludeSec(next)
                  buildFromFields(sec, min, hour, day, month, week, next)
                }}
                className="rounded"
              />
              {t('包含秒位 (6位)', 'Include Seconds (6-field)', 'Mit Sekunden (6 Felder)')}
            </label>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
            {includeSec && (
              <div>
                <label className="block text-[11px] text-neutral-500 mb-1">{t('秒 (0-59)', 'Sec (0-59)', 'Sek (0-59)')}</label>
                <input
                  value={sec}
                  onChange={(e) => { setSec(e.target.value); buildFromFields(e.target.value, min, hour, day, month, week) }}
                  className={`${inputCls} font-mono text-xs`}
                  placeholder="0"
                />
              </div>
            )}
            <div>
              <label className="block text-[11px] text-neutral-500 mb-1">{t('分 (0-59)', 'Min (0-59)', 'Min (0-59)')}</label>
              <input
                value={min}
                onChange={(e) => { setMin(e.target.value); buildFromFields(sec, e.target.value, hour, day, month, week) }}
                className={`${inputCls} font-mono text-xs`}
                placeholder="*"
              />
            </div>
            <div>
              <label className="block text-[11px] text-neutral-500 mb-1">{t('时 (0-23)', 'Hour (0-23)', 'Std (0-23)')}</label>
              <input
                value={hour}
                onChange={(e) => { setHour(e.target.value); buildFromFields(sec, min, e.target.value, day, month, week) }}
                className={`${inputCls} font-mono text-xs`}
                placeholder="*"
              />
            </div>
            <div>
              <label className="block text-[11px] text-neutral-500 mb-1">{t('日 (1-31)', 'Day (1-31)', 'Tag (1-31)')}</label>
              <input
                value={day}
                onChange={(e) => { setDay(e.target.value); buildFromFields(sec, min, hour, e.target.value, month, week) }}
                className={`${inputCls} font-mono text-xs`}
                placeholder="*"
              />
            </div>
            <div>
              <label className="block text-[11px] text-neutral-500 mb-1">{t('月 (1-12)', 'Month (1-12)', 'Mon (1-12)')}</label>
              <input
                value={month}
                onChange={(e) => { setMonth(e.target.value); buildFromFields(sec, min, hour, day, e.target.value, week) }}
                className={`${inputCls} font-mono text-xs`}
                placeholder="*"
              />
            </div>
            <div>
              <label className="block text-[11px] text-neutral-500 mb-1">{t('周 (0-6)', 'Week (0-6)', 'Woche (0-6)')}</label>
              <input
                value={week}
                onChange={(e) => { setWeek(e.target.value); buildFromFields(sec, min, hour, day, month, e.target.value) }}
                className={`${inputCls} font-mono text-xs`}
                placeholder="*"
              />
            </div>
          </div>
        </div>

        {/* 最底部：常用表达式 */}
        <div className="border-t border-neutral-200/50 pt-4 dark:border-neutral-800/40">
          <div className="mb-2.5 text-xs font-medium text-neutral-500">{t('常用表达式', 'Common Presets', 'Häufige Vorlagen')}</div>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <button
                key={p.expr}
                type="button"
                onClick={() => syncFieldsFromExpr(p.expr)}
                className={`${btnSecondary} h-8 px-2.5 text-xs`}
              >
                <span className="font-mono font-semibold">{p.expr}</span>
                <span className="text-neutral-400">· {t(p.zh, p.en, p.de)}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </ToolCard>
  )
}
