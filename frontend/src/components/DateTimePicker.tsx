import { useEffect, useMemo, useRef, useState } from 'react'
import { Calendar, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useI18n } from '../i18n'
import { inputCls } from './ToolLayout'

interface DateTimePickerProps {
  value: string
  onChange: (value: string) => void
  className?: string
  placeholder?: string
  allowClear?: boolean
}

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

function parseDateTimeStr(val: string): Date | null {
  if (!val || !val.trim()) return null
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?/.exec(val.trim())
  if (!m) return null
  const d = new Date(
    Number(m[1]),
    Number(m[2]) - 1,
    Number(m[3]),
    Number(m[4] ?? 0),
    Number(m[5] ?? 0),
    Number(m[6] ?? 0),
  )
  return Number.isNaN(d.getTime()) ? null : d
}

function formatDateTimeStr(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`
}

function formatDisplayStr(val: string): string {
  const d = parseDateTimeStr(val)
  if (!d) return ''
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`
}

export function DateTimePicker({
  value,
  onChange,
  className = '',
  placeholder,
  allowClear = false,
}: DateTimePickerProps) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const initialDate = useMemo(() => parseDateTimeStr(value) ?? new Date(), [value])
  const [viewYear, setViewYear] = useState(initialDate.getFullYear())
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth())
  const [draftDate, setDraftDate] = useState<Date>(initialDate)

  const openPicker = () => {
    const base = parseDateTimeStr(value) ?? new Date()
    setViewYear(base.getFullYear())
    setViewMonth(base.getMonth())
    setDraftDate(new Date(base.getFullYear(), base.getMonth(), base.getDate(), base.getHours(), base.getMinutes(), base.getSeconds()))
    setOpen(true)
  }

  useEffect(() => {
    if (!open) return
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleKey)
    }
  }, [open])

  const calendarDays = useMemo(() => {
    const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay()
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate()
    const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate()
    const cells: { year: number; month: number; day: number; inMonth: boolean }[] = []

    for (let i = firstDayOfWeek - 1; i >= 0; i--) {
      const m = viewMonth === 0 ? 11 : viewMonth - 1
      const y = viewMonth === 0 ? viewYear - 1 : viewYear
      cells.push({ year: y, month: m, day: prevMonthDays - i, inMonth: false })
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ year: viewYear, month: viewMonth, day: d, inMonth: true })
    }
    const remaining = 42 - cells.length
    for (let d = 1; d <= remaining; d++) {
      const m = viewMonth === 11 ? 0 : viewMonth + 1
      const y = viewMonth === 11 ? viewYear + 1 : viewYear
      cells.push({ year: y, month: m, day: d, inMonth: false })
    }
    return cells
  }, [viewYear, viewMonth])

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1)
      setViewMonth(11)
    } else {
      setViewMonth((m) => m - 1)
    }
  }

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1)
      setViewMonth(0)
    } else {
      setViewMonth((m) => m + 1)
    }
  }

  const selectDay = (year: number, month: number, day: number) => {
    setViewYear(year)
    setViewMonth(month)
    setDraftDate((prev) => new Date(year, month, day, prev.getHours(), prev.getMinutes(), prev.getSeconds()))
  }

  const setTimePart = (part: 'hour' | 'minute' | 'second', val: number) => {
    setDraftDate((prev) => {
      const next = new Date(prev)
      if (part === 'hour') next.setHours(val)
      else if (part === 'minute') next.setMinutes(val)
      else next.setSeconds(val)
      return next
    })
  }

  const handleConfirm = () => {
    onChange(formatDateTimeStr(draftDate))
    setOpen(false)
  }

  const handleNow = () => {
    const now = new Date()
    setViewYear(now.getFullYear())
    setViewMonth(now.getMonth())
    setDraftDate(now)
  }

  const handleClear = () => {
    onChange('')
    setOpen(false)
  }

  const today = new Date()
  const weekdays = [
    t('日', 'Su', 'So'),
    t('一', 'Mo', 'Mo'),
    t('二', 'Tu', 'Di'),
    t('三', 'We', 'Mi'),
    t('四', 'Th', 'Do'),
    t('五', 'Fr', 'Fr'),
    t('六', 'Sa', 'Sa'),
  ]

  const displayText = formatDisplayStr(value)

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="relative flex items-center">
        <input
          type="text"
          readOnly
          value={displayText}
          onClick={() => (open ? setOpen(false) : openPicker())}
          placeholder={placeholder ?? t('选择日期时间', 'Select date & time', 'Datum & Uhrzeit wählen')}
          className={`${inputCls} cursor-pointer pr-14 ${className}`}
        />
        <div className="absolute right-2 flex items-center gap-1">
          {allowClear && value && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                handleClear()
              }}
              className="rounded p-0.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-600 dark:hover:bg-neutral-800 dark:hover:text-neutral-200"
              title={t('清空', 'Clear', 'Leeren')}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => (open ? setOpen(false) : openPicker())}
            className="rounded p-0.5 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200"
            title={t('选择时间', 'Pick time', 'Zeit wählen')}
          >
            <Calendar className="h-4 w-4" />
          </button>
        </div>
      </div>

      {open && (
        <div className="absolute left-0 top-full z-50 mt-1.5 w-[340px] max-w-[calc(100vw-2rem)] rounded-xl border border-neutral-200 bg-white p-3 shadow-xl dark:border-neutral-700 dark:bg-neutral-900">
          <div className="flex gap-3">
            {/* Calendar */}
            <div className="flex-1">
              <div className="mb-2 flex items-center justify-between">
                <button
                  type="button"
                  onClick={prevMonth}
                  className="rounded-md p-1 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                  {viewYear}-{pad2(viewMonth + 1)}
                </span>
                <button
                  type="button"
                  onClick={nextMonth}
                  className="rounded-md p-1 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-7 gap-0.5 text-center text-[11px] text-neutral-400">
                {weekdays.map((w, i) => (
                  <div key={i} className="py-1 font-medium">{w}</div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-0.5 text-center text-xs">
                {calendarDays.map((cell, idx) => {
                  const isSelected =
                    cell.year === draftDate.getFullYear() &&
                    cell.month === draftDate.getMonth() &&
                    cell.day === draftDate.getDate()
                  const isToday =
                    cell.year === today.getFullYear() &&
                    cell.month === today.getMonth() &&
                    cell.day === today.getDate()
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => selectDay(cell.year, cell.month, cell.day)}
                      className={`h-7 w-7 rounded-md text-xs transition ${
                        isSelected
                          ? 'bg-neutral-900 font-semibold text-white dark:bg-white dark:text-neutral-900'
                          : isToday
                            ? 'border border-neutral-300 font-semibold text-neutral-900 hover:bg-neutral-100 dark:border-neutral-600 dark:text-neutral-100 dark:hover:bg-neutral-800'
                            : cell.inMonth
                              ? 'text-neutral-700 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-neutral-800'
                              : 'text-neutral-300 hover:bg-neutral-100 dark:text-neutral-600 dark:hover:bg-neutral-800'
                      }`}
                    >
                      {cell.day}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Time columns (HH:mm:ss) */}
            <div className="flex w-[114px] shrink-0 flex-col border-l border-neutral-200 pl-2.5 dark:border-neutral-800">
              <div className="mb-1.5 grid grid-cols-3 text-center text-[11px] font-medium text-neutral-400">
                <span>{t('时', 'H', 'Std')}</span>
                <span>{t('分', 'M', 'Min')}</span>
                <span>{t('秒', 'S', 'Sek')}</span>
              </div>
              <div className="grid h-[196px] grid-cols-3 gap-1">
                <div className="overflow-y-auto pr-0.5">
                  {Array.from({ length: 24 }, (_, h) => (
                    <button
                      key={h}
                      type="button"
                      onClick={() => setTimePart('hour', h)}
                      className={`mb-0.5 w-full rounded py-1 text-center font-mono text-xs ${
                        draftDate.getHours() === h
                          ? 'bg-neutral-900 font-semibold text-white dark:bg-white dark:text-neutral-900'
                          : 'text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800'
                      }`}
                    >
                      {pad2(h)}
                    </button>
                  ))}
                </div>
                <div className="overflow-y-auto pr-0.5">
                  {Array.from({ length: 60 }, (_, m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setTimePart('minute', m)}
                      className={`mb-0.5 w-full rounded py-1 text-center font-mono text-xs ${
                        draftDate.getMinutes() === m
                          ? 'bg-neutral-900 font-semibold text-white dark:bg-white dark:text-neutral-900'
                          : 'text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800'
                      }`}
                    >
                      {pad2(m)}
                    </button>
                  ))}
                </div>
                <div className="overflow-y-auto pr-0.5">
                  {Array.from({ length: 60 }, (_, s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setTimePart('second', s)}
                      className={`mb-0.5 w-full rounded py-1 text-center font-mono text-xs ${
                        draftDate.getSeconds() === s
                          ? 'bg-neutral-900 font-semibold text-white dark:bg-white dark:text-neutral-900'
                          : 'text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800'
                      }`}
                    >
                      {pad2(s)}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="mt-3 flex items-center justify-between border-t border-neutral-200 pt-2.5 dark:border-neutral-800">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleNow}
                className="rounded-md px-2 py-1 text-xs font-medium text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800"
              >
                {t('此刻', 'Now', 'Jetzt')}
              </button>
              {allowClear && (
                <button
                  type="button"
                  onClick={handleClear}
                  className="rounded-md px-2 py-1 text-xs font-medium text-neutral-500 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-800"
                >
                  {t('清空', 'Clear', 'Leeren')}
                </button>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-md border border-neutral-200 px-2.5 py-1 text-xs font-medium text-neutral-600 hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
              >
                {t('取消', 'Cancel', 'Abbrechen')}
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                className="rounded-md bg-neutral-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
              >
                {t('确定', 'OK', 'OK')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
