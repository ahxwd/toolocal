import { useMemo, useState } from 'react'
import { ToolCard, CopyButton, btnPrimary, btnSecondary, inputCls } from '../components/ToolLayout'

const WORDS = [
  'amber', 'anchor', 'apple', 'atlas', 'aurora', 'bamboo', 'beacon', 'breeze',
  'cactus', 'canyon', 'cedar', 'cloud', 'cobalt', 'comet', 'coral', 'crystal',
  'dawn', 'delta', 'dolphin', 'dragon', 'echo', 'ember', 'emerald', 'falcon',
  'fjord', 'flame', 'forest', 'frost', 'galaxy', 'glacier', 'granite', 'harbor',
  'hazel', 'horizon', 'indigo', 'island', 'ivory', 'jade', 'jasper', 'jungle',
  'lagoon', 'lantern', 'lemon', 'lotus', 'lunar', 'mango', 'maple', 'meadow',
  'meteor', 'mist', 'monarch', 'nebula', 'nectar', 'oasis', 'ocean', 'olive',
  'onyx', 'orchid', 'osprey', 'panda', 'pebble', 'phoenix', 'pine', 'planet',
  'prism', 'pulse', 'quartz', 'raven', 'reef', 'ridge', 'river', 'ruby',
  'saffron', 'sage', 'sapphire', 'shadow', 'sierra', 'silver', 'solar', 'spark',
  'spruce', 'star', 'stone', 'storm', 'summit', 'sunset', 'tiger', 'timber',
  'topaz', 'tulip', 'valley', 'velvet', 'violet', 'voyage', 'willow', 'zephyr',
]

function secureRandInt(max: number): number {
  const arr = new Uint32Array(1)
  crypto.getRandomValues(arr)
  return arr[0] % max
}

