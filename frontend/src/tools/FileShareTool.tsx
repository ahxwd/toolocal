import { useEffect, useState } from 'react'
import { ShieldCheck, FileUp, FileText, Unlock } from 'lucide-react'
import { QRCodeCanvas } from 'qrcode.react'
import { ToolCard, CopyButton, btnPrimary, btnSecondary, inputCls, textareaCls } from '../components/ToolLayout'
import { useI18n } from '../i18n'

interface UploadResult {
  code: string
  url: string
  original_name: string
  size: number
  max_downloads: number
  extract_code: string
  expires_at: string | null
}

const MAGIC = new TextEncoder().encode('PQENC1') // 6 bytes

// 轻量纯 JS MD5，用于将口令 MD5 摘要纳入密钥派生材料
function md5Hex(input: string): string {
  const bytes = new TextEncoder().encode(input)
  const len = bytes.length
  const words: number[] = []
  for (let i = 0; i < len; i++) {
    words[i >> 2] = (words[i >> 2] || 0) | (bytes[i] << ((i % 4) * 8))
  }
  words[len >> 2] = (words[len >> 2] || 0) | (0x80 << ((len % 4) * 8))
  const totalWords = (((len + 8) >> 6) + 1) * 16
  while (words.length < totalWords) words.push(0)
  words[totalWords - 2] = (len * 8) >>> 0
  words[totalWords - 1] = Math.floor((len * 8) / 0x100000000)

  const add = (a: number, b: number) => (a + b) | 0
  const rol = (x: number, c: number) => (x << c) | (x >>> (32 - c))
  const cmn = (q: number, a: number, b: number, x: number, s: number, t: number) =>
    add(rol(add(add(a, q), add(x, t)), s), b)
  const ff = (a: number, b: number, c: number, d: number, x: number, s: number, t: number) =>
    cmn((b & c) | (~b & d), a, b, x, s, t)
  const gg = (a: number, b: number, c: number, d: number, x: number, s: number, t: number) =>
    cmn((b & d) | (c & ~d), a, b, x, s, t)
  const hh = (a: number, b: number, c: number, d: number, x: number, s: number, t: number) =>
    cmn(b ^ c ^ d, a, b, x, s, t)
  const ii = (a: number, b: number, c: number, d: number, x: number, s: number, t: number) =>
    cmn(c ^ (b | ~d), a, b, x, s, t)

  let [a, b, c, d] = [1732584193, -271733879, -1732584194, 271733878]
  for (let i = 0; i < totalWords; i += 16) {
    const [oa, ob, oc, od] = [a, b, c, d]
    a = ff(a, b, c, d, words[i + 0], 7, -680876936); d = ff(d, a, b, c, words[i + 1], 12, -389564586)
    c = ff(c, d, a, b, words[i + 2], 17, 606105819); b = ff(b, c, d, a, words[i + 3], 22, -1044525330)
    a = ff(a, b, c, d, words[i + 4], 7, -176418897); d = ff(d, a, b, c, words[i + 5], 12, 1200080426)
    c = ff(c, d, a, b, words[i + 6], 17, -1473231341); b = ff(b, c, d, a, words[i + 7], 22, -45705983)
    a = ff(a, b, c, d, words[i + 8], 7, 1770035416); d = ff(d, a, b, c, words[i + 9], 12, -1958414417)
    c = ff(c, d, a, b, words[i + 10], 17, -42063); b = ff(b, c, d, a, words[i + 11], 22, -1990404162)
    a = ff(a, b, c, d, words[i + 12], 7, 1804603682); d = ff(d, a, b, c, words[i + 13], 12, -40341101)
    c = ff(c, d, a, b, words[i + 14], 17, -1502002290); b = ff(b, c, d, a, words[i + 15], 22, 1236535329)

    a = gg(a, b, c, d, words[i + 1], 5, -165796510); d = gg(d, a, b, c, words[i + 6], 9, -1069501632)
    c = gg(c, d, a, b, words[i + 11], 14, 643717713); b = gg(b, c, d, a, words[i + 0], 20, -373897302)
    a = gg(a, b, c, d, words[i + 5], 5, -701558691); d = gg(d, a, b, c, words[i + 10], 9, 38016083)
    c = gg(c, d, a, b, words[i + 15], 14, -660478335); b = gg(b, c, d, a, words[i + 4], 20, -405537848)
    a = gg(a, b, c, d, words[i + 9], 5, 568446438); d = gg(d, a, b, c, words[i + 14], 9, -1019803690)
    c = gg(c, d, a, b, words[i + 3], 14, -187363961); b = gg(b, c, d, a, words[i + 8], 20, 1163531501)
    a = gg(a, b, c, d, words[i + 13], 5, -1444681467); d = gg(d, a, b, c, words[i + 2], 9, -51403784)
    c = gg(c, d, a, b, words[i + 7], 14, 1735328473); b = gg(b, c, d, a, words[i + 12], 20, -1926607734)

    a = hh(a, b, c, d, words[i + 5], 4, -378558); d = hh(d, a, b, c, words[i + 8], 11, -2022574463)
    c = hh(c, d, a, b, words[i + 11], 16, 1839030562); b = hh(b, c, d, a, words[i + 14], 23, -35309556)
    a = hh(a, b, c, d, words[i + 1], 4, -1530992060); d = hh(d, a, b, c, words[i + 4], 11, 1272893353)
    c = hh(c, d, a, b, words[i + 7], 16, -155497632); b = hh(b, c, d, a, words[i + 10], 23, -1094730640)
    a = hh(a, b, c, d, words[i + 13], 4, 681279174); d = hh(d, a, b, c, words[i + 0], 11, -358537222)
    c = hh(c, d, a, b, words[i + 3], 16, -722521979); b = hh(b, c, d, a, words[i + 6], 23, 76029189)
    a = hh(a, b, c, d, words[i + 9], 4, -640364487); d = hh(d, a, b, c, words[i + 12], 11, -421815835)
    c = hh(c, d, a, b, words[i + 15], 16, 530742520); b = hh(b, c, d, a, words[i + 2], 23, -995338651)

    a = ii(a, b, c, d, words[i + 0], 6, -198630844); d = ii(d, a, b, c, words[i + 7], 10, 1126891415)
    c = ii(c, d, a, b, words[i + 14], 15, -1416354905); b = ii(b, c, d, a, words[i + 5], 21, -57434055)
    a = ii(a, b, c, d, words[i + 12], 6, 1700485571); d = ii(d, a, b, c, words[i + 3], 10, -1894986606)
    c = ii(c, d, a, b, words[i + 10], 15, -1051523); b = ii(b, c, d, a, words[i + 1], 21, -2054922799)
    a = ii(a, b, c, d, words[i + 8], 6, 1873313359); d = ii(d, a, b, c, words[i + 15], 10, -30611744)
    c = ii(c, d, a, b, words[i + 6], 15, -1560198380); b = ii(b, c, d, a, words[i + 13], 21, 1309151649)
    a = ii(a, b, c, d, words[i + 4], 6, -145523070); d = ii(d, a, b, c, words[i + 11], 10, -1120210379)
    c = ii(c, d, a, b, words[i + 2], 15, 718787259); b = ii(b, c, d, a, words[i + 9], 21, -343485551)

    a = add(a, oa); b = add(b, ob); c = add(c, oc); d = add(d, od)
  }
  return [a, b, c, d]
    .map((n) =>
      Array.from({ length: 4 }, (_, j) => ((n >>> (j * 8)) & 0xff).toString(16).padStart(2, '0')).join('')
    )
    .join('')
}

