import { useEffect, useState } from 'react'
import { ToolCard, CopyButton, btnPrimary, inputCls, selectCls, textareaCls } from '../components/ToolLayout'

function uuidv4Fallback(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  const b = new Uint8Array(16)
  crypto.getRandomValues(b)
  b[6] = (b[6] & 0x0f) | 0x40
  b[8] = (b[8] & 0x3f) | 0x80
  const hex = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

function uuidv7(): string {
  const b = new Uint8Array(16)
  crypto.getRandomValues(b)
  const ms = BigInt(Date.now())
  b[0] = Number((ms >> 40n) & 0xffn)
  b[1] = Number((ms >> 32n) & 0xffn)
  b[2] = Number((ms >> 24n) & 0xffn)
  b[3] = Number((ms >> 16n) & 0xffn)
  b[4] = Number((ms >> 8n) & 0xffn)
  b[5] = Number(ms & 0xffn)
  b[6] = (b[6] & 0x0f) | 0x70
  b[8] = (b[8] & 0x3f) | 0x80
  const hex = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

export function UuidTool() {
  const [version, setVersion] = useState<'v4' | 'v7'>('v4')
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
        id = version === 'v7' ? uuidv7() : uuidv4Fallback()
        if (noDash) id = id.replace(/-/g, '')
      } else {
        const raw = randomHex(length)
        id = noDash ? raw : (raw.match(/.{1,8}/g)?.join('-') ?? raw)
      }
      if (upper) id = id.toUpperCase()
      if (urn) id = `urn:uuid:${id}`
      list.push(id)
    }
    setResult(list.join('\n'))
  }

  useEffect(() => {
    generate()
  }, [version, count, length, noDash, upper, urn])

  return (
    <ToolCard
      title="UUID 生成器"
      description="基于浏览器加密随机数生成标准 UUID v4 / v7（时间有序），支持内网 HTTP 环境与批量定制"
      guide={
        <div className="space-y-1">
          <p>• <strong>适合做什么</strong>：快速生成数据库主键、分布式链路追踪 ID、测试数据唯一标识符（支持时间有序的 v7 与纯随机的 v4）。</p>
          <p>• <strong>怎么用</strong>：选择 UUID 版本、生成数量、是否去除连字符及大小写格式，点击“重新生成”即可批量获取并一键复制。</p>
        </div>
      }
      actions={
        <>
          <button onClick={generate} className={btnPrimary}>重新生成</button>
          <CopyButton text={result} label="全部复制" />
        </>
      }
    >
      <div className="mb-4 flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-sm">
          <span>版本:</span>
          <select
            value={version}
            onChange={(e) => setVersion(e.target.value as 'v4' | 'v7')}
            className={`${selectCls} w-32`}
          >
            <option value="v4">UUID v4 (随机)</option>
            <option value="v7">UUID v7 (有序)</option>
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm">
          <span>长度:</span>
          <select
            value={length}
            onChange={(e) => setLength(Number(e.target.value))}
            className={`${selectCls} w-28`}
          >
            <option value={8}>8 位 Hex</option>
            <option value={16}>16 位 Hex</option>
            <option value={32}>32 位 (标准)</option>
            <option value={48}>48 位 Hex</option>
            <option value={64}>64 位 Hex</option>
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
