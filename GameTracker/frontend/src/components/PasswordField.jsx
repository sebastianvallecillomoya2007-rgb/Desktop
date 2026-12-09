import { useState } from 'react'
import FormField from './FormField.jsx'

function PasswordField({ id, label, error, hint, ...inputProps }) {
  const [visible, setVisible] = useState(false)
  const visibilityLabel = visible ? 'Ocultar' : 'Mostrar'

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
          aria-label={`${visibilityLabel} ${label.toLowerCase()}`}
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
