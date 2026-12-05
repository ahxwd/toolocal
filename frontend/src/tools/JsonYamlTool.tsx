import { useState } from 'react'
import yaml from 'js-yaml'
import { ToolCard, CopyButton, btnPrimary, btnSecondary, textareaCls } from '../components/ToolLayout'
import { useI18n } from '../i18n'

export function JsonYamlTool() {
  const { t } = useI18n()
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')

  const sortObjectKeys = (val: unknown, desc = false): unknown => {
    if (Array.isArray(val)) return val.map((item) => sortObjectKeys(item, desc))
    if (val !== null && typeof val === 'object') {
      const keys = Object.keys(val as Record<string, unknown>).sort((a, b) =>
        desc ? b.localeCompare(a) : a.localeCompare(b)
      )
      const sorted: Record<string, unknown> = {}
      for (const k of keys) {
        sorted[k] = sortObjectKeys((val as Record<string, unknown>)[k], desc)
      }
      return sorted
    }
    return val
  }

  const sortJsonKeys = (desc = false) => {
    setError('')
    setStatus('')
    try {
      const obj = JSON.parse(input)
      setOutput(JSON.stringify(sortObjectKeys(obj, desc), null, 2))
      setStatus(desc ? t('已按 Key 降序排列 JSON 键值', 'JSON keys sorted descending', 'JSON-Schlüssel absteigend sortiert') : t('已按 Key 升序排列 JSON 键值', 'JSON keys sorted ascending', 'JSON-Schlüssel aufsteigend sortiert'))
    } catch (e: any) {
      setError(`${t('JSON 语法错误', 'JSON syntax error', 'JSON-Syntaxfehler')}: ${e.message}`)
    }
  }

  const formatJson = (indent: number) => {
    setError('')
    setStatus('')
    try {
      const obj = JSON.parse(input)
      setOutput(JSON.stringify(obj, null, indent))
      setStatus(indent > 0 ? t('JSON 格式校验通过，已格式化', 'Valid JSON, formatted', 'Gültiges JSON, formatiert') : t('JSON 格式校验通过，已压缩', 'Valid JSON, minified', 'Gültiges JSON, minimiert'))
    } catch (e: any) {
      setError(`${t('JSON 语法错误', 'JSON syntax error', 'JSON-Syntaxfehler')}: ${e.message}`)
    }
  }

  const validateYaml = () => {
    setError('')
    setStatus('')
    try {
      const obj = yaml.load(input)
      setOutput(yaml.dump(obj, { indent: 2 }))
      setStatus(t('YAML 格式校验通过，已格式化', 'Valid YAML, formatted', 'Gültiges YAML, formatiert'))
    } catch (e: any) {
      setError(`${t('YAML 语法错误', 'YAML syntax error', 'YAML-Syntaxfehler')}: ${e.message}`)
    }
  }

  const jsonToYaml = () => {
    setError('')
    setStatus('')
    try {
      const obj = JSON.parse(input)
      setOutput(yaml.dump(obj, { indent: 2 }))
      setStatus(t('已将 JSON 转换为 YAML', 'Converted JSON to YAML', 'JSON in YAML konvertiert'))
    } catch (e: any) {
      setError(`${t('JSON 解析失败', 'JSON parse failed', 'JSON-Analyse fehlgeschlagen')}: ${e.message}`)
    }
  }

  const yamlToJson = () => {
    setError('')
    setStatus('')
    try {
      const obj = yaml.load(input)
      setOutput(JSON.stringify(obj, null, 2))
      setStatus(t('已将 YAML 转换为 JSON', 'Converted YAML to JSON', 'YAML in JSON konvertiert'))
    } catch (e: any) {
      setError(`${t('YAML 解析失败', 'YAML parse failed', 'YAML-Analyse fehlgeschlagen')}: ${e.message}`)
    }
  }

  return (
    <ToolCard
      title={t('JSON / YAML 格式化与校验', 'JSON / YAML Formatter & Validator', 'JSON / YAML Formatierer & Validator')}
      description={t('支持 JSON 格式化/压缩、YAML 校验格式化，以及 JSON 与 YAML 互相转换', 'Format/minify JSON, validate/format YAML, and convert between JSON and YAML', 'JSON formatieren/minimieren, YAML validieren/formatieren und zwischen JSON und YAML konvertieren')}
      guide={
        <div className="space-y-1">
          <p>• <strong>{t('JSON 样例', 'JSON Example', 'JSON-Beispiel')}</strong>：<code>{`{"name":"toolocal","port":8080,"tags":["dev","ops"]}`}</code></p>
          <p>• <strong>{t('YAML 样例', 'YAML Example', 'YAML-Beispiel')}</strong>：<code>{`server:\n  port: 8080\n  env: prod`}</code></p>
        </div>
      }
      actions={
        <>
          <button onClick={() => formatJson(2)} className={btnPrimary}>{t('格式化 JSON', 'Format JSON', 'JSON formatieren')}</button>
          <button onClick={() => formatJson(0)} className={btnSecondary}>{t('压缩 JSON', 'Minify JSON', 'JSON minimieren')}</button>
          <button onClick={() => sortJsonKeys(false)} className={btnSecondary}>{t('键值升序', 'Sort Keys ↑', 'Schlüssel ↑')}</button>
          <button onClick={() => sortJsonKeys(true)} className={btnSecondary}>{t('键值降序', 'Sort Keys ↓', 'Schlüssel ↓')}</button>
          <button onClick={validateYaml} className={btnSecondary}>{t('校验/格式化 YAML', 'Validate/Format YAML', 'YAML prüfen/formatieren')}</button>
          <button onClick={jsonToYaml} className={btnSecondary}>JSON → YAML</button>
          <button onClick={yamlToJson} className={btnSecondary}>YAML → JSON</button>
          <button
            onClick={() => {
              setInput('')
              setOutput('')
              setError('')
              setStatus('')
            }}
            className={btnSecondary}
          >
            {t('清空', 'Clear', 'Leeren')}
          </button>
        </>
      }
    >
      {error && (
        <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/50 dark:text-rose-300">
          {error}
        </div>
      )}
      {status && !error && (
        <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/50 dark:text-emerald-300">
          {status}
        </div>
      )}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="flex flex-col gap-2">
          <div className="flex h-9 items-center justify-between">
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">{t('输入内容', 'Input', 'Eingabe')}</span>
            <span className="text-xs text-neutral-400">{input.length} {t('字符', 'chars', 'Zeichen')}</span>
          </div>
          <textarea
            rows={10}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t('在此粘贴 JSON 或 YAML 内容...', 'Paste JSON or YAML here...', 'JSON oder YAML hier einfügen...')}
            className={textareaCls}
          />
        </div>
        <div className="flex flex-col gap-2">
          <div className="flex h-9 items-center justify-between">
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">{t('输出结果', 'Output', 'Ausgabe')}</span>
            <CopyButton text={output} />
          </div>
          <textarea
            rows={10}
            value={output}
            readOnly
            placeholder={t('处理结果将显示在这里...', 'Result will appear here...', 'Ergebnis wird hier angezeigt...')}
            className={textareaCls}
          />
        </div>
      </div>
    </ToolCard>
  )
}
