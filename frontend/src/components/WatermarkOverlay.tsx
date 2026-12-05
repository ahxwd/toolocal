import { useEffect, useMemo, useState } from 'react'

export interface WatermarkConfig {
  enabled: boolean
  text_prefix: string
  opacity: number
  font_size: number
  show_time: boolean
}

interface WatermarkOverlayProps {
  config: WatermarkConfig
  ip: string
}

export function WatermarkOverlay({ config, ip }: WatermarkOverlayProps) {
  const [isDark, setIsDark] = useState(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark'),
  )

  useEffect(() => {
    const observer = new MutationObserver(() => {
      setIsDark(document.documentElement.classList.contains('dark'))
    })
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => observer.disconnect()
  }, [])

  const bgUrl = useMemo(() => {
    if (!config.enabled || !ip) return ''
    const parts: string[] = []
    if (config.text_prefix?.trim()) parts.push(config.text_prefix.trim())
    parts.push(ip)
    if (config.show_time) {
      const now = new Date()
      const ts = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
      parts.push(ts)
    }
    const text = parts.join(' · ')

    const canvas = document.createElement('canvas')
    const width = 320
    const height = 200
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) return ''

    ctx.clearRect(0, 0, width, height)
    ctx.translate(width / 2, height / 2)
    ctx.rotate((-22 * Math.PI) / 180)
    ctx.font = `${config.font_size || 14}px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const alpha = Math.min(Math.max(config.opacity || 0.08, 0.02), 0.5)
    ctx.fillStyle = isDark ? `rgba(255, 255, 255, ${alpha})` : `rgba(15, 23, 42, ${alpha})`
    ctx.fillText(text, 0, 0)
    return canvas.toDataURL('image/png')
  }, [config, ip, isDark])

  if (!config.enabled || !bgUrl) return null

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[9999] select-none"
      style={{
        backgroundImage: `url(${bgUrl})`,
        backgroundRepeat: 'repeat',
      }}
    />
  )
}
