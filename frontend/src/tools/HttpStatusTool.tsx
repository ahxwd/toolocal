import { useMemo, useState } from 'react'
import { ToolCard, inputCls } from '../components/ToolLayout'
import { useI18n } from '../i18n'

const HTTP_CODES = [
  { code: 200, name: 'OK', zh: '请求成功', en: 'Request succeeded', de: 'Anfrage erfolgreich' },
  { code: 201, name: 'Created', zh: '已创建，请求成功并创建了新资源', en: 'Created; request succeeded and new resource created', de: 'Erstellt; Anfrage erfolgreich und neue Ressource erstellt' },
  { code: 204, name: 'No Content', zh: '无内容，服务器成功处理但未返回内容', en: 'No Content; server processed successfully with no body', de: 'Kein Inhalt; erfolgreich verarbeitet, kein Rückgabewert' },
  { code: 301, name: 'Moved Permanently', zh: '永久重定向', en: 'Permanent redirect', de: 'Dauerhafte Weiterleitung' },
  { code: 302, name: 'Found', zh: '临时重定向', en: 'Temporary redirect', de: 'Temporäre Weiterleitung' },
  { code: 304, name: 'Not Modified', zh: '未修改，可使用本地缓存', en: 'Not modified; use local cache', de: 'Nicht geändert; lokaler Cache kann verwendet werden' },
  { code: 400, name: 'Bad Request', zh: '客户端请求语法错误或参数无效', en: 'Bad request syntax or invalid parameters', de: 'Ungültige Anfragesyntax oder Parameter' },
  { code: 401, name: 'Unauthorized', zh: '未授权，需要身份认证', en: 'Unauthorized; authentication required', de: 'Nicht autorisiert; Authentifizierung erforderlich' },
  { code: 403, name: 'Forbidden', zh: '禁止访问，服务器拒绝执行', en: 'Forbidden; server refuses to fulfill request', de: 'Verboten; Server verweigert die Ausführung' },
  { code: 404, name: 'Not Found', zh: '请求的资源不存在', en: 'Requested resource not found', de: 'Angeforderte Ressource nicht gefunden' },
  { code: 405, name: 'Method Not Allowed', zh: '请求方法不被允许', en: 'Request method not allowed', de: 'Anfragemethode nicht erlaubt' },
  { code: 408, name: 'Request Timeout', zh: '请求超时', en: 'Request timeout', de: 'Zeitüberschreitung der Anfrage' },
  { code: 409, name: 'Conflict', zh: '资源状态冲突', en: 'Resource state conflict', de: 'Ressourcenkonflikt' },
  { code: 410, name: 'Gone', zh: '资源已永久失效或被删除', en: 'Resource permanently gone or deleted', de: 'Ressource dauerhaft entfernt oder gelöscht' },
  { code: 413, name: 'Payload Too Large', zh: '请求体过大', en: 'Request payload too large', de: 'Anfrage-Nutzlast zu groß' },
  { code: 429, name: 'Too Many Requests', zh: '请求过于频繁（限流）', en: 'Too many requests (rate limited)', de: 'Zu viele Anfragen (Ratenbegrenzung)' },
  { code: 500, name: 'Internal Server Error', zh: '服务器内部错误', en: 'Internal server error', de: 'Interner Serverfehler' },
  { code: 502, name: 'Bad Gateway', zh: '网关错误，上游服务器响应无效', en: 'Bad gateway; invalid response from upstream', de: 'Ungültiges Gateway; fehlerhafte Upstream-Antwort' },
  { code: 503, name: 'Service Unavailable', zh: '服务不可用（过载或维护中）', en: 'Service unavailable (overloaded or maintenance)', de: 'Dienst nicht verfügbar (Überlastung oder Wartung)' },
  { code: 504, name: 'Gateway Timeout', zh: '网关超时，上游服务器未及时响应', en: 'Gateway timeout; upstream did not respond in time', de: 'Gateway-Zeitüberschreitung; Upstream antwortet nicht' },
]

export function HttpStatusTool() {
  const { t } = useI18n()
  const [q, setQ] = useState('')
  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase()
    if (!s) return HTTP_CODES
    return HTTP_CODES.filter(
      (c) =>
        String(c.code).includes(s) ||
        c.name.toLowerCase().includes(s) ||
        t(c.zh, c.en, c.de).toLowerCase().includes(s),
    )
  }, [q, t])

  return (
    <ToolCard
      title={t('HTTP 状态码查询', 'HTTP Status Codes', 'HTTP-Statuscodes')}
      description={t('快速检索常用 HTTP 状态码及其含义', 'Quickly search common HTTP status codes and their meanings', 'Häufige HTTP-Statuscodes und deren Bedeutung schnell nachschlagen')}
      guide={
        <div className="space-y-1">
          <p>• <strong>{t('适合做什么', 'Best for', 'Geeignet für')}</strong>：{t('接口联调或日志排查时，快速确认 2xx/3xx/4xx/5xx 状态码的准确含义与常见触发原因。', 'Quickly verify the exact meaning and common causes of 2xx/3xx/4xx/5xx status codes during API debugging or log analysis.', 'Schnelles Nachschlagen der genauen Bedeutung und häufiger Ursachen von 2xx/3xx/4xx/5xx-Statuscodes beim API-Debugging.')}</p>
          <p>• <strong>{t('怎么用', 'How to use', 'Anwendung')}</strong>：{t('在搜索框输入状态码数字（如 403、502）或英文/中文关键词即可实时过滤查看。', 'Enter a status code (e.g., 403, 502) or keyword in the search box to filter in real time.', 'Geben Sie einen Statuscode (z. B. 403, 502) oder ein Stichwort in das Suchfeld ein, um in Echtzeit zu filtern.')}</p>
        </div>
      }
    >
      <div className="mb-4 max-w-sm">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t('输入状态码或关键词（如 404, 超时）...', 'Enter status code or keyword (e.g., 404, timeout)...', 'Statuscode oder Stichwort eingeben (z. B. 404, Zeitüberschreitung)...')}
          className={inputCls}
        />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((item) => (
          <div
            key={item.code}
            className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center gap-2">
              <span
                className={`rounded-md px-2 py-0.5 font-mono text-sm font-bold ${
                  item.code < 300
                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                    : item.code < 400
                      ? 'bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300'
                      : item.code < 500
                        ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                        : 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                }`}
              >
                {item.code}
              </span>
              <span className="font-semibold text-sm text-slate-900 dark:text-slate-100">{item.name}</span>
            </div>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{t(item.zh, item.en, item.de)}</p>
          </div>
        ))}
      </div>
    </ToolCard>
  )
}
