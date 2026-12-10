import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import Badge from '../components/Badge.jsx'
import Card from '../components/Card.jsx'
import LocalizedContent from '../i18n/LocalizedContent.jsx'
import { getAuthSession } from '../services/authApi.js'
import { adminRequest } from '../services/adminApi.js'
import { fetchGames, gamesApiBaseUrl } from '../services/gamesApi.js'
import './AdminPage.css'

const roleLabels = {
  administrador: 'Administrador',
  moderador: 'Moderador',
  usuario: 'Usuario',
}

const statusLabels = {
  activo: { label: 'Activo', tone: 'positive' },
  inactivo: { label: 'Inactivo', tone: 'neutral' },
  bloqueado: { label: 'Bloqueado', tone: 'magenta' },
}

function formatDate(value) {
  if (!value) return 'Sin actividad'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Sin actividad' : date.toLocaleString('es')
}

function reportStatusLabel(status) {
  return ({ pendiente: 'Pendiente', en_revision: 'En revisión', resuelto: 'Resuelto', rechazado: 'Rechazado' })[status] || status
}

function AdminGameMark({ game }) {
  const [imageFailed, setImageFailed] = useState(false)
  const initials = game.nombre.split(/\s+/).slice(0, 2).map((word) => word[0]).join('').toUpperCase()

  return (
    <span className="admin-game__mark" aria-hidden="true">
      {game.imagen_url && !imageFailed
        ? <img alt="" loading="lazy" onError={() => setImageFailed(true)} src={game.imagen_url} />
        : initials}
    </span>
  )
}

