import { useState } from 'react'
import { Link } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout.jsx'
import Button from '../components/Button.jsx'
import Card from '../components/Card.jsx'
import FormField from '../components/FormField.jsx'
import PasswordField from '../components/PasswordField.jsx'

const demoCredentials = {
  email: 'player@demo.gametracker',
  password: 'DemoGame2026!',
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

function LoginPage() {
  const [values, setValues] = useState({ email: '', password: '', remember: false })
  const [errors, setErrors] = useState({})
  const [notice, setNotice] = useState('')
  const [isAuthenticated, setIsAuthenticated] = useState(false)

  function updateField(name, value) {
    setValues((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: '', form: '' }))
    setNotice('')
    setIsAuthenticated(false)
  }

  function fillDemoCredentials() {
    setValues((current) => ({
      ...current,
      email: demoCredentials.email,
      password: demoCredentials.password,
    }))
    setErrors({})
    setNotice('')
    setIsAuthenticated(false)
  }

  function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = {}

    if (!values.email.trim()) {
      nextErrors.email = 'Escribe tu correo electrónico.'
    } else if (!isValidEmail(values.email.trim())) {
      nextErrors.email = 'Escribe un correo electrónico válido.'
    }

    if (!values.password) {
      nextErrors.password = 'Escribe tu contraseña.'
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      setIsAuthenticated(false)
      return
    }

    if (
      values.email.trim().toLowerCase() !== demoCredentials.email ||
      values.password !== demoCredentials.password
    ) {
      setErrors({
        form: 'Los datos no coinciden con la cuenta de demostración. Usa las credenciales de abajo.',
      })
      setIsAuthenticated(false)
      return
    }

    setErrors({})
    setNotice('')
    setIsAuthenticated(true)
  }

  return (
    <AuthLayout>
      <Card className="auth-card">
        <div className="auth-card__header">
          <span className="auth-overline">QUÉ BUENO TENERTE DE VUELTA</span>
          <h2>Iniciar sesión</h2>
          <p>Entra a tu espacio y continúa donde lo dejaste.</p>
        </div>

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          {errors.form && (
            <p className="auth-message auth-message--error" role="alert">
              {errors.form}
            </p>
          )}
          {notice && (
            <p className="auth-message auth-message--info" role="status">
              {notice}
            </p>
          )}

          <FormField
            id="login-email"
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

          <div className="auth-password-group">
            <PasswordField
              id="login-password"
              label="Contraseña"
              autoComplete="current-password"
              placeholder="Escribe tu contraseña"
              maxLength={72}
              hint="Usa solo las credenciales ficticias de esta demostración."
              value={values.password}
              error={errors.password}
              onChange={(event) => updateField('password', event.target.value)}
            />
            <button
              className="auth-text-button"
              type="button"
              onClick={() => {
                setErrors({})
                setIsAuthenticated(false)
                setNotice('La recuperación por correo no está activa en esta demo.')
              }}
            >
              ¿Olvidaste tu contraseña?
            </button>
          </div>

          <div className="auth-remember">
            <label className="auth-checkbox" htmlFor="login-remember">
              <input
                id="login-remember"
                type="checkbox"
                checked={values.remember}
                aria-describedby="login-remember-note"
                onChange={(event) => updateField('remember', event.target.checked)}
              />
              <span>Recordarme en este dispositivo</span>
            </label>
            <small id="login-remember-note">
              Esta opción es temporal y no se conserva al recargar la demo.
            </small>
          </div>

          <Button type="submit" className="auth-submit">
            Iniciar sesión <span aria-hidden="true">→</span>
          </Button>

          {isAuthenticated && (
            <div className="auth-success" role="status">
              <p>Acceso de demostración validado. No se inició una sesión real.</p>
              <Link to="/dashboard">Continuar al dashboard demo <span aria-hidden="true">→</span></Link>
            </div>
          )}
        </form>

        <div className="auth-demo">
          <div>
            <span className="auth-demo__label">CUENTA FICTICIA DE DEMOSTRACIÓN</span>
            <p><span>Correo</span> {demoCredentials.email}</p>
            <p><span>Contraseña</span> {demoCredentials.password}</p>
          </div>
          <button
            type="button"
            aria-label="Rellenar el formulario con credenciales de demostración"
            onClick={fillDemoCredentials}
          >
            Usar cuenta
          </button>
        </div>

        <p className="auth-switch">
          ¿Aún no tienes cuenta? <Link to="/registro">Crear cuenta</Link>
        </p>
      </Card>
    </AuthLayout>
  )
}

export default LoginPage
