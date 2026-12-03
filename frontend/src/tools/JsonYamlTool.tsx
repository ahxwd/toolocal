import { useState } from 'react'
import yaml from 'js-yaml'
import { ToolCard, CopyButton, btnPrimary, btnSecondary, textareaCls } from '../components/ToolLayout'

export function JsonYamlTool() {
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
      setStatus(desc ? '已按 Key 降序排列 JSON 键值' : '已按 Key 升序排列 JSON 键值')
    } catch (e: any) {
      setError(`JSON 语法错误: ${e.message}`)
    }
  }

  const formatJson = (indent: number) => {
    setError('')
    setStatus('')
    try {
      const obj = JSON.parse(input)
      setOutput(JSON.stringify(obj, null, indent))
      setStatus(indent > 0 ? 'JSON 格式校验通过，已格式化' : 'JSON 格式校验通过，已压缩')
    } catch (e: any) {
      setError(`JSON 语法错误: ${e.message}`)
    }
  }

  const validateYaml = () => {
    setError('')
    setStatus('')
    try {
      const obj = yaml.load(input)
      setOutput(yaml.dump(obj, { indent: 2 }))
      setStatus('YAML 格式校验通过，已格式化')
    } catch (e: any) {
      setError(`YAML 语法错误: ${e.message}`)
    }
  }

  const jsonToYaml = () => {
    setError('')
    setStatus('')
    try {
      const obj = JSON.parse(input)
      setOutput(yaml.dump(obj, { indent: 2 }))
      setStatus('已将 JSON 转换为 YAML')
    } catch (e: any) {
      setError(`JSON 解析失败: ${e.message}`)
    }
  }

  const yamlToJson = () => {
    setError('')
    setStatus('')
    try {
      const obj = yaml.load(input)
      setOutput(JSON.stringify(obj, null, 2))
      setStatus('已将 YAML 转换为 JSON')
    } catch (e: any) {
      setError(`YAML 解析失败: ${e.message}`)
    }
  }

  return (
    <ToolCard
      title="JSON / YAML 格式化与校验"
      description="支持 JSON 格式化/压缩、YAML 校验格式化，以及 JSON 与 YAML 互相转换"
      guide={
        <div className="space-y-1">
          <p>• <strong>JSON 样例</strong>：<code>{`{"name":"toolocal","port":8080,"tags":["dev","ops"]}`}</code></p>
          <p>• <strong>YAML 样例</strong>：<code>{`server:\n  port: 8080\n  env: prod`}</code></p>
        </div>
      }
      actions={
        <>
          <button onClick={() => formatJson(2)} className={btnPrimary}>格式化 JSON</button>
          <button onClick={() => formatJson(0)} className={btnSecondary}>压缩 JSON</button>
          <button onClick={() => sortJsonKeys(false)} className={btnSecondary}>键值升序</button>
          <button onClick={() => sortJsonKeys(true)} className={btnSecondary}>键值降序</button>
          <button onClick={validateYaml} className={btnSecondary}>校验/格式化 YAML</button>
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
            清空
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
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">输入内容</span>
            <span className="text-xs text-neutral-400">{input.length} 字符</span>
          </div>
          <textarea
            rows={10}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="在此粘贴 JSON 或 YAML 内容..."
            className={textareaCls}
          />
        </div>
        <div className="flex flex-col gap-2">
          <div className="flex h-9 items-center justify-between">
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">输出结果</span>
            <CopyButton text={output} />
          </div>
          <textarea
            rows={10}
            value={output}
            readOnly
            placeholder="处理结果将显示在这里..."
            className={textareaCls}
          />
        </div>
      </div>
    </ToolCard>
  )
}
