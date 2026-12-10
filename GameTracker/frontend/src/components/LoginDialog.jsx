import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import LocalizedContent from '../i18n/LocalizedContent.jsx'
import LoginForm from './LoginForm.jsx'
import RegisterForm from '../pages/RegisterPage.jsx'
import './LoginDialog.css'
import '../styles/auth.css'

function LoginDialog({ onClose, onSuccess, returnFocusRef, initialMode = 'login' }) {
  const [mode, setMode] = useState(initialMode)
  const closeButtonRef = useRef(null)

  useEffect(() => {
    const previousFocus = document.activeElement
    const previousOverflow = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'
    closeButtonRef.current?.focus()

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        onClose()
        return
      }

      if (event.key !== 'Tab') return

      const focusableElements = Array.from(
        document.querySelectorAll(
          '.login-dialog button:not(:disabled), .login-dialog input:not(:disabled), .login-dialog a[href], .login-dialog [tabindex]:not([tabindex="-1"])',
        ),
      )
      if (focusableElements.length === 0) return

      const firstElement = focusableElements[0]
      const lastElement = focusableElements[focusableElements.length - 1]

      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault()
        lastElement.focus()
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault()
        firstElement.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.documentElement.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
      const returnFocus = returnFocusRef?.current || previousFocus
      if (returnFocus instanceof HTMLElement) returnFocus.focus()
      if (returnFocusRef) returnFocusRef.current = null
    }
  }, [onClose, returnFocusRef])

  return createPortal(
    <LocalizedContent>
      <div
        className="login-dialog-backdrop"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) onClose()
        }}
      >
        <section
          aria-label={mode === 'login' ? 'Iniciar sesión' : 'Crear cuenta'}
          aria-modal="true"
          className="login-dialog"
          role="dialog"
        >
          <button
            aria-label="Cerrar inicio de sesión"
            className="login-dialog__close"
            onClick={onClose}
            ref={closeButtonRef}
            type="button"
          >
            <span aria-hidden="true">×</span>
          </button>
          {mode === 'login'
            ? <LoginForm onSuccess={onSuccess} onRegister={() => setMode('register')} />
            : <RegisterForm onLogin={() => setMode('login')} onSuccess={onSuccess} />}
        </section>
      </div>
    </LocalizedContent>,
    document.body,
  )
}

export default LoginDialog