// 纯 JS SHA-256（兼容非 HTTPS 内网 HTTP 环境，无需 crypto.subtle）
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

function sha256(data: Uint8Array): Uint8Array {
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
  const out = new Uint8Array(32)
  const outDv = new DataView(out.buffer)
  for (let i = 0; i < 8; i++) outDv.setUint32(i * 4, h[i], false)
  return out
}

function hmacSha256(key: Uint8Array, msg: Uint8Array): Uint8Array {
  const k = key.length > 64 ? sha256(key) : key
  const ipad = new Uint8Array(64 + msg.length)
  const opad = new Uint8Array(64 + 32)
  for (let i = 0; i < 64; i++) {
    const kb = i < k.length ? k[i] : 0
    ipad[i] = kb ^ 0x36
    opad[i] = kb ^ 0x5c
  }
  ipad.set(msg, 64)
  opad.set(sha256(ipad), 64)
  return sha256(opad)
}

function deriveKey256(password: string, salt: Uint8Array, iterations = 10000): Uint8Array {
  const material = new TextEncoder().encode(`${md5Hex(password)}:${password}`)
  const blockInput = new Uint8Array(salt.length + 4)
  blockInput.set(salt, 0)
  blockInput[salt.length + 3] = 1
  let u = hmacSha256(material, blockInput)
  const out = new Uint8Array(u)
  for (let i = 1; i < iterations; i++) {
    u = hmacSha256(material, u)
    for (let j = 0; j < 32; j++) out[j] ^= u[j]
  }
  return out
}

