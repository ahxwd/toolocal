import { useState } from 'react'
import { ToolCard, CopyButton, btnPrimary, inputCls, textareaCls } from '../components/ToolLayout'

export function UuidTool() {
  const [count, setCount] = useState(5)
  const [length, setLength] = useState<number>(32)
  const [noDash, setNoDash] = useState(false)
  const [upper, setUpper] = useState(false)
  const [urn, setUrn] = useState(false)
  const [result, setResult] = useState('')

  const randomHex = (len: number) => {
    const bytes = new Uint8Array(Math.ceil(len / 2))
    crypto.getRandomValues(bytes)
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('').slice(0, len)
  }

  const generate = () => {
    const n = Math.min(Math.max(count, 1), 100)
    const list: string[] = []
    for (let i = 0; i < n; i++) {
      let id: string
      if (length === 32) {
        id = crypto.randomUUID()
        if (noDash) id = id.replace(/-/g, '')
      } else {
        const raw = randomHex(length)
        if (noDash) {
          id = raw
        } else {
          id = raw.match(/.{1,8}/g)?.join('-') ?? raw
        }
      }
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
          <span>长度:</span>
          <select
            value={length}
            onChange={(e) => setLength(Number(e.target.value))}
            className={`${inputCls} w-28`}
          >
            <option value={8}>8 位</option>
            <option value={16}>16 位</option>
            <option value={32}>32 位 (默认)</option>
            <option value={48}>48 位</option>
            <option value={64}>64 位</option>
          </select>
        </label>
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
      <textarea rows={7} value={result} readOnly placeholder="点击“生成 UUID”按钮..." className={textareaCls} />
    </ToolCard>
  )
}
