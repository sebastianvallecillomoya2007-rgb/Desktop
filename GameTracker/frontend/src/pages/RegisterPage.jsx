import { useState } from 'react'
import { Link } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout.jsx'
import Button from '../components/Button.jsx'
import Card from '../components/Card.jsx'
import FormField from '../components/FormField.jsx'
import PasswordField from '../components/PasswordField.jsx'

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

function getPasswordChecks(password) {
  return [
    { label: '8 o más caracteres', met: password.length >= 8 },
    { label: 'Una mayúscula', met: /[A-Z]/.test(password) },
    { label: 'Un número', met: /\d/.test(password) },
    { label: 'Un símbolo', met: /[^A-Za-z0-9]/.test(password) },
  ]
}

function RegisterPage() {
  const [values, setValues] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    acceptedTerms: false,
  })
  const [errors, setErrors] = useState({})
  const [isSubmitted, setIsSubmitted] = useState(false)
  const passwordChecks = getPasswordChecks(values.password)
  const passwordStrength = passwordChecks.filter((check) => check.met).length
  const passwordStrengthLabels = ['Sin evaluar', 'Básica', 'En progreso', 'Buena', 'Muy buena']

  function updateField(name, value) {
    setValues((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({
      ...current,
      [name]: '',
      ...(name === 'password' ? { confirmPassword: '' } : {}),
    }))
    setIsSubmitted(false)
  }

  function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = {}

    if (!values.username.trim()) {
      nextErrors.username = 'Elige un nombre de usuario.'
    } else if (values.username.trim().length < 3) {
      nextErrors.username = 'El nombre debe tener al menos 3 caracteres.'
    }

    if (!values.email.trim()) {
      nextErrors.email = 'Escribe tu correo electrónico.'
    } else if (!isValidEmail(values.email.trim())) {
      nextErrors.email = 'Escribe un correo electrónico válido.'
    }

    if (!values.password) {
      nextErrors.password = 'Crea una contraseña.'
    } else if (values.password.length < 8) {
      nextErrors.password = 'La contraseña debe tener al menos 8 caracteres.'
    }

    if (!values.confirmPassword) {
      nextErrors.confirmPassword = 'Confirma tu contraseña.'
    } else if (values.password !== values.confirmPassword) {
      nextErrors.confirmPassword = 'Las contraseñas no coinciden.'
    }

    if (!values.acceptedTerms) {
      nextErrors.acceptedTerms = 'Debes aceptar para continuar.'
    }

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      setIsSubmitted(false)
      return
    }

    setIsSubmitted(true)
    setValues((current) => ({
      ...current,
      password: '',
      confirmPassword: '',
    }))
  }

  return (
    <AuthLayout>
      <Card className="auth-card auth-card--register">
        <div className="auth-card__header">
          <span className="auth-overline">EMPIEZA TU RECORRIDO</span>
          <h2>Crear cuenta</h2>
          <p>Un perfil para todos tus juegos y nuevas aventuras.</p>
        </div>

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          {isSubmitted && (
            <p className="auth-message auth-message--success" role="status">
              ¡Todo listo! Esta demo no crea cuentas ni guarda tus datos.
            </p>
          )}

          <FormField
            id="register-username"
            label="Nombre de usuario"
            type="text"
            autoComplete="username"
            autoCapitalize="none"
            placeholder="Tu nombre gamer"
            maxLength={24}
            value={values.username}
            error={errors.username}
            onChange={(event) => updateField('username', event.target.value)}
          />

          <FormField
            id="register-email"
            label="Correo electrónico"
            type="email"
            autoComplete="email"
            autoCapitalize="none"
            placeholder="tu@correo.com"
            spellCheck={false}
            value={values.email}
            error={errors.email}
            onChange={(event) => updateField('email', event.target.value)}
          />

          <div className="auth-password-section">
            <PasswordField
              id="register-password"
              label="Contraseña"
              autoComplete="new-password"
              placeholder="Mínimo 8 caracteres"
              minLength={8}
              maxLength={72}
              hint="Indicador orientativo calculado localmente; no se envía ni se almacena."
              value={values.password}
              error={errors.password}
              onChange={(event) => updateField('password', event.target.value)}
            />
            <div
              className="auth-password-strength"
              data-strength={passwordStrength}
            >
              <div className="auth-password-strength__heading">
                <span>Indicador de contraseña</span>
                <strong>{passwordStrengthLabels[passwordStrength]}</strong>
              </div>
              <div
                className="auth-password-strength__meter"
                role="meter"
                aria-label="Criterios de contraseña cumplidos"
                aria-valuemin={0}
                aria-valuemax={passwordChecks.length}
                aria-valuenow={passwordStrength}
                aria-valuetext={`${passwordStrength} de ${passwordChecks.length} criterios`}
              >
                {passwordChecks.map((check) => (
                  <span
                    className={check.met ? 'auth-password-strength__segment is-met' : 'auth-password-strength__segment'}
                    key={check.label}
                  />
                ))}
              </div>
              <ul className="auth-password-strength__checks">
                {passwordChecks.map((check) => (
                  <li className={check.met ? 'is-met' : ''} key={check.label}>
                    <span aria-hidden="true">{check.met ? '✓' : '·'}</span>
                    {check.label}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <PasswordField
            id="register-confirm-password"
            label="Confirmar contraseña"
            autoComplete="new-password"
            placeholder="Repite tu contraseña"
            maxLength={72}
            value={values.confirmPassword}
            error={errors.confirmPassword}
            onChange={(event) => updateField('confirmPassword', event.target.value)}
          />

          <div className="auth-terms">
            <label className="auth-checkbox" htmlFor="register-terms">
              <input
                id="register-terms"
                type="checkbox"
                checked={values.acceptedTerms}
                aria-invalid={Boolean(errors.acceptedTerms)}
                aria-describedby={[
                  'register-terms-note',
                  errors.acceptedTerms ? 'register-terms-error' : '',
                ].filter(Boolean).join(' ')}
                onChange={(event) => updateField('acceptedTerms', event.target.checked)}
              />
              <span>Acepto los términos y la política de privacidad.</span>
            </label>
            <small className="auth-terms__note" id="register-terms-note">
              Aceptación solo visual; no se crea una cuenta en esta demo.
            </small>
            {errors.acceptedTerms && (
              <p className="form-field__error" id="register-terms-error" role="alert">
                {errors.acceptedTerms}
              </p>
            )}
          </div>

          <Button type="submit" className="auth-submit">
            Crear cuenta <span aria-hidden="true">→</span>
          </Button>
        </form>

        <p className="auth-switch">
          ¿Ya tienes cuenta? <Link to="/login">Iniciar sesión</Link>
        </p>
      </Card>
    </AuthLayout>
  )
}

export default RegisterPage
