import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AppSettingsContext } from './AppSettingsContext.jsx'

const settingsKey = 'gametracker:settings'
const legacyMotionKey = 'gametracker:reduced-motion'
const storageWarning = 'No se pudieron leer o guardar los ajustes; solo se aplicarán durante esta visita.'

const defaultSettings = {
  language: 'es',
  theme: 'dark',
  reducedMotion: false,
  highContrast: false,
  colorBlindSafe: false,
  underlineLinks: false,
  enhancedFocus: false,
  fontScale: 'normal',
  neonColors: {
    cyan: '#00F5FF',
    magenta: '#FF2BD6',
    purple: '#8B5CF6',
  },
}

const allowedLanguages = new Set(['es', 'en', 'pt'])
const allowedThemes = new Set(['dark', 'light'])
const allowedFontScales = new Set(['normal', 'large', 'largest'])
const colorPattern = /^#[\da-f]{6}$/i

function readSettings() {
  try {
    const saved = window.localStorage.getItem(settingsKey)
    const legacyReducedMotion = window.localStorage.getItem(legacyMotionKey) === 'true'
    if (!saved) {
      return {
        settings: normalizeSettings({
          ...defaultSettings,
          reducedMotion: legacyReducedMotion,
          neonColors: { ...defaultSettings.neonColors },
        }),
        hasError: false,
      }
    }

    const parsed = JSON.parse(saved)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {
        settings: normalizeSettings(defaultSettings),
        hasError: true,
      }
    }
    if (parsed.neonColors !== undefined
      && (!parsed.neonColors || typeof parsed.neonColors !== 'object' || Array.isArray(parsed.neonColors))) {
      return {
        settings: normalizeSettings(defaultSettings),
        hasError: true,
      }
    }

    return {
      settings: normalizeSettings({
        ...defaultSettings,
        ...parsed,
        neonColors: {
          ...defaultSettings.neonColors,
          ...parsed.neonColors,
        },
      }),
      hasError: false,
    }
  } catch {
    return {
      settings: normalizeSettings(defaultSettings),
      hasError: true,
    }
  }
}

function normalizeSettings(settings) {
  return {
    ...settings,
    language: allowedLanguages.has(settings.language) ? settings.language : 'es',
    theme: allowedThemes.has(settings.theme) ? settings.theme : 'dark',
    reducedMotion: Boolean(settings.reducedMotion),
    highContrast: Boolean(settings.highContrast),
    colorBlindSafe: Boolean(settings.colorBlindSafe),
    underlineLinks: Boolean(settings.underlineLinks),
    enhancedFocus: Boolean(settings.enhancedFocus),
    fontScale: allowedFontScales.has(settings.fontScale) ? settings.fontScale : 'normal',
    neonColors: Object.fromEntries(
      Object.entries(defaultSettings.neonColors).map(([name, fallback]) => [
        name,
        colorPattern.test(settings.neonColors?.[name] ?? '')
          ? settings.neonColors[name].toUpperCase()
          : fallback,
      ]),
    ),
  }
}

export function AppSettingsProvider({ children }) {
  const [loadedSettings] = useState(readSettings)
  const [settings, setSettings] = useState(loadedSettings.settings)
  const settingsRef = useRef(settings)
  const [storageMessage, setStorageMessage] = useState(
    loadedSettings.hasError ? storageWarning : '',
  )

  useEffect(() => {
    const root = document.documentElement
    const accessibleColors = settings.colorBlindSafe
      ? { cyan: '#56B4E9', magenta: '#E69F00', purple: '#0072B2', green: '#F0E442' }
      : settings.neonColors

    root.lang = settings.language
    root.dataset.theme = settings.theme
    root.dataset.colorBlindSafe = String(settings.colorBlindSafe)
    root.dataset.highContrast = String(settings.highContrast)
    root.dataset.underlineLinks = String(settings.underlineLinks)
    root.dataset.enhancedFocus = String(settings.enhancedFocus)
    root.dataset.fontScale = settings.fontScale
    root.classList.toggle('user-reduced-motion', settings.reducedMotion)
    root.style.setProperty('--color-cyan', accessibleColors.cyan)
    root.style.setProperty('--color-magenta', accessibleColors.magenta)
    root.style.setProperty('--color-purple', accessibleColors.purple)
    root.style.setProperty('--color-green', accessibleColors.green ?? '#39FF88')

    return () => root.classList.remove('user-reduced-motion')
  }, [settings])

  const updateSettings = useCallback((patch) => {
    const nextSettings = normalizeSettings({ ...settingsRef.current, ...patch })
    settingsRef.current = nextSettings
    setSettings(nextSettings)
    try {
      window.localStorage.setItem(settingsKey, JSON.stringify(nextSettings))
      setStorageMessage('')
    } catch {
      setStorageMessage(storageWarning)
    }
  }, [])

  const resetSettings = useCallback(() => {
    const reset = normalizeSettings({
      ...defaultSettings,
      neonColors: { ...defaultSettings.neonColors },
    })
    settingsRef.current = reset
    setSettings(reset)
    try {
      window.localStorage.setItem(settingsKey, JSON.stringify(reset))
      window.localStorage.removeItem(legacyMotionKey)
      setStorageMessage('')
    } catch {
      setStorageMessage(storageWarning)
    }
  }, [])

  const value = useMemo(() => ({
    ...settings,
    storageMessage,
    updateSettings,
    resetSettings,
  }), [settings, storageMessage, updateSettings, resetSettings])

  return (
    <AppSettingsContext.Provider value={value}>
      {children}
    </AppSettingsContext.Provider>
  )
}
