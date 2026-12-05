import { useEffect, useState } from 'react'
import { ToolCard, CopyButton, btnPrimary, inputCls, selectCls, textareaCls } from '../components/ToolLayout'
import { useI18n } from '../i18n'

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
  const { t } = useI18n()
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
      title={t('UUID 生成器', 'UUID Generator', 'UUID-Generator')}
      description={t(
        '基于浏览器加密随机数生成标准 UUID v4 / v7（时间有序），支持内网 HTTP 环境与批量定制',
        'Generate standard UUID v4 / v7 (time-ordered) using browser crypto randomness, with batch customization',
        'Standard-UUIDs v4 / v7 (zeitlich sortiert) mit Browser-Kryptozufallszahlen generieren, inkl. Stapel-Anpassung'
      )}
      guide={
        <div className="space-y-1">
          <p>• <strong>{t('适合做什么', 'Use Case', 'Anwendungsfall')}</strong>：{t(
            '快速生成数据库主键、分布式链路追踪 ID、测试数据唯一标识符（支持时间有序的 v7 与纯随机的 v4）。',
            'Quickly generate database primary keys, distributed trace IDs, and unique test identifiers (supports time-ordered v7 and random v4).',
            'Datenbank-Primärschlüssel, Trace-IDs und eindeutige Test-IDs schnell generieren (unterstützt zeitlich sortiertes v7 und zufälliges v4).'
          )}</p>
          <p>• <strong>{t('怎么用', 'How to Use', 'Anleitung')}</strong>：{t(
            '选择 UUID 版本、生成数量、是否去除连字符及大小写格式，点击“重新生成”即可批量获取并一键复制。',
            'Choose UUID version, count, hyphen removal, and case format, then click Regenerate to generate in bulk and copy.',
            'UUID-Version, Anzahl, Bindestrich-Option und Groß-/Kleinschreibung wählen und auf Neu generieren klicken.'
          )}</p>
        </div>
      }
      actions={
        <>
          <button onClick={generate} className={btnPrimary}>{t('重新生成', 'Regenerate', 'Neu generieren')}</button>
          <CopyButton text={result} label={t('全部复制', 'Copy All', 'Alle kopieren')} />
        </>
      }
    >
      <div className="mb-4 flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-sm">
          <span>{t('版本:', 'Version:', 'Version:')}</span>
          <select
            value={version}
            onChange={(e) => setVersion(e.target.value as 'v4' | 'v7')}
            className={`${selectCls} w-32`}
          >
            <option value="v4">{t('UUID v4 (随机)', 'UUID v4 (Random)', 'UUID v4 (Zufällig)')}</option>
            <option value="v7">{t('UUID v7 (有序)', 'UUID v7 (Ordered)', 'UUID v7 (Sortiert)')}</option>
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm">
          <span>{t('长度:', 'Length:', 'Länge:')}</span>
          <select
            value={length}
            onChange={(e) => setLength(Number(e.target.value))}
            className={`${selectCls} w-28`}
          >
            <option value={8}>{t('8 位 Hex', '8-char Hex', '8-stellig Hex')}</option>
            <option value={16}>{t('16 位 Hex', '16-char Hex', '16-stellig Hex')}</option>
            <option value={32}>{t('32 位 (标准)', '32-char (Standard)', '32-stellig (Standard)')}</option>
            <option value={48}>{t('48 位 Hex', '48-char Hex', '48-stellig Hex')}</option>
            <option value={64}>{t('64 位 Hex', '64-char Hex', '64-stellig Hex')}</option>
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm">
          <span>{t('数量:', 'Count:', 'Anzahl:')}</span>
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
          <span>{t('去除连字符 (-)', 'Remove hyphens (-)', 'Bindestriche entfernen (-)')}</span>
        </label>
        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <input type="checkbox" checked={upper} onChange={(e) => setUpper(e.target.checked)} />
          <span>{t('大写字母', 'Uppercase', 'Großbuchstaben')}</span>
        </label>
        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <input type="checkbox" checked={urn} onChange={(e) => setUrn(e.target.checked)} />
          <span>{t('URN 前缀 (urn:uuid:)', 'URN Prefix (urn:uuid:)', 'URN-Präfix (urn:uuid:)')}</span>
        </label>
      </div>
      <textarea rows={7} value={result} readOnly placeholder={t('点击“重新生成”按钮...', 'Click "Regenerate" button...', 'Auf „Neu generieren“ klicken...')} className={textareaCls} />
    </ToolCard>
  )
}
