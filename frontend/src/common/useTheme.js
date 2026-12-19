import { useState } from 'react'

// Clair / sombre. La classe "dark" est posée sur <html> (voir index.html pour l'état initial).
export default function useTheme() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'))

  const toggle = () => {
    const next = !dark
    setDark(next)
    document.documentElement.classList.toggle('dark', next)
    try {
      localStorage.setItem('xfoodie-theme', next ? 'dark' : 'light')
    } catch {
      /* stockage indisponible : on ignore */
    }
  }

  return { dark, toggle }
}
