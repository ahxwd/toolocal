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
      guide={
        <div className="space-y-1">
          <p>• <strong>适合做什么</strong>：生成中文姓名、地名或文章的拼音标注，用于拼音排序、账号命名或学习注音。</p>
          <p>• <strong>怎么用</strong>：在顶部选择声调格式（带声调、数字声调或无声调），在输入框填入汉字即可实时获得拼音结果并一键复制。</p>
        </div>
      }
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
        <div className="flex flex-col gap-2">
          <div className="flex h-9 items-center justify-between">
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">输入中文</span>
          </div>
          <textarea rows={7} value={input} onChange={(e) => setInput(e.target.value)} placeholder="输入中文..." className={textareaCls} />
        </div>
        <div className="flex flex-col gap-2">
          <div className="flex h-9 items-center justify-between">
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">拼音结果</span>
            <CopyButton text={output} />
          </div>
          <textarea rows={7} value={output} readOnly placeholder="转换后的拼音将显示在这里..." className={textareaCls} />
        </div>
      </div>
    </ToolCard>
  )
}
