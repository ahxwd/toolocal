import { useState, useEffect } from 'react'
import { Copy, Check, Upload, Trash2 } from 'lucide-react'
import { ToolCard, btnPrimary } from '../components/ToolLayout'
import { useI18n } from '../i18n'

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

// Pure JS SHA-256 fallback for non-HTTPS (HTTP intranet) environments where crypto.subtle is undefined
const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
])

function sha256Fallback(data: Uint8Array): string {
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n))
  const len = data.length
  const paddedLen = Math.ceil((len + 9) / 64) * 64
  const buf = new Uint8Array(paddedLen)
  buf.set(data)
  buf[len] = 0x80
  const bitLen = len * 8
  const dv = new DataView(buf.buffer)
  dv.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false)
  dv.setUint32(paddedLen - 4, bitLen >>> 0, false)
  const h = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ])
  const w = new Uint32Array(64)
  for (let off = 0; off < paddedLen; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4, false)
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3)
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10)
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0
    }
    let [a, b, c, d, e, f, g, hh] = h
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)
      const ch = (e & f) ^ (~e & g)
      const temp1 = (hh + S1 + ch + SHA256_K[i] + w[i]) >>> 0
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)
      const maj = (a & b) ^ (a & c) ^ (b & c)
      const temp2 = (S0 + maj) >>> 0
      hh = g; g = f; f = e; e = (d + temp1) >>> 0
      d = c; c = b; b = a; a = (temp1 + temp2) >>> 0
    }
    h[0] = (h[0] + a) >>> 0; h[1] = (h[1] + b) >>> 0; h[2] = (h[2] + c) >>> 0; h[3] = (h[3] + d) >>> 0
    h[4] = (h[4] + e) >>> 0; h[5] = (h[5] + f) >>> 0; h[6] = (h[6] + g) >>> 0; h[7] = (h[7] + hh) >>> 0
  }
  return Array.from(h, (v) => v.toString(16).padStart(8, '0')).join('')
}

interface HashResults {
  md5: string
  sha1: string
  sha256: string
  sha384: string
  sha512: string
}

