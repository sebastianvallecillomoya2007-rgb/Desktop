import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import Badge from '../components/Badge.jsx'
import Brand from '../components/Brand.jsx'
import Card from '../components/Card.jsx'
import LoginDialog from '../components/LoginDialog.jsx'
import LocalizedContent from '../i18n/LocalizedContent.jsx'
import ProgressBar from '../components/ProgressBar.jsx'
import SiteSettings from '../components/SiteSettings.jsx'
import './LandingPage.css'

const features = [
  {
    icon: 'library',
    title: 'Tu biblioteca, a tu manera',
    description:
      'Organiza lo que estás jugando, lo que terminaste y lo que sigue en tu lista.',
    tone: 'cyan',
  },
  {
    icon: 'chart',
    title: 'Progreso que puedes ver',
    description:
      'Revisa tus horas, hábitos y avances con estadísticas fáciles de entender.',
    tone: 'purple',
  },
  {
    icon: 'trophy',
    title: 'Cada logro cuenta',
    description:
      'Celebra hitos y mantén tus objetivos de juego siempre a la vista.',
    tone: 'positive',
  },
  {
    icon: 'community',
    title: 'Comparte la partida',
    description:
      'Conecta con amigos, encuentra grupos y comparte tus momentos gaming.',
    tone: 'magenta',
  },
]

const exampleGames = [
  { initials: 'H2', name: 'Hades II', platform: 'PC · Roguelike', hours: 23, progress: 68 },
  { initials: 'W3', name: 'The Witcher 3', platform: 'PC · RPG', hours: 61, progress: 92 },
  { initials: 'HK', name: 'Hollow Knight', platform: 'Switch · Aventura', hours: 11, progress: 34 },
]

const exampleActivity = [
  { day: 'L', height: 38, hours: 1.2, name: 'lunes' },
  { day: 'M', height: 62, hours: 1.8, name: 'martes' },
  { day: 'X', height: 46, hours: 1.4, name: 'miércoles' },
  { day: 'J', height: 84, hours: 2.1, name: 'jueves' },
  { day: 'V', height: 55, hours: 1.9, name: 'viernes' },
  { day: 'S', height: 96, hours: 2.7, name: 'sábado' },
  { day: 'D', height: 70, hours: 1.7, name: 'domingo' },
]
const exampleStats = [
  { label: 'Horas jugadas', value: '126', suffix: 'h', icon: 'chart' },
  { label: 'Juegos registrados', value: '18', suffix: '', icon: 'library' },
  { label: 'Logros desbloqueados', value: '42', suffix: '', icon: 'trophy' },
  { label: 'Objetivos activos', value: '7', suffix: '', icon: 'target' },
]

const iconMarkup = {
  library: (
    <>
      <path d="M4.5 5.5h6a2 2 0 0 1 2 2v11a2 2 0 0 0-2-2h-6z" />
      <path d="M19.5 5.5h-6a2 2 0 0 0-2 2v11a2 2 0 0 1 2-2h6z" />
      <path d="M7.5 9h2M7.5 12h2M14.5 9h2M14.5 12h2" />
    </>
  ),
  chart: (
    <>
      <path d="M4.5 19.5h15" />
      <path d="M7 16v-5M12 16V6M17 16v-8" />
      <path d="m5.5 8 4-3 4 2 5-4" />
    </>
  ),
  trophy: (
    <>
      <path d="M8 4.5h8v4a4 4 0 0 1-8 0z" />
      <path d="M8 6H5v2a4 4 0 0 0 4 4M16 6h3v2a4 4 0 0 1-4 4M12 12.5v4M8.5 20h7M10 16.5h4" />
    </>
  ),
  community: (
    <>
      <circle cx="9" cy="8" r="3" />
      <path d="M3.5 19v-1.5a5.5 5.5 0 0 1 11 0V19zM16 5.5a3 3 0 0 1 0 5.8M17 14a4.5 4.5 0 0 1 3.5 4.4V19h-4" />
    </>
  ),
  target: (
    <>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="4" />
      <path d="m12 12 7-7M15 5h4v4" />
    </>
  ),
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  spark: (
    <>
      <path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" />
      <path d="m19 15 .9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z" />
    </>
  ),
}

function Icon({ name, className = '' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {iconMarkup[name]}
    </svg>
  )
}

