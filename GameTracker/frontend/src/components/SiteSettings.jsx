import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useAppSettings } from './AppSettingsContext.jsx'
import { translateText } from '../i18n/translations.js'
import './SiteSettings.css'

const accentLabels = {
  cyan: 'Acento principal',
  magenta: 'Acento secundario',
  purple: 'Acento de detalles',
}

function SettingsIcon() {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.7"
      viewBox="0 0 24 24"
    >
      <circle cx="12" cy="12" r="3" />
      <path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.5.9l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.5-.9l-1.7.7-1.4-2.4 1.4-1.1a7 7 0 0 1 0-1.8l-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.5-.9l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.5.9l1.7-.7 1.4 2.4-1.4 1.1a7 7 0 0 1 0 1.7z" />
    </svg>
  )
}

function hsvToHex(hue, saturation, value) {
  const normalizedHue = ((hue % 360) + 360) % 360
  const s = saturation / 100
  const v = value / 100
  const chroma = v * s
  const x = chroma * (1 - Math.abs((normalizedHue / 60) % 2 - 1))
  const match = v - chroma
  const rgb = normalizedHue < 60 ? [chroma, x, 0]
    : normalizedHue < 120 ? [x, chroma, 0]
      : normalizedHue < 180 ? [0, chroma, x]
        : normalizedHue < 240 ? [0, x, chroma]
          : normalizedHue < 300 ? [x, 0, chroma]
            : [chroma, 0, x]
  const toChannel = (channel) => Math.round((channel + match) * 255).toString(16).padStart(2, '0')
  return `#${rgb.map(toChannel).join('')}`.toUpperCase()
}

function hexToHsv(hex) {
  const value = Number.parseInt(hex.slice(1), 16)
  const red = ((value >> 16) & 255) / 255
  const green = ((value >> 8) & 255) / 255
  const blue = (value & 255) / 255
  const maximum = Math.max(red, green, blue)
  const minimum = Math.min(red, green, blue)
  const delta = maximum - minimum

  const hue = delta === 0 ? 0
    : maximum === red ? (60 * (((green - blue) / delta) % 6) + 360) % 360
      : maximum === green ? 60 * ((blue - red) / delta + 2)
        : 60 * ((red - green) / delta + 4)
  return {
    hue: Math.round(hue),
    saturation: maximum === 0 ? 0 : Math.round((delta / maximum) * 100),
    value: Math.round(maximum * 100),
  }
}

