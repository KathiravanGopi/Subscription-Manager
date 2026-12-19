import { useCallback, useEffect, useState } from 'react'

const KEY = 'theme'
const EVENT = 'subscription-manager:theme'

export function storedPreference() {
  try {
    const v = localStorage.getItem(KEY)
    return v === 'light' || v === 'dark' || v === 'system' ? v : 'system'
  } catch {
    return 'system'
  }
}

function systemDark() {
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false
}

export function resolveTheme(pref) {
  return pref === 'dark' || (pref === 'system' && systemDark()) ? 'dark' : 'light'
}

/** Apply a preference ('light' | 'dark' | 'system') to the document. */
export function applyTheme(pref) {
  const resolved = resolveTheme(pref)
  const root = document.documentElement
  root.classList.toggle('dark', resolved === 'dark')
  root.dataset.theme = resolved
  root.style.colorScheme = resolved
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', resolved === 'dark' ? '#0a0a0a' : '#ffffff')
  return resolved
}

export function setPreference(pref) {
  try {
    localStorage.setItem(KEY, pref)
  } catch {
    // Private mode etc. — theme still applies for this session.
  }
  const resolved = applyTheme(pref)
  window.dispatchEvent(new CustomEvent(EVENT, { detail: { pref, resolved } }))
  return resolved
}

/** { preference, resolved, setPreference, toggle } — stays in sync across toggles. */
export function useTheme() {
  const [preference, setPref] = useState(storedPreference)
  const [resolved, setResolved] = useState(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
      ? 'dark'
      : 'light',
  )

  useEffect(() => {
    setResolved(applyTheme(preference))
  }, [preference])

  useEffect(() => {
    const onEvent = (e) => {
      setPref(e.detail.pref)
      setResolved(e.detail.resolved)
    }
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)')
    const onSystem = () => {
      if (storedPreference() === 'system') setResolved(applyTheme('system'))
    }
    window.addEventListener(EVENT, onEvent)
    mq?.addEventListener?.('change', onSystem)
    return () => {
      window.removeEventListener(EVENT, onEvent)
      mq?.removeEventListener?.('change', onSystem)
    }
  }, [])

  const choose = useCallback((pref) => {
    setPref(pref)
    setResolved(setPreference(pref))
  }, [])

  const toggle = useCallback(() => {
    choose(resolved === 'dark' ? 'light' : 'dark')
  }, [choose, resolved])

  return { preference, resolved, setPreference: choose, toggle }
}
