import { useMemo, useState } from 'react'
import { Copy, Check, Volume2, ArrowRightLeft, Trash2 } from 'lucide-react'
import { useI18n } from '../i18n'

const MORSE_MAP: Record<string, string> = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.',
  G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..',
  M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.',
  S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-',
  Y: '-.--', Z: '--..',
  '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-',
  '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.',
  '.': '.-.-.-', ',': '--..--', '?': '..--..', "'": '.----.', '!': '-.-.--',
  '/': '-..-.', '(': '-.--.', ')': '-.--.-', '&': '.-...', ':': '---...',
  ';': '-.-.-.', '=': '-...-', '+': '.-.-.', '-': '-....-', '_': '..--.-',
  '"': '.-..-.', '$': '...-..-', '@': '.--.-.', '\\': '.-..-.',
}

const REVERSE_MORSE: Record<string, string> = Object.fromEntries(
  Object.entries(MORSE_MAP).map(([k, v]) => [v, k])
)

export default function MorseCodeTool() {
  const { t } = useI18n()
  const [mode, setMode] = useState<'encode' | 'decode'>('encode')
  const [input, setInput] = useState('SOS TOOLOCAL 2026')
  const [copied, setCopied] = useState(false)
  const [playing, setPlaying] = useState(false)

  const output = useMemo(() => {
    if (!input.trim()) return ''
    if (mode === 'encode') {
      const normalized = Array.from(input)
        .map((ch) => {
          const code = ch.codePointAt(0) ?? 0
          if (code > 127) {
            return `\\U${code.toString(16).toUpperCase().padStart(4, '0')}`
          }
          return ch.toUpperCase()
        })
        .join('')
      return normalized
        .split('')
        .map((ch) => {
          if (ch === ' ') return '/'
          return MORSE_MAP[ch] ?? ch
        })
        .join(' ')
    }
    const decoded = input
      .trim()
      .split(/\s+/)
      .map((code) => {
        if (code === '/') return ' '
        return REVERSE_MORSE[code] ?? code
      })
      .join('')
    return decoded.replace(/\\U([0-9A-F]{4,6})/gi, (_, hex) =>
      String.fromCodePoint(parseInt(hex, 16))
    )
  }, [input, mode])

  const copyOutput = async () => {
    if (!output) return
    await navigator.clipboard.writeText(output)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  const playMorse = async () => {
    const morse = mode === 'encode' ? output : input
    if (!morse || playing) return
    setPlaying(true)
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      const ctx = new AudioCtx()
      if (ctx.state === 'suspended') {
        await ctx.resume()
      }
      const dot = 0.07
      let t = ctx.currentTime + 0.05
      for (const ch of morse) {
        if (ch === '.' || ch === '-') {
          const dur = ch === '.' ? dot : dot * 3
          const osc = ctx.createOscillator()
          const gain = ctx.createGain()
          osc.type = 'sine'
          osc.frequency.setValueAtTime(650, t)
          gain.gain.setValueAtTime(0.001, t)
          gain.gain.linearRampToValueAtTime(0.25, t + 0.005)
          gain.gain.setValueAtTime(0.25, t + dur - 0.005)
          gain.gain.linearRampToValueAtTime(0.001, t + dur)
          osc.connect(gain)
          gain.connect(ctx.destination)
          osc.start(t)
          osc.stop(t + dur)
          t += dur + dot
        } else if (ch === ' ') {
          t += dot * 2
        } else if (ch === '/') {
          t += dot * 4
        }
      }
      const totalMs = Math.max(300, Math.ceil((t - ctx.currentTime) * 1000) + 200)
      setTimeout(() => {
        ctx.close().catch(() => {})
        setPlaying(false)
      }, totalMs)
    } catch {
      setPlaying(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-white p-3 dark:border-neutral-800 dark:bg-neutral-900">
        <button
          onClick={() => {
            setMode((m) => (m === 'encode' ? 'decode' : 'encode'))
            setInput(output || '')
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
        >
          <ArrowRightLeft className="h-3.5 w-3.5" />
          {mode === 'encode' ? t('文本 → 摩斯电码', 'Text → Morse', 'Text → Morse') : t('摩斯电码 → 文本', 'Morse → Text', 'Morse → Text')}
        </button>
        <div className="flex items-center gap-2">
          <button
            onClick={playMorse}
            disabled={playing}
            className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 px-2.5 py-1.5 text-xs hover:bg-neutral-100 disabled:opacity-50 dark:border-neutral-700 dark:hover:bg-neutral-800"
          >
            <Volume2 className="h-3.5 w-3.5" />
            {playing ? t('播放中...', 'Playing...', 'Wiedergabe...') : t('播放音频', 'Play Audio', 'Audio abspielen')}
          </button>
          <button
            onClick={copyOutput}
            className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 px-2.5 py-1.5 text-xs hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-800"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
            {t('复制结果', 'Copy Result', 'Ergebnis kopieren')}
          </button>
          <button
            onClick={() => setInput('')}
            className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 px-2.5 py-1.5 text-xs text-rose-600 hover:bg-rose-50 dark:border-neutral-700 dark:hover:bg-rose-950/30"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {t('清空', 'Clear', 'Leeren')}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-neutral-200 bg-white p-3 dark:border-neutral-800 dark:bg-neutral-900">
          <div className="mb-2 text-xs text-neutral-500">{mode === 'encode' ? t('输入文本', 'Input Text', 'Eingabetext') : t('输入摩斯电码（空格分隔字符，/ 分隔单词）', 'Input Morse (space between chars, / between words)', 'Morsecode eingeben (Leerzeichen für Zeichen, / für Wörter)')}</div>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={10}
            className="w-full resize-none rounded-lg border border-neutral-200 bg-neutral-50 p-3 font-mono text-sm focus:border-blue-500 focus:outline-none dark:border-neutral-700 dark:bg-neutral-950"
          />
        </div>
        <div className="rounded-xl border border-neutral-200 bg-white p-3 dark:border-neutral-800 dark:bg-neutral-900">
          <div className="mb-2 text-xs text-neutral-500">{mode === 'encode' ? t('摩斯电码结果', 'Morse Result', 'Morse-Ergebnis') : t('解码文本结果', 'Decoded Text', 'Dekodierter Text')}</div>
          <textarea
            readOnly
            value={output}
            rows={10}
            className="w-full resize-none rounded-lg border border-neutral-200 bg-neutral-50 p-3 font-mono text-sm focus:outline-none dark:border-neutral-700 dark:bg-neutral-950"
          />
        </div>
      </div>

      <div className="rounded-xl border border-neutral-200/80 bg-neutral-50/80 p-3.5 text-xs text-neutral-600 dark:border-neutral-800 dark:bg-neutral-900/50 dark:text-neutral-400">
        <p className="font-medium text-neutral-800 dark:text-neutral-200">{t('使用说明', 'Instructions', 'Anleitung')}</p>
        <p className="mt-1">{t('支持英文字母、数字与常用标点符号的摩斯电码互转，空格分隔字符、斜杠 / 分隔单词，并支持浏览器 Web Audio 蜂鸣播放。', 'Supports converting letters, numbers, and common punctuation to/from Morse code. Use spaces between characters and / between words, with Web Audio beep playback.', 'Unterstützt Buchstaben, Zahlen und gängige Satzzeichen. Leerzeichen trennen Zeichen, / trennt Wörter, mit Web-Audio-Wiedergabe.')}</p>
      </div>
    </div>
  )
}
