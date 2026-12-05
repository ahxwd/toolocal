import { useMemo, useState } from 'react'
import { pinyin } from 'pinyin-pro'
import { ToolCard, CopyButton, textareaCls } from '../components/ToolLayout'
import { useI18n } from '../i18n'

export function PinyinTool() {
  const { t } = useI18n()
  const [input, setInput] = useState('内网工具箱 Toolocal')
  const [toneType, setToneType] = useState<'symbol' | 'num' | 'none'>('symbol')

  const output = useMemo(() => {
    if (!input) return ''
    return pinyin(input, { toneType })
  }, [input, toneType])

  return (
    <ToolCard
      title={t('拼音转换', 'Pinyin Converter', 'Pinyin-Konverter')}
      description={t('将汉字转换为拼音，支持带声调、数字声调与无声调模式', 'Convert Chinese characters to Pinyin with tone marks, numeric tones, or no tones', 'Chinesische Zeichen in Pinyin mit Tonzeichen, Zahlentönen oder ohne Töne umwandeln')}
      guide={
        <div className="space-y-1">
          <p>• <strong>{t('适合做什么', 'Use Cases', 'Anwendungsfälle')}</strong>：{t('生成中文姓名、地名或文章的拼音标注，用于拼音排序、账号命名或学习注音。', 'Generate Pinyin annotations for Chinese names, places, or text for sorting, naming, or learning.', 'Pinyin-Annotationen für chinesische Namen, Orte oder Texte zum Sortieren, Benennen oder Lernen generieren.')}</p>
          <p>• <strong>{t('怎么用', 'How to Use', 'Verwendung')}</strong>：{t('在顶部选择声调格式（带声调、数字声调或无声调），在输入框填入汉字即可实时获得拼音结果并一键复制。', 'Select a tone format at the top and enter Chinese characters to get real-time Pinyin output.', 'Oben ein Tonformat wählen und chinesische Zeichen eingeben, um Pinyin in Echtzeit zu erhalten.')}</p>
        </div>
      }
      actions={
        <select
          value={toneType}
          onChange={(e) => setToneType(e.target.value as any)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800"
        >
          <option value="symbol">{t('带声调 (pīn yīn)', 'Tone marks (pīn yīn)', 'Mit Tonzeichen (pīn yīn)')}</option>
          <option value="num">{t('数字声调 (pin1 yin1)', 'Numeric tones (pin1 yin1)', 'Zahlentöne (pin1 yin1)')}</option>
          <option value="none">{t('无声调 (pin yin)', 'No tones (pin yin)', 'Ohne Töne (pin yin)')}</option>
        </select>
      }
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="flex flex-col gap-2">
          <div className="flex h-9 items-center justify-between">
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">{t('输入中文', 'Chinese Input', 'Chinesische Eingabe')}</span>
          </div>
          <textarea rows={7} value={input} onChange={(e) => setInput(e.target.value)} placeholder={t('输入中文...', 'Enter Chinese text...', 'Chinesischen Text eingeben...')} className={textareaCls} />
        </div>
        <div className="flex flex-col gap-2">
          <div className="flex h-9 items-center justify-between">
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">{t('拼音结果', 'Pinyin Result', 'Pinyin-Ergebnis')}</span>
            <CopyButton text={output} />
          </div>
          <textarea rows={7} value={output} readOnly placeholder={t('转换后的拼音将显示在这里...', 'Converted Pinyin will appear here...', 'Konvertiertes Pinyin wird hier angezeigt...')} className={textareaCls} />
        </div>
      </div>
    </ToolCard>
  )
}