export function PasswordTool() {
  const [length, setLength] = useState(16)
  const [count, setCount] = useState(5)
  const [useUpper, setUseUpper] = useState(true)
  const [useLower, setUseLower] = useState(true)
  const [useDigits, setUseDigits] = useState(true)
  const [useSymbols, setUseSymbols] = useState(true)
  const [customSymbols, setCustomSymbols] = useState('!@#$%^&*()-_=+[]{}')
  const [excludeAmbiguous, setExcludeAmbiguous] = useState(true)
  const [ensureEach, setEnsureEach] = useState(true)
  const [results, setResults] = useState<string[]>([])

  const strength = useMemo(() => {
    let pool = 0
    if (useUpper) pool += 26
    if (useLower) pool += 26
    if (useDigits) pool += 10
    if (useSymbols) pool += customSymbols.length
    const bits = pool > 0 ? Math.round(length * Math.log2(pool)) : 0
    if (bits >= 80) return { label: '极强', color: 'bg-emerald-500', pct: '100%', bits }
    if (bits >= 60) return { label: '强', color: 'bg-sky-500', pct: '75%', bits }
    if (bits >= 40) return { label: '中等', color: 'bg-amber-500', pct: '50%', bits }
    return { label: '较弱', color: 'bg-rose-500', pct: '25%', bits }
  }, [length, useUpper, useLower, useDigits, useSymbols, customSymbols])

  const generate = () => {
    const pools: string[] = []
    if (useUpper) pools.push('ABCDEFGHIJKLMNOPQRSTUVWXYZ')
    if (useLower) pools.push('abcdefghijklmnopqrstuvwxyz')
    if (useDigits) pools.push('0123456789')
    if (useSymbols && customSymbols) pools.push(customSymbols)

    const filteredPools = pools
      .map((p) => (excludeAmbiguous ? p.replace(/[0O1lI]/g, '') : p))
      .filter((p) => p.length > 0)

    const chars = filteredPools.join('')
    if (!chars) return

    const n = Math.min(Math.max(count, 1), 50)
    const list: string[] = []
    for (let k = 0; k < n; k++) {
      const out: string[] = []
      if (ensureEach && length >= filteredPools.length) {
        for (const p of filteredPools) {
          out.push(p[secureRandInt(p.length)])
        }
      }
      while (out.length < length) {
        out.push(chars[secureRandInt(chars.length)])
      }
      for (let i = out.length - 1; i > 0; i--) {
        const j = secureRandInt(i + 1)
        ;[out[i], out[j]] = [out[j], out[i]]
      }
      list.push(out.join(''))
    }
    setResults(list)
  }

  const generatePassphrase = () => {
    const n = Math.min(Math.max(count, 1), 50)
    const list: string[] = []
    for (let k = 0; k < n; k++) {
      const picked = Array.from({ length: 4 }, () => WORDS[secureRandInt(WORDS.length)])
      const num = secureRandInt(90) + 10
      list.push(`${picked.join('-')}-${num}`)
    }
    setResults(list)
  }

  const applyPreset = (preset: 'strong' | 'ultra' | 'pin') => {
    if (preset === 'strong') {
      setLength(16); setUseUpper(true); setUseLower(true); setUseDigits(true); setUseSymbols(true)
    } else if (preset === 'ultra') {
      setLength(24); setUseUpper(true); setUseLower(true); setUseDigits(true); setUseSymbols(true)
    } else {
      setLength(6); setUseUpper(false); setUseLower(false); setUseDigits(true); setUseSymbols(false)
    }
  }

  const resultText = results.join('\n')

  return (
    <ToolCard
      title="随机密码生成"
      description="支持自定义长度、符号集、排除易混淆字符、易记口令、批量生成与熵值强度评估"
      actions={
        <>
          <button onClick={generate} className={btnPrimary}>生成密码</button>
          <button onClick={generatePassphrase} className={btnSecondary}>生成易记口令</button>
          <CopyButton text={resultText} label="全部复制" />
        </>
      }
      guide={
        <div className="space-y-1">
          <p>• <strong>安全建议</strong>：建议长度不少于 12 位，包含大小写字母、数字与特殊符号（熵值 ≥ 60 bits）。</p>
          <p>• <strong>易混淆字符</strong>：勾选“排除易混淆字符”将自动过滤 <code>0, O, 1, l, I</code>。</p>
        </div>
      }
    >
      <div className="flex flex-col gap-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-sm">
            <div className="flex justify-between">
              <span className="text-neutral-600 dark:text-neutral-400">密码长度</span>
              <span className="font-mono font-semibold">{length} 位</span>
            </div>
            <input type="range" min={4} max={64} value={length} onChange={(e) => setLength(Number(e.target.value))} />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="text-neutral-600 dark:text-neutral-400">生成数量（1 - 50）</span>
            <input
              type="number"
              min={1}
              max={50}
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
              className={inputCls}
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-sm">
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" checked={useUpper} onChange={(e) => setUseUpper(e.target.checked)} /> 大写 (A-Z)
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" checked={useLower} onChange={(e) => setUseLower(e.target.checked)} /> 小写 (a-z)
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" checked={useDigits} onChange={(e) => setUseDigits(e.target.checked)} /> 数字 (0-9)
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" checked={useSymbols} onChange={(e) => setUseSymbols(e.target.checked)} /> 特殊符号
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" checked={excludeAmbiguous} onChange={(e) => setExcludeAmbiguous(e.target.checked)} /> 排除易混淆字符 (0O1lI)
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" checked={ensureEach} onChange={(e) => setEnsureEach(e.target.checked)} /> 必含所有已选类型
          </label>
          <div className="ml-auto flex items-center gap-1.5">
            <button type="button" onClick={() => applyPreset('strong')} className={`${btnSecondary} px-2 py-1 text-xs`}>16位强密码</button>
            <button type="button" onClick={() => applyPreset('ultra')} className={`${btnSecondary} px-2 py-1 text-xs`}>24位极强</button>
            <button type="button" onClick={() => applyPreset('pin')} className={`${btnSecondary} px-2 py-1 text-xs`}>6位PIN</button>
          </div>
        </div>

        {useSymbols && (
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="text-neutral-600 dark:text-neutral-400">自定义特殊符号集</span>
            <input value={customSymbols} onChange={(e) => setCustomSymbols(e.target.value)} className={`${inputCls} font-mono`} />
          </label>
        )}

        <div className="flex items-center gap-3">
          <span className="text-xs text-neutral-500">密码强度:</span>
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
            <div className={`h-full transition-all ${strength.color}`} style={{ width: strength.pct }} />
          </div>
          <span className="text-xs font-medium">{strength.label} ({strength.bits} bits)</span>
        </div>

        {results.length > 0 ? (
          <div className="flex flex-col gap-1.5 rounded-xl border border-neutral-200 bg-neutral-50 p-3 dark:border-neutral-800 dark:bg-neutral-950">
            {results.map((pwd, idx) => (
              <div key={idx} className="flex items-center justify-between gap-2 rounded-lg bg-white px-3 py-1.5 font-mono text-sm dark:bg-neutral-900">
                <span className="truncate select-all">{pwd}</span>
                <CopyButton text={pwd} />
              </div>
            ))}
          </div>
        ) : (
          <div className="flex h-28 items-center justify-center rounded-xl border border-dashed border-neutral-200 text-sm text-neutral-400 dark:border-neutral-800">
            点击上方“生成密码”或“生成易记口令”开始生成
          </div>
        )}
      </div>
    </ToolCard>
  )
}
