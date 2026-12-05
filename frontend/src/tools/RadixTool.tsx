import { useState } from 'react'
import { ToolCard, CopyButton, StatusBanner, inputCls } from '../components/ToolLayout'

export function RadixTool() {
  const [dec, setDec] = useState('255')
  const [draft, setDraft] = useState<{ base: number; text: string } | null>(null)
  const [error, setError] = useState('')

  const parseBigIntBase = (str: string, base: number): bigint => {
    const digits = '0123456789abcdefghijklmnopqrstuvwxyz'
    const neg = str.startsWith('-')
    const s = (neg ? str.slice(1) : str).toLowerCase()
    if (!s) throw new Error('empty')
    let res = 0n
    const b = BigInt(base)
    for (const ch of s) {
      const idx = digits.indexOf(ch)
      if (idx < 0 || idx >= base) throw new Error('invalid')
      res = res * b + BigInt(idx)
    }
    return neg ? -res : res
  }

  const updateFrom = (val: string, base: number) => {
    setDraft({ base, text: val })
    const clean = val.trim().replace(/^0[xXbBoO]/, '')
    if (!clean) {
      setDec('')
      setError('')
      return
    }
    try {
      const big = parseBigIntBase(clean, base)
      setDec(big.toString(10))
      setError('')
    } catch {
      setError(`输入不是有效的 ${base} 进制整数`)
    }
  }

  const getVal = (base: number) => {
    if (draft && draft.base === base) return draft.text
    if (!dec) return ''
    try {
      return BigInt(dec).toString(base).toUpperCase()
    } catch {
      return ''
    }
  }

  const fields = [
    { label: '十进制 (DEC)', base: 10 },
    { label: '十六进制 (HEX)', base: 16 },
    { label: '八进制 (OCT)', base: 8 },
    { label: '二进制 (BIN)', base: 2 },
    { label: '三十二进制 (Base32)', base: 32 },
    { label: '三十六进制 (Base36)', base: 36 },
  ]

  return (
    <ToolCard
      title="进制转换"
      description="支持 2 / 8 / 10 / 16 / 32 / 36 进制大整数实时同步转换"
      guide={
        <div className="space-y-1">
          <p>• <strong>适合做什么</strong>：在二进制、八进制、十进制、十六进制及高进制（32/36 进制）之间进行无精度损失的大整数换算。</p>
          <p>• <strong>怎么用</strong>：在任意进制输入框中填入合法数字，其余进制卡片将同步实时计算并展示对应结果。</p>
        </div>
      }
    >
      <StatusBanner type="error" message={error} className="mb-4" />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {fields.map((f) => {
          const val = getVal(f.base)
          return (
            <div key={f.base} className="theme-surface rounded-xl border border-neutral-200/60 bg-white p-4 dark:border-neutral-800/50 dark:bg-neutral-900">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">{f.label}</span>
                <CopyButton text={val} />
              </div>
              <input
                value={val}
                onFocus={() => setDraft({ base: f.base, text: val })}
                onBlur={() => setDraft(null)}
                onChange={(e) => updateFrom(e.target.value, f.base)}
                placeholder={`输入 ${f.base} 进制数...`}
                className={`${inputCls} font-mono`}
              />
            </div>
          )
        })}
      </div>
    </ToolCard>
  )
}
