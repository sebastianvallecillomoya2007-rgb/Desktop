import { Link } from 'react-router-dom'
import Badge from './Badge.jsx'
import Brand from './Brand.jsx'
import LocalizedContent from '../i18n/LocalizedContent.jsx'
import SiteSettings from './SiteSettings.jsx'
import '../styles/auth.css'

function AuthLayout({ children }) {
  return (
    <LocalizedContent>
    <div className="auth-shell">
      <header className="auth-header">
        <div className="auth-container auth-header__inner">
          <Brand />
          <div className="auth-header__actions">
            <SiteSettings compact />
            <Link className="auth-header__back" to="/">
              <span aria-hidden="true">←</span> Volver a la portada
            </Link>
          </div>
        </div>
      </header>

      <main className="auth-main">
        <div className="auth-container auth-layout">
          <section className="auth-story" aria-labelledby="auth-story-title">
            <Badge tone="cyan">TU ESPACIO GAMER</Badge>
            <h1 id="auth-story-title">
              Juega. Registra.
              <span> Vuelve a jugar.</span>
            </h1>
            <p>
              Organiza tu biblioteca, sigue tu progreso y comparte tus
              descubrimientos. Todo tu recorrido gamer, en un solo lugar.
            </p>
            <ul className="auth-story__features">
              <li><span aria-hidden="true">01</span> Tu biblioteca, a tu manera</li>
              <li><span aria-hidden="true">02</span> Cada sesión cuenta</li>
              <li><span aria-hidden="true">03</span> Juega en comunidad</li>
            </ul>
            <div className="auth-story__signal" aria-hidden="true">
              <span className="auth-story__signal-label">GAME TRACKER / PLAYER SPACE</span>
              <div className="auth-story__signal-bars">
                <i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i />
              </div>
              <span className="auth-story__signal-caption">
                TU SIGUIENTE AVENTURA TE ESPERA
              </span>
            </div>
          </section>

          <div className="auth-form-column">{children}</div>
        </div>
      </main>

      <footer className="auth-footer">
        Tu progreso gaming, en un solo lugar.
      </footer>
    </div>
    </LocalizedContent>
  )
}

export default AuthLayout
