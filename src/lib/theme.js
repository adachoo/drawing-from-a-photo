import { useEffect, useState } from 'react'

const KEY = 'dfap-theme'

function initial() {
  try {
    const t = localStorage.getItem(KEY)
    if (t) return t === 'dark'
  } catch {}
  return matchMedia('(prefers-color-scheme: dark)').matches
}

/** Dark theme for the tool pages; the landing page is always light, as designed. */
export function useTheme() {
  const [dark, setDark] = useState(initial)
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    return () => document.documentElement.classList.remove('dark')
  }, [dark])
  const toggle = () => {
    setDark(!dark)
    try {
      localStorage.setItem(KEY, dark ? 'light' : 'dark')
    } catch {}
  }
  return [dark, toggle]
}