function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [loginOpen, setLoginOpen] = useState(false)
  const [authMode, setAuthMode] = useState('login')
  const navigate = useNavigate()
  const location = useLocation()
  const menuButtonRef = useRef(null)
  const navigationRef = useRef(null)
  const loginReturnFocusRef = useRef(null)
  const wasMenuOpen = useRef(false)

  useEffect(() => {
    if (!location.state?.openLogin && !location.state?.openRegister) return
    loginReturnFocusRef.current = null
    setAuthMode(location.state.openRegister ? 'register' : 'login')
    setLoginOpen(true)
    window.history.replaceState({}, document.title, window.location.pathname + window.location.search + window.location.hash)
  }, [location.state])

  useEffect(() => {
    if (menuOpen) {
      navigationRef.current?.querySelector('a')?.focus()
    } else if (wasMenuOpen.current && !loginOpen) {
      menuButtonRef.current?.focus()
    }
    wasMenuOpen.current = menuOpen
  }, [loginOpen, menuOpen])

  useEffect(() => {
    if (!menuOpen) return undefined

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setMenuOpen(false)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [menuOpen])

  function closeMenu() {
    setMenuOpen(false)
  }

  const closeLogin = useCallback(() => setLoginOpen(false), [])

  function openLogin(event) {
    loginReturnFocusRef.current = menuOpen
      ? menuButtonRef.current
      : event.currentTarget
    closeMenu()
    setAuthMode('login')
    setLoginOpen(true)
  }

  function openRegister(event) {
    loginReturnFocusRef.current = event.currentTarget
    closeMenu()
    setAuthMode('register')
    setLoginOpen(true)
  }

  function handleLoginSuccess() {
    closeLogin()
    navigate('/dashboard')
  }

  return (
    <LocalizedContent>
      <>
        <header className="site-header">
          <div className="landing-container site-header__inner">
            <Brand />
            <nav
              className={`site-nav${menuOpen ? ' site-nav--open' : ''}`}
              id="landing-navigation"
              aria-label="Navegación principal"
              ref={navigationRef}
            >
              <a href="#features" onClick={closeMenu}>Plataforma</a>
              <a href="#preview" onClick={closeMenu}>Vista previa</a>
              <a href="#community" onClick={closeMenu}>Comunidad</a>
              <Link to="/rankings" onClick={closeMenu}>Rankings</Link>
              <div className="site-nav__account">
                <button className="site-nav__login" onClick={openLogin} type="button">
                  Iniciar sesión
                </button>
                <button className="site-nav__login" onClick={openRegister} type="button">Crear cuenta</button>
              </div>
            </nav>
            <button
              className={`site-nav-toggle${menuOpen ? ' site-nav-toggle--open' : ''}`}
              type="button"
              aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
              aria-expanded={menuOpen}
              aria-controls="landing-navigation"
              onClick={() => setMenuOpen((current) => !current)}
              ref={menuButtonRef}
            >
              <span />
              <span />
              <span />
            </button>
            <div className="site-header__actions">
              <SiteSettings />
              <button className="site-header__login" onClick={openLogin} type="button">
                Iniciar sesión
              </button>
              <ButtonLink to="/" onClick={(event) => { event.preventDefault(); openRegister(event) }}>
                Crear cuenta
              </ButtonLink>
            </div>
          </div>
        </header>
        {loginOpen && (
          <LoginDialog
            onClose={closeLogin}
            onSuccess={handleLoginSuccess}
            returnFocusRef={loginReturnFocusRef}
            initialMode={authMode}
          />
        )}
      </>
    </LocalizedContent>
  )
}

function ButtonLink({ to, variant = 'primary', children, className = '', onClick }) {
  return (
    <Link className={`button button--${variant} ${className}`.trim()} onClick={onClick} to={to}>
      {children}
    </Link>
  )
}

