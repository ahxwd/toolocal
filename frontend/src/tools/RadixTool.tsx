import { useState } from 'react'
import { ToolCard, CopyButton, StatusBanner, inputCls } from '../components/ToolLayout'
import { useI18n } from '../i18n'

export function RadixTool() {
  const { t } = useI18n()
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
      setError(t(`输入不是有效的 ${base} 进制整数`, `Input is not a valid base-${base} integer`, `Eingabe ist keine gültige Ganzzahl zur Basis ${base}`))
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
    { label: t('十进制 (DEC)', 'Decimal (DEC)', 'Dezimal (DEC)'), base: 10 },
    { label: t('十六进制 (HEX)', 'Hexadecimal (HEX)', 'Hexadezimal (HEX)'), base: 16 },
    { label: t('八进制 (OCT)', 'Octal (OCT)', 'Oktal (OCT)'), base: 8 },
    { label: t('二进制 (BIN)', 'Binary (BIN)', 'Binär (BIN)'), base: 2 },
    { label: t('三十二进制 (Base32)', 'Base32', 'Base32'), base: 32 },
    { label: t('三十六进制 (Base36)', 'Base36', 'Base36'), base: 36 },
  ]

  return (
    <ToolCard
      title={t('进制转换', 'Radix / Base Converter', 'Zahlensystem-Konverter')}
      description={t('支持 2 / 8 / 10 / 16 / 32 / 36 进制大整数实时同步转换', 'Real-time BigInt conversion across base 2 / 8 / 10 / 16 / 32 / 36', 'Echtzeit-BigInt-Konvertierung zwischen Basis 2 / 8 / 10 / 16 / 32 / 36')}
      guide={
        <div className="space-y-1">
          <p>• <strong>{t('适合做什么', 'Use Cases', 'Anwendungsfälle')}</strong>：{t('在二进制、八进制、十进制、十六进制及高进制（32/36 进制）之间进行无精度损失的大整数换算。', 'Lossless BigInt conversion between binary, octal, decimal, hexadecimal, base32, and base36.', 'Verlustfreie BigInt-Umrechnung zwischen Binär, Oktal, Dezimal, Hexadezimal, Base32 und Base36.')}</p>
          <p>• <strong>{t('怎么用', 'How to Use', 'Verwendung')}</strong>：{t('在任意进制输入框中填入合法数字，其余进制卡片将同步实时计算并展示对应结果。', 'Enter a valid number in any base input and all other bases will update in real time.', 'Eine gültige Zahl in ein beliebiges Basisfeld eingeben; alle anderen Basen werden in Echtzeit aktualisiert.')}</p>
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
                placeholder={t(`输入 ${f.base} 进制数...`, `Enter base-${f.base} number...`, `Zahl zur Basis ${f.base} eingeben...`)}
                className={`${inputCls} font-mono`}
              />
            </div>
          )
        })}
      </div>
    </ToolCard>
  )
}
