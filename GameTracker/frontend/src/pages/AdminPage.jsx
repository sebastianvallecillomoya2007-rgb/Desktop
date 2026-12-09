import { useEffect, useMemo, useState } from 'react'
import Badge from '../components/Badge.jsx'
import Card from '../components/Card.jsx'
import { fetchGames, gamesApiBaseUrl } from '../services/gamesApi.js'
import './AdminPage.css'

const initialUsers = [
  { id: 'u-nova', name: 'NovaByte', role: 'player', games: 18, lastActive: 'Ahora', status: 'active' },
  { id: 'u-player-07', name: 'Player_07', role: 'player', games: 18, lastActive: 'Hace 2 h', status: 'active' },
  { id: 'u-pixel', name: 'PixelRogue', role: 'moderator', games: 24, lastActive: 'Hace 14 min', status: 'active' },
  { id: 'u-nexus', name: 'NexusFox', role: 'player', games: 12, lastActive: 'Ayer', status: 'review' },
  { id: 'u-mika', name: 'MikaCore', role: 'player', games: 16, lastActive: 'Hace 1 h', status: 'active' },
  { id: 'u-luma', name: 'LumaPlay', role: 'player', games: 9, lastActive: 'Hace 20 min', status: 'active' },
  { id: 'u-byte', name: 'ByteFox', role: 'player', games: 7, lastActive: 'Ayer', status: 'suspended' },
  { id: 'u-admin', name: 'Admin_GT', role: 'admin', games: 0, lastActive: 'Ahora', status: 'active' },
]

const roleLabels = {
  admin: 'Admin',
  moderator: 'Moderador',
  player: 'Jugador',
}

const userStatus = {
  active: { label: 'Activo', tone: 'positive' },
  review: { label: 'Revisión', tone: 'magenta' },
  suspended: { label: 'Suspendido', tone: 'neutral' },
}

const initialReports = [
  { id: 'report-1', title: 'Publicación reportada', detail: 'Contenido fuera de tema · LunaXP', time: 'Hace 12 min', status: 'pending' },
  { id: 'report-2', title: 'Nombre de usuario', detail: 'Revisión solicitada · Player_22', time: 'Hace 1 h', status: 'pending' },
  { id: 'report-3', title: 'Comentario revisado', detail: 'Resuelto por moderación · ayer', time: 'Ayer', status: 'resolved' },
]

const initialActivity = [
  { id: 'activity-1', action: 'Inicio de sesión de administrador', detail: 'Admin_GT · Sesión demo', time: 'Ahora' },
  { id: 'activity-2', action: 'Catálogo sincronizado', detail: 'Datos locales de demostración', time: 'Hace 1 h' },
  { id: 'activity-3', action: 'Reporte revisado', detail: 'Registro de muestra · Moderación', time: 'Ayer' },
]

function getRelatedNames(items = []) {
  return Array.isArray(items)
    ? items
      .map((item) => (typeof item === 'string' ? item : item?.nombre))
      .filter(Boolean)
    : []
}

function AdminGameMark({ game }) {
  const [imageFailed, setImageFailed] = useState(false)
  const initials = game.nombre
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase()

  return (
    <span className="admin-game__mark" aria-hidden="true">
      {game.imagen_url && !imageFailed
        ? <img alt="" loading="lazy" onError={() => setImageFailed(true)} src={game.imagen_url} />
        : initials}
    </span>
  )
}

