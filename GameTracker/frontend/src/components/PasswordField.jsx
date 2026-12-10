import { useState } from 'react'
import { useAppSettings } from './AppSettingsContext.jsx'
import { translateText } from '../i18n/translations.js'
import FormField from './FormField.jsx'

function PasswordField({ id, label, error, hint, ...inputProps }) {
  const [visible, setVisible] = useState(false)
  const { language } = useAppSettings()
  const visibilityLabel = translateText(visible ? 'Ocultar' : 'Mostrar', language)
  const accessibleLabel = `${visibilityLabel} ${label.toLocaleLowerCase(language)}`

  return (
    <FormField
      id={id}
      label={label}
      type={visible ? 'text' : 'password'}
      error={error}
      hint={hint}
      trailing={(
        <button
          className="form-field__visibility"
          type="button"
          aria-label={accessibleLabel}
          aria-pressed={visible}
          onClick={() => setVisible((current) => !current)}
        >
          {visibilityLabel}
        </button>
      )}
      {...inputProps}
    />
  )
}

export default PasswordField