function DashboardPreview() {
  return (
    <LocalizedContent>
    <div className="preview-frame" id="preview">
      <div className="preview-frame__glow" aria-hidden="true" />
      <Card className="preview">
        <div className="preview__topbar">
          <div className="preview__window-dots" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <span className="preview__topbar-title">PANEL DEL JUGADOR</span>
          <Badge tone="cyan">TU ESPACIO DE JUEGO</Badge>
        </div>

        <div className="preview__welcome">
          <div>
            <span className="preview__overline">RESUMEN DE ACTIVIDAD</span>
            <h2>Buen juego, Player_07</h2>
          </div>
          <div className="preview__avatar" aria-label="Avatar de jugador">
            P7
          </div>
        </div>

        <div className="preview__metrics">
          <div className="preview-metric preview-metric--featured">
            <span>HORAS JUGADAS</span>
            <strong>126<span>h</span></strong>
            <small><Icon name="spark" /> +12% esta semana</small>
          </div>
          <div className="preview-metric">
            <span>JUEGOS</span>
            <strong>18</strong>
            <small>en tu biblioteca</small>
          </div>
          <div className="preview-metric">
            <span>LOGROS</span>
            <strong>42</strong>
            <small>desbloqueados</small>
          </div>
        </div>

        <div className="preview__lower">
          <section className="preview-panel preview-chart" aria-label="Actividad semanal">
            <div className="preview-panel__heading">
              <div>
                <span className="preview__overline">RITMO DE JUEGO</span>
                <h3>Actividad semanal</h3>
              </div>
              <span className="preview-chart__total">12.8 h</span>
            </div>
            <div
              className="preview-chart__bars"
              role="img"
              aria-label={`Horas de juego por día: ${exampleActivity.map(({ name, hours }) => `${name}, ${hours} horas`).join('; ')}.`}
            >
              {exampleActivity.map(({ day, height }, index) => (
                <div className="preview-chart__column" key={day}>
                  <span
                    style={{
                      height: `${height}%`,
                      '--bar-index': index,
                    }}
                  />
                  <small aria-hidden="true">{day}</small>
                </div>
              ))}
            </div>
          </section>

          <section className="preview-panel preview-games">
            <div className="preview-panel__heading">
              <div>
                <span className="preview__overline">CONTINÚA TU PARTIDA</span>
                <h3>En progreso</h3>
              </div>
              <span className="preview-games__count">03</span>
            </div>
            <div className="preview-games__list">
              {exampleGames.map((game, index) => (
                <div className="preview-game" key={game.name}>
                  <div className={`preview-game__cover preview-game__cover--${index}`}>
                    {game.initials}
                  </div>
                  <div className="preview-game__details">
                    <div className="preview-game__title">
                      <strong>{game.name}</strong>
                      <span>{game.hours} h</span>
                    </div>
                    <small>{game.platform}</small>
                    <ProgressBar
                      value={game.progress}
                      label={`${game.name}: ${game.progress}% de progreso`}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </Card>
      <div className="preview-float preview-float--achievement">
        <span className="preview-float__icon"><Icon name="trophy" /></span>
        <span><strong>Logro desbloqueado</strong><small>La primera de muchas</small></span>
        <Badge tone="positive">+250 XP</Badge>
      </div>
      <div className="preview-float preview-float--status">
        <span className="status-dot" />
        Actividad sincronizada
      </div>
    </div>
    </LocalizedContent>
  )
}

function FeatureCard({ feature }) {
  return (
    <LocalizedContent>
    <Card as="article" className={`feature-card feature-card--${feature.tone}`}>
      <span className="feature-card__icon">
        <Icon name={feature.icon} />
      </span>
      <h3>{feature.title}</h3>
      <p>{feature.description}</p>
      <span className="feature-card__line" aria-hidden="true" />
    </Card>
    </LocalizedContent>
  )
}

function StatCard({ stat }) {
  return (
    <LocalizedContent>
    <Card as="div" className="stat-card">
      <div className="stat-card__top">
        <span className="stat-card__icon"><Icon name={stat.icon} /></span>
        <span className="stat-card__spark" aria-hidden="true"><Icon name="spark" /></span>
      </div>
      <strong>{stat.value}<span>{stat.suffix}</span></strong>
      <small>{stat.label}</small>
    </Card>
    </LocalizedContent>
  )
}

function LandingPage() {
  const navigate = useNavigate()

  function requestRegister(event) {
    event.preventDefault()
    navigate('/', { state: { openRegister: true } })
  }

  return (
    <LocalizedContent>
    <div className="landing">
      <SiteHeader />
      <main>
        <section className="landing-hero">
          <div className="landing-container landing-hero__grid">
            <div className="landing-hero__copy">
              <Badge tone="cyan">
                <span className="badge-pulse" aria-hidden="true" />
                TU HUB PERSONAL DE GAMING
              </Badge>
              <h1>
                Tu progreso gaming,
                <span> en un solo lugar.</span>
              </h1>
              <p className="landing-hero__description">
                Cada partida cuenta una historia. Organiza tus juegos, sigue tus
                estadísticas y celebra cada logro con GameTracker.
              </p>
              <div className="landing-hero__actions">
                <ButtonLink to="/" onClick={requestRegister}>
                  Crear cuenta gratis <Icon name="arrow" />
                </ButtonLink>
                <ButtonLink to="/rankings" variant="secondary">
                  Ver rankings
                </ButtonLink>
              </div>
              <div className="landing-hero__note">
                <Icon name="spark" />
                <span>Organiza tu colección, registra tus partidas y comparte tus logros.</span>
              </div>
            </div>
            <DashboardPreview />
          </div>
          <div className="landing-hero__bottom-line" aria-hidden="true" />
        </section>

        <section className="landing-section landing-features" id="features">
          <div className="landing-container">
            <div className="section-heading">
              <div>
                <span className="section-kicker">TODO TU UNIVERSO GAMING</span>
                <h2>Más que una lista de juegos.</h2>
              </div>
              <p>
                Un espacio pensado para seguir tu recorrido, desde la primera
                partida hasta el último logro.
              </p>
            </div>
            <div className="feature-grid">
              {features.map((feature) => (
                <FeatureCard feature={feature} key={feature.title} />
              ))}
            </div>
          </div>
        </section>

        <section className="landing-stats" aria-labelledby="stats-title">
          <div className="landing-container">
            <div className="landing-stats__heading">
              <div>
                <span className="section-kicker">TU HISTORIA, EN DATOS</span>
                <h2 id="stats-title">Cada hora deja huella.</h2>
              </div>
              <Badge tone="purple">TU PROGRESO</Badge>
            </div>
            <p className="landing-stats__disclaimer">
              Cifras ilustrativas para mostrar la experiencia; no representan a
              un usuario real.
            </p>
            <div className="stats-grid">
              {exampleStats.map((stat) => (
                <StatCard stat={stat} key={stat.label} />
              ))}
            </div>
          </div>
        </section>

        <section className="landing-section landing-community" id="community">
          <div className="landing-container landing-community__grid">
            <div className="landing-community__copy">
              <span className="section-kicker section-kicker--magenta">
                JUGAR TAMBIÉN ES COMPARTIR
              </span>
              <h2>Tu gente. Tus partidas. Tu comunidad.</h2>
              <p>
                Encuentra a tus amigos, únete a grupos y comparte lo que estás
                jugando. Tu próxima aventura puede empezar con una conversación.
              </p>
              <ButtonLink to="/comunidad" variant="secondary">
                Explorar comunidad <Icon name="arrow" />
              </ButtonLink>
            </div>
            <Card className="community-preview">
              <div className="community-preview__header">
                <div>
                  <span className="preview__overline">ACTIVIDAD RECIENTE</span>
                  <h3>En la comunidad</h3>
                </div>
                <Badge tone="magenta">COMUNIDAD</Badge>
              </div>
              <div className="community-post">
                <div className="community-post__avatar community-post__avatar--one">K</div>
                <div>
                  <div className="community-post__byline">
                    <strong>kaizen.exe</strong><span>hace 12 min</span>
                  </div>
                  <p>Por fin llegó ese 100%. ¿Cuál fue el logro que más te costó?</p>
                  <div className="community-post__reaction">
                    <span>♡ 24</span><span>◌ 8 respuestas</span>
                  </div>
                </div>
              </div>
              <div className="community-post">
                <div className="community-post__avatar community-post__avatar--two">M</div>
                <div>
                  <div className="community-post__byline">
                    <strong>mira_nova</strong><span>hace 38 min</span>
                  </div>
                  <p>Armamos grupo para runs cooperativas este fin de semana.</p>
                  <div className="community-post__reaction">
                    <span>♡ 16</span><span>◌ 5 respuestas</span>
                  </div>
                </div>
              </div>
              <div className="community-preview__footer">
                <Icon name="community" />
                <span>Actividad reciente</span>
                <Icon name="arrow" />
              </div>
            </Card>
          </div>
        </section>

        <section className="landing-cta">
          <div className="landing-container landing-cta__inner">
            <div className="landing-cta__mark"><Icon name="spark" /></div>
            <span className="section-kicker">TU PRÓXIMA PARTIDA EMPIEZA AQUÍ</span>
            <h2>Haz que cada sesión cuente.</h2>
            <p>Explora GameTracker y descubre una nueva forma de seguir tu progreso.</p>
            <ButtonLink to="/" onClick={requestRegister}>
              Crear cuenta <Icon name="arrow" />
            </ButtonLink>
          </div>
        </section>
      </main>
      <footer className="site-footer">
        <div className="landing-container site-footer__inner">
          <div className="site-footer__brand">
            <Brand footer />
            <p>Tu progreso gaming, en un solo lugar.</p>
          </div>
          <nav className="site-footer__nav" aria-label="Enlaces del producto">
            <span>EXPLORAR</span>
            <a href="#features">Plataforma</a>
            <a href="#preview">Vista previa</a>
            <Link to="/rankings">Rankings</Link>
            <Link to="/comunidad">Comunidad</Link>
          </nav>
          <div className="site-footer__meta">
            <Link to="/" state={{ openLogin: true }}>Iniciar sesión</Link>
            <Link to="/" state={{ openRegister: true }}>Crear cuenta</Link>
            <span className="site-footer__copyright">© 2026 GameTracker</span>
          </div>
        </div>
      </footer>
    </div>
    </LocalizedContent>
  )
}

export default LandingPage
