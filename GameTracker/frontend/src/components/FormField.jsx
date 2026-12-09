function FormField({
  id,
  label,
  error,
  hint,
  trailing,
  className = '',
  ...inputProps
}) {
  const classes = ['form-field', error ? 'form-field--error' : '', className]
    .filter(Boolean)
    .join(' ')
  const controlClasses = [
    'form-field__control',
    trailing ? 'form-field__control--trailing' : '',
  ].filter(Boolean).join(' ')
  const describedBy = [
    hint ? `${id}-hint` : '',
    error ? `${id}-error` : '',
  ].filter(Boolean).join(' ') || undefined

  return (
    <div className={classes}>
      <label className="form-field__label" htmlFor={id}>
        {label}
      </label>
      <div className={controlClasses}>
        <input
          className="form-field__input"
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          {...inputProps}
        />
        {trailing}
      </div>
      {hint && (
        <small className="form-field__hint" id={`${id}-hint`}>
          {hint}
        </small>
      )}
      {error && (
        <p className="form-field__error" id={`${id}-error`} role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

export default FormField
