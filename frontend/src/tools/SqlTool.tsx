import { useState } from 'react'
import { format } from 'sql-formatter'
import { ToolCard, CopyButton, StatusBanner, btnPrimary, btnSecondary, selectCls, textareaCls } from '../components/ToolLayout'
import { useI18n } from '../i18n'

function minifySqlSafe(sql: string): string {
  let out = ''
  let i = 0
  const n = sql.length
  let lastSpace = false
  while (i < n) {
    const ch = sql[i]
    // Quoted strings or identifiers
    if (ch === "'" || ch === '"' || ch === '`') {
      const quote = ch
      out += ch
      i++
      while (i < n) {
        out += sql[i]
        if (sql[i] === '\\' && i + 1 < n) {
          i++
          out += sql[i]
        } else if (sql[i] === quote) {
          if (i + 1 < n && sql[i + 1] === quote) {
            i++
            out += sql[i]
          } else {
            i++
            break
          }
        }
        i++
      }
      lastSpace = false
      continue
    }
    // Line comment
    if (ch === '-' && i + 1 < n && sql[i + 1] === '-') {
      while (i < n && sql[i] !== '\n') i++
      if (!lastSpace && out.length > 0) {
        out += ' '
        lastSpace = true
      }
      continue
    }
    // Block comment
    if (ch === '/' && i + 1 < n && sql[i + 1] === '*') {
      i += 2
      while (i + 1 < n && !(sql[i] === '*' && sql[i + 1] === '/')) i++
      i += 2
      if (!lastSpace && out.length > 0) {
        out += ' '
        lastSpace = true
      }
      continue
    }
    if (/\s/.test(ch)) {
      if (!lastSpace && out.length > 0) {
        out += ' '
        lastSpace = true
      }
      i++
      continue
    }
    out += ch
    lastSpace = false
    i++
  }
  return out.trim()
}

export function SqlTool() {
  const { t } = useI18n()
  const [input, setInput] = useState('SELECT id, name, created_at FROM users WHERE status = 1 ORDER BY id DESC LIMIT 10;')
  const [dialect, setDialect] = useState<'sql' | 'mysql' | 'postgresql' | 'sqlite' | 'plsql' | 'tsql' | 'hive'>('mysql')
  const [keywordCase, setKeywordCase] = useState<'upper' | 'lower' | 'preserve'>('upper')
  const [output, setOutput] = useState('')
  const [error, setError] = useState('')

  const doFormat = () => {
    setError('')
    try {
      setOutput(format(input, { language: dialect, keywordCase }))
    } catch (e: any) {
      setError(`${t('格式化失败', 'Format failed', 'Formatierung fehlgeschlagen')}: ${e.message}`)
    }
  }

  const doMinify = () => {
    setError('')
    try {
      setOutput(minifySqlSafe(input))
    } catch (e: any) {
      setError(`${t('压缩失败', 'Minify failed', 'Komprimierung fehlgeschlagen')}: ${e.message}`)
    }
  }

  return (
    <ToolCard
      title={t('SQL 格式化', 'SQL Formatter', 'SQL-Formatierer')}
      description={t('支持 MySQL / PostgreSQL / Oracle / SQL Server / SQLite / Hive 美化、安全压缩与关键字大小写', 'Format, minify, and change keyword case for MySQL / PostgreSQL / Oracle / SQL Server / SQLite / Hive', 'Formatieren, Komprimieren und Schlüsselwort-Schreibweise für MySQL / PostgreSQL / Oracle / SQL Server / SQLite / Hive')}
      guide={
        <div className="space-y-1">
          <p>• <strong>{t('适合做什么', 'Use Cases', 'Anwendungsfälle')}</strong>：{t('将日志或代码中的单行复杂 SQL 语句格式化为易读缩进结构，或将多行 SQL 安全压缩为单行以便脚本/命令行传参。', 'Format complex single-line SQL into readable indented queries, or safely minify multi-line SQL into one line.', 'Komplexe einzeilige SQL-Abfragen lesbar einrücken oder mehrzeiliges SQL sicher in eine Zeile komprimieren.')}</p>
          <p>• <strong>{t('怎么用', 'How to Use', 'Verwendung')}</strong>：{t('选择对应数据库方言与关键字大小写规则，在左侧粘贴 SQL 即可自动格式化，点击“压缩”可转为紧凑单行。', 'Select the SQL dialect and keyword case, paste SQL on the left, and click Format or Minify.', 'SQL-Dialekt und Schlüsselwort-Schreibweise wählen, links SQL einfügen und auf Formatieren oder Komprimieren klicken.')}</p>
        </div>
      }
      actions={
        <>
          <select value={dialect} onChange={(e) => setDialect(e.target.value as any)} className={selectCls}>
            <option value="mysql">MySQL</option>
            <option value="postgresql">PostgreSQL</option>
            <option value="sqlite">SQLite</option>
            <option value="plsql">Oracle (PL/SQL)</option>
            <option value="tsql">SQL Server (T-SQL)</option>
            <option value="hive">Hive</option>
            <option value="sql">Standard SQL</option>
          </select>
          <select value={keywordCase} onChange={(e) => setKeywordCase(e.target.value as any)} className={selectCls}>
            <option value="upper">{t('关键字大写', 'UPPERCASE', 'GROSSBUCHSTABEN')}</option>
            <option value="lower">{t('关键字小写', 'lowercase', 'kleinbuchstaben')}</option>
            <option value="preserve">{t('保持原样', 'Preserve', 'Beibehalten')}</option>
          </select>
          <button onClick={doFormat} className={btnPrimary}>{t('格式化 SQL', 'Format SQL', 'SQL formatieren')}</button>
          <button onClick={doMinify} className={btnSecondary}>{t('压缩 SQL', 'Minify SQL', 'SQL komprimieren')}</button>
          <button onClick={() => { setInput(''); setOutput(''); setError('') }} className={btnSecondary}>{t('清空', 'Clear', 'Leeren')}</button>
        </>
      }
    >
      <StatusBanner type="error" message={error} className="mb-4" />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="flex flex-col gap-2">
          <div className="flex h-9 items-center justify-between">
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">{t('输入 SQL', 'Input SQL', 'Eingabe-SQL')}</span>
          </div>
          <textarea rows={9} value={input} onChange={(e) => setInput(e.target.value)} placeholder={t('在此粘贴 SQL 语句...', 'Paste SQL statement here...', 'SQL-Anweisung hier einfügen...')} className={textareaCls} />
        </div>
        <div className="flex flex-col gap-2">
          <div className="flex h-9 items-center justify-between">
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">{t('格式化结果', 'Formatted Result', 'Formatiertes Ergebnis')}</span>
            <CopyButton text={output} />
          </div>
          <textarea rows={9} value={output} readOnly placeholder={t('格式化后的 SQL 将显示在这里...', 'Formatted SQL will appear here...', 'Formatiertes SQL wird hier angezeigt...')} className={textareaCls} />
        </div>
      </div>
    </ToolCard>
  )
}