function xorKeystream(key: Uint8Array, iv: Uint8Array, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(data.length)
  const counterBlock = new Uint8Array(iv.length + 4)
  counterBlock.set(iv, 0)
  const dv = new DataView(counterBlock.buffer)
  for (let offset = 0, ctr = 0; offset < data.length; offset += 32, ctr++) {
    dv.setUint32(iv.length, ctr, false)
    const ks = hmacSha256(key, counterBlock)
    const end = Math.min(32, data.length - offset)
    for (let i = 0; i < end; i++) {
      out[offset + i] = data[offset + i] ^ ks[i]
    }
  }
  return out
}

async function encryptPayload(data: ArrayBuffer, password: string, iterations = 10000): Promise<Blob> {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const key = deriveKey256(password, salt, iterations)
  const cipher = xorKeystream(key, iv, new Uint8Array(data))
  const tag = hmacSha256(key, cipher) // 32 bytes integrity tag
  const out = new Uint8Array(MAGIC.length + salt.length + iv.length + tag.length + cipher.length)
  out.set(MAGIC, 0)
  out.set(salt, MAGIC.length)
  out.set(iv, MAGIC.length + 16)
  out.set(tag, MAGIC.length + 28)
  out.set(cipher, MAGIC.length + 60)
  return new Blob([out], { type: 'application/octet-stream' })
}

async function decryptPayload(data: ArrayBuffer, password: string, iterations = 10000): Promise<Uint8Array> {
  const bytes = new Uint8Array(data)
  if (bytes.length < MAGIC.length + 60) throw new Error('文件格式无效')
  for (let i = 0; i < MAGIC.length; i++) {
    if (bytes[i] !== MAGIC[i]) throw new Error('非 PQENC1 加密文件')
  }
  const salt = bytes.slice(MAGIC.length, MAGIC.length + 16)
  const iv = bytes.slice(MAGIC.length + 16, MAGIC.length + 28)
  const tag = bytes.slice(MAGIC.length + 28, MAGIC.length + 60)
  const cipher = bytes.slice(MAGIC.length + 60)
  const key = deriveKey256(password, salt, iterations)
  const expectedTag = hmacSha256(key, cipher)
  for (let i = 0; i < 32; i++) {
    if (tag[i] !== expectedTag[i]) throw new Error('密码错误或文件已损坏')
  }
  return xorKeystream(key, iv, cipher)
}

function genRandomCode(len = 8) {
  const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'
  const arr = new Uint32Array(len)
  crypto.getRandomValues(arr)
  return Array.from(arr, (n) => chars[n % chars.length]).join('')
}

