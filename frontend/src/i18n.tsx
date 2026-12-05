import React, { createContext, useContext, useEffect, useState } from 'react'

export type Language = 'zh' | 'en' | 'de'

interface I18nContextValue {
  lang: Language
  setLang: (lang: Language) => void
  toggleLang: () => void
  t: (zh: string, en: string, de?: string) => string
}

const STORAGE_KEY = 'toolocal-lang'

const I18nContext = createContext<I18nContextValue>({
  lang: 'zh',
  setLang: () => {},
  toggleLang: () => {},
  t: (zh) => zh,
})

function getInitialLang(): Language {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === 'zh' || saved === 'en' || saved === 'de') {
      return saved
    }
  } catch {
    // ignore storage errors
  }
  return 'zh'
}

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>(getInitialLang)

  const setLang = (next: Language) => {
    setLangState(next)
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // ignore storage errors
    }
  }

  const toggleLang = () => {
    setLang(lang === 'zh' ? 'en' : lang === 'en' ? 'de' : 'zh')
  }

  useEffect(() => {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : lang === 'de' ? 'de' : 'en'
  }, [lang])

  const t = (zh: string, en: string, de?: string) =>
    lang === 'de' ? (de ?? en) : lang === 'en' ? en : zh

  return (
    <I18nContext.Provider value={{ lang, setLang, toggleLang, t }}>
      {children}
    </I18nContext.Provider>
  )
}

export function useI18n() {
  return useContext(I18nContext)
}
