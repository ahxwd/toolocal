import { useMemo, useState } from 'react'
import { ToolCard, CopyButton, btnPrimary, btnSecondary, textareaCls } from '../components/ToolLayout'
import { useI18n } from '../i18n'

export function WordCountTool() {
  const { t } = useI18n()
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
    <ToolCard
      title={t('字数统计', 'Word Counter', 'Wortzähler')}
      description={t('实时统计字符数、中文字数、词数与行数', 'Real-time count of characters, Chinese characters, words, and lines', 'Echtzeit-Zählung von Zeichen, chinesischen Zeichen, Wörtern und Zeilen')}
      guide={
        <div className="space-y-1">
          <p>• <strong>{t('适合做什么', 'Use Cases', 'Anwendungsfälle')}</strong>：{t('撰稿、翻译或接口字段长度校验时，快速统计文本的总字符数、中文字数、英文词数与行数。', 'Quickly count total characters, Chinese characters, English words, and lines when writing, translating, or validating field lengths.', 'Zählen Sie schnell Gesamtzeichen, chinesische Zeichen, englische Wörter und Zeilen beim Schreiben, Übersetzen oder Validieren.')}</p>
          <p>• <strong>{t('怎么用', 'How to Use', 'Anleitung')}</strong>：{t('在下方文本框粘贴或输入内容，顶部统计卡片将实时更新各项字数指标。', 'Paste or type text below; the summary cards above update all counts in real time.', 'Fügen Sie unten Text ein oder tippen Sie ihn ein; die Übersichtskarten aktualisieren sich in Echtzeit.')}</p>
        </div>
      }
    >
      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[
          { label: t('总字符数', 'Characters', 'Zeichen'), val: stats.chars },
          { label: t('不含空白', 'No Spaces', 'Ohne Leerzeichen'), val: stats.charsNoSpace },
          { label: t('中文字数', 'Chinese Chars', 'Chinesische Zeichen'), val: stats.chinese },
          { label: t('词/字数', 'Words', 'Wörter'), val: stats.words },
          { label: t('总行数', 'Lines', 'Zeilen'), val: stats.lines },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-slate-200 bg-white p-3 text-center dark:border-slate-800 dark:bg-slate-900">
            <div className="text-xs text-slate-500">{s.label}</div>
            <div className="mt-1 font-mono text-xl font-bold text-indigo-600 dark:text-indigo-400">{s.val}</div>
          </div>
        ))}
      </div>
      <textarea rows={8} value={text} onChange={(e) => setText(e.target.value)} placeholder={t('在此输入或粘贴文本...', 'Type or paste text here...', 'Text hier eingeben oder einfügen...')} className={textareaCls} />
    </ToolCard>
  )
}

export function DedupTool() {
  const { t } = useI18n()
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
      title={t('文本去重', 'Text Deduplicator', 'Text-Duplikate entfernen')}
      description={t('按行去除重复文本，保持原有顺序', 'Remove duplicate lines while preserving original order', 'Doppelte Zeilen unter Beibehaltung der Reihenfolge entfernen')}
      guide={
        <div className="space-y-1">
          <p>• <strong>{t('适合做什么', 'Use Cases', 'Anwendungsfälle')}</strong>：{t('清洗日志、名单、配置项或导出的 ID 列表，快速去除重复行并保留首次出现的顺序。', 'Clean logs, lists, config items, or exported ID lists by removing duplicates while keeping first-seen order.', 'Bereinigen Sie Logs, Listen, Konfigurationen oder ID-Listen unter Beibehaltung der ersten Reihenfolge.')}</p>
          <p>• <strong>{t('怎么用', 'How to Use', 'Anleitung')}</strong>：{t('在左侧粘贴多行文本，右侧将实时输出去重后的结果并显示去重前后行数对比。', 'Paste multi-line text on the left and click a deduplicate button to output unique lines on the right.', 'Fügen Sie links mehrzeiligen Text ein und klicken Sie auf eine Schaltfläche, um rechts eindeutige Zeilen auszugeben.')}</p>
        </div>
      }
      actions={
        <>
          <button onClick={() => deduplicate(true)} className={btnPrimary}>{t('去重（忽略首尾空格/空行）', 'Dedup (Trim & Skip Empty)', 'Duplikate entfernen (Trim & Leerzeilen überspringen)')}</button>
          <button onClick={() => deduplicate(false)} className={btnSecondary}>{t('严格按行去重', 'Strict Line Dedup', 'Strikte Zeilendeduplizierung')}</button>
        </>
      }
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="flex flex-col gap-2">
          <div className="flex h-9 items-center justify-between">
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">{t('输入文本', 'Input Text', 'Eingabetext')}</span>
          </div>
          <textarea rows={8} value={input} onChange={(e) => setInput(e.target.value)} placeholder={t('每行一条数据...', 'One item per line...', 'Ein Eintrag pro Zeile...')} className={textareaCls} />
        </div>
        <div className="flex flex-col gap-2">
          <div className="flex h-9 items-center justify-between">
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">{t('去重结果', 'Deduplicated Result', 'Bereinigtes Ergebnis')}</span>
            <CopyButton text={output} />
          </div>
          <textarea rows={8} value={output} readOnly placeholder={t('去重后的结果将显示在这里...', 'Deduplicated result will appear here...', 'Das bereinigte Ergebnis wird hier angezeigt...')} className={textareaCls} />
        </div>
      </div>
    </ToolCard>
  )
}

