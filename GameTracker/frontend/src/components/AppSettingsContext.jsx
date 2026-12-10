import { createContext, useContext } from 'react'

export const AppSettingsContext = createContext(null)

export function useAppSettings() {
  const settings = useContext(AppSettingsContext)

  if (!settings) {
    throw new Error('useAppSettings debe usarse dentro de AppSettingsProvider.')
  }

  return settings
}