function AdminPage() {
  const { pathname } = useLocation()
  const moduleKey = pathname.split('/')[2] || 'dashboard'
  const moduleTitles = {
    dashboard: ['Centro de control', 'Resumen general de la plataforma y su actividad.'],
    usuarios: ['Gestión de usuarios', 'Administra cuentas, roles y acceso a la plataforma.'],
    reportes: ['Moderación de reportes', 'Revisa, resuelve o rechaza los reportes recibidos.'],
    catalogo: ['Catálogo de videojuegos', 'Mantén actualizado el catálogo de juegos de GameTracker.'],
    comunidades: ['Gestión de comunidades', 'Revisa las comunidades registradas en la plataforma.'],
    roles: ['Roles y permisos', 'Controla el acceso administrativo por rol.'],
    actividad: ['Registro de actividad', 'Consulta las acciones recientes para mantener la trazabilidad.'],
  }
  const [moduleTitle, moduleDescription] = moduleTitles[moduleKey] || moduleTitles.dashboard
  const [users, setUsers] = useState([])
  const [usersTotal, setUsersTotal] = useState(0)
  const [activeUsers, setActiveUsers] = useState(0)
  const [roles, setRoles] = useState([])
  const [reports, setReports] = useState([])
  const [groups, setGroups] = useState([])
  const [activity, setActivity] = useState([])
  const [permissions, setPermissions] = useState([])
  const [rolePermissionIds, setRolePermissionIds] = useState([])
  const [permissionRoleId, setPermissionRoleId] = useState('')
  const [permissionLoading, setPermissionLoading] = useState(true)
  const [permissionSaving, setPermissionSaving] = useState(false)
  const [gameCatalog, setGameCatalog] = useState([])
  const [gameCatalogTotal, setGameCatalogTotal] = useState(0)
  const [catalogStatus, setCatalogStatus] = useState('loading')
  const [catalogError, setCatalogError] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [roleFilter, setRoleFilter] = useState('all')
  const [selectedRoles, setSelectedRoles] = useState({})
  const [feedback, setFeedback] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [refreshKey, setRefreshKey] = useState(0)
  const [userPage, setUserPage] = useState(1)
  const [userPages, setUserPages] = useState(1)
  const [userResultTotal, setUserResultTotal] = useState(0)
  const [usersLoading, setUsersLoading] = useState(false)
  const [gameQuery, setGameQuery] = useState('')
  const [newGame, setNewGame] = useState({ nombre: '', desarrollador: '', fecha_lanzamiento: '', imagen_url: '' })
  const adminUserId = Number(getAuthSession()?.usuario?.id)
  const pendingReports = reports.filter((report) => report.estado === 'pendiente').length

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    Promise.all([
      adminRequest('/admin/resumen', { signal: controller.signal }),
      adminRequest('/admin/roles', { signal: controller.signal }),
      adminRequest('/admin/permisos', { signal: controller.signal }),
      adminRequest('/admin/actividad?limite=50', { signal: controller.signal }),
      adminRequest('/comunidad/reportes', { signal: controller.signal }),
      adminRequest('/admin/grupos', { signal: controller.signal }),
    ]).then(([summary, roleResult, permissionResult, activityResult, reportResult, groupResult]) => {
      if (!active) return
      setUsersTotal(Number(summary.total_usuarios) || 0)
      setActiveUsers(Number(summary.usuarios_activos) || 0)
      setRoles(roleResult.roles || [])
      setPermissions(permissionResult.permisos || [])
      setPermissionRoleId((current) => current || String(roleResult.roles?.[0]?.id || ''))
      setActivity(activityResult.actividad || [])
      setReports(reportResult.reportes || [])
      setGroups(groupResult.grupos || [])
    }).catch((requestError) => {
      if (active && requestError.name !== 'AbortError') setError(requestError.message)
    }).finally(() => {
      if (active) setLoading(false)
    })

    return () => {
      active = false
      controller.abort()
    }
  }, [refreshKey])

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    const timer = window.setTimeout(() => {
      setUsersLoading(true)
      const params = new URLSearchParams({ pagina: String(userPage), limite: '25' })
      if (search.trim()) params.set('buscar', search.trim())
      if (statusFilter !== 'all') params.set('estado', statusFilter)
      if (roleFilter !== 'all') {
        const role = roles.find((item) => item.nombre === roleFilter)
        if (role) params.set('rol_id', String(role.id))
      }
      adminRequest(`/admin/usuarios?${params}`, { signal: controller.signal })
        .then((result) => {
          if (!active) return
          const loadedUsers = result.usuarios || []
          setUsers(loadedUsers)
          setUserResultTotal(Number(result.total) || 0)
          setUserPages(Math.max(1, Number(result.paginas) || 1))
          setSelectedRoles((current) => ({
            ...current,
            ...Object.fromEntries(loadedUsers.map((user) => [user.id, String(user.rol_id)])),
          }))
        })
        .catch((requestError) => {
          if (active && requestError.name !== 'AbortError') setError(requestError.message)
        })
        .finally(() => { if (active) setUsersLoading(false) })
    }, 180)
    return () => {
      active = false
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [refreshKey, roleFilter, roles, search, statusFilter, userPage])

  useEffect(() => {
    if (!permissionRoleId) return undefined
    const controller = new AbortController()
    let active = true
    adminRequest(`/admin/roles/${permissionRoleId}/permisos`, { signal: controller.signal })
      .then((result) => { if (active) setRolePermissionIds((result.permisos || []).map((permission) => Number(permission.id))) })
      .catch((requestError) => { if (active && requestError.name !== 'AbortError') setError(requestError.message) })
      .finally(() => { if (active) setPermissionLoading(false) })
    return () => { active = false; controller.abort() }
  }, [permissionRoleId, refreshKey])

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    fetchGames({ page: 1, pageSize: 12, order: 'nombre', direction: 'asc', search: gameQuery }, { signal: controller.signal })
      .then((result) => {
        if (!active) return
        setGameCatalog(result.juegos)
        setGameCatalogTotal(result.total)
        setCatalogStatus('ready')
        setCatalogError('')
      })
      .catch((requestError) => {
        if (!active || requestError.name === 'AbortError') return
        setCatalogError(requestError instanceof TypeError
          ? `No se pudo conectar con GameTracker API en ${gamesApiBaseUrl}.`
          : requestError.message)
        setCatalogStatus('error')
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [gameQuery, refreshKey])

  const visibleUsers = users

  async function runAction(action, successMessage) {
    setError('')
    setFeedback('')
    try {
      await action()
      setFeedback(successMessage)
      setRefreshKey((key) => key + 1)
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  function updateUserStatus(user) {
    if (Number(user.id) === adminUserId) return
    const nextStatus = user.estado === 'activo' ? 'bloqueado' : 'activo'
    const verb = nextStatus === 'bloqueado' ? 'bloquear' : 'reactivar'
    if (!window.confirm(`¿Quieres ${verb} la cuenta de ${user.nombre_usuario}?`)) return
    runAction(
      () => adminRequest(`/admin/usuarios/${user.id}/estado`, { method: 'PATCH', body: { estado: nextStatus } }),
      `Cuenta ${nextStatus === 'bloqueado' ? 'bloqueada' : 'reactivada'} correctamente.`,
    )
  }

  function updateUserRole(user) {
    const roleId = Number(selectedRoles[user.id])
    if (!roleId || roleId === Number(user.rol_id)) return
    const nextRole = roles.find((role) => Number(role.id) === roleId)
    if (!nextRole || !window.confirm(`¿Cambiar el rol de ${user.nombre_usuario} a ${roleLabels[nextRole.nombre] || nextRole.nombre}?`)) return
    runAction(
      () => adminRequest(`/admin/usuarios/${user.id}/rol`, { method: 'PATCH', body: { rol_id: roleId } }),
      'Rol actualizado correctamente.',
    )
  }

  function updateReport(report, nextState) {
    runAction(
      () => adminRequest(`/comunidad/reportes/${report.id}`, {
        method: 'PATCH',
        body: {
          estado: nextState,
          resolucion: nextState === 'resuelto' ? 'Revisado y resuelto por administración.' : null,
        },
      }),
      `Reporte marcado como ${reportStatusLabel(nextState).toLocaleLowerCase('es')}.`,
    )
  }

  function resetFilters() {
    setSearch('')
    setStatusFilter('all')
    setRoleFilter('all')
    setUserPage(1)
  }

  function saveRolePermissions() {
    if (!permissionRoleId) return
    setPermissionSaving(true)
    runAction(
      () => adminRequest(`/admin/roles/${permissionRoleId}/permisos`, { method: 'PUT', body: { permisos: rolePermissionIds } }),
      'Permisos del rol actualizados correctamente.',
    ).finally(() => setPermissionSaving(false))
  }

  function deleteGroup(group) {
    if (!window.confirm(`Se eliminará la comunidad “${group.nombre}” y sus datos asociados. ¿Continuar?`)) return
    runAction(() => adminRequest(`/admin/grupos/${group.id}`, { method: 'DELETE' }), 'Comunidad eliminada correctamente.')
  }

  function createGame(event) {
    event.preventDefault()
    runAction(async () => {
      const body = Object.fromEntries(Object.entries(newGame).filter(([, value]) => value.trim()))
      await adminRequest('/juegos', { method: 'POST', body })
      setNewGame({ nombre: '', desarrollador: '', fecha_lanzamiento: '', imagen_url: '' })
    }, 'Videojuego añadido al catálogo.')
  }

  function deleteGame(game) {
    if (!window.confirm(`¿Eliminar “${game.nombre}” del catálogo? Los juegos con datos asociados no se podrán eliminar.`)) return
    runAction(() => adminRequest(`/juegos/${game.id}`, { method: 'DELETE' }), 'Videojuego eliminado del catálogo.')
  }

  return (
    <LocalizedContent>
      <main className="admin-page" aria-labelledby="admin-title">
        <header className="admin-header">
          <div>
            <span className="admin-overline">SISTEMA · ADMINISTRACIÓN</span>
            <h1 id="admin-title">{moduleTitle}</h1>
            <p>{moduleDescription}</p>
          </div>
          <Badge tone="cyan">ACCESO ADMINISTRATIVO</Badge>
        </header>

        {error && <p className="admin-feedback admin-feedback--error" role="alert">{error}</p>}
        {feedback && <p className="admin-feedback" role="status">{feedback}</p>}

        <div className="admin-module-content">
        {moduleKey === 'dashboard' && <section className="admin-metrics" id="admin-dashboard" aria-label="Indicadores de administración">
          <Card className="admin-metric"><span>USUARIOS REGISTRADOS</span><strong>{loading ? '—' : usersTotal}</strong><p>Total en la plataforma</p></Card>
          <Card className="admin-metric admin-metric--green"><span>USUARIOS ACTIVOS</span><strong>{loading ? '—' : activeUsers}</strong><p>Cuentas habilitadas</p></Card>
          <Card className="admin-metric admin-metric--magenta"><span>REPORTES PENDIENTES</span><strong>{loading ? '—' : pendingReports}</strong><p>Requieren revisión</p></Card>
          <Card className="admin-metric admin-metric--purple"><span>JUEGOS EN CATÁLOGO</span><strong>{catalogStatus === 'ready' ? gameCatalogTotal : '—'}</strong><p>Catálogo conectado</p></Card>
        </section>}

        {moduleKey === 'usuarios' && <section className="admin-section" id="admin-users" aria-labelledby="admin-users-title">
          <div className="admin-section__heading">
            <div><span className="admin-overline">CUENTAS Y ACCESOS</span><h2 id="admin-users-title">Gestión de usuarios</h2></div>
            <Badge>{userResultTotal} resultados · {usersTotal} cuentas totales</Badge>
          </div>
          <Card className="admin-table-panel">
            <div className="admin-filters">
              <label className="admin-search"><span className="admin-visually-hidden">Buscar usuario</span><input onChange={(event) => { setSearch(event.target.value); setUserPage(1) }} placeholder="Buscar nombre o correo" type="search" value={search} /></label>
              <label><span className="admin-visually-hidden">Filtrar por estado</span><select onChange={(event) => { setStatusFilter(event.target.value); setUserPage(1) }} value={statusFilter}><option value="all">Todos los estados</option><option value="activo">Activos</option><option value="inactivo">Inactivos</option><option value="bloqueado">Bloqueados</option></select></label>
              <label><span className="admin-visually-hidden">Filtrar por rol</span><select onChange={(event) => { setRoleFilter(event.target.value); setUserPage(1) }} value={roleFilter}><option value="all">Todos los roles</option>{roles.map((role) => <option key={role.id} value={role.nombre}>{roleLabels[role.nombre] || role.nombre}</option>)}</select></label>
              {(search || statusFilter !== 'all' || roleFilter !== 'all') && <button className="admin-reset" onClick={resetFilters} type="button">Limpiar filtros</button>}
            </div>
            <p className="admin-table-count" aria-live="polite">{loading || usersLoading ? 'Cargando usuarios…' : `${visibleUsers.length} de ${userResultTotal} resultados · página ${userPage} de ${userPages}.`}</p>
            {visibleUsers.length > 0 && (
              <div className="admin-table-scroll" role="region" aria-label="Tabla de usuarios" tabIndex="0">
                <table className="admin-users-table">
                  <thead><tr><th scope="col">Cuenta</th><th scope="col">Rol</th><th scope="col">Última actividad</th><th scope="col">Estado</th><th scope="col">Cambiar rol</th><th scope="col">Acceso</th></tr></thead>
                  <tbody>{visibleUsers.map((user) => {
                    const isSelf = Number(user.id) === adminUserId
                    const state = statusLabels[user.estado] || { label: user.estado, tone: 'neutral' }
                    return (
                      <tr key={user.id}>
                        <th scope="row"><span className="admin-user"><span className="admin-user__avatar" aria-hidden="true">{(user.nombre_usuario || user.nombre || '?').slice(0, 2).toUpperCase()}</span><span><strong>{user.nombre_usuario || user.nombre}</strong><small>{user.correo}</small></span></span></th>
                        <td><Badge tone={user.rol === 'administrador' ? 'magenta' : 'neutral'}>{roleLabels[user.rol] || user.rol}</Badge></td>
                        <td>{formatDate(user.ultimo_acceso)}</td>
                        <td><Badge tone={state.tone}>{state.label}</Badge></td>
                        <td><div className="admin-user-actions"><select aria-label={`Nuevo rol para ${user.nombre_usuario}`} disabled={isSelf} onChange={(event) => setSelectedRoles((current) => ({ ...current, [user.id]: event.target.value }))} value={selectedRoles[user.id] || String(user.rol_id)}>{roles.map((role) => <option key={role.id} value={role.id}>{roleLabels[role.nombre] || role.nombre}</option>)}</select><button className="admin-action" disabled={isSelf || Number(selectedRoles[user.id]) === Number(user.rol_id)} onClick={() => updateUserRole(user)} type="button">Guardar</button></div></td>
                        <td><button className={user.estado === 'activo' ? 'admin-action' : 'admin-action admin-action--restore'} disabled={isSelf} onClick={() => updateUserStatus(user)} type="button">{isSelf ? 'Tu cuenta' : user.estado === 'activo' ? 'Bloquear' : 'Reactivar'}</button></td>
                      </tr>
                    )
                  })}</tbody>
                </table>
              </div>
            )}
            {!loading && !usersLoading && visibleUsers.length === 0 && <div className="admin-empty"><strong>No hay cuentas con estos filtros</strong><span>Ajusta la búsqueda o los filtros.</span></div>}
            <div className="admin-pagination"><button className="admin-action" disabled={userPage <= 1 || usersLoading} onClick={() => setUserPage((page) => page - 1)} type="button">Anterior</button><span>Página {userPage} / {userPages}</span><button className="admin-action" disabled={userPage >= userPages || usersLoading} onClick={() => setUserPage((page) => page + 1)} type="button">Siguiente</button></div>
          </Card>
        </section>}

        {moduleKey === 'reportes' && <section className="admin-section" id="admin-reports" aria-labelledby="admin-reports-title">
            <div className="admin-section__heading"><div><span className="admin-overline">MODERACIÓN</span><h2 id="admin-reports-title">Reportes</h2></div><Badge tone="magenta">{pendingReports} pendientes</Badge></div>
            <Card className="admin-list-panel">
              {reports.length === 0 && <p className="admin-catalog-state">No hay reportes registrados.</p>}
              <ul className="admin-report-list">{reports.map((report) => {
                const pending = report.estado === 'pendiente'
                const actionable = pending || report.estado === 'en_revision'
                const detail = [report.reportante, report.motivo, report.descripcion].filter(Boolean).join(' · ')
                return <li className={actionable ? 'admin-report' : 'admin-report admin-report--resolved'} key={report.id}>
                  <span className="admin-report__marker" aria-hidden="true" />
                  <div className="admin-report__copy"><strong>{report.tipo_contenido}: {report.contenido_id ?? 'cuenta'}</strong><span>{detail || 'Sin detalles adicionales'}</span><time>{formatDate(report.fecha_reporte)} · {reportStatusLabel(report.estado)}</time></div>
                  <div className="admin-report-actions">
                    {pending && <button className="admin-action" onClick={() => updateReport(report, 'en_revision')} type="button">Revisar</button>}
                    {actionable && <button className="admin-action" onClick={() => updateReport(report, 'resuelto')} type="button">Resolver</button>}
                    {actionable && <button className="admin-action admin-action--danger" onClick={() => updateReport(report, 'rechazado')} type="button">Rechazar</button>}
                  </div>
                </li>
              })}</ul>
            </Card>
          </section>}

          {moduleKey === 'catalogo' && <section className="admin-section" id="admin-games" aria-labelledby="admin-games-title">
            <div className="admin-section__heading"><div><span className="admin-overline">CONTENIDO</span><h2 id="admin-games-title">Videojuegos</h2></div><Badge tone="cyan">CATÁLOGO API</Badge></div>
            <Card className="admin-list-panel">
              <form className="admin-game-create" onSubmit={createGame}>
                <strong>Añadir al catálogo</strong>
                <div className="admin-game-create__fields">
                  <label>Nombre<input maxLength={200} onChange={(event) => setNewGame((current) => ({ ...current, nombre: event.target.value }))} required value={newGame.nombre} /></label>
                  <label>Desarrollador<input maxLength={200} onChange={(event) => setNewGame((current) => ({ ...current, desarrollador: event.target.value }))} value={newGame.desarrollador} /></label>
                  <label>Fecha de lanzamiento<input onChange={(event) => setNewGame((current) => ({ ...current, fecha_lanzamiento: event.target.value }))} type="date" value={newGame.fecha_lanzamiento} /></label>
                  <label>Imagen<input maxLength={500} onChange={(event) => setNewGame((current) => ({ ...current, imagen_url: event.target.value }))} type="url" value={newGame.imagen_url} /></label>
                </div>
                <button className="admin-action" type="submit">Añadir videojuego</button>
              </form>
              <label className="admin-search admin-game-search"><span className="admin-visually-hidden">Buscar juego en el catálogo</span><input onChange={(event) => setGameQuery(event.target.value)} placeholder="Buscar en el catálogo" type="search" value={gameQuery} /></label>
              {catalogStatus === 'loading' && <p className="admin-catalog-state" role="status">Consultando catálogo…</p>}
              {catalogStatus === 'error' && <div className="admin-catalog-state admin-catalog-state--error" role="alert"><p>{catalogError}</p></div>}
              {catalogStatus === 'ready' && gameCatalog.length === 0 && <p className="admin-catalog-state">El catálogo no contiene juegos.</p>}
              {catalogStatus === 'ready' && gameCatalog.length > 0 && <><p className="admin-table-count">Mostrando {gameCatalog.length} de {gameCatalogTotal} juegos</p><ul className="admin-game-list">{gameCatalog.map((game) => <li key={game.id}><AdminGameMark game={game} /><span className="admin-game__copy"><strong>{game.nombre}</strong><small>{game.desarrollador || 'Desarrollador no disponible'}</small></span><button aria-label={`Eliminar ${game.nombre}`} className="admin-action admin-action--danger" onClick={() => deleteGame(game)} type="button">Eliminar</button></li>)}</ul></>}
              <p className="admin-panel-note">Los cambios quedan registrados en el catálogo de la plataforma.</p>
            </Card>
          </section>}

        {moduleKey === 'comunidades' && <section className="admin-section" id="admin-groups" aria-labelledby="admin-groups-title">
            <div className="admin-section__heading"><div><span className="admin-overline">COMUNIDAD</span><h2 id="admin-groups-title">Gestión de comunidades</h2></div><Badge>{groups.length} comunidades</Badge></div>
            <Card className="admin-list-panel">
              {groups.length === 0 && <p className="admin-catalog-state">No hay comunidades registradas.</p>}
              <ul className="admin-game-list admin-community-list">{groups.map((group) => <li key={group.id}><span className="admin-community-mark">{group.nombre.slice(0, 1).toUpperCase()}</span><span className="admin-game__copy"><strong>{group.nombre}</strong><small>{group.creador} · {Number(group.miembros) || 0} miembros · {group.privacidad}</small></span><button className="admin-action admin-action--danger" onClick={() => deleteGroup(group)} type="button">Eliminar</button></li>)}</ul>
            </Card>
          </section>}

          {moduleKey === 'roles' && <section className="admin-section" id="admin-roles" aria-labelledby="admin-roles-title">
            <div className="admin-section__heading"><div><span className="admin-overline">SEGURIDAD</span><h2 id="admin-roles-title">Roles y permisos</h2></div><Badge tone="purple">{roles.length} roles</Badge></div>
            <Card className="admin-list-panel admin-permissions-panel">
              <label className="admin-role-picker">Rol a configurar<select onChange={(event) => { setPermissionLoading(true); setPermissionRoleId(event.target.value) }} value={permissionRoleId}>{roles.map((role) => <option key={role.id} value={role.id}>{roleLabels[role.nombre] || role.nombre} · {role.usuarios} usuarios</option>)}</select></label>
              {permissionLoading ? <p className="admin-catalog-state" role="status">Cargando permisos…</p> : <div className="admin-permission-list">{permissions.map((permission) => {
                const isAdminGuard = roles.find((role) => String(role.id) === permissionRoleId)?.nombre === 'administrador' && permission.nombre === 'gestionar_roles'
                const checked = rolePermissionIds.includes(Number(permission.id))
                return <label className="admin-permission" key={permission.id}><input checked={checked} disabled={isAdminGuard} onChange={(event) => setRolePermissionIds((current) => event.target.checked ? [...new Set([...current, Number(permission.id)])] : current.filter((id) => id !== Number(permission.id)))} type="checkbox" /><span><strong>{permission.nombre.replaceAll('_', ' ')}</strong><small>{permission.modulo} · {permission.descripcion}</small></span></label>
              })}</div>}
              <button className="admin-action" disabled={permissionLoading || permissionSaving || !permissionRoleId} onClick={saveRolePermissions} type="button">{permissionSaving ? 'Guardando…' : 'Guardar permisos'}</button>
              <p className="admin-panel-note">El rol administrador conserva siempre el permiso para gestionar roles.</p>
            </Card>
          </section>}

        {moduleKey === 'actividad' && <section className="admin-section" id="admin-activity" aria-labelledby="admin-activity-title">
          <div className="admin-section__heading"><div><span className="admin-overline">TRAZABILIDAD</span><h2 id="admin-activity-title">Historial de actividad</h2></div><Badge tone="cyan">ÚLTIMOS 50 EVENTOS</Badge></div>
          <Card className="admin-activity-panel">
            {activity.length === 0 && <p className="admin-catalog-state">Todavía no hay actividad registrada.</p>}
            <ol className="admin-activity-list">{activity.map((item) => <li key={item.id}><span className="admin-activity__mark" aria-hidden="true" /><div><strong>{item.accion}</strong><span>{item.nombre_usuario ? `${item.nombre_usuario} · ` : ''}{item.descripcion}</span></div><time>{formatDate(item.fecha_actividad)}</time></li>)}</ol>
          </Card>
        </section>}
        </div>
      </main>
    </LocalizedContent>
  )
}

export default AdminPage
