import { useMemo, useState } from 'react'
import { pinyin } from 'pinyin-pro'
import { ToolCard, CopyButton, textareaCls } from '../components/ToolLayout'

export function PinyinTool() {
  const [input, setInput] = useState('内网工具箱 Toolocal')
  const [toneType, setToneType] = useState<'symbol' | 'num' | 'none'>('symbol')

  const output = useMemo(() => {
    if (!input) return ''
    return pinyin(input, { toneType })
  }, [input, toneType])

  return (
    <ToolCard
      title="拼音转换"
      description="将汉字转换为拼音，支持带声调、数字声调与无声调模式"
      actions={
        <select
          value={toneType}
          onChange={(e) => setToneType(e.target.value as any)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800"
        >
          <option value="symbol">带声调 (pīn yīn)</option>
          <option value="num">数字声调 (pin1 yin1)</option>
          <option value="none">无声调 (pin yin)</option>
        </select>
      }
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <textarea rows={8} value={input} onChange={(e) => setInput(e.target.value)} placeholder="输入中文..." className={textareaCls} />
        <div className="flex flex-col gap-2">
          <div className="flex justify-end"><CopyButton text={output} /></div>
          <textarea rows={8} value={output} readOnly className={textareaCls} />
        </div>
      </div>
    </ToolCard>
  )
}
