import { useMemo, useState } from 'react'
import { ArrowLeftRight, Eraser } from 'lucide-react'
import { ToolCard, CopyButton, textareaCls, btnSecondary } from '../components/ToolLayout'
import { useI18n } from '../i18n'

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
  const { t } = useI18n()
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
      title={t('全半角转换', 'Full/Half-Width Converter', 'Voll-/Halbbreit-Konverter')}
      description={t(
        '支持全角字符与半角字符相互转换，可按字母数字、标点符号、空格分别控制',
        'Convert between full-width and half-width characters with separate controls for alphanumeric, punctuation, and spaces',
        'Konvertieren Sie zwischen Voll- und Halbbreitzeichen mit separaten Optionen für Alphanumerik, Satzzeichen und Leerzeichen'
      )}
      guide={
        <div className="space-y-1">
          <p>• <strong>{t('适合做什么', 'Best for', 'Geeignet für')}</strong>：{t('清洗从文档、网页或聊天记录中复制的混排文本，统一全角/半角数字、字母、标点与空格格式。', 'Clean up mixed-width text copied from documents, web pages, or chats by unifying full/half-width digits, letters, punctuation, and spaces.', 'Bereinigen Sie gemischten Text aus Dokumenten, Webseiten oder Chats, indem Sie Voll-/Halbbreitziffern, Buchstaben, Satzzeichen und Leerzeichen vereinheitlichen.')}</p>
          <p>• <strong>{t('怎么用', 'How to use', 'Anwendung')}</strong>：{t('在输入框粘贴需要处理的文本，勾选需要转换的字符范围，点击“转半角”或“转全角”后复制结果即可。', 'Paste your text in the input box, select the character categories to convert, choose To Half-Width or To Full-Width, and copy the result.', 'Fügen Sie Ihren Text in das Eingabefeld ein, wählen Sie die zu konvertierenden Zeichenkategorien, wählen Sie die Richtung und kopieren Sie das Ergebnis.')}</p>
        </div>
      }
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value as ConvertMode)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="toHalf">{t('全角 → 半角', 'Full → Half', 'Voll → Halb')}</option>
            <option value="toFull">{t('半角 → 全角', 'Half → Full', 'Halb → Voll')}</option>
          </select>
          <button onClick={handleSwap} className={btnSecondary} title={t('交换输入输出并切换方向', 'Swap input/output and toggle direction', 'Ein-/Ausgabe tauschen und Richtung wechseln')}>
            <ArrowLeftRight className="h-3.5 w-3.5" />
            {t('交换', 'Swap', 'Tauschen')}
          </button>
          <button onClick={() => setInput('')} className={btnSecondary}>
            <Eraser className="h-3.5 w-3.5" />
            {t('清空', 'Clear', 'Leeren')}
          </button>
        </div>
      }
    >
      <div className="mb-3 flex flex-wrap items-center gap-4 text-sm text-neutral-600 dark:text-neutral-300">
        <label className="flex cursor-pointer items-center gap-1.5">
          <input type="checkbox" checked={alnum} onChange={(e) => setAlnum(e.target.checked)} className="rounded" />
          {t('字母与数字', 'Letters & Digits', 'Buchstaben & Ziffern')}
        </label>
        <label className="flex cursor-pointer items-center gap-1.5">
          <input type="checkbox" checked={punct} onChange={(e) => setPunct(e.target.checked)} className="rounded" />
          {t('ASCII 标点符号', 'ASCII Punctuation', 'ASCII-Satzzeichen')}
        </label>
        <label className="flex cursor-pointer items-center gap-1.5">
          <input type="checkbox" checked={space} onChange={(e) => setSpace(e.target.checked)} className="rounded" />
          {t('空格 (　 ↔ ␣)', 'Spaces (　 ↔ ␣)', 'Leerzeichen (　 ↔ ␣)')}
        </label>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="flex flex-col gap-2">
          <div className="flex h-9 items-center justify-between">
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">{t('输入文本', 'Input Text', 'Eingabetext')}</span>
            <span className="text-xs text-neutral-400">{input.length} {t('字符', 'chars', 'Zeichen')}</span>
          </div>
          <textarea
            rows={8}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t('输入需要转换的文本...', 'Enter text to convert...', 'Text zum Konvertieren eingeben...')}
            className={textareaCls}
          />
        </div>
        <div className="flex flex-col gap-2">
          <div className="flex h-9 items-center justify-between">
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">{t('转换结果', 'Converted Result', 'Konvertiertes Ergebnis')}</span>
            <CopyButton text={output} />
          </div>
          <textarea
            rows={8}
            value={output}
            readOnly
            placeholder={t('转换结果将显示在这里...', 'Converted result will appear here...', 'Das konvertierte Ergebnis wird hier angezeigt...')}
            className={textareaCls}
          />
        </div>
      </div>
    </ToolCard>
  )
}