function AdminPage() {
  const [users, setUsers] = useState(initialUsers)
  const [reports, setReports] = useState(initialReports)
  const [gameCatalog, setGameCatalog] = useState([])
  const [gameCatalogTotal, setGameCatalogTotal] = useState(0)
  const [hiddenGameIds, setHiddenGameIds] = useState([])
  const [catalogStatus, setCatalogStatus] = useState('loading')
  const [catalogError, setCatalogError] = useState('')
  const [catalogRetry, setCatalogRetry] = useState(0)
  const [activity, setActivity] = useState(initialActivity)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [roleFilter, setRoleFilter] = useState('all')
  const [feedback, setFeedback] = useState('')

  const visibleUsers = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('es')
    return users.filter((user) => {
      const matchesQuery = !query
        || `${user.name} ${roleLabels[user.role]}`.toLocaleLowerCase('es').includes(query)
      return matchesQuery
        && (statusFilter === 'all' || user.status === statusFilter)
        && (roleFilter === 'all' || user.role === roleFilter)
    })
  }, [roleFilter, search, statusFilter, users])

  const activeUsers = users.filter((user) => user.status === 'active').length
  const pendingReports = reports.filter((report) => report.status === 'pending').length
  const hasFilters = search || statusFilter !== 'all' || roleFilter !== 'all'

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    async function loadGameCatalog() {
      setCatalogStatus('loading')
      setCatalogError('')

      try {
        const result = await fetchGames({
          page: 1,
          pageSize: 4,
          order: 'nombre',
          direction: 'asc',
        }, { signal: controller.signal })

        if (!active) return

        setGameCatalog(result.juegos)
        setGameCatalogTotal(result.total)
        setCatalogStatus('ready')
      } catch (requestError) {
        if (requestError.name === 'AbortError' || !active) return

        setCatalogError(requestError instanceof TypeError
          ? `No se pudo conectar con GameTracker API en ${gamesApiBaseUrl}.`
          : requestError.message)
        setCatalogStatus('error')
      }
    }

    loadGameCatalog()

    return () => {
      active = false
      controller.abort()
    }
  }, [catalogRetry])

  function recordActivity(message) {
    setFeedback(message)
    setActivity((current) => [
      { id: `activity-${Date.now()}`, action: message, detail: 'Cambio local de demostración · Admin_GT', time: 'Ahora' },
      ...current,
    ].slice(0, 6))
  }

  function updateUserStatus(userId) {
    const selectedUser = users.find((user) => user.id === userId)
    if (!selectedUser || selectedUser.role === 'admin') return
    const nextStatus = selectedUser.status === 'suspended' ? 'active' : 'suspended'
    setUsers((current) => current.map((user) => (
      user.id === userId ? { ...user, status: nextStatus } : user
    )))
    recordActivity(
      `${selectedUser.name} ${nextStatus === 'suspended' ? 'suspendido' : 'reactivado'} (demo).`,
    )
  }

  function toggleReport(reportId) {
    const report = reports.find((item) => item.id === reportId)
    if (!report) return
    const nextStatus = report.status === 'pending' ? 'resolved' : 'pending'
    setReports((current) => current.map((item) => (
      item.id === reportId ? { ...item, status: nextStatus } : item
    )))
    recordActivity(
      `Reporte “${report.title}” ${nextStatus === 'resolved' ? 'marcado como atendido' : 'reabierto'} (demo).`,
    )
  }

  function toggleGame(gameId) {
    const game = gameCatalog.find((item) => item.id === gameId)
    if (!game) return
    const nextHidden = !hiddenGameIds.includes(gameId)
    setHiddenGameIds((current) => (
      nextHidden
        ? [...current, gameId]
        : current.filter((id) => id !== gameId)
    ))
    recordActivity(
      `${game.nombre} ${nextHidden ? 'ocultado' : 'publicado'} localmente (demo).`,
    )
  }

  function resetFilters() {
    setSearch('')
    setStatusFilter('all')
    setRoleFilter('all')
  }

  return (
    <main className="admin-page" aria-labelledby="admin-title">
      <header className="admin-header">
        <div>
          <span className="admin-overline">CENTRO DE CONTROL</span>
          <h1 id="admin-title">Administración</h1>
          <p>Supervisa la demo y consulta el catálogo de videojuegos conectado.</p>
        </div>
        <Badge tone="cyan">DATOS MIXTOS · CATÁLOGO API</Badge>
      </header>

      <section className="admin-metrics" aria-label="Indicadores de administración">
        <Card className="admin-metric">
          <span>USUARIOS REGISTRADOS</span>
          <strong>{users.length}</strong>
          <p>Perfiles ficticios</p>
        </Card>
        <Card className="admin-metric admin-metric--green">
          <span>USUARIOS ACTIVOS</span>
          <strong>{activeUsers}</strong>
          <p>Estado local del panel</p>
        </Card>
        <Card className="admin-metric admin-metric--magenta">
          <span>REPORTES PENDIENTES</span>
          <strong>{pendingReports}</strong>
          <p>Revisión de demostración</p>
        </Card>
        <Card className="admin-metric admin-metric--purple">
          <span>JUEGOS EN CATÁLOGO</span>
          <strong>{catalogStatus === 'ready' ? gameCatalogTotal : '—'}</strong>
          <p>Lectura desde GameTracker API</p>
        </Card>
      </section>

      <nav className="admin-shortcuts" aria-label="Secciones de administración">
        <a href="#admin-users">Usuarios</a>
        <a href="#admin-reports">Reportes</a>
        <a href="#admin-games">Videojuegos</a>
        <a href="#admin-activity">Historial</a>
      </nav>

      {feedback && <p className="admin-feedback" role="status" aria-live="polite">{feedback}</p>}

      <section className="admin-section" id="admin-users" aria-labelledby="admin-users-title">
        <div className="admin-section__heading">
          <div>
            <span className="admin-overline">CUENTAS Y ACCESOS</span>
            <h2 id="admin-users-title">Gestión de usuarios</h2>
          </div>
          <Badge>{visibleUsers.length} de {users.length}</Badge>
        </div>
        <Card className="admin-table-panel">
          <div className="admin-filters">
            <label className="admin-search">
              <span className="admin-visually-hidden">Buscar usuario</span>
              <svg aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                <circle cx="10.8" cy="10.8" r="6.3" />
                <path d="m16 16 4 4" />
              </svg>
              <input
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Buscar usuario o rol"
                type="search"
                value={search}
              />
            </label>
            <label>
              <span className="admin-visually-hidden">Filtrar por estado</span>
              <select onChange={(event) => setStatusFilter(event.target.value)} value={statusFilter}>
                <option value="all">Todos los estados</option>
                <option value="active">Activos</option>
                <option value="review">En revisión</option>
                <option value="suspended">Suspendidos</option>
              </select>
            </label>
            <label>
              <span className="admin-visually-hidden">Filtrar por rol</span>
              <select onChange={(event) => setRoleFilter(event.target.value)} value={roleFilter}>
                <option value="all">Todos los roles</option>
                <option value="admin">Admin</option>
                <option value="moderator">Moderador</option>
                <option value="player">Jugador</option>
              </select>
            </label>
            {hasFilters && (
              <button className="admin-reset" onClick={resetFilters} type="button">Limpiar filtros</button>
            )}
          </div>
          <p className="admin-table-count" aria-live="polite">
            {visibleUsers.length} {visibleUsers.length === 1 ? 'usuario encontrado' : 'usuarios encontrados'} · Solo datos demo
          </p>
          {visibleUsers.length > 0 ? (
            <div className="admin-table-scroll" role="region" aria-label="Tabla de usuarios; desplaza horizontalmente si es necesario" tabIndex="0">
              <table className="admin-users-table">
                <thead>
                  <tr>
                    <th scope="col">Usuario</th>
                    <th scope="col">Rol</th>
                    <th scope="col">Juegos</th>
                    <th scope="col">Última actividad</th>
                    <th scope="col">Estado</th>
                    <th scope="col">Acción local</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleUsers.map((user) => (
                    <tr key={user.id}>
                      <th scope="row">
                        <span className="admin-user">
                          <span className="admin-user__avatar" aria-hidden="true">
                            {user.name.slice(0, 2).toUpperCase()}
                          </span>
                          <strong>{user.name}</strong>
                        </span>
                      </th>
                      <td><Badge tone={user.role === 'admin' ? 'magenta' : 'neutral'}>{roleLabels[user.role]}</Badge></td>
                      <td>{user.games}</td>
                      <td>{user.lastActive}</td>
                      <td><Badge tone={userStatus[user.status].tone}>{userStatus[user.status].label}</Badge></td>
                      <td>
                        <button
                          className={user.status === 'suspended' ? 'admin-action admin-action--restore' : 'admin-action'}
                          disabled={user.role === 'admin'}
                          onClick={() => updateUserStatus(user.id)}
                          type="button"
                        >
                          {user.role === 'admin'
                            ? 'Protegido'
                            : user.status === 'suspended' ? 'Reactivar' : 'Suspender'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="admin-empty">
              <strong>No hay usuarios con estos filtros</strong>
              <span>Ajusta la búsqueda para volver a ver la lista.</span>
              <button className="admin-action admin-action--restore" onClick={resetFilters} type="button">
                Limpiar filtros
              </button>
            </div>
          )}
        </Card>
      </section>

      <div className="admin-management-grid">
        <section className="admin-section" id="admin-reports" aria-labelledby="admin-reports-title">
          <div className="admin-section__heading">
            <div>
              <span className="admin-overline">MODERACIÓN</span>
              <h2 id="admin-reports-title">Reportes</h2>
            </div>
            <Badge tone="magenta">{pendingReports} pendientes</Badge>
          </div>
          <Card className="admin-list-panel">
            <ul className="admin-report-list">
              {reports.map((report) => {
                const isPending = report.status === 'pending'
                return (
                  <li className={isPending ? 'admin-report' : 'admin-report admin-report--resolved'} key={report.id}>
                    <span className="admin-report__marker" aria-hidden="true" />
                    <div className="admin-report__copy">
                      <strong>{report.title}</strong>
                      <span>{report.detail}</span>
                      <time>{report.time}</time>
                    </div>
                    <button
                      className="admin-action"
                      onClick={() => toggleReport(report.id)}
                      type="button"
                    >
                      {isPending ? 'Atender' : 'Reabrir'}
                    </button>
                  </li>
                )
              })}
            </ul>
            <p className="admin-panel-note">Cambiar el estado solo afecta a esta sesión demo.</p>
          </Card>
        </section>

        <section className="admin-section" id="admin-games" aria-labelledby="admin-games-title">
          <div className="admin-section__heading">
            <div>
              <span className="admin-overline">CONTENIDO</span>
              <h2 id="admin-games-title">Videojuegos</h2>
            </div>
            <Badge tone="cyan">CATÁLOGO API</Badge>
          </div>
          <Card className="admin-list-panel">
            {catalogStatus === 'loading' && (
              <p className="admin-catalog-state" role="status">Consultando catálogo API…</p>
            )}
            {catalogStatus === 'error' && (
              <div className="admin-catalog-state admin-catalog-state--error" role="alert">
                <p>{catalogError}</p>
                <button
                  className="admin-action"
                  onClick={() => setCatalogRetry((count) => count + 1)}
                  type="button"
                >
                  Reintentar
                </button>
              </div>
            )}
            {catalogStatus === 'ready' && gameCatalog.length === 0 && (
              <p className="admin-catalog-state" role="status">
                La API respondió correctamente, pero el catálogo no contiene juegos.
              </p>
            )}
            {catalogStatus === 'ready' && gameCatalog.length > 0 && (
              <>
                <p className="admin-table-count">
                  Mostrando {gameCatalog.length} de {gameCatalogTotal} juegos
                </p>
                <ul className="admin-game-list">
                  {gameCatalog.map((game) => {
                    const isListed = !hiddenGameIds.includes(game.id)
                    const metadata = [
                      ...getRelatedNames(game.generos),
                      ...getRelatedNames(game.plataformas),
                    ]
                    return (
                      <li key={game.id}>
                        <AdminGameMark game={game} />
                        <span className="admin-game__copy">
                          <strong>{game.nombre}</strong>
                          <small>
                            {metadata.join(' · ') || game.desarrollador || 'Metadatos no disponibles'}
                          </small>
                        </span>
                        <Badge tone={isListed ? 'positive' : 'neutral'}>
                          {isListed ? 'Visible' : 'Oculto · Demo'}
                        </Badge>
                        <button
                          className="admin-action"
                          onClick={() => toggleGame(game.id)}
                          type="button"
                        >
                          {isListed ? 'Ocultar' : 'Mostrar'}
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </>
            )}
            <p className="admin-panel-note">
              La API se consulta en modo lectura. Ocultar o mostrar solo afecta a esta sesión demo.
            </p>
          </Card>
        </section>
      </div>

      <section className="admin-section" id="admin-activity" aria-labelledby="admin-activity-title">
        <div className="admin-section__heading">
          <div>
            <span className="admin-overline">TRAZABILIDAD</span>
            <h2 id="admin-activity-title">Historial de actividad</h2>
          </div>
          <Badge tone="cyan">LOCAL · DEMO</Badge>
        </div>
        <Card className="admin-activity-panel">
          <ol className="admin-activity-list">
            {activity.map((item) => (
              <li key={item.id}>
                <span className="admin-activity__mark" aria-hidden="true" />
                <div>
                  <strong>{item.action}</strong>
                  <span>{item.detail}</span>
                </div>
                <time>{item.time}</time>
              </li>
            ))}
          </ol>
        </Card>
      </section>

      <p className="admin-footnote">
        Usuarios, reportes y actividad son demostrativos. El catálogo de juegos se lee desde la API y no se modifica.
      </p>
    </main>
  )
}

export default AdminPage