function ColorWheelDialog({ color, label, onChange, onClose, t }) {
  const closeRef = useRef(null)
  const dialogRef = useRef(null)
  const [picker, setPicker] = useState(() => hexToHsv(color))
  const [hexValue, setHexValue] = useState(color)

  useEffect(() => {
    closeRef.current?.focus()

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      }

      if (event.key === 'Tab' && dialogRef.current) {
        const focusable = [...dialogRef.current.querySelectorAll(
          'button:not(:disabled), input:not(:disabled), [tabindex="0"]',
        )]
        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last?.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first?.focus()
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  function applyPicker(nextPicker) {
    setPicker(nextPicker)
    const nextColor = hsvToHex(nextPicker.hue, nextPicker.saturation, nextPicker.value)
    setHexValue(nextColor)
    onChange(nextColor)
  }

  function setFromHex(nextColor) {
    if (!/^#[\da-f]{6}$/i.test(nextColor)) return
    const nextPicker = hexToHsv(nextColor)
    setPicker(nextPicker)
    setHexValue(nextColor.toUpperCase())
    onChange(nextColor.toUpperCase())
  }

  function updateSurface(event) {
    const bounds = event.currentTarget.getBoundingClientRect()
    const saturation = Math.round(Math.min(1, Math.max(0, (event.clientX - bounds.left) / bounds.width)) * 100)
    const value = Math.round((1 - Math.min(1, Math.max(0, (event.clientY - bounds.top) / bounds.height))) * 100)
    applyPicker({ ...picker, saturation, value })
  }

  return createPortal(
    <div className="site-settings__modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section
        aria-label={`${t('Personalizar color')} · ${t(label)}`}
        aria-modal="true"
        className="site-settings__color-dialog"
        ref={dialogRef}
        role="dialog"
      >
        <div className="site-settings__dialog-heading">
          <div>
            <span className="site-settings__eyebrow">{t('COLOR DE INTERFAZ')}</span>
            <h2>{t('Personalizar color')}</h2>
            <p>{t(label)} · {t('Los cambios se aplican al instante.')}</p>
          </div>
          <button aria-label={t('Cerrar')} className="site-settings__close" onClick={onClose} ref={closeRef} type="button">×</button>
        </div>

        <div className="site-settings__picker-preview">
          <span aria-hidden="true" style={{ backgroundColor: color }} />
          <div><strong>{t('Vista previa')}</strong><small>{t('Este acento se actualiza en toda la interfaz.')}</small></div>
          <code>{color}</code>
        </div>

        <div
          aria-label={t('Saturación y brillo')}
          aria-valuemax="100"
          aria-valuemin="0"
          aria-valuetext={`${t('Saturación')} ${picker.saturation}%, ${t('Brillo')} ${picker.value}%, ${color}`}
          aria-valuenow={picker.value}
          className="site-settings__picker-surface"
          onKeyDown={(event) => {
            if (!event.key.startsWith('Arrow')) return
            event.preventDefault()
            applyPicker({
              ...picker,
              saturation: Math.max(0, Math.min(100, picker.saturation + (event.key === 'ArrowRight' ? 2 : event.key === 'ArrowLeft' ? -2 : 0))),
              value: Math.max(0, Math.min(100, picker.value + (event.key === 'ArrowUp' ? 2 : event.key === 'ArrowDown' ? -2 : 0))),
            })
          }}
          onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); updateSurface(event) }}
          onPointerMove={(event) => { if (event.buttons === 1) updateSurface(event) }}
          role="slider"
          style={{
            '--picker-hue': picker.hue,
            '--picker-x': `${picker.saturation}%`,
            '--picker-y': `${100 - picker.value}%`,
          }}
          tabIndex="0"
        >
          <span className="site-settings__picker-indicator" />
        </div>

        <label className="site-settings__hue-control">
          <span>{t('Matiz')}</span>
          <input aria-label={t('Matiz')} max="359" min="0" onChange={(event) => applyPicker({ ...picker, hue: Number(event.target.value) })} type="range" value={picker.hue} />
          <output>{picker.hue}°</output>
        </label>

        <div className="site-settings__picker-fields">
          <label className="site-settings__hex-control">
            <span>{t('Código de color')}</span>
            <input
              aria-label={`${t('Código de color')} · ${t(label)}`}
              maxLength={7}
              onBlur={() => setHexValue(color)}
              onChange={(event) => {
                const nextValue = event.target.value.startsWith('#') ? event.target.value : `#${event.target.value}`
                setHexValue(nextValue.slice(0, 7))
                setFromHex(nextValue)
              }}
              spellCheck="false"
              type="text"
              value={hexValue}
            />
          </label>
          <label className="site-settings__native-color">
            <span>{t('Selector del sistema')}</span>
            <input aria-label={`${t('Selector del sistema')} · ${t(label)}`} onChange={(event) => setFromHex(event.target.value)} type="color" value={color} />
          </label>
        </div>

        <button className="button button--primary site-settings__done" onClick={onClose} type="button">
          {t('Cerrar')}
        </button>
      </section>
    </div>,
    document.body,
  )
}
function SiteSettings({ compact = false }) {
  const [open, setOpen] = useState(false)
  const [wheelColor, setWheelColor] = useState(null)
  const panelId = useId()
  const containerRef = useRef(null)
  const triggerRef = useRef(null)
  const {
    colorBlindSafe,
    enhancedFocus,
    fontScale,
    highContrast,
    language,
    neonColors,
    reducedMotion,
    resetSettings,
    storageMessage,
    theme,
    underlineLinks,
    updateSettings,
  } = useAppSettings()
  const t = (text) => translateText(text, language)
  const closeWheel = useCallback(() => {
    setWheelColor(null)
    requestAnimationFrame(() => triggerRef.current?.focus())
  }, [])

  useEffect(() => {
    if (!open) return undefined

    function handlePointerDown(event) {
      if (!containerRef.current?.contains(event.target)
        && !event.target.closest('.site-settings__modal-backdrop')) {
        setOpen(false)
      }
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape' && !wheelColor) {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open, wheelColor])

  function togglePreference(key, checked) {
    updateSettings({ [key]: checked })
  }

  function updateNeonColor(color, value) {
    updateSettings({
      neonColors: {
        ...neonColors,
        [color]: value,
      },
    })
  }

  const toggleOptions = [
    { key: 'reducedMotion', label: 'Reducir animaciones', checked: reducedMotion },
    { key: 'highContrast', label: 'Contraste alto', checked: highContrast },
    { key: 'colorBlindSafe', label: 'Paleta apta para daltonismo', checked: colorBlindSafe },
    { key: 'underlineLinks', label: 'Subrayar enlaces', checked: underlineLinks },
    { key: 'enhancedFocus', label: 'Realzar foco de teclado', checked: enhancedFocus },
  ]

  return (
    <div
      className={`site-settings${compact ? ' site-settings--compact' : ''}`}
      ref={containerRef}
    >
      <button
        aria-controls={panelId}
        aria-expanded={open}
        aria-label={t('Configuración de página')}
        className="site-settings__trigger"
        onClick={() => setOpen((current) => !current)}
        ref={triggerRef}
        type="button"
      >
        <SettingsIcon />
        {!compact && <span className="site-settings__label">{t('Ajustes')}</span>}
      </button>
      {open && (
        <section
          aria-label={t('Configuración de página')}
          className="site-settings__panel"
          id={panelId}
        >
          <span className="site-settings__eyebrow">{t('PERSONALIZA TU EXPERIENCIA')}</span>

          <label className="site-settings__select">
            <span>{t('Idioma')}</span>
            <select
              onChange={(event) => updateSettings({ language: event.target.value })}
              value={language}
            >
              <option value="es">Español</option>
              <option value="en">English</option>
              <option value="pt">Português</option>
            </select>
          </label>

          <label className="site-settings__select">
            <span>{t('Tema de página')}</span>
            <select
              onChange={(event) => updateSettings({ theme: event.target.value })}
              value={theme}
            >
              <option value="dark">{t('Oscuro')}</option>
              <option value="light">{t('Claro')}</option>
            </select>
          </label>

          <label className="site-settings__select">
            <span>{t('Tamaño del texto')}</span>
            <select
              onChange={(event) => updateSettings({ fontScale: event.target.value })}
              value={fontScale}
            >
              <option value="normal">{t('Normal')}</option>
              <option value="large">{t('Grande')}</option>
              <option value="largest">{t('Muy grande')}</option>
            </select>
          </label>

          <section aria-labelledby={`${panelId}-accessibility`} className="site-settings__group">
            <h2 id={`${panelId}-accessibility`}>{t('Accesibilidad visual')}</h2>
            {toggleOptions.map(({ key, label, checked }) => (
              <label className="site-settings__toggle" key={key}>
                <input
                  checked={checked}
                  onChange={(event) => togglePreference(key, event.target.checked)}
                  type="checkbox"
                />
                <span>{t(label)}</span>
              </label>
            ))}
            {colorBlindSafe && (
              <p className="site-settings__note">
                {t('La paleta para daltonismo prioriza la legibilidad y conserva tus colores personalizados.')}
              </p>
            )}
          </section>

          <section aria-labelledby={`${panelId}-screen-reader`} className="site-settings__group">
            <h2 id={`${panelId}-screen-reader`}>
              {t('Accesibilidad para personas ciegas o con baja visión')}
            </h2>
            <p className="site-settings__note">
              {t('La interfaz usa etiquetas semánticas y controles de teclado compatibles con lectores de pantalla. Ajusta arriba el texto, el contraste y el foco.')}
            </p>
          </section>

          <section aria-labelledby={`${panelId}-auditory`} className="site-settings__group">
            <h2 id={`${panelId}-auditory`}>{t('Accesibilidad para personas sordas')}</h2>
            <p className="site-settings__note">
              {t('El contenido no depende de audio: estados, avisos y actividad se muestran visualmente.')}
            </p>
          </section>

          <section aria-labelledby={`${panelId}-neon`} className="site-settings__group">
            <h2 id={`${panelId}-neon`}>{t('Colores de acento')}</h2>
            <div className="site-settings__neon-colors">
              {Object.keys(accentLabels).map((color) => (
                <button
                  aria-label={`${t('Personalizar colores')} · ${t(accentLabels[color])}`}
                  className="site-settings__color-swatch"
                  key={color}
                  onClick={() => setWheelColor(color)}
                  style={{ '--swatch-color': neonColors[color] }}
                  type="button"
                >
                  <i aria-hidden="true" />
                  <span>{t(accentLabels[color])}</span>
                  <code>{neonColors[color]}</code>
                </button>
              ))}
            </div>
          </section>

          <p className="site-settings__note">
            {t('Los cambios se guardan automáticamente en este dispositivo.')}
          </p>
          <button className="site-settings__reset" onClick={resetSettings} type="button">
            {t('Restaurar ajustes')}
          </button>
          {storageMessage && (
            <p className="site-settings__warning" role="status">
              {t(storageMessage)}
            </p>
          )}
        </section>
      )}
      {wheelColor && (
        <ColorWheelDialog
          color={neonColors[wheelColor]}
          label={accentLabels[wheelColor]}
          onChange={(value) => updateNeonColor(wheelColor, value)}
          onClose={closeWheel}
          t={t}
        />
      )}
    </div>
  )
}

export default SiteSettings
