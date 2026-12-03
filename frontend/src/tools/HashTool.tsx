import { useState, useEffect } from 'react'
import { Copy, Check, Upload, Trash2 } from 'lucide-react'
import { ToolCard, btnPrimary } from '../components/ToolLayout'

// Pure JS MD5 implementation for Uint8Array (browser-native, no dependencies)
function md5Bytes(bytes: Uint8Array): string {
  const k = new Uint32Array([
    0xd76aa478, 0xe8c7b756, 0x242070db, 0xc1bdceee, 0xf57c0faf, 0x4787c62a, 0xa8304613, 0xfd469501,
    0x698098d8, 0x8b44f7af, 0xffff5bb1, 0x895cd7be, 0x6b901122, 0xfd987193, 0xa679438e, 0x49b40821,
    0xf61e2562, 0xc040b340, 0x265e5a51, 0xe9b6c7aa, 0xd62f105d, 0x02441453, 0xd8a1e681, 0xe7d3fbc8,
    0x21e1cde6, 0xc33707d6, 0xf4d50d87, 0x455a14ed, 0xa9e3e905, 0xfcefa3f8, 0x676f02d9, 0x8d2a4c8a,
    0xfffa3942, 0x8771f681, 0x6d9d6122, 0xfde5380c, 0xa4beea44, 0x4bdecfa9, 0xf6bb4b60, 0xbebfbc70,
    0x289b7ec6, 0xeaa127fa, 0xd4ef3085, 0x04881d05, 0xd9d4d039, 0xe6db99e5, 0x1fa27cf8, 0xc4ac5665,
    0xf4292244, 0x432aff97, 0xab9423a7, 0xfc93a039, 0x655b59c3, 0x8f0ccc92, 0xffeff47d, 0x85845dd1,
    0x6fa87e4f, 0xfe2ce6e0, 0xa3014314, 0x4e0811a1, 0xf7537e82, 0xbd3af235, 0x2ad7d2bb, 0xeb86d391,
  ])
  const s = [
    7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
    5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
    4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
    6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
  ]

  const origLen = bytes.length
  const bitLen = origLen * 8
  const padLen = ((56 - ((origLen + 1) % 64)) + 64) % 64
  const padded = new Uint8Array(origLen + 1 + padLen + 8)
  padded.set(bytes)
  padded[origLen] = 0x80

  const dv = new DataView(padded.buffer)
  dv.setUint32(padded.length - 8, bitLen >>> 0, true)
  dv.setUint32(padded.length - 4, Math.floor(bitLen / 0x100000000) >>> 0, true)

  let a0 = 0x67452301
  let b0 = 0xefcdab89
  let c0 = 0x98badcfe
  let d0 = 0x10325476

  for (let i = 0; i < padded.length; i += 64) {
    const M = new Uint32Array(16)
    for (let j = 0; j < 16; j++) {
      M[j] = dv.getUint32(i + j * 4, true)
    }
    let A = a0, B = b0, C = c0, D = d0
    for (let j = 0; j < 64; j++) {
      let F: number, g: number
      if (j < 16) {
        F = (B & C) | (~B & D)
        g = j
      } else if (j < 32) {
        F = (D & B) | (~D & C)
        g = (5 * j + 1) % 16
      } else if (j < 48) {
        F = B ^ C ^ D
        g = (3 * j + 5) % 16
      } else {
        F = C ^ (B | ~D)
        g = (7 * j) % 16
      }
      const temp = D
      D = C
      C = B
      const sum = (A + F + k[j] + M[g]) >>> 0
      B = (B + ((sum << s[j]) | (sum >>> (32 - s[j])))) >>> 0
      A = temp
    }
    a0 = (a0 + A) >>> 0
    b0 = (b0 + B) >>> 0
    c0 = (c0 + C) >>> 0
    d0 = (d0 + D) >>> 0
  }

  const out = new Uint8Array(16)
  const outDv = new DataView(out.buffer)
  outDv.setUint32(0, a0, true)
  outDv.setUint32(4, b0, true)
  outDv.setUint32(8, c0, true)
  outDv.setUint32(12, d0, true)
  return Array.from(out).map((b) => b.toString(16).padStart(2, '0')).join('')
}

function bufferToHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

interface HashResults {
  md5: string
  sha1: string
  sha256: string
  sha384: string
  sha512: string
}

