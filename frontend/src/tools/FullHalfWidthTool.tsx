import { useMemo, useState } from 'react'
import { ArrowLeftRight, Eraser } from 'lucide-react'
import { ToolCard, CopyButton, textareaCls, btnSecondary } from '../components/ToolLayout'

type ConvertMode = 'toHalf' | 'toFull'

function convertFullHalf(
  text: string,
  mode: ConvertMode,
  options: { alnum: boolean; punct: boolean; space: boolean }
): string {
  if (!text) return ''
  let res = ''
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i)
    if (mode === 'toHalf') {
      if (options.space && code === 0x3000) {
        res += ' '
        continue
      }
      if (code >= 0xff01 && code <= 0xff5e) {
        const halfCode = code - 0xfee0
        const isAlnum =
          (halfCode >= 0x30 && halfCode <= 0x39) ||
          (halfCode >= 0x41 && halfCode <= 0x5a) ||
          (halfCode >= 0x61 && halfCode <= 0x7a)
        if ((isAlnum && options.alnum) || (!isAlnum && options.punct)) {
          res += String.fromCharCode(halfCode)
          continue
        }
      }
      res += text[i]
    } else {
      if (options.space && code === 0x0020) {
        res += '\u3000'
        continue
      }
      if (code >= 0x0021 && code <= 0x007e) {
        const isAlnum =
          (code >= 0x30 && code <= 0x39) ||
          (code >= 0x41 && code <= 0x5a) ||
          (code >= 0x61 && code <= 0x7a)
        if ((isAlnum && options.alnum) || (!isAlnum && options.punct)) {
          res += String.fromCharCode(code + 0xfee0)
          continue
        }
      }
      res += text[i]
    }
  }
  return res
}

export function FullHalfWidthTool() {
  const [input, setInput] = useState('Ｈｅｌｌｏ，Ｔｏｏｌｏｃａｌ！　１２３４５')
  const [mode, setMode] = useState<ConvertMode>('toHalf')
  const [alnum, setAlnum] = useState(true)
  const [punct, setPunct] = useState(true)
  const [space, setSpace] = useState(true)

  const output = useMemo(
    () => convertFullHalf(input, mode, { alnum, punct, space }),
    [input, mode, alnum, punct, space]
  )

  const handleSwap = () => {
    setInput(output)
    setMode((prev) => (prev === 'toHalf' ? 'toFull' : 'toHalf'))
  }

  return (
    <ToolCard
      title="全半角转换"
      description="支持全角字符与半角字符相互转换，可按字母数字、标点符号、空格分别控制"
      guide={
        <div className="space-y-1">
          <p>• <strong>适合做什么</strong>：清洗从文档、网页或聊天记录中复制的混排文本，统一全角/半角数字、字母、标点与空格格式。</p>
          <p>• <strong>怎么用</strong>：在输入框粘贴需要处理的文本，勾选需要转换的字符范围，点击“转半角”或“转全角”后复制结果即可。</p>
        </div>
      }
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value as ConvertMode)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="toHalf">全角 → 半角</option>
            <option value="toFull">半角 → 全角</option>
          </select>
          <button onClick={handleSwap} className={btnSecondary} title="交换输入输出并切换方向">
            <ArrowLeftRight className="h-3.5 w-3.5" />
            交换
          </button>
          <button onClick={() => setInput('')} className={btnSecondary}>
            <Eraser className="h-3.5 w-3.5" />
            清空
          </button>
        </div>
      }
    >
      <div className="mb-3 flex flex-wrap items-center gap-4 text-sm text-neutral-600 dark:text-neutral-300">
        <label className="flex cursor-pointer items-center gap-1.5">
          <input type="checkbox" checked={alnum} onChange={(e) => setAlnum(e.target.checked)} className="rounded" />
          字母与数字
        </label>
        <label className="flex cursor-pointer items-center gap-1.5">
          <input type="checkbox" checked={punct} onChange={(e) => setPunct(e.target.checked)} className="rounded" />
          ASCII 标点符号
        </label>
        <label className="flex cursor-pointer items-center gap-1.5">
          <input type="checkbox" checked={space} onChange={(e) => setSpace(e.target.checked)} className="rounded" />
          空格 (　 ↔ ␣)
        </label>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="flex flex-col gap-2">
          <div className="flex h-9 items-center justify-between">
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">输入文本</span>
            <span className="text-xs text-neutral-400">{input.length} 字符</span>
          </div>
          <textarea
            rows={8}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="输入需要转换的文本..."
            className={textareaCls}
          />
        </div>
        <div className="flex flex-col gap-2">
          <div className="flex h-9 items-center justify-between">
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">转换结果</span>
            <CopyButton text={output} />
          </div>
          <textarea
            rows={8}
            value={output}
            readOnly
            placeholder="转换结果将显示在这里..."
            className={textareaCls}
          />
        </div>
      </div>
    </ToolCard>
  )
}