export function FileShareTool() {
  const { lang, t } = useI18n()
  const [tab, setTab] = useState<'file' | 'text' | 'decrypt'>('file')
  const [qrZoomed, setQrZoomed] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [textContent, setTextContent] = useState('')
  const [ttlMinutes, setTtlMinutes] = useState(60)
  const [ttlPreset, setTtlPreset] = useState<string>('60')
  const [customTtlVal, setCustomTtlVal] = useState(2)
  const [customTtlUnit, setCustomTtlUnit] = useState<'min' | 'hour' | 'day'>('hour')
  const [maxDownloads, setMaxDownloads] = useState(5)
  const [needExtractCode, setNeedExtractCode] = useState(true)
  const [extractCode, setExtractCode] = useState(() => genRandomCode(4))
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<UploadResult | null>(null)

  const [kdfIterations, setKdfIterations] = useState(10000)

  useEffect(() => {
    fetch('api/share/config')
      .then((r) => r.json())
      .then((d) => {
        if (d.kdf_iterations) setKdfIterations(d.kdf_iterations)
      })
      .catch(() => {})
  }, [])

  // Decrypt state
  const [encFile, setEncFile] = useState<File | null>(null)
  const [decPwd, setDecPwd] = useState('')
  const [decText, setDecText] = useState('')
  const [decError, setDecError] = useState('')

  const handleUpload = async () => {
    if (tab === 'file' && !file) {
      setError(t('请先选择要上传的文件', 'Please select a file to upload first', 'Bitte wählen Sie zuerst eine Datei zum Hochladen aus'))
      return
    }
    if (tab === 'text' && !textContent.trim()) {
      setError(t('请输入要分享的文本内容', 'Please enter text content to share', 'Bitte geben Sie den zu teilenden Text ein'))
      return
    }
    const pwd = needExtractCode ? extractCode.trim() : ''
    if (needExtractCode && !pwd) {
      setError(t('请输入自定义提取码/加密密码', 'Please enter a custom extract code / encryption password', 'Bitte geben Sie einen benutzerdefinierten Code / ein Passwort ein'))
      return
    }

    setLoading(true)
    setError('')
    try {
      let uploadBlob: Blob
      let uploadName: string
      if (tab === 'file' && file) {
        uploadName = file.name
        uploadBlob = file
      } else {
        uploadName = `share_${Date.now()}.txt`
        uploadBlob = new Blob([textContent], { type: 'text/plain;charset=utf-8' })
      }

      if (pwd) {
        const buf = await uploadBlob.arrayBuffer()
        uploadBlob = await encryptPayload(buf, pwd, kdfIterations)
        uploadName = `${uploadName}.pqenc`
      }

      const form = new FormData()
      form.append('file', uploadBlob, uploadName)
      form.append('ttl_minutes', String(ttlMinutes))
      form.append('max_downloads', String(maxDownloads))
      if (pwd) {
        form.append('extract_code', pwd)
      }

      const res = await fetch('api/files', { method: 'POST', body: form })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || t('上传失败', 'Upload failed', 'Hochladen fehlgeschlagen'))
      } else {
        setResult(data)
      }
    } catch (e: any) {
      setError(`${t('上传失败', 'Upload failed', 'Hochladen fehlgeschlagen')}: ${e.message}`)
    } finally {
      setLoading(false)
    }
  }

  const handleDecrypt = async () => {
    if (!encFile || !decPwd.trim()) {
      setDecError(t('请选择加密文件并输入提取码/密码', 'Please select an encrypted file and enter the extract code / password', 'Bitte wählen Sie eine verschlüsselte Datei aus und geben Sie den Code / das Passwort ein'))
      return
    }
    setDecError('')
    setDecText('')
    try {
      const buf = await encFile.arrayBuffer()
      const plain = await decryptPayload(buf, decPwd.trim(), kdfIterations)
      const origName = encFile.name.replace(/\.pqenc$/i, '') || 'decrypted_file'
      if (origName.endsWith('.txt')) {
        setDecText(new TextDecoder().decode(plain))
      } else {
        const blob = new Blob([plain as BlobPart])
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = origName
        a.click()
        URL.revokeObjectURL(url)
        setDecText(`${t('已成功解密并触发下载：', 'Decrypted successfully and download started: ', 'Erfolgreich entschlüsselt und Download gestartet: ')}${origName}`)
      }
    } catch {
      setDecError(t('解密失败：密码错误或文件已损坏', 'Decryption failed: wrong password or corrupted file', 'Entschlüsselung fehlgeschlagen: Falsches Passwort oder beschädigte Datei'))
    }
  }

  const fullUrl = result
    ? (() => {
        const u = new URL(result.url, window.location.href)
        if (result.extract_code) u.searchParams.set('code', result.extract_code)
        return u.href
      })()
    : ''

  return (
    <ToolCard
      title={t('直链分享', 'Direct File & Text Share', 'Direkt-Teilen')}
      description={t('支持文件与文本内网直链分享，可自定义提取码并采用客户端端到端加密防抓包', 'Share files and text over LAN with direct links, custom extract codes, and client-side E2E encryption', 'Dateien und Text im LAN per Direktlink teilen, mit benutzerdefiniertem Code und clientseitiger E2E-Verschlüsselung')}
      guide={
        <div className="space-y-1">
          <p>• <strong>{t('适合做什么', 'Best for', 'Geeignet für')}</strong>：{t('在内网或团队成员之间安全、快速地临时传输文件、配置片段或敏感文本，无需第三方网盘。', 'Securely and quickly transfer temporary files, config snippets, or sensitive text within a LAN or team without third-party cloud drives.', 'Temporäre Dateien, Konfigurationsschnipsel oder sensible Texte sicher und schnell im LAN oder Team ohne Drittanbieter-Cloud übertragen.')}</p>
          <p>• <strong>{t('怎么用', 'How to use', 'Anwendung')}</strong>：{t('选择上传文件或输入文本，按需设置提取码、有效期和最大下载次数，生成直链后发送给接收方即可下载。', 'Choose a file or enter text, optionally set an extract code, expiry, and max downloads, then generate and share the direct link.', 'Datei auswählen oder Text eingeben, optional Code, Ablaufzeit und maximale Downloads festlegen und den Direktlink teilen.')}</p>
        </div>
      }
    >
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'file' as const, label: t('文件分享', 'File Share', 'Datei teilen'), icon: FileUp },
            { id: 'text' as const, label: t('文本分享', 'Text Share', 'Text teilen'), icon: FileText },
            { id: 'decrypt' as const, label: t('解密还原', 'Decrypt', 'Entschlüsseln'), icon: Unlock },
          ].map((item) => {
            const Icon = item.icon
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => { setTab(item.id); setError(''); setDecError('') }}
                className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-sm font-medium transition ${
                  tab === item.id
                    ? 'bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900'
                    : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200/70 dark:bg-neutral-800/70 dark:text-neutral-300 dark:hover:bg-neutral-800'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            )
          })}
        </div>

        {tab !== 'decrypt' ? (
          <>
            {tab === 'file' ? (
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-neutral-300/80 bg-neutral-50/50 p-7 transition hover:border-neutral-400 dark:border-neutral-700/60 dark:bg-neutral-900/40">
                <input
                  type="file"
                  className="hidden"
                  onChange={(e) => {
                    setFile(e.target.files?.[0] || null)
                    setResult(null)
                    setError('')
                  }}
                />
                <div className="text-sm font-medium text-neutral-700 dark:text-neutral-200">
                  {file ? `${t('已选择:', 'Selected:', 'Ausgewählt:')} ${file.name} (${(file.size / 1024).toFixed(1)} KB)` : t('点击选择要分享的文件（最大 512 MB）', 'Click to select a file to share (max 512 MB)', 'Klicken, um eine Datei zum Teilen auszuwählen (max. 512 MB)')}
                </div>
              </label>
            ) : (
              <textarea
                rows={6}
                value={textContent}
                onChange={(e) => { setTextContent(e.target.value); setResult(null) }}
                placeholder={t('输入要加密分享的文本、配置、密钥或代码片段...', 'Enter text, config, key, or code snippet to share...', 'Text, Konfiguration, Schlüssel oder Code-Snippet zum Teilen eingeben...')}
                className={textareaCls}
              />
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="flex flex-col gap-1.5 text-sm">
                <span className="text-xs text-neutral-500">{t('有效期', 'Expires In', 'Gültigkeit')}</span>
                <select
                  value={ttlPreset}
                  onChange={(e) => {
                    const v = e.target.value
                    setTtlPreset(v)
                    if (v === 'custom') {
                      const mult = customTtlUnit === 'min' ? 1 : customTtlUnit === 'hour' ? 60 : 1440
                      setTtlMinutes(Math.max(1, customTtlVal) * mult)
                    } else {
                      setTtlMinutes(Number(v))
                    }
                  }}
                  className={inputCls}
                >
                  <option value="10">{t('10 分钟', '10 minutes', '10 Minuten')}</option>
                  <option value="60">{t('1 小时', '1 hour', '1 Stunde')}</option>
                  <option value="1440">{t('24 小时', '24 hours', '24 Stunden')}</option>
                  <option value="10080">{t('7 天', '7 days', '7 Tage')}</option>
                  <option value="0">{t('永久', 'Never', 'Nie')}</option>
                  <option value="custom">{t('自定义周期...', 'Custom...', 'Benutzerdefiniert...')}</option>
                </select>
                {ttlPreset === 'custom' && (
                  <div className="mt-1 flex items-center gap-2">
                    <input
                      type="number"
                      min={1}
                      value={customTtlVal}
                      onChange={(e) => {
                        const val = Math.max(1, Number(e.target.value) || 1)
                        setCustomTtlVal(val)
                        const mult = customTtlUnit === 'min' ? 1 : customTtlUnit === 'hour' ? 60 : 1440
                        setTtlMinutes(val * mult)
                      }}
                      className={`${inputCls} min-w-[88px] flex-1 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none`}
                    />
                    <select
                      value={customTtlUnit}
                      onChange={(e) => {
                        const unit = e.target.value as 'min' | 'hour' | 'day'
                        setCustomTtlUnit(unit)
                        const mult = unit === 'min' ? 1 : unit === 'hour' ? 60 : 1440
                        setTtlMinutes(Math.max(1, customTtlVal) * mult)
                      }}
                      className={`${inputCls} w-20 shrink-0`}
                    >
                      <option value="min">{t('分钟', 'min', 'Min.')}</option>
                      <option value="hour">{t('小时', 'hour', 'Std.')}</option>
                      <option value="day">{t('天', 'day', 'Tag')}</option>
                    </select>
                  </div>
                )}
              </div>

              <label className="flex flex-col gap-1.5 text-sm">
                <span className="text-xs text-neutral-500">{t('最大下载次数（0 为不限）', 'Max Downloads (0 = unlimited)', 'Max. Downloads (0 = unbegrenzt)')}</span>
                <input
                  type="number"
                  min={0}
                  value={maxDownloads}
                  onChange={(e) => setMaxDownloads(Number(e.target.value))}
                  className={inputCls}
                />
              </label>

              <div className="flex flex-col gap-1.5 text-sm">
                <label className="flex items-center gap-2 text-xs text-neutral-500 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={needExtractCode}
                    onChange={(e) => setNeedExtractCode(e.target.checked)}
                  />
                  <span className="inline-flex items-center gap-1">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                    {t('启用自定义提取码（客户端端到端加密）', 'Enable custom extract code (client-side E2E encryption)', 'Benutzerdefinierten Code aktivieren (clientseitige E2E-Verschlüsselung)')}
                  </span>
                </label>
                {needExtractCode && (
                  <div className="flex gap-1.5">
                    <input
                      value={extractCode}
                      onChange={(e) => setExtractCode(e.target.value)}
                      placeholder={t('自定义任意长度密码', 'Custom password of any length', 'Passwort beliebiger Länge')}
                      className={`${inputCls} font-mono`}
                    />
                    <button
                      type="button"
                      onClick={() => setExtractCode(genRandomCode(4))}
                      className={`${btnSecondary} shrink-0 px-2.5 text-xs`}
                    >
                      {t('随机4位', 'Random 4', 'Zufällig 4')}
                    </button>
                  </div>
                )}
              </div>
            </div>

            {error && (
              <div className="rounded-lg bg-rose-50 px-4 py-2.5 text-sm text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
                {error}
              </div>
            )}

            <div>
              <button onClick={handleUpload} disabled={loading} className={btnPrimary}>
                {loading ? t('加密上传中...', 'Encrypting & uploading...', 'Verschlüsseln & Hochladen...') : t('生成分享直链', 'Generate Share Link', 'Freigabelink erstellen')}
              </button>
            </div>

            {result && (
              <div className="theme-surface flex flex-col gap-3 rounded-xl border border-emerald-200/70 bg-emerald-50/50 p-4 dark:border-emerald-900/40 dark:bg-emerald-950/20">
                <div className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                  {t('分享直链已生成', 'Share link generated', 'Freigabelink erstellt')}{needExtractCode ? t('（已启用客户端端到端加密）', ' (client-side E2E encrypted)', ' (clientseitig E2E-verschlüsselt)') : ''}
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <div className="flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <input readOnly value={fullUrl} className={`${inputCls} flex-1 font-mono text-xs`} />
                      <CopyButton text={fullUrl} label={t('复制链接', 'Copy Link', 'Link kopieren')} />
                    </div>
                    <div className="flex flex-wrap gap-4 text-xs text-neutral-600 dark:text-neutral-300">
                      {result.extract_code && (
                        <span>{t('提取/解密密码:', 'Extract / Decrypt Code:', 'Code / Passwort:')} <strong className="font-mono">{result.extract_code}</strong></span>
                      )}
                      <span>{t('最大下载次数:', 'Max Downloads:', 'Max. Downloads:')} {result.max_downloads || t('不限', 'Unlimited', 'Unbegrenzt')}</span>
                      <span>{t('过期时间:', 'Expires At:', 'Läuft ab am:')} {result.expires_at ? new Date(result.expires_at).toLocaleString(lang === 'zh' ? 'zh-CN' : lang === 'de' ? 'de-DE' : 'en-US', { hour12: false }) : t('永久', 'Never', 'Nie')}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setQrZoomed(true)}
                    title={t('点击放大二维码', 'Click to zoom QR code', 'Zum Vergrößern klicken')}
                    className="shrink-0 self-start cursor-pointer rounded-lg bg-white p-2 shadow-xs transition hover:scale-105"
                  >
                    <QRCodeCanvas value={fullUrl} size={76} />
                  </button>
                </div>
              </div>
            )}

            {qrZoomed && fullUrl && (
              <div
                onClick={() => setQrZoomed(false)}
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
              >
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="flex flex-col items-center gap-3 rounded-2xl bg-white p-6 shadow-2xl"
                >
                  <QRCodeCanvas value={fullUrl} size={280} />
                  <p className="text-xs text-neutral-500">
                    {t('请使用手机扫描二维码（点击空白处关闭）', 'Scan with your phone (click outside to close)', 'Mit dem Handy scannen (außerhalb klicken zum Schließen)')}
                  </p>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="flex flex-col gap-4">
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-neutral-300/80 bg-neutral-50/50 p-6 transition hover:border-neutral-400 dark:border-neutral-700/60 dark:bg-neutral-900/40">
              <input
                type="file"
                className="hidden"
                onChange={(e) => { setEncFile(e.target.files?.[0] || null); setDecError(''); setDecText('') }}
              />
              <div className="text-sm font-medium text-neutral-700 dark:text-neutral-200">
                {encFile ? `${t('已选择加密文件:', 'Selected encrypted file:', 'Verschlüsselte Datei ausgewählt:')} ${encFile.name}` : t('点击选择下载的 .pqenc 加密文件', 'Click to select downloaded .pqenc encrypted file', 'Klicken, um eine heruntergeladene .pqenc-Datei auszuwählen')}
              </div>
            </label>
            <div className="flex flex-wrap gap-2">
              <input
                type="password"
                value={decPwd}
                onChange={(e) => setDecPwd(e.target.value)}
                placeholder={t('输入提取/解密密码', 'Enter extract / decrypt password', 'Code / Passwort eingeben')}
                className={`${inputCls} max-w-xs font-mono`}
              />
              <button onClick={handleDecrypt} className={btnPrimary}>{t('本地解密还原', 'Decrypt Locally', 'Lokal entschlüsseln')}</button>
            </div>
            {decError && (
              <div className="rounded-lg bg-rose-50 px-4 py-2 text-sm text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
                {decError}
              </div>
            )}
            {decText && (
              <div className="flex flex-col gap-2">
                <div className="flex justify-end"><CopyButton text={decText} /></div>
                <textarea rows={6} readOnly value={decText} className={textareaCls} />
              </div>
            )}
          </div>
        )}
      </div>
    </ToolCard>
  )
}