export function HashTool() {
  const [input, setInput] = useState('Hello, Toolocal!')
  const [upper, setUpper] = useState(false)
  const [fileName, setFileName] = useState<string | null>(null)
  const [fileBytes, setFileBytes] = useState<Uint8Array | null>(null)
  const [results, setResults] = useState<HashResults>({ md5: '', sha1: '', sha256: '', sha384: '', sha512: '' })
  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    const compute = async () => {
      const bytes = fileBytes ?? new TextEncoder().encode(input)
      const md5 = md5Bytes(bytes)
      const buf = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer
      const [s1, s256, s384, s512] = await Promise.all([
        crypto.subtle.digest('SHA-1', buf),
        crypto.subtle.digest('SHA-256', buf),
        crypto.subtle.digest('SHA-384', buf),
        crypto.subtle.digest('SHA-512', buf),
      ])
      if (!cancelled) {
        setResults({
          md5,
          sha1: bufferToHex(s1),
          sha256: bufferToHex(s256),
          sha384: bufferToHex(s384),
          sha512: bufferToHex(s512),
        })
      }
    }
    compute()
    return () => { cancelled = true }
  }, [input, fileBytes])

  const handleFile = async (file: File) => {
    const ab = await file.arrayBuffer()
    setFileName(`${file.name} (${(file.size / 1024).toFixed(1)} KB)`)
    setFileBytes(new Uint8Array(ab))
  }

  const copy = (key: string, val: string) => {
    navigator.clipboard.writeText(upper ? val.toUpperCase() : val)
    setCopiedKey(key)
    setTimeout(() => setCopiedKey(null), 1500)
  }

  const rows: { key: keyof HashResults; label: string }[] = [
    { key: 'md5', label: 'MD5 (128-bit)' },
    { key: 'sha1', label: 'SHA-1 (160-bit)' },
    { key: 'sha256', label: 'SHA-256 (256-bit)' },
    { key: 'sha384', label: 'SHA-384 (384-bit)' },
    { key: 'sha512', label: 'SHA-512 (512-bit)' },
  ]

  return (
    <ToolCard
      title="Hash 哈希计算"
      description="纯浏览器本地计算 MD5、SHA-1、SHA-256、SHA-384、SHA-512（支持文本与文件）"
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setInput((v) => v)}
            className={btnPrimary}
          >
            开始计算
          </button>
          <label className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
            <input type="checkbox" checked={upper} onChange={(e) => setUpper(e.target.checked)} className="rounded" />
            大写输出
          </label>
          <label className="flex items-center gap-1 px-3 py-1.5 text-xs bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg cursor-pointer transition-colors">
            <Upload className="w-3.5 h-3.5" />
            选择文件
            <input
              type="file"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
            />
          </label>
          {fileBytes && (
            <button
              onClick={() => { setFileBytes(null); setFileName(null) }}
              className="flex items-center gap-1 px-2.5 py-1.5 text-xs text-red-600 bg-red-50 dark:bg-red-900/20 rounded-lg"
            >
              <Trash2 className="w-3.5 h-3.5" />
              清除文件
            </button>
          )}
        </div>
      }
    >
      <div className="space-y-4">
        {fileName ? (
          <div className="p-4 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/50 dark:bg-indigo-950/30 text-sm text-indigo-700 dark:text-indigo-300">
            正在计算文件哈希：<span className="font-mono font-medium">{fileName}</span>
          </div>
        ) : (
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="输入要计算哈希的文本..."
            className="w-full h-32 p-3 text-sm font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-y"
          />
        )}

        <div className="space-y-2.5">
          {rows.map(({ key, label }) => {
            const val = upper ? results[key].toUpperCase() : results[key]
            return (
              <div
                key={key}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl"
              >
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 w-36 shrink-0">{label}</span>
                <code className="flex-1 text-xs font-mono break-all text-slate-800 dark:text-slate-200">{val}</code>
                <button
                  onClick={() => copy(key, results[key])}
                  className="self-end sm:self-center flex items-center gap-1 px-2.5 py-1 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors shrink-0"
                >
                  {copiedKey === key ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedKey === key ? '已复制' : '复制'}
                </button>
              </div>
            )
          })}
        </div>
      </div>
    </ToolCard>
  )
}
