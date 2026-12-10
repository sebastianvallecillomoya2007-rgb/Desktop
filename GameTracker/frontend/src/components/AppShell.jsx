import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { getCurrentUser } from '../services/authApi.js'
import Brand from './Brand.jsx'
import LocalizedContent from '../i18n/LocalizedContent.jsx'
import SiteSettings from './SiteSettings.jsx'
import './AppShell.css'

const navigationSections = [
  {
    label: 'JUEGA',
    links: [
      { to: '/dashboard', label: 'Dashboard', icon: 'dashboard', end: true },
      { to: '/biblioteca', label: 'Biblioteca', icon: 'library' },
      { to: '/estadisticas', label: 'Estadísticas', icon: 'chart' },
      { to: '/logros', label: 'Logros y objetivos', icon: 'trophy' },
    ],
  },
  {
    label: 'COMUNIDAD',
    links: [
      { to: '/perfil', label: 'Perfil', icon: 'profile' },
      { to: '/rankings', label: 'Rankings', icon: 'ranking', tone: 'magenta' },
      { to: '/comunidad', label: 'Comunidad', icon: 'community' },
    ],
  },
  {
    label: 'SISTEMA',
    links: [
      {
        to: '/admin', label: 'Administración', icon: 'settings', end: false,
        children: [
          { to: '/admin', label: 'Resumen', end: true },
          { to: '/admin/usuarios', label: 'Usuarios' },
          { to: '/admin/reportes', label: 'Reportes' },
          { to: '/admin/catalogo', label: 'Catálogo de juegos' },
          { to: '/admin/comunidades', label: 'Comunidades' },
          { to: '/admin/roles', label: 'Roles y permisos' },
          { to: '/admin/actividad', label: 'Actividad' },
        ],
      },
    ],
  },
]

const iconMarkup = {
  dashboard: (
    <>
      <rect x="3.5" y="3.5" width="7" height="7" rx="1" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1" />
    </>
  ),
  library: (
    <>
      <path d="M4.5 5.5h6a2 2 0 0 1 2 2v11a2 2 0 0 0-2-2h-6z" />
      <path d="M19.5 5.5h-6a2 2 0 0 0-2 2v11a2 2 0 0 1 2-2h6z" />
    </>
  ),
  chart: (
    <>
      <path d="M4 20h16" />
      <path d="M7 16v-5M12 16V5M17 16v-8" />
    </>
  ),
  trophy: (
    <>
      <path d="M8 4.5h8v4a4 4 0 0 1-8 0z" />
      <path d="M8 6H5v2a4 4 0 0 0 4 4M16 6h3v2a4 4 0 0 1-4 4M12 12.5v4M8.5 20h7M10 16.5h4" />
    </>
  ),
  profile: (
    <>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M4.5 20a7.5 7.5 0 0 1 15 0z" />
    </>
  ),
  ranking: (
    <>
      <path d="M4 19.5h16M6.5 16v-4h3v4M10.5 16V6h3v10M14.5 16V9h3v7" />
    </>
  ),
  community: (
    <>
      <circle cx="9" cy="8" r="3" />
      <path d="M3.5 19v-1.5a5.5 5.5 0 0 1 11 0V19zM16 5.5a3 3 0 0 1 0 5.8M17 14a4.5 4.5 0 0 1 3.5 4.4V19h-4" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.5.9l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.5-.9l-1.7.7-1.4-2.4 1.4-1.1a7 7 0 0 1 0-1.8l-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.5-.9l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.5.9l1.7-.7 1.4 2.4-1.4 1.1a7 7 0 0 1 0 1.7z" />
    </>
  ),
}