export function HashTool() {
  const { t } = useI18n()
  const [input, setInput] = useState('Hello, Toolocal!')
  const [upper, setUpper] = useState(false)
  const [expectedHash, setExpectedHash] = useState('')
  const [fileName, setFileName] = useState<string | null>(null)
  const [fileBytes, setFileBytes] = useState<Uint8Array | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)
  const [progress, setProgress] = useState<number | null>(null)
  const [results, setResults] = useState<HashResults>({ md5: '', sha1: '', sha256: '', sha384: '', sha512: '' })
  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    const compute = async () => {
      const bytes = fileBytes ?? new TextEncoder().encode(input)
      const md5 = md5Bytes(bytes)
      const hasSubtle = typeof crypto !== 'undefined' && typeof crypto.subtle !== 'undefined'
      let sha1 = t('(需 HTTPS 环境)', '(Requires HTTPS)', '(Erfordert HTTPS)')
      let sha256 = ''
      let sha384 = t('(需 HTTPS 环境)', '(Requires HTTPS)', '(Erfordert HTTPS)')
      let sha512 = t('(需 HTTPS 环境)', '(Requires HTTPS)', '(Erfordert HTTPS)')
      if (hasSubtle) {
        try {
          const buf = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer
          const [s1, s256, s384, s512] = await Promise.all([
            crypto.subtle.digest('SHA-1', buf),
            crypto.subtle.digest('SHA-256', buf),
            crypto.subtle.digest('SHA-384', buf),
            crypto.subtle.digest('SHA-512', buf),
          ])
          sha1 = bufferToHex(s1)
          sha256 = bufferToHex(s256)
          sha384 = bufferToHex(s384)
          sha512 = bufferToHex(s512)
        } catch {
          sha256 = sha256Fallback(bytes)
        }
      } else {
        sha256 = sha256Fallback(bytes)
      }
      if (!cancelled) {
        setResults({ md5, sha1, sha256, sha384, sha512 })
      }
    }
    compute()
    return () => { cancelled = true }
  }, [input, fileBytes])

  const MAX_FILE_SIZE = 4 * 1024 * 1024 * 1024 // 4 GB

  const handleFile = async (file: File) => {
    setFileError(null)
    if (file.size > MAX_FILE_SIZE) {
      setFileBytes(null)
      setFileName(null)
      setProgress(null)
      setFileError(t(
        `文件 "${file.name}" 大小为 ${(file.size / 1024 / 1024 / 1024).toFixed(2)} GB，超过 4 GB 上限`,
        `File "${file.name}" is ${(file.size / 1024 / 1024 / 1024).toFixed(2)} GB, exceeding the 4 GB limit`,
        `Die Datei "${file.name}" ist ${(file.size / 1024 / 1024 / 1024).toFixed(2)} GB groß und überschreitet das 4-GB-Limit`
      ))
      return
    }
    const sizeLabel = file.size >= 1024 * 1024
      ? `${(file.size / 1024 / 1024).toFixed(2)} MB`
      : `${(file.size / 1024).toFixed(1)} KB`
    setFileName(`${file.name} (${sizeLabel})`)
    setProgress(0)

    const chunkSize = 16 * 1024 * 1024 // 16 MB
    const buffer = new Uint8Array(file.size)
    let offset = 0
    while (offset < file.size) {
      const end = Math.min(offset + chunkSize, file.size)
      const sliceBuf = await file.slice(offset, end).arrayBuffer()
      buffer.set(new Uint8Array(sliceBuf), offset)
      offset = end
      setProgress(Math.round((offset / file.size) * 100))
    }
    setFileBytes(buffer)
    setProgress(null)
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
      title={t('Hash 哈希计算', 'Hash Calculator', 'Hash-Rechner')}
      description={t('纯浏览器本地计算 MD5、SHA-1、SHA-256、SHA-384、SHA-512（支持文本与文件）', 'Compute MD5, SHA-1, SHA-256, SHA-384, and SHA-512 locally in your browser (text & files)', 'MD5, SHA-1, SHA-256, SHA-384 und SHA-512 lokal im Browser berechnen (Text & Dateien)')}
      guide={
        <div className="space-y-1">
          <p>• <strong>{t('适合做什么', 'Best for', 'Geeignet für')}</strong>：{t('校验下载文件的完整性（防篡改），或生成文本/密码的常见摘要值用于接口签名调试。', 'Verify the integrity of downloaded files or generate common digests of text/passwords for API signature debugging.', 'Überprüfen Sie die Integrität heruntergeladener Dateien oder generieren Sie gängige Digests für das API-Signatur-Debugging.')}</p>
          <p>• <strong>{t('怎么用', 'How to use', 'Anwendung')}</strong>：{t('在输入框填写文本，或直接拖入本地文件，工具将在浏览器本地同步计算出 MD5 及多种 SHA 系列哈希值（支持大小写切换）。', 'Enter text in the input box or select a local file; the tool computes MD5 and SHA hashes locally in your browser (supports uppercase/lowercase toggle).', 'Geben Sie Text ein oder wählen Sie eine lokale Datei aus; das Tool berechnet MD5- und SHA-Hashes lokal im Browser.')}</p>
        </div>
      }
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-1.5 text-xs text-neutral-600 dark:text-neutral-300 cursor-pointer">
            <input type="checkbox" checked={upper} onChange={(e) => setUpper(e.target.checked)} className="rounded" />
            {t('大写输出', 'Uppercase', 'Großbuchstaben')}
          </label>
          <label className="theme-input flex items-center gap-1 px-3 py-1.5 text-xs bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 rounded-lg cursor-pointer transition-colors">
            <Upload className="w-3.5 h-3.5" />
            {t('选择文件', 'Select File', 'Datei wählen')}
            <input
              type="file"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
            />
          </label>
          {fileBytes && (
            <button
              onClick={() => { setFileBytes(null); setFileName(null); setFileError(null); setProgress(null) }}
              className="flex items-center gap-1 px-2.5 py-1.5 text-xs text-rose-600 bg-rose-50 dark:bg-rose-900/20 rounded-lg"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {t('清除文件', 'Clear File', 'Datei entfernen')}
            </button>
          )}
        </div>
      }
    >
      <div className="space-y-4">
        {fileError && (
          <div className="p-3 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50/70 dark:bg-rose-950/30 text-xs text-rose-600 dark:text-rose-400">
            {fileError}
          </div>
        )}
        {fileName ? (
          <div className="p-4 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/50 dark:bg-indigo-950/30 text-sm text-indigo-700 dark:text-indigo-300 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span>{progress !== null ? t('正在读取文件：', 'Reading file: ', 'Lese Datei: ') : t('已加载文件：', 'Loaded file: ', 'Geladene Datei: ')}<span className="font-mono font-medium">{fileName}</span></span>
              {progress !== null && <span className="font-mono text-xs">{progress}%</span>}
            </div>
            {progress !== null && (
              <div className="w-full h-2 rounded-full bg-indigo-200/70 dark:bg-indigo-900/60 overflow-hidden">
                <div
                  className="h-full bg-indigo-600 dark:bg-indigo-400 transition-all duration-150"
                  style={{ width: `${progress}%` }}
                />
              </div>
            )}
          </div>
        ) : (
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t('输入要计算哈希的文本...', 'Enter text to hash...', 'Text zum Hashen eingeben...')}
            className="theme-input w-full h-32 p-3 text-sm font-mono bg-neutral-50/70 dark:bg-neutral-950/50 border border-neutral-200/60 dark:border-neutral-800/50 rounded-xl focus:outline-none focus:ring-2 focus:ring-neutral-900/10 resize-y"
          />
        )}

        <div className="flex flex-wrap items-center gap-2">
          <input
            value={expectedHash}
            onChange={(e) => setExpectedHash(e.target.value)}
            placeholder={t('可选：粘贴期望的哈希值进行比对校验...', 'Optional: paste expected hash to verify...', 'Optional: erwarteten Hash zum Vergleichen einfügen...')}
            className="theme-input flex-1 min-w-[220px] h-9 px-3 text-xs font-mono rounded-lg border border-neutral-200/60 bg-neutral-50/70 dark:border-neutral-800/50 dark:bg-neutral-950/50"
          />
          {expectedHash.trim() && (
            <span className={`text-xs font-medium px-2.5 py-1 rounded-lg ${
              rows.some((r) => results[r.key].toLowerCase() === expectedHash.trim().toLowerCase())
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                : 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
            }`}>
              {rows.some((r) => results[r.key].toLowerCase() === expectedHash.trim().toLowerCase()) ? t('✓ 校验一致', '✓ Match', '✓ Stimmt überein') : t('✗ 不匹配', '✗ Mismatch', '✗ Stimmt nicht überein')}
            </span>
          )}
        </div>

        <div className="space-y-2.5">
          {rows.map(({ key, label }) => {
            const val = upper ? results[key].toUpperCase() : results[key]
            const isMatch = expectedHash.trim() && results[key].toLowerCase() === expectedHash.trim().toLowerCase()
            return (
              <div
                key={key}
                className={`theme-surface flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 bg-white dark:bg-neutral-900 border rounded-xl ${
                  isMatch ? 'border-emerald-500 ring-1 ring-emerald-500/30' : 'border-neutral-200/60 dark:border-neutral-800/50'
                }`}
              >
                <span className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 w-36 shrink-0">{label}</span>
                <code className="flex-1 text-xs font-mono break-all text-neutral-800 dark:text-neutral-200">{val}</code>
                <button
                  onClick={() => copy(key, results[key])}
                  className="self-end sm:self-center flex items-center gap-1 px-2.5 py-1 text-xs text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg transition-colors shrink-0"
                >
                  {copiedKey === key ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedKey === key ? t('已复制', 'Copied', 'Kopiert') : t('复制', 'Copy', 'Kopieren')}
                </button>
              </div>
            )
          })}
        </div>
      </div>
    </ToolCard>
  )
}
