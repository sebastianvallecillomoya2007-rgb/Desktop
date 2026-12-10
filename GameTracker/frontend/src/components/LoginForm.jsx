import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import LocalizedContent from '../i18n/LocalizedContent.jsx'
import { loginUser } from '../services/authApi.js'
import Button from './Button.jsx'
import Card from './Card.jsx'
import FormField from './FormField.jsx'
import PasswordField from './PasswordField.jsx'

function LoginForm({ onSuccess, onRegister }) {
  const navigate = useNavigate()
  const [values, setValues] = useState({
    identifier: '',
    password: '',
    remember: false,
  })
  const [errors, setErrors] = useState({})
  const [notice, setNotice] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  function updateField(name, value) {
    setValues((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: '', form: '' }))
    setNotice('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = {}

    if (!values.identifier.trim()) {
      nextErrors.identifier = 'Escribe tu correo o nombre de usuario.'
    }

    if (!values.password) {
      nextErrors.password = 'Escribe tu contraseña.'
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      setNotice('')
      return
    }

    setErrors({})
    setNotice('')
    setIsSubmitting(true)

    try {
      const session = await loginUser(values)
      if (onSuccess) {
        onSuccess(session)
      } else {
        navigate('/dashboard')
      }
    } catch (error) {
      setErrors({
        form: error instanceof Error
          ? error.message
          : 'No se pudo iniciar sesión. Intenta nuevamente.',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <LocalizedContent>
    <Card className="auth-card">
      <div className="auth-card__header">
        <span className="auth-overline">QUÉ BUENO TENERTE DE VUELTA</span>
        <h2>Iniciar sesión</h2>
        <p>Entra a tu cuenta para continuar donde lo dejaste.</p>
      </div>

      <form
        aria-busy={isSubmitting}
        className="auth-form"
        noValidate
        onSubmit={handleSubmit}
      >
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
          autoCapitalize="none"
          autoComplete="username"
          error={errors.identifier}
          id="login-identifier"
          label="Correo o nombre de usuario"
          maxLength={150}
          onChange={(event) => updateField('identifier', event.target.value)}
          placeholder="correo@ejemplo.com o jugador"
          required
          spellCheck={false}
          type="text"
          value={values.identifier}
        />

        <div className="auth-password-group">
          <PasswordField
            autoComplete="current-password"
            error={errors.password}
            id="login-password"
            label="Contraseña"
            maxLength={72}
            onChange={(event) => updateField('password', event.target.value)}
            placeholder="Escribe tu contraseña"
            required
            value={values.password}
          />
          <button
            className="auth-text-button"
            onClick={() => {
              setErrors({})
              setNotice('La recuperación de contraseña todavía no está disponible.')
            }}
            type="button"
          >
            ¿Olvidaste tu contraseña?
          </button>
        </div>

        <div className="auth-remember">
          <label className="auth-checkbox" htmlFor="login-remember">
            <input
              checked={values.remember}
              id="login-remember"
              aria-describedby="login-remember-note"
              onChange={(event) => updateField('remember', event.target.checked)}
              type="checkbox"
            />
            <span>Recordarme en este dispositivo</span>
          </label>
          <small id="login-remember-note">
            Si la activas, la sesión se conserva en este navegador; si no, solo en esta pestaña.
          </small>
        </div>

        <Button
          className="auth-submit"
          disabled={isSubmitting}
          type="submit"
        >
          {isSubmitting ? 'Iniciando sesión…' : 'Iniciar sesión'}
          {!isSubmitting && <span aria-hidden="true">→</span>}
        </Button>
      </form>

      <p className="auth-switch">
        ¿Aún no tienes cuenta? {onRegister
          ? <button className="auth-text-button" onClick={onRegister} type="button">Crear cuenta</button>
          : <Link to="/registro">Crear cuenta</Link>}
      </p>
    </Card>
    </LocalizedContent>
  )
}

export default LoginForm