function NavigationIcon({ name }) {
  return (
    <svg
      className="app-nav__icon"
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

function AppShell() {
  const [menuOpen, setMenuOpen] = useState(false)
  const navigate = useNavigate()
  const [authState, setAuthState] = useState({ user: null, error: '' })
  const menuButtonRef = useRef(null)
  const authUser = authState.user
  const playerName = authUser?.nombre_usuario || authUser?.nombre || 'Player_07'
  const playerInitials = playerName.slice(0, 2).toUpperCase()
  const wasMenuOpen = useRef(false)

  useEffect(() => {
    let active = true
    getCurrentUser()
      .then((user) => {
        if (active) setAuthState({ user, error: '' })
      })
      .catch(() => {
        if (active) setAuthState({ user: null, error: 'No se pudo verificar la sesión.' })
      })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (wasMenuOpen.current && !menuOpen) {
      menuButtonRef.current?.focus()
    }
    wasMenuOpen.current = menuOpen
  }, [menuOpen])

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

  return (
    <LocalizedContent>
    <div className="app-shell">
      <button
        className={`app-overlay${menuOpen ? ' app-overlay--visible' : ''}`}
        type="button"
        aria-label="Cerrar navegación"
        aria-hidden={!menuOpen}
        tabIndex={menuOpen ? 0 : -1}
        onClick={closeMenu}
      />

      <aside className={`app-sidebar${menuOpen ? ' app-sidebar--open' : ''}`}>
        <div className="app-sidebar__brand">
          <Brand />
        </div>

        <nav
          className="app-nav"
          id="app-navigation"
          aria-label="Navegación de la plataforma"
        >
          {navigationSections
            .filter((section) => section.label !== 'SISTEMA' || authUser?.rol === 'administrador')
            .map((section) => (
            <div className="app-nav__section" key={section.label}>
              <span className="app-nav__heading">{section.label}</span>
              {section.links.map((item) => (
                <div className="app-nav__item-group" key={item.to}>
                  <NavLink
                    className={({ isActive }) => [
                      'app-nav__link',
                      item.tone === 'magenta' ? 'app-nav__link--magenta' : '',
                      isActive ? 'app-nav__link--active' : '',
                    ].filter(Boolean).join(' ')}
                    end={item.end}
                    onClick={closeMenu}
                    to={item.to}
                  >
                    <NavigationIcon name={item.icon} />
                    <span>{item.label}</span>
                    {item.to === '/rankings' && <span className="app-nav__signal" aria-label="Competitivo" />}
                  </NavLink>
                  {item.children && authUser?.rol === 'administrador' && (
                    <div className="app-nav__children" aria-label="Apartados de administración">
                      {item.children.map((child) => (
                        <NavLink
                          className={({ isActive }) => `app-nav__child${isActive ? ' app-nav__child--active' : ''}`}
                          end={child.end}
                          key={child.to}
                          onClick={closeMenu}
                          to={child.to}
                        >
                          <span aria-hidden="true" />{child.label}
                        </NavLink>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ))}
        </nav>

        <nav className="app-sidebar__account" aria-label="Acceso a tu cuenta">
          <span>CUENTA</span>
          {authState.error && (
            <p className="app-sidebar__account-error" role="status">
              {authState.error}
            </p>
          )}
          {authUser ? (
            <span className="app-sidebar__account-user">{playerName}</span>
          ) : (
            <>
              <Link onClick={(event) => { event.preventDefault(); closeMenu(); navigate('/', { state: { openLogin: true } }) }} to="/">Iniciar sesión</Link>
              <Link onClick={(event) => { event.preventDefault(); closeMenu(); navigate('/', { state: { openRegister: true } }) }} to="/">Crear cuenta</Link>
            </>
          )}
        </nav>

      </aside>

      <div className="app-main">
        <header className="app-topbar">
          <button
            className="app-menu-toggle"
            type="button"
            aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={menuOpen}
            aria-controls="app-navigation"
            onClick={() => setMenuOpen((current) => !current)}
            ref={menuButtonRef}
          >
            <span />
            <span />
            <span />
          </button>
          <div className="app-topbar__mobile-brand">
            <Brand />
          </div>
          <div className="app-topbar__context">
            <span className="app-topbar__eyebrow">ESPACIO DE JUGADOR</span>
            <span className="app-topbar__separator">/</span>
            <span>GameTracker</span>
          </div>
          <div className="app-topbar__player">
            <SiteSettings compact />
            <span className="app-topbar__avatar" aria-hidden="true">{playerInitials}</span>
            <span className="app-topbar__player-name">{playerName}</span>
          </div>
        </header>

        <div className="app-content" id="app-content" tabIndex="-1">
          <a className="app-skip-link" href="#app-content">
            Saltar a la página
          </a>
          <Outlet />
        </div>
      </div>
    </div>
    </LocalizedContent>
  )
}

export default AppShell
