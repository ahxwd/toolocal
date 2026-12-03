import { useState } from 'react'
import { ToolCard, CopyButton, btnPrimary, inputCls, textareaCls } from '../components/ToolLayout'

export function UuidTool() {
  const [count, setCount] = useState(5)
  const [noDash, setNoDash] = useState(false)
  const [upper, setUpper] = useState(false)
  const [urn, setUrn] = useState(false)
  const [result, setResult] = useState('')

  const generate = () => {
    const n = Math.min(Math.max(count, 1), 100)
    const list: string[] = []
    for (let i = 0; i < n; i++) {
      let id: string = crypto.randomUUID()
      if (noDash) id = id.replace(/-/g, '')
      if (upper) id = id.toUpperCase()
      if (urn) id = `urn:uuid:${id}`
      list.push(id)
    }
    setResult(list.join('\n'))
  }

  return (
    <ToolCard
      title="UUID 生成器"
      description="基于浏览器加密随机数生成标准 UUID v4，支持批量与格式定制"
      actions={
        <>
          <button onClick={generate} className={btnPrimary}>生成 UUID</button>
          <CopyButton text={result} label="全部复制" />
        </>
      }
    >
      <div className="mb-4 flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-sm">
          <span>数量:</span>
          <input
            type="number"
            min={1}
            max={100}
            value={count}
            onChange={(e) => setCount(Number(e.target.value))}
            className={`${inputCls} w-24`}
          />
        </label>
        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <input type="checkbox" checked={noDash} onChange={(e) => setNoDash(e.target.checked)} />
          <span>去除连字符 (-)</span>
        </label>
        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <input type="checkbox" checked={upper} onChange={(e) => setUpper(e.target.checked)} />
          <span>大写字母</span>
        </label>
        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <input type="checkbox" checked={urn} onChange={(e) => setUrn(e.target.checked)} />
          <span>URN 前缀 (urn:uuid:)</span>
        </label>
      </div>
      <textarea rows={10} value={result} readOnly placeholder="点击“生成 UUID”按钮..." className={textareaCls} />
    </ToolCard>
  )
}
