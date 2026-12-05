import React, { useState } from 'react'
import { Check, Copy, BookOpen } from 'lucide-react'
import { useI18n } from '../i18n'

interface ToolCardProps {
  title: string
  description: string
  children: React.ReactNode
  actions?: React.ReactNode
  guide?: React.ReactNode
}

export function ToolCard({ title, description, children, actions, guide }: ToolCardProps) {
  const { t } = useI18n()
  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-end justify-between gap-3 pb-1 sm:pb-2">
        <div>
          <h1 className="text-lg sm:text-xl font-semibold tracking-tight text-neutral-950 dark:text-neutral-50">
            {title}
          </h1>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">{description}</p>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">{actions}</div>}
      </div>

      {/* Main Workspace */}
      <div className="theme-surface rounded-xl border border-neutral-200/50 bg-white/90 p-3.5 sm:p-5 dark:border-neutral-800/40 dark:bg-neutral-900/50">
        {children}
      </div>

      {/* Guide & Examples */}
      {guide && (
        <div className="theme-surface rounded-xl border border-neutral-200/40 bg-neutral-100/50 p-4 text-sm text-neutral-600 dark:border-neutral-800/30 dark:bg-neutral-900/30 dark:text-neutral-400">
          <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
            <BookOpen className="h-3.5 w-3.5" />
            <span>{t('使用说明与样例', 'Usage & Examples', 'Anleitung & Beispiele')}</span>
          </div>
          {guide}
        </div>
      )}
    </div>
  )
}

export function CopyButton({ text, label }: { text: string; label?: string }) {
  const { t } = useI18n()
  const [copied, setCopied] = useState(false)
  const displayLabel = label ?? t('复制', 'Copy', 'Kopieren')

  const handleCopy = async () => {
    if (!text) return
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      const el = document.createElement('textarea')
      el.value = text
      document.body.appendChild(el)
      el.select()
      document.execCommand('copy')
      document.body.removeChild(el)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      disabled={!text}
      className="theme-input inline-flex h-10 sm:h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-neutral-200/60 bg-white px-3 text-xs font-medium text-neutral-700 transition hover:bg-neutral-100 disabled:opacity-40 dark:border-neutral-700/50 dark:bg-neutral-800/80 dark:text-neutral-200 dark:hover:bg-neutral-700/80"
    >
      {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
      {copied ? t('已复制', 'Copied', 'Kopiert') : displayLabel}
    </button>
  )
}

export const btnPrimary =
  'inline-flex h-10 sm:h-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-neutral-900 px-3.5 text-sm font-medium text-white transition hover:bg-neutral-800 active:bg-neutral-950 disabled:opacity-50 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200'

export const btnSecondary =
  'theme-input inline-flex h-10 sm:h-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-neutral-200/60 bg-white px-3.5 text-sm font-medium text-neutral-700 transition hover:bg-neutral-100 disabled:opacity-50 dark:border-neutral-700/50 dark:bg-neutral-800/80 dark:text-neutral-200 dark:hover:bg-neutral-700/80'

export const textareaCls =
  'theme-input w-full min-h-[140px] resize-y rounded-lg border border-neutral-200/60 bg-neutral-50/70 p-3 font-mono text-sm leading-relaxed text-neutral-900 outline-none transition focus:border-neutral-400 focus:bg-white focus:ring-2 focus:ring-neutral-900/10 dark:border-neutral-800/50 dark:bg-neutral-950/50 dark:text-neutral-100 dark:focus:border-neutral-600 dark:focus:bg-neutral-950'

export const inputCls =
  'theme-input h-10 sm:h-9 w-full rounded-lg border border-neutral-200/60 bg-neutral-50/70 px-3 text-sm text-neutral-900 outline-none transition focus:border-neutral-400 focus:bg-white focus:ring-2 focus:ring-neutral-900/10 dark:border-neutral-800/50 dark:bg-neutral-950/50 dark:text-neutral-100 dark:focus:border-neutral-600 dark:focus:bg-neutral-950'

export const selectCls =
  'theme-input h-10 sm:h-9 rounded-lg border border-neutral-200/60 bg-white px-3 text-sm text-neutral-800 outline-none transition focus:border-neutral-400 dark:border-neutral-700/50 dark:bg-neutral-800/80 dark:text-neutral-100'

export function StatusBanner({
  type,
  message,
  className = '',
}: {
  type: 'error' | 'success' | 'warning' | 'info'
  message: string
  className?: string
}) {
  if (!message) return null
  const styles = {
    error: 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300',
    success: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300',
    warning: 'border-amber-200/70 bg-amber-50/70 text-amber-800 dark:border-amber-800/40 dark:bg-amber-950/30 dark:text-amber-300',
    info: 'border-sky-200/70 bg-sky-50/70 text-sky-800 dark:border-sky-800/40 dark:bg-sky-950/30 dark:text-sky-300',
  }[type]
  return (
    <div className={`rounded-lg border px-3.5 py-2.5 text-sm ${styles} ${className}`}>
      {message}
    </div>
  )
}
