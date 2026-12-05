import { useMemo, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { ToolCard, CopyButton, btnSecondary, inputCls, textareaCls } from '../components/ToolLayout'
import { useI18n } from '../i18n'

const SAMPLE_JSON = `{
  "code": 200,
  "data": {
    "items": [
      { "id": 101, "user": { "name": "Alice", "role": "admin" } },
      { "id": 102, "user": { "name": "Bob", "role": "dev" } },
      { "id": 103, "user": { "name": "Charlie", "role": "ops" } }
    ]
  }
}`

function extractByPath(node: unknown, parts: string[]): unknown[] {
  if (parts.length === 0) return [node]
  if (node === null || node === undefined) return []
  if (Array.isArray(node)) {
    return node.flatMap((item) => extractByPath(item, parts))
  }
  if (typeof node === 'object') {
    const [head, ...rest] = parts
    const obj = node as Record<string, unknown>
    if (!(head in obj)) return []
    return extractByPath(obj[head], rest)
  }
  return []
}

function extractRecursive(node: unknown, targetKey: string, fuzzy: boolean): unknown[] {
  if (node === null || node === undefined) return []
  if (Array.isArray(node)) {
    return node.flatMap((item) => extractRecursive(item, targetKey, fuzzy))
  }
  if (typeof node === 'object') {
    const obj = node as Record<string, unknown>
    const results: unknown[] = []
    const lowerTarget = targetKey.toLowerCase()
    for (const [k, v] of Object.entries(obj)) {
      const matched = fuzzy ? k.toLowerCase().includes(lowerTarget) : k === targetKey
      if (matched) {
        results.push(v)
      }
      if (typeof v === 'object' && v !== null) {
        results.push(...extractRecursive(v, targetKey, fuzzy))
      }
    }
    return results
  }
  return []
}

export function JsonKeyExtractTool() {
  const { t } = useI18n()
  const [jsonText, setJsonText] = useState('')
  const [keyPath, setKeyPath] = useState('name')
  const [fuzzy, setFuzzy] = useState(false)
  const [dedup, setDedup] = useState(false)
  const [ignoreEmpty, setIgnoreEmpty] = useState(true)

  const { output, count, error } = useMemo(() => {
    if (!jsonText.trim()) return { output: '', count: 0, error: '' }
    let parsed: unknown
    try {
      parsed = JSON.parse(jsonText)
    } catch {
      return { output: '', count: 0, error: t('JSON 格式有误，请检查语法', 'Invalid JSON syntax', 'Ungültige JSON-Syntax') }
    }

    const trimmedKey = keyPath.trim()
    if (!trimmedKey) return { output: '', count: 0, error: '' }

    const rawValues = trimmedKey.includes('.')
      ? extractByPath(parsed, trimmedKey.split('.').filter(Boolean))
      : extractRecursive(parsed, trimmedKey, fuzzy)

    let lines = rawValues
      .filter((v) => {
        if (!ignoreEmpty) return true
        return v !== null && v !== undefined && v !== ''
      })
      .map((v) => (typeof v === 'object' && v !== null ? JSON.stringify(v) : String(v)))

    if (dedup) {
      lines = Array.from(new Set(lines))
    }

    return { output: lines.join('\n'), count: lines.length, error: '' }
  }, [dedup, fuzzy, ignoreEmpty, jsonText, keyPath, t])

  return (
    <ToolCard
      title={t('JSON 键值提取', 'JSON Key Extractor', 'JSON-Schlüssel-Extraktor')}
      description={t(
        '粘贴 JSON 字符串，按 Key 或嵌套路径提取对应值；若目标在列表中，自动按行输出每一项的值',
        'Paste JSON and extract values by key or dot-path; list items are output one per line',
        'JSON einfügen und Werte nach Schlüssel oder Pfad zeilenweise extrahieren'
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <input
            type="text"
            value={keyPath}
            onChange={(e) => setKeyPath(e.target.value)}
            placeholder={t('输入关键字（如 rowkey、url、time、uuid）或路径（如 data.items.name）', 'Enter keyword (e.g. rowkey, url, time, uuid) or dot-path', 'Schlüsselwort oder Pfad eingeben')}
            className={`${inputCls} max-w-md font-mono text-xs`}
          />
          <label className="flex cursor-pointer items-center gap-1.5 text-xs text-neutral-600 dark:text-neutral-300">
            <input type="checkbox" checked={fuzzy} onChange={(e) => setFuzzy(e.target.checked)} />
            <span>{t('模糊匹配关键字', 'Fuzzy match', 'Unscharfe Suche')}</span>
          </label>
          <label className="flex cursor-pointer items-center gap-1.5 text-xs text-neutral-600 dark:text-neutral-300">
            <input type="checkbox" checked={dedup} onChange={(e) => setDedup(e.target.checked)} />
            <span>{t('去重', 'Deduplicate', 'Duplikate entfernen')}</span>
          </label>
          <label className="flex cursor-pointer items-center gap-1.5 text-xs text-neutral-600 dark:text-neutral-300">
            <input type="checkbox" checked={ignoreEmpty} onChange={(e) => setIgnoreEmpty(e.target.checked)} />
            <span>{t('忽略空值', 'Ignore empty', 'Leere ignorieren')}</span>
          </label>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setJsonText(SAMPLE_JSON)
              setKeyPath('name')
            }}
            className={btnSecondary}
          >
            {t('填入示例', 'Load Sample', 'Beispiel')}
          </button>
          {jsonText && (
            <button type="button" onClick={() => setJsonText('')} className={btnSecondary}>
              <Trash2 className="h-3.5 w-3.5" />
              {t('清空', 'Clear', 'Leeren')}
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        <span className="text-neutral-400">{t('常用关键字:', 'Quick keys:', 'Schnellwahl:')}</span>
        {['id', 'rowkey', 'url', 'time', 'uuid', 'name'].map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setKeyPath(k)}
            className="rounded border border-neutral-200/70 px-2 py-0.5 font-mono text-neutral-600 hover:bg-neutral-100 dark:border-neutral-800/60 dark:text-neutral-400 dark:hover:bg-neutral-800/60"
          >
            {k}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-lg border border-rose-300/70 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-neutral-500">
            {t('输入 JSON 字符串', 'Input JSON', 'JSON-Eingabe')}
          </span>
          <textarea
            rows={14}
            value={jsonText}
            onChange={(e) => setJsonText(e.target.value)}
            placeholder={t('在此粘贴 JSON 对象或数组...', 'Paste JSON object or array here...', 'JSON-Objekt oder -Array hier einfügen...')}
            className={`${textareaCls} font-mono text-xs`}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-neutral-500">
              {t(`提取结果（共 ${count} 行）`, `Extracted (${count} lines)`, `Ergebnis (${count} Zeilen)`)}
            </span>
            <CopyButton text={output} label={t('复制结果', 'Copy', 'Kopieren')} />
          </div>
          <textarea
            rows={14}
            readOnly
            value={output}
            placeholder={t('提取结果将按行显示在这里...', 'Extracted values will appear here line by line...', 'Extrahierte Werte erscheinen hier...')}
            className={`${textareaCls} bg-neutral-50/70 font-mono text-xs dark:bg-neutral-900/40`}
          />
        </div>
      </div>
    </ToolCard>
  )
}
