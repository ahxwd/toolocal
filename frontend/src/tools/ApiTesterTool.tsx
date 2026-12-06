import { useRef, useState } from 'react'
import { Send, Plus, Trash2, Sparkles, Square } from 'lucide-react'
import { ToolCard, CopyButton, StatusBanner, btnPrimary, btnSecondary, inputCls, selectCls, textareaCls } from '../components/ToolLayout'
import { useI18n } from '../i18n'

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH' | 'HEAD' | 'OPTIONS'
type AuthType = 'none' | 'bearer' | 'basic' | 'apikey'
type BodyType = 'none' | 'json' | 'form' | 'multipart' | 'raw'

const FORBIDDEN_HEADERS = new Set([
  'host', 'user-agent', 'referer', 'origin', 'cookie', 'content-length', 'connection', 'accept-encoding',
])

function isLoopbackHost(host: string): boolean {
  const h = host.split('/')[0].split(':')[0].toLowerCase()
  return h === 'localhost' || h === '127.0.0.1' || h === '[::1]'
}

export function ApiTesterTool() {
  const { t } = useI18n()
  const [method, setMethod] = useState<HttpMethod>('POST')
  const [scheme, setScheme] = useState<'http://' | 'https://'>('https://')
  const [url, setUrl] = useState('httpbin.org/post')
  const [authType, setAuthType] = useState<AuthType>('none')
  const [token, setToken] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [apiKeyName, setApiKeyName] = useState('X-API-Key')
  const [apiKeyVal, setApiKeyVal] = useState('')
  const [apiKeyIn, setApiKeyIn] = useState<'header' | 'query'>('header')

  const [fetchMode, setFetchMode] = useState<'cors' | 'no-cors'>('cors')
  const [credentials, setCredentials] = useState<'omit' | 'same-origin' | 'include'>('omit')
  const [timeoutMs, setTimeoutMs] = useState(15000)

  const [headersText, setHeadersText] = useState('')
  const [bodyType, setBodyType] = useState<BodyType>('json')
  const [bodyText, setBodyText] = useState('{\n  "name": "toolocal",\n  "active": true\n}')
  const [formRows, setFormRows] = useState<{ key: string; value: string }[]>([{ key: 'username', value: 'admin' }])
  const [jsonStatus, setJsonStatus] = useState('')

  const [loading, setLoading] = useState(false)
  const [status, setStatus] = useState('')
  const [duration, setDuration] = useState<number | null>(null)
  const [respHeaders, setRespHeaders] = useState('')
  const [respBody, setRespBody] = useState('')
  const [error, setError] = useState('')
  const abortRef = useRef<AbortController | null>(null)

  const formatJsonBody = (minify = false) => {
    try {
      const parsed = JSON.parse(bodyText)
      setBodyText(minify ? JSON.stringify(parsed) : JSON.stringify(parsed, null, 2))
      setJsonStatus(minify ? t('JSON 校验通过，已压缩', 'Valid JSON, minified', 'Gültiges JSON, komprimiert') : t('JSON 校验通过，已美化', 'Valid JSON, formatted', 'Gültiges JSON, formatiert'))
    } catch (e: any) {
      setJsonStatus(t(`JSON 语法错误: ${e.message}`, `JSON syntax error: ${e.message}`, `JSON-Syntaxfehler: ${e.message}`))
    }
  }

  const buildCurl = () => {
    const cleanHost = url.trim().replace(/^https?:\/\//i, '')
    let targetUrl = `${scheme}${cleanHost}`
    if (authType === 'apikey' && apiKeyName.trim() && apiKeyVal.trim() && apiKeyIn === 'query') {
      const sep = targetUrl.includes('?') ? '&' : '?'
      targetUrl += `${sep}${encodeURIComponent(apiKeyName.trim())}=${encodeURIComponent(apiKeyVal.trim())}`
    }
    const esc = (s: string) => s.replace(/'/g, "'\\''")
    const parts = [`curl -X ${method} '${esc(targetUrl)}'`]
    if (authType === 'bearer' && token.trim()) parts.push(`-H 'Authorization: Bearer ${esc(token.trim())}'`)
    else if (authType === 'basic' && (username || password)) parts.push(`-u '${esc(username)}:${esc(password)}'`)
    else if (authType === 'apikey' && apiKeyName.trim() && apiKeyVal.trim() && apiKeyIn === 'header') {
      parts.push(`-H '${esc(apiKeyName.trim())}: ${esc(apiKeyVal.trim())}'`)
    }
    headersText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).forEach((l) => parts.push(`-H '${esc(l)}'`))
    if (method !== 'GET' && method !== 'HEAD' && bodyType !== 'none') {
      if (bodyType === 'json') parts.push(`-H 'Content-Type: application/json' -d '${esc(bodyText)}'`)
      else if (bodyType === 'form') {
        const p = new URLSearchParams()
        formRows.forEach((r) => { if (r.key.trim()) p.append(r.key.trim(), r.value) })
        parts.push(`-d '${esc(p.toString())}'`)
      } else if (bodyType === 'multipart') {
        formRows.forEach((r) => { if (r.key.trim()) parts.push(`-F '${esc(r.key.trim())}=${esc(r.value)}'`) })
      } else {
        parts.push(`-d '${esc(bodyText)}'`)
      }
    }
    return parts.join(' \\\n  ')
  }

  const sendRequest = async () => {
    if (!url.trim()) {
      setError(t('请输入请求 URL', 'Please enter a request URL', 'Bitte geben Sie eine Anfrage-URL ein'))
      return
    }
    setLoading(true)
    setError('')
    setStatus('')
    setRespBody('')
    setRespHeaders('')
    setDuration(null)

    const cleanHost = url.trim().replace(/^https?:\/\//i, '')
    let targetUrl = `${scheme}${cleanHost}`
    const headers: Record<string, string> = {}
    const blockedHeaders: string[] = []
    headersText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .forEach((line) => {
        const idx = line.indexOf(':')
        if (idx > 0) {
          const k = line.slice(0, idx).trim()
          const v = line.slice(idx + 1).trim()
          if (FORBIDDEN_HEADERS.has(k.toLowerCase())) blockedHeaders.push(k)
          headers[k] = v
        }
      })

    if (authType === 'bearer' && token.trim()) {
      headers['Authorization'] = `Bearer ${token.trim()}`
    } else if (authType === 'basic' && (username || password)) {
      headers['Authorization'] = `Basic ${btoa(`${username}:${password}`)}`
    } else if (authType === 'apikey' && apiKeyName.trim() && apiKeyVal.trim()) {
      if (apiKeyIn === 'header') {
        headers[apiKeyName.trim()] = apiKeyVal.trim()
      } else {
        const sep = targetUrl.includes('?') ? '&' : '?'
        targetUrl += `${sep}${encodeURIComponent(apiKeyName.trim())}=${encodeURIComponent(apiKeyVal.trim())}`
      }
    }

    const ctrl = new AbortController()
    abortRef.current = ctrl
    const timer = setTimeout(() => ctrl.abort('timeout'), timeoutMs)

    const init: RequestInit = { method, headers, mode: fetchMode, credentials, signal: ctrl.signal }
    if (method !== 'GET' && method !== 'HEAD' && bodyType !== 'none') {
      if (bodyType === 'json') {
        if (!headers['Content-Type']) headers['Content-Type'] = 'application/json'
        init.body = bodyText
      } else if (bodyType === 'form') {
        const params = new URLSearchParams()
        formRows.forEach((r) => {
          if (r.key.trim()) params.append(r.key.trim(), r.value)
        })
        if (!headers['Content-Type']) headers['Content-Type'] = 'application/x-www-form-urlencoded'
        init.body = params.toString()
      } else if (bodyType === 'multipart') {
        const fd = new FormData()
        formRows.forEach((r) => {
          if (r.key.trim()) fd.append(r.key.trim(), r.value)
        })
        init.body = fd
      } else {
        init.body = bodyText
      }
    }

    const start = performance.now()
    try {
      const res = await fetch(targetUrl, init)
      setDuration(Math.round(performance.now() - start))
      if (res.type === 'opaque') {
        setStatus(t('Opaque (no-cors 可达)', 'Opaque (no-cors reachable)', 'Opaque (no-cors erreichbar)'))
        setRespBody(t('目标已响应，但处于 no-cors 模式，Chrome 限制读取响应正文与状态码。', 'Target responded, but in no-cors mode Chrome restricts reading the response body and status code.', 'Ziel hat geantwortet, aber im no-cors-Modus beschränkt Chrome das Lesen von Body und Statuscode.'))
      } else {
        setStatus(`${res.status} ${res.statusText}`)
        const hLines: string[] = []
        res.headers.forEach((v, k) => hLines.push(`${k}: ${v}`))
        setRespHeaders(hLines.join('\n'))
        const raw = await res.text()
        try {
          setRespBody(JSON.stringify(JSON.parse(raw), null, 2))
        } catch {
          setRespBody(raw)
        }
      }
      if (blockedHeaders.length > 0) {
        setError(t(`提示：Chrome 禁止脚本修改以下受限请求头，已由浏览器忽略：${blockedHeaders.join(', ')}`, `Note: Chrome blocks scripts from modifying these restricted headers, ignored by browser: ${blockedHeaders.join(', ')}`, `Hinweis: Chrome verbietet Skripten das Ändern dieser eingeschränkten Header (vom Browser ignoriert): ${blockedHeaders.join(', ')}`))
      }
    } catch (e: any) {
      setDuration(Math.round(performance.now() - start))
      if (ctrl.signal.aborted) {
        setError(ctrl.signal.reason === 'timeout' ? t(`请求超时（>${timeoutMs}ms）`, `Request timed out (>${timeoutMs}ms)`, `Zeitüberschreitung (>${timeoutMs}ms)`) : t('请求已手动取消', 'Request cancelled', 'Anfrage abgebrochen'))
      } else if (window.location.protocol === 'https:' && scheme === 'http://' && !isLoopbackHost(cleanHost)) {
        setError(t('Chrome 混合内容拦截：HTTPS 页面禁止直接请求内网 HTTP 接口。请改用 HTTP 访问本工具，或在 Chrome 地址栏「网站设置 → 不安全内容」中设为允许。', 'Chrome Mixed Content blocked: HTTPS pages cannot directly request HTTP endpoints. Access this tool via HTTP or allow Insecure Content in Chrome Site Settings.', 'Chrome Mixed-Content blockiert: HTTPS-Seiten können keine HTTP-Endpunkte direkt anfragen. Öffnen Sie dieses Tool über HTTP oder erlauben Sie unsichere Inhalte in den Chrome-Website-Einstellungen.'))
      } else {
        setError(t(`请求失败: ${e.message}（若目标未开启 CORS 跨域头 Access-Control-Allow-Origin 或 Chrome 私有网络访问 PNA 被拒，可切换 no-cors 模式验证连通性或复制 cURL 在终端执行）`, `Request failed: ${e.message} (If CORS Access-Control-Allow-Origin is missing or Chrome PNA is blocked, try no-cors mode or copy cURL to run in terminal)`, `Anfrage fehlgeschlagen: ${e.message} (Falls CORS Access-Control-Allow-Origin fehlt oder Chrome PNA blockiert, testen Sie no-cors oder kopieren Sie cURL für das Terminal)`))
      }
    } finally {
      clearTimeout(timer)
      abortRef.current = null
      setLoading(false)
    }
  }

  return (
    <ToolCard
      title={t('Web 接口测试', 'Web API Tester', 'Web-API-Tester')}
      description={t('从访问者本地浏览器发起 HTTP 请求，支持多认证方式、JSON 美化校验与 Form 表单提交', 'Send HTTP requests directly from your browser with auth, JSON formatting/validation, and Form submission', 'HTTP-Anfragen direkt vom Browser aus senden, mit Auth, JSON-Formatierung/-Validierung und Formular-Übermittlung')}
      guide={
        <div className="space-y-1">
          <p>• <strong>{t('认证支持', 'Authentication', 'Authentifizierung')}</strong>{t('：支持 Bearer Token、Basic Auth（用户名/密码）、API Key（Header 或 Query 参数）。', ': supports Bearer Token, Basic Auth (username/password), API Key (Header or Query param).', ': unterstützt Bearer Token, Basic Auth (Benutzername/Passwort), API Key (Header oder Query-Parameter).')}</p>
          <p>• <strong>{t('请求体', 'Request Body', 'Anfrage-Body')}</strong>{t('：支持 JSON（内置一键美化与校验）、Form 表单（', ': supports JSON (built-in format & validate), Form (', ': unterstützt JSON (integriertes Formatieren & Validieren), Form (')}<code>x-www-form-urlencoded</code>{t('）与 Raw 纯文本。', '), and Raw text.', ') und Raw-Text.')}</p>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap gap-2">
          <select
            value={method}
            onChange={(e) => setMethod(e.target.value as HttpMethod)}
            className={`${selectCls} font-mono font-semibold`}
          >
            {['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS'].map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
          <select
            value={scheme}
            onChange={(e) => setScheme(e.target.value as 'http://' | 'https://')}
            className={`${selectCls} font-mono`}
          >
            <option value="http://">http://</option>
            <option value="https://">https://</option>
          </select>
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => { if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') sendRequest() }}
            placeholder="ip:port/url"
            className={`${inputCls} flex-1 min-w-[220px] font-mono`}
          />
          {!loading ? (
            <button onClick={sendRequest} className={btnPrimary}>
              <Send className="h-3.5 w-3.5" />
              {t('发送请求', 'Send', 'Senden')}
            </button>
          ) : (
            <button onClick={() => abortRef.current?.abort('manual')} className={btnSecondary}>
              <Square className="h-3.5 w-3.5 text-rose-500" />
              {t('取消', 'Cancel', 'Abbrechen')}
            </button>
          )}
          <CopyButton text={buildCurl()} label={t('复制 cURL', 'Copy cURL', 'cURL kopieren')} />
        </div>

        {/* Chrome 直连策略 */}
        <div className="flex flex-wrap items-center gap-3 text-xs text-neutral-500 dark:text-neutral-400">
          <label className="flex items-center gap-1.5">
            <span>{t('模式:', 'Mode:', 'Modus:')}</span>
            <select value={fetchMode} onChange={(e) => setFetchMode(e.target.value as any)} className={`${selectCls} h-8 text-xs`}>
              <option value="cors">{t('CORS (读取完整响应)', 'CORS (Full response)', 'CORS (Vollständige Antwort)')}</option>
              <option value="no-cors">{t('no-cors (仅测可达性)', 'no-cors (Reachability only)', 'no-cors (Nur Erreichbarkeit)')}</option>
            </select>
          </label>
          <label className="flex items-center gap-1.5">
            <span>Credentials:</span>
            <select value={credentials} onChange={(e) => setCredentials(e.target.value as any)} className={`${selectCls} h-8 text-xs`}>
              <option value="omit">{t('omit (不带 Cookie)', 'omit (No cookies)', 'omit (Keine Cookies)')}</option>
              <option value="same-origin">same-origin</option>
              <option value="include">{t('include (携带 Cookie)', 'include (With cookies)', 'include (Mit Cookies)')}</option>
            </select>
          </label>
          <label className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="shrink-0">{t('超时 (ms):', 'Timeout (ms):', 'Timeout (ms):')}</span>
            <input
              type="number"
              min={1000}
              max={60000}
              step={1000}
              value={timeoutMs}
              onChange={(e) => setTimeoutMs(Number(e.target.value) || 15000)}
              className={`${inputCls} h-8 w-24 font-mono text-xs`}
            />
          </label>
        </div>

        {/* Auth */}
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-neutral-200 bg-neutral-50/50 p-3 dark:border-neutral-800 dark:bg-neutral-950/40">
          <span className="text-xs font-medium text-neutral-500">{t('认证方式:', 'Auth:', 'Auth:')}</span>
          <select
            value={authType}
            onChange={(e) => setAuthType(e.target.value as AuthType)}
            className="rounded-md border border-neutral-200 bg-white px-2.5 py-1 text-xs dark:border-neutral-700 dark:bg-neutral-800"
          >
            <option value="none">{t('无认证', 'None', 'Keine')}</option>
            <option value="bearer">Bearer Token</option>
            <option value="basic">{t('Basic Auth (用户名/密码)', 'Basic Auth (User/Pass)', 'Basic Auth (Benutzer/Passwort)')}</option>
            <option value="apikey">API Key</option>
          </select>

          {authType === 'bearer' && (
            <input value={token} onChange={(e) => setToken(e.target.value)} placeholder="Bearer Token..." className={`${inputCls} flex-1 min-w-[200px] py-1 font-mono text-xs`} />
          )}
          {authType === 'basic' && (
            <div className="flex flex-1 flex-wrap gap-2">
              <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder={t('用户名', 'Username', 'Benutzername')} className={`${inputCls} w-36 py-1 text-xs`} />
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={t('密码', 'Password', 'Passwort')} className={`${inputCls} w-36 py-1 text-xs`} />
            </div>
          )}
          {authType === 'apikey' && (
            <div className="flex flex-1 flex-wrap items-center gap-2">
              <input value={apiKeyName} onChange={(e) => setApiKeyName(e.target.value)} placeholder={t('Key 名称', 'Key Name', 'Key-Name')} className={`${inputCls} w-32 py-1 font-mono text-xs`} />
              <input value={apiKeyVal} onChange={(e) => setApiKeyVal(e.target.value)} placeholder={t('Key 值', 'Key Value', 'Key-Wert')} className={`${inputCls} w-44 py-1 font-mono text-xs`} />
              <select value={apiKeyIn} onChange={(e) => setApiKeyIn(e.target.value as any)} className="rounded-md border border-neutral-200 bg-white px-2 py-1 text-xs dark:border-neutral-700 dark:bg-neutral-800">
                <option value="header">{t('放入 Header', 'In Header', 'Im Header')}</option>
                <option value="query">{t('放入 Query', 'In Query', 'In Query')}</option>
              </select>
            </div>
          )}
        </div>

        {/* Body & Headers */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="flex flex-col gap-2">
            <span className="text-xs font-medium text-neutral-500">{t('自定义 Headers（每行 Key: Value）', 'Custom Headers (Key: Value per line)', 'Benutzerdefinierte Header (Key: Value pro Zeile)')}</span>
            <textarea rows={7} value={headersText} onChange={(e) => setHeadersText(e.target.value)} placeholder="Accept: application/json" className={textareaCls} />
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2 overflow-x-auto">
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-xs font-medium text-neutral-500 whitespace-nowrap">{t('请求体:', 'Body:', 'Body:')}</span>
                {(['none', 'json', 'form', 'multipart', 'raw'] as BodyType[]).map((bt) => (
                  <button
                    key={bt}
                    type="button"
                    onClick={() => setBodyType(bt)}
                    className={`rounded px-1.5 py-0.5 text-xs font-medium whitespace-nowrap ${
                      bodyType === bt ? 'bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900' : 'bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400'
                    }`}
                  >
                    {bt.toUpperCase()}
                  </button>
                ))}
              </div>
              {bodyType === 'json' && (
                <div className="flex items-center gap-1 shrink-0">
                  <button type="button" onClick={() => formatJsonBody(false)} className={`${btnSecondary} py-0.5 px-2 text-xs whitespace-nowrap`}>
                    <Sparkles className="h-3 w-3" /> {t('美化/校验', 'Format/Validate', 'Formatieren/Prüfen')}
                  </button>
                  <button type="button" onClick={() => formatJsonBody(true)} className={`${btnSecondary} py-0.5 px-2 text-xs whitespace-nowrap`}>
                    {t('压缩', 'Minify', 'Komprimieren')}
                  </button>
                </div>
              )}
            </div>

            {bodyType === 'none' && (
              <div className="flex h-36 items-center justify-center rounded-lg border border-dashed border-neutral-200 text-xs text-neutral-400 dark:border-neutral-800">
                {t('无请求体', 'No Body', 'Kein Body')}
              </div>
            )}
            {(bodyType === 'json' || bodyType === 'raw') && (
              <>
                <textarea rows={7} value={bodyText} onChange={(e) => { setBodyText(e.target.value); setJsonStatus('') }} className={textareaCls} />
                {jsonStatus && <div className="text-xs text-neutral-500">{jsonStatus}</div>}
              </>
            )}
            {(bodyType === 'form' || bodyType === 'multipart') && (
              <div className="flex flex-col gap-2 rounded-lg border border-neutral-200 p-2.5 dark:border-neutral-800">
                {formRows.map((row, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      value={row.key}
                      onChange={(e) => {
                        const next = [...formRows]
                        next[idx].key = e.target.value
                        setFormRows(next)
                      }}
                      placeholder="Key"
                      className={`${inputCls} py-1 font-mono text-xs`}
                    />
                    <input
                      value={row.value}
                      onChange={(e) => {
                        const next = [...formRows]
                        next[idx].value = e.target.value
                        setFormRows(next)
                      }}
                      placeholder="Value"
                      className={`${inputCls} py-1 font-mono text-xs`}
                    />
                    <button
                      type="button"
                      onClick={() => setFormRows(formRows.filter((_, i) => i !== idx))}
                      className="p-1 text-neutral-400 hover:text-rose-500"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => setFormRows([...formRows, { key: '', value: '' }])}
                  className="inline-flex items-center gap-1 self-start text-xs text-neutral-600 hover:text-neutral-900 dark:text-neutral-400"
                >
                  <Plus className="h-3.5 w-3.5" /> {t('添加字段', 'Add Field', 'Feld hinzufügen')}
                </button>
              </div>
            )}
          </div>
        </div>

        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
            {error}
          </div>
        )}

        {(status || respBody) && (
          <div className="flex flex-col gap-2 border-t border-neutral-200 pt-4 dark:border-neutral-800">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3 text-xs">
                <span className="font-semibold">{t('状态:', 'Status:', 'Status:')} {status}</span>
                {duration !== null && <span className="text-neutral-500">{t('耗时:', 'Time:', 'Dauer:')} {duration} ms</span>}
              </div>
              <CopyButton text={respBody} label={t('复制响应体', 'Copy Body', 'Body kopieren')} />
            </div>
            <textarea rows={10} value={respBody} readOnly className={textareaCls} />
            {respHeaders && (
              <details className="text-xs text-neutral-500">
                <summary className="cursor-pointer hover:text-neutral-700 dark:hover:text-neutral-300">{t('查看响应头 (Response Headers)', 'View Response Headers', 'Antwort-Header anzeigen')}</summary>
                <pre className="mt-2 overflow-x-auto rounded-lg bg-neutral-100 p-3 font-mono dark:bg-neutral-950">{respHeaders}</pre>
              </details>
            )}
          </div>
        )}
      </div>
    </ToolCard>
  )
}
