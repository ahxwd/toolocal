import { useMemo, useState } from 'react'
import { ToolCard, inputCls } from '../components/ToolLayout'

const HTTP_CODES = [
  { code: 200, name: 'OK', desc: '请求成功' },
  { code: 201, name: 'Created', desc: '已创建，请求成功并创建了新资源' },
  { code: 204, name: 'No Content', desc: '无内容，服务器成功处理但未返回内容' },
  { code: 301, name: 'Moved Permanently', desc: '永久重定向' },
  { code: 302, name: 'Found', desc: '临时重定向' },
  { code: 304, name: 'Not Modified', desc: '未修改，可使用本地缓存' },
  { code: 400, name: 'Bad Request', desc: '客户端请求语法错误或参数无效' },
  { code: 401, name: 'Unauthorized', desc: '未授权，需要身份认证' },
  { code: 403, name: 'Forbidden', desc: '禁止访问，服务器拒绝执行' },
  { code: 404, name: 'Not Found', desc: '请求的资源不存在' },
  { code: 405, name: 'Method Not Allowed', desc: '请求方法不被允许' },
  { code: 408, name: 'Request Timeout', desc: '请求超时' },
  { code: 409, name: 'Conflict', desc: '资源状态冲突' },
  { code: 410, name: 'Gone', desc: '资源已永久失效或被删除' },
  { code: 413, name: 'Payload Too Large', desc: '请求体过大' },
  { code: 429, name: 'Too Many Requests', desc: '请求过于频繁（限流）' },
  { code: 500, name: 'Internal Server Error', desc: '服务器内部错误' },
  { code: 502, name: 'Bad Gateway', desc: '网关错误，上游服务器响应无效' },
  { code: 503, name: 'Service Unavailable', desc: '服务不可用（过载或维护中）' },
  { code: 504, name: 'Gateway Timeout', desc: '网关超时，上游服务器未及时响应' },
]

export function HttpStatusTool() {
  const [q, setQ] = useState('')
  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase()
    if (!s) return HTTP_CODES
    return HTTP_CODES.filter(
      (c) => String(c.code).includes(s) || c.name.toLowerCase().includes(s) || c.desc.includes(s),
    )
  }, [q])

  return (
    <ToolCard
      title="HTTP 状态码查询"
      description="快速检索常用 HTTP 状态码及其含义"
      guide={
        <div className="space-y-1">
          <p>• <strong>适合做什么</strong>：接口联调或日志排查时，快速确认 2xx/3xx/4xx/5xx 状态码的准确含义与常见触发原因。</p>
          <p>• <strong>怎么用</strong>：在搜索框输入状态码数字（如 <code>403</code>、<code>502</code>）或英文/中文关键词即可实时过滤查看。</p>
        </div>
      }
    >
      <div className="mb-4 max-w-sm">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="输入状态码或关键词（如 404, 超时）..."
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
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{item.desc}</p>
          </div>
        ))}
      </div>
    </ToolCard>
  )
}