export function TextProcessTool() {
  const { t } = useI18n()
  const [tab, setTab] = useState<'case' | 'replace' | 'whitespace' | 'sort'>('case')
  const [input, setInput] = useState('hello_world\nfoo-bar\nBazQux\n  hello   world\t!')
  const [output, setOutput] = useState('')

  // Replace state
  const [useRegex, setUseRegex] = useState(false)
  const [caseInsensitive, setCaseInsensitive] = useState(false)
  const [batchMode, setBatchMode] = useState(false)
  const [findStr, setFindStr] = useState('hello')
  const [replaceStr, setReplaceStr] = useState('hi')
  const [batchRules, setBatchRules] = useState('hello => hi\nworld => toolocal')
  const [replaceErr, setReplaceErr] = useState('')

  const splitWords = (s: string) =>
    s
      .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
      .replace(/[_\-]+/g, ' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean)

  const convertCase = (type: 'upper' | 'lower' | 'title' | 'camel' | 'pascal' | 'snake' | 'kebab' | 'const') => {
    const lines = input.split(/\r?\n/)
    const res = lines.map((line) => {
      if (type === 'upper') return line.toUpperCase()
      if (type === 'lower') return line.toLowerCase()
      const words = splitWords(line)
      if (words.length === 0) return ''
      switch (type) {
        case 'title':
          return words.map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ')
        case 'camel':
          return words
            .map((w, i) => (i === 0 ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()))
            .join('')
        case 'pascal':
          return words.map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join('')
        case 'snake':
          return words.map((w) => w.toLowerCase()).join('_')
        case 'kebab':
          return words.map((w) => w.toLowerCase()).join('-')
        case 'const':
          return words.map((w) => w.toUpperCase()).join('_')
      }
    })
    setOutput(res.join('\n'))
  }

  const runReplace = () => {
    setReplaceErr('')
    try {
      let res = input
      const flags = caseInsensitive ? 'gi' : 'g'
      if (!batchMode) {
        if (!findStr) {
          setOutput(res)
          return
        }
        if (useRegex) {
          res = res.replace(new RegExp(findStr, flags), replaceStr)
        } else {
          res = caseInsensitive
            ? res.replace(new RegExp(findStr.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), replaceStr)
            : res.split(findStr).join(replaceStr)
        }
      } else {
        const rules = batchRules
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean)
        for (const rule of rules) {
          const idx = rule.indexOf('=>')
          if (idx === -1) continue
          const f = rule.slice(0, idx).trim()
          const r = rule.slice(idx + 2).trim()
          if (!f) continue
          if (useRegex) {
            res = res.replace(new RegExp(f, flags), r)
          } else {
            res = caseInsensitive
              ? res.replace(new RegExp(f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), r)
              : res.split(f).join(r)
          }
        }
      }
      setOutput(res)
    } catch (e: any) {
      setReplaceErr(t(`正则错误: ${e.message}`, `Regex error: ${e.message}`, `Regex-Fehler: ${e.message}`))
    }
  }

  const visualizeWhitespace = (text: string) =>
    text
      .replace(/ /g, '·')
      .replace(/\t/g, '→\t')
      .replace(/\u00A0/g, '␣')
      .replace(/\r/g, '␍')
      .replace(/\n/g, '↵\n')

  const runSortDedup = (opts: { sort?: 'asc' | 'desc'; dedup?: boolean; trimEmpty?: boolean }) => {
    let lines = input.split(/\r?\n/)
    if (opts.trimEmpty) lines = lines.filter((l) => l.trim() !== '')
    if (opts.dedup) lines = Array.from(new Set(lines))
    if (opts.sort === 'asc') lines.sort((a, b) => a.localeCompare(b))
    if (opts.sort === 'desc') lines.sort((a, b) => b.localeCompare(a))
    setOutput(lines.join('\n'))
  }

  return (
    <ToolCard
      title={t('文本处理工具箱', 'Text Processing Toolbox', 'Textverarbeitungs-Toolbox')}
      description={t('大小写/驼峰转换、普通/正则批量替换、空白字符可视化、排序与去重', 'Case/camelCase conversion, plain/regex batch replace, whitespace visualizer, sort & dedup', 'Groß-/Kleinschreibung, Suchen/Ersetzen (Regex), Leerzeichen-Visualisierung, Sortieren & Deduplizieren')}
      guide={
        <div className="space-y-1">
          <p>• <strong>{t('适合做什么', 'Use Cases', 'Anwendungsfälle')}</strong>：{t('一站式完成变量命名格式转换（驼峰/下划线）、批量正则替换、排查隐藏空白字符以及多行排序去重。', 'All-in-one tool for variable naming conversion, batch regex replacement, inspecting hidden whitespace, and sorting/deduping lines.', 'All-in-One-Tool für Benennungskonvertierung, Batch-Regex-Ersetzung, versteckte Leerzeichen und Sortieren/Deduplizieren.')}</p>
          <p>• <strong>{t('怎么用', 'How to Use', 'Anleitung')}</strong>：{t('在顶部切换所需处理模式，在输入区粘贴文本并配置对应规则，即可实时生成处理结果并一键复制。', 'Switch modes at the top, paste text into the input area, configure rules, and copy the output.', 'Wählen Sie oben den Modus, fügen Sie Text ein, konfigurieren Sie die Regeln und kopieren Sie das Ergebnis.')}</p>
        </div>
      }
      actions={
        <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
          {[
            { id: 'case', label: t('大小写转换', 'Case Convert', 'Groß/Klein') },
            { id: 'replace', label: t('文本替换', 'Replace', 'Ersetzen') },
            { id: 'whitespace', label: t('空白可视化', 'Whitespace', 'Leerzeichen') },
            { id: 'sort', label: t('排序/去重', 'Sort / Dedup', 'Sortieren') },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id as any)}
              className={`px-2.5 py-1 text-xs rounded-md font-medium transition-colors ${
                tab === item.id ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-sm' : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      }
    >
      <div className="space-y-4">
        {tab === 'case' && (
          <div className="flex flex-wrap gap-2">
            <button onClick={() => convertCase('upper')} className={btnSecondary}>{t('全大写 (UPPER)', 'UPPER', 'GROSS (UPPER)')}</button>
            <button onClick={() => convertCase('lower')} className={btnSecondary}>{t('全小写 (lower)', 'lower', 'klein (lower)')}</button>
            <button onClick={() => convertCase('title')} className={btnSecondary}>{t('首字母大写 (Title)', 'Title Case', 'Titelschreibung (Title)')}</button>
            <button onClick={() => convertCase('camel')} className={btnSecondary}>{t('小驼峰 (camelCase)', 'camelCase', 'camelCase')}</button>
            <button onClick={() => convertCase('pascal')} className={btnSecondary}>{t('大驼峰 (PascalCase)', 'PascalCase', 'PascalCase')}</button>
            <button onClick={() => convertCase('snake')} className={btnSecondary}>{t('蛇形 (snake_case)', 'snake_case', 'snake_case')}</button>
            <button onClick={() => convertCase('kebab')} className={btnSecondary}>{t('短横线 (kebab-case)', 'kebab-case', 'kebab-case')}</button>
            <button onClick={() => convertCase('const')} className={btnSecondary}>{t('常量 (CONSTANT_CASE)', 'CONSTANT_CASE', 'CONSTANT_CASE')}</button>
          </div>
        )}

        {tab === 'replace' && (
          <div className="space-y-3 rounded-xl border border-slate-200 dark:border-slate-800 p-3 bg-slate-50/50 dark:bg-slate-900/40">
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={useRegex} onChange={(e) => setUseRegex(e.target.checked)} />
                {t('正则表达式', 'Regex', 'Regulärer Ausdruck')}
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={caseInsensitive} onChange={(e) => setCaseInsensitive(e.target.checked)} />
                {t('忽略大小写', 'Case Insensitive', 'Groß-/Kleinschreibung ignorieren')}
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={batchMode} onChange={(e) => setBatchMode(e.target.checked)} />
                {t('批量规则 (每行: 查找 => 替换)', 'Batch Rules (per line: find => replace)', 'Batch-Regeln (pro Zeile: Suchen => Ersetzen)')}
              </label>
              <button onClick={runReplace} className={btnPrimary}>{t('执行替换', 'Replace', 'Ersetzen')}</button>
            </div>
            {!batchMode ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  value={findStr}
                  onChange={(e) => setFindStr(e.target.value)}
                  placeholder={t('查找内容...', 'Find...', 'Suchen nach...')}
                  className="px-3 py-1.5 text-sm font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
                <input
                  value={replaceStr}
                  onChange={(e) => setReplaceStr(e.target.value)}
                  placeholder={t('替换为...', 'Replace with...', 'Ersetzen durch...')}
                  className="px-3 py-1.5 text-sm font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>
            ) : (
              <textarea
                rows={3}
                value={batchRules}
                onChange={(e) => setBatchRules(e.target.value)}
                placeholder={t('每行一条规则，格式：查找 => 替换', 'One rule per line: find => replace', 'Eine Regel pro Zeile: Suchen => Ersetzen')}
                className={textareaCls}
              />
            )}
            {replaceErr && <div className="text-xs text-rose-600">{replaceErr}</div>}
          </div>
        )}

        {tab === 'whitespace' && (
          <div className="text-xs text-slate-500">
            {t('图例：', 'Legend: ', 'Legende: ')}<code className="px-1 bg-slate-100 dark:bg-slate-800 rounded">·</code> {t('空格，', 'Space, ', 'Leerzeichen, ')}
            <code className="px-1 bg-slate-100 dark:bg-slate-800 rounded">→</code> {t('制表符 (Tab)，', 'Tab, ', 'Tabulator, ')}
            <code className="px-1 bg-slate-100 dark:bg-slate-800 rounded">↵</code> {t('换行 (LF)，', 'Newline (LF), ', 'Zeilenumbruch (LF), ')}
            <code className="px-1 bg-slate-100 dark:bg-slate-800 rounded">␍</code> {t('回车 (CR)，', 'Carriage Return (CR), ', 'Wagenrücklauf (CR), ')}
            <code className="px-1 bg-slate-100 dark:bg-slate-800 rounded">␣</code> {t('不间断空格 (NBSP)', 'Non-breaking Space (NBSP)', 'Geschütztes Leerzeichen (NBSP)')}
          </div>
        )}

        {tab === 'sort' && (
          <div className="flex flex-wrap gap-2">
            <button onClick={() => runSortDedup({ sort: 'asc' })} className={btnSecondary}>{t('升序排序', 'Sort Ascending', 'Aufsteigend sortieren')}</button>
            <button onClick={() => runSortDedup({ sort: 'desc' })} className={btnSecondary}>{t('降序排序', 'Sort Descending', 'Absteigend sortieren')}</button>
            <button onClick={() => runSortDedup({ dedup: true })} className={btnSecondary}>{t('仅去重', 'Dedup Only', 'Nur duplikate entfernen')}</button>
            <button onClick={() => runSortDedup({ sort: 'asc', dedup: true, trimEmpty: true })} className={btnPrimary}>{t('去重 + 升序 + 去空行', 'Dedup + Sort Asc + Trim Empty', 'Deduplizieren + Aufsteigend + Leerzeilen entfernen')}</button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-slate-500">{t('输入文本', 'Input Text', 'Eingabetext')}</span>
            <textarea rows={9} value={input} onChange={(e) => setInput(e.target.value)} className={textareaCls} />
          </div>
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">{t('输出结果', 'Output Result', 'Ausgabe')}</span>
              <CopyButton text={tab === 'whitespace' ? visualizeWhitespace(input) : output} />
            </div>
            {tab === 'whitespace' ? (
              <div className="min-h-[210px] max-h-80 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/50 p-3 font-mono text-sm leading-relaxed whitespace-pre-wrap break-all">
                {Array.from(input).map((ch, idx) => {
                  if (ch === ' ') return <span key={idx} className="text-sky-500 font-bold">·</span>
                  if (ch === '\t') return <span key={idx} className="text-amber-500 font-bold">→{'\t'}</span>
                  if (ch === '\u00A0') return <span key={idx} className="text-purple-500 font-bold">␣</span>
                  if (ch === '\r') return <span key={idx} className="text-rose-500 font-bold">␍</span>
                  if (ch === '\n') return <span key={idx}><span className="text-emerald-500 font-bold">↵</span>{'\n'}</span>
                  return <span key={idx}>{ch}</span>
                })}
              </div>
            ) : (
              <textarea
                rows={9}
                readOnly
                value={output}
                className={textareaCls}
              />
            )}
          </div>
        </div>
      </div>
    </ToolCard>
  )
}
