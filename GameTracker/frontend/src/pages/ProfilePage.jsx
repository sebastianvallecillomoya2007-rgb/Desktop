import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import Badge from '../components/Badge.jsx'
import Card from '../components/Card.jsx'
import LocalizedContent from '../i18n/LocalizedContent.jsx'
import { authenticatedRequest, getCurrentUser, uploadProfileImage } from '../services/authApi.js'
import './ProfilePage.css'

const roleNames = {
  administrador: 'Administrador',
  moderador: 'Moderador',
  usuario: 'Jugador',
}

function initialsFor(user) {
  const name = user?.nombre_usuario || user?.nombre || 'Jugador'
  return name.slice(0, 2).toUpperCase()
}

function ProfileAvatar({ user, large = false }) {
  const [imageFailed, setImageFailed] = useState(false)
  const photo = user?.foto_perfil
  useEffect(() => setImageFailed(false), [photo])

  return (
    <div className={`profile-avatar${large ? ' profile-avatar--large' : ''}`}>
      {photo && !imageFailed
        ? <img alt={`Foto de perfil de ${user.nombre_usuario || user.nombre}`} onError={() => setImageFailed(true)} src={photo} />
        : <span>{initialsFor(user)}</span>}
    </div>
  )
}

async function createCroppedImage(file, kind, zoom, offset, stage) {
  const image = await createImageBitmap(file)
  const style = getComputedStyle(stage)
  const borderX = (Number.parseFloat(style.borderLeftWidth) || 0) + (Number.parseFloat(style.borderRightWidth) || 0)
  const borderY = (Number.parseFloat(style.borderTopWidth) || 0) + (Number.parseFloat(style.borderBottomWidth) || 0)
  const stageWidth = stage.clientWidth - borderX
  const stageHeight = stage.clientHeight - borderY
  const imageRatio = image.width / image.height
  const baseWidth = Math.max(stageWidth, stageHeight * imageRatio)
  const baseScale = baseWidth / image.width
  const cropWidth = Math.min(image.width, stageWidth / (baseScale * zoom))
  const cropHeight = Math.min(image.height, stageHeight / (baseScale * zoom))
  const centerX = Math.min(image.width - cropWidth / 2, Math.max(cropWidth / 2, image.width / 2 - offset.x / baseScale))
  const centerY = Math.min(image.height - cropHeight / 2, Math.max(cropHeight / 2, image.height / 2 - offset.y / baseScale))
  const canvas = document.createElement('canvas')
  // Keep the crop at its native pixel size; never enlarge a small source image.
  canvas.width = Math.max(1, Math.round(cropWidth))
  canvas.height = Math.max(1, Math.round(cropHeight))
  const context = canvas.getContext('2d')
  if (!context) throw new Error('No se pudo preparar el recorte de la imagen.')
  context.imageSmoothingEnabled = true
  context.imageSmoothingQuality = 'high'
  context.drawImage(image, centerX - cropWidth / 2, centerY - cropHeight / 2, cropWidth, cropHeight, 0, 0, canvas.width, canvas.height)
  image.close()
  const quality = file.type === 'image/jpeg' || file.type === 'image/webp' ? 0.98 : undefined
  const blob = await new Promise((resolve, reject) => canvas.toBlob((result) => result ? resolve(result) : reject(new Error('No se pudo procesar la imagen.')), file.type, quality))
  return new File([blob], `${kind}-perfil.${file.type === 'image/jpeg' ? 'jpg' : file.type.split('/')[1]}`, { type: file.type })
}

function ProfilePage() {
  const [user, setUser] = useState(null)
  const [friends, setFriends] = useState([])
  const [groups, setGroups] = useState([])
  const [games, setGames] = useState([])
  const [gameFilter, setGameFilter] = useState('todos')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [isEditing, setIsEditing] = useState(false)
  const [editorMode, setEditorMode] = useState('bio')
  const [isSaving, setIsSaving] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [form, setForm] = useState({ nombre: '', foto_perfil: '', banner_perfil: '', biografia: '' })
  const [selectedImageFile, setSelectedImageFile] = useState(null)
  const [imagePreviewUrl, setImagePreviewUrl] = useState('')
  const [imageZoom, setImageZoom] = useState(1)
  const [imageOffset, setImageOffset] = useState({ x: 0, y: 0 })
  const editorCloseRef = useRef(null)
  const returnFocusRef = useRef(null)
  const cropStageRef = useRef(null)
  const cropDragRef = useRef(null)

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    setLoading(true)

    Promise.all([
      getCurrentUser(),
      authenticatedRequest('/comunidad/amistades', { signal: controller.signal }),
      authenticatedRequest('/comunidad/grupos', { signal: controller.signal }),
      authenticatedRequest('/biblioteca', { signal: controller.signal }),
    ]).then(([currentUser, friendsResult, groupsResult, libraryResult]) => {
      if (!active) return
      setUser(currentUser)
      setFriends(friendsResult.amistades || [])
      setGames(libraryResult.biblioteca || [])
      setGroups((groupsResult.grupos || []).filter((group) => (
        Number(group.soy_miembro) === 1 || Number(group.creador_id) === Number(currentUser?.id)
      )))
      setForm({
        nombre: currentUser?.nombre || '',
        foto_perfil: currentUser?.foto_perfil || '',
        banner_perfil: currentUser?.banner_perfil || '',
        biografia: currentUser?.biografia || '',
      })
      setError('')
    }).catch((requestError) => {
      if (active && requestError.name !== 'AbortError') setError(requestError.message)
    }).finally(() => {
      if (active) setLoading(false)
    })

    return () => {
      active = false
      controller.abort()
    }
  }, [])

  useEffect(() => {
    if (!isEditing) return undefined
    const previousOverflow = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'
    editorCloseRef.current?.focus()

    function handleEditorKeys(event) {
      if (event.key === 'Escape') {
        setIsEditing(false)
        return
      }
      if (event.key !== 'Tab') return
      const focusable = Array.from(document.querySelectorAll(
        '.profile-editor-dialog button:not(:disabled), .profile-editor-dialog input:not(:disabled), .profile-editor-dialog textarea:not(:disabled)',
      ))
      if (!focusable.length) return
      if (event.shiftKey && document.activeElement === focusable[0]) {
        event.preventDefault()
        focusable.at(-1).focus()
      } else if (!event.shiftKey && document.activeElement === focusable.at(-1)) {
        event.preventDefault()
        focusable[0].focus()
      }
    }

    document.addEventListener('keydown', handleEditorKeys)
    return () => {
      document.documentElement.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleEditorKeys)
      returnFocusRef.current?.focus()
    }
  }, [isEditing])

  useEffect(() => () => {
    if (imagePreviewUrl.startsWith('blob:')) URL.revokeObjectURL(imagePreviewUrl)
  }, [imagePreviewUrl])

  const displayName = user?.nombre || user?.nombre_usuario || 'Jugador'
  const roleName = roleNames[user?.rol] || user?.rol || 'Jugador'
  const gameCounts = useMemo(() => ({
    todos: games.length,
    guardados: games.filter((game) => Boolean(Number(game.favorito))).length,
    curso: games.filter((game) => game.estado?.toLocaleLowerCase('es') === 'en progreso').length,
    terminados: games.filter((game) => game.estado?.toLocaleLowerCase('es') === 'completado').length,
    platinados: games.filter((game) => Boolean(Number(game.platinado))).length,
  }), [games])
  const visibleGames = useMemo(() => games.filter((game) => {
    const status = game.estado?.toLocaleLowerCase('es')
    if (gameFilter === 'guardados') return Boolean(Number(game.favorito))
    if (gameFilter === 'curso') return status === 'en progreso'
    if (gameFilter === 'terminados') return status === 'completado'
    if (gameFilter === 'platinados') return Boolean(Number(game.platinado))
    return true
  }), [gameFilter, games])
  const profileCompletion = useMemo(() => (
    user ? [user.foto_perfil, user.banner_perfil, user.biografia, user.nombre].filter(Boolean).length : 0
  ), [user])

  function updateField(event) {
    const { name, value } = event.target
    if (name === 'foto_perfil' || name === 'banner_perfil') {
      setSelectedImageFile(null)
      setImagePreviewUrl('')
    }
    setForm((current) => ({ ...current, [name]: value }))
  }

  function openEditor(event, mode = 'bio') {
    returnFocusRef.current = event.currentTarget
    setEditorMode(mode)
    setSelectedImageFile(null)
    setImagePreviewUrl('')
    setImageZoom(1)
    setImageOffset({ x: 0, y: 0 })
    setIsEditing(true)
    setFeedback('')
    setError('')
  }

  function selectImage(event) {
    const file = event.target.files?.[0]
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setError('Elige una imagen JPG, PNG o WebP de hasta 5 MB.')
      event.target.value = ''
      return
    }
    setSelectedImageFile(file)
    setImagePreviewUrl(URL.createObjectURL(file))
    setImageZoom(1)
    setImageOffset({ x: 0, y: 0 })
    setError('')
  }

  function startCropDrag(event) {
    if (!selectedImageFile) return
    event.currentTarget.setPointerCapture(event.pointerId)
    cropDragRef.current = { pointerX: event.clientX, pointerY: event.clientY, ...imageOffset }
  }

  function moveCrop(event) {
    if (!cropDragRef.current || !cropStageRef.current) return
    const stage = cropStageRef.current
    const image = stage.querySelector('img')
    const style = getComputedStyle(stage)
    const width = stage.clientWidth - (Number.parseFloat(style.borderLeftWidth) || 0) - (Number.parseFloat(style.borderRightWidth) || 0)
    const height = stage.clientHeight - (Number.parseFloat(style.borderTopWidth) || 0) - (Number.parseFloat(style.borderBottomWidth) || 0)
    const ratio = image?.naturalWidth && image?.naturalHeight ? image.naturalWidth / image.naturalHeight : width / height
    const baseWidth = Math.max(width, height * ratio)
    const baseHeight = Math.max(height, width / ratio)
    const limitX = Math.max(0, (baseWidth * imageZoom - width) / 2)
    const limitY = Math.max(0, (baseHeight * imageZoom - height) / 2)
    const dx = cropDragRef.current.x + event.clientX - cropDragRef.current.pointerX
    const dy = cropDragRef.current.y + event.clientY - cropDragRef.current.pointerY
    setImageOffset({ x: Math.max(-limitX, Math.min(limitX, dx)), y: Math.max(-limitY, Math.min(limitY, dy)) })
  }

  async function saveProfile(event) {
    event.preventDefault()
    setIsSaving(true)
    setError('')
    setFeedback('')
    try {
      const croppedFile = selectedImageFile && (editorMode === 'photo' || editorMode === 'banner')
        ? await createCroppedImage(selectedImageFile, editorMode, imageZoom, imageOffset, cropStageRef.current)
        : null
      const result = croppedFile
        ? await uploadProfileImage(editorMode === 'banner' ? 'banner' : 'foto', croppedFile)
        : await authenticatedRequest('/auth/perfil', {
          method: 'PATCH',
          body: editorMode === 'photo'
            ? { foto_perfil: form.foto_perfil }
            : editorMode === 'banner'
              ? { banner_perfil: form.banner_perfil }
              : editorMode === 'name'
                ? { nombre: form.nombre }
                : { biografia: form.biografia },
        })
      setUser(result.usuario)
      setForm({
        nombre: result.usuario.nombre || '',
        foto_perfil: result.usuario.foto_perfil || '',
        banner_perfil: result.usuario.banner_perfil || '',
        biografia: result.usuario.biografia || '',
      })
      window.dispatchEvent(new CustomEvent('gametracker:profile-updated', { detail: result.usuario }))
      setIsEditing(false)
      setFeedback('Tu perfil se guardó correctamente.')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setIsSaving(false)
    }
  }

  async function togglePlatinum(game) {
    const nextValue = !Boolean(Number(game.platinado))
    setError('')
    setFeedback('')
    try {
      const result = await authenticatedRequest(`/biblioteca/${game.videojuego_id}`, {
        method: 'PATCH',
        body: { platinado: nextValue },
      })
      setGames((current) => current.map((item) => (
        item.videojuego_id === game.videojuego_id ? result.item : item
      )))
      setFeedback(nextValue ? 'Juego añadido a tus platinados.' : 'Se quitó el platino del juego.')
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  if (loading) return <main className="profile-page"><p role="status">Cargando tu perfil…</p></main>

  return (
    <LocalizedContent>
      <main className="profile-page" aria-labelledby="profile-title">
        <header className="profile-hero">
          {user?.banner_perfil && <img alt="" aria-hidden="true" className="profile-hero__banner-image" src={user.banner_perfil} />}
          <div className="profile-hero__banner-actions">
            <button aria-haspopup="dialog" onClick={(event) => openEditor(event, 'banner')} type="button">Cambiar banner</button>
          </div>
          <div className="profile-hero__identity">
            <div className="profile-avatar-control">
              <ProfileAvatar large user={user} />
              <button aria-label="Cambiar foto de perfil" aria-haspopup="dialog" onClick={(event) => openEditor(event, 'photo')} type="button">Editar foto</button>
            </div>
            <div>
              <span className="profile-overline">TU ESPACIO DE JUGADOR</span>
              <h1 id="profile-title">{displayName}</h1>
              <p>@{user?.nombre_usuario || 'jugador'}</p>
              <button className="profile-social-link profile-name-edit" aria-haspopup="dialog" onClick={(event) => openEditor(event, 'name')} type="button">Editar nombre <span aria-hidden="true">→</span></button>
              <div className="profile-hero__badges">
                <Badge tone={user?.rol === 'administrador' ? 'magenta' : 'cyan'}>{roleName}</Badge>
                <Badge tone="purple">{friends.length} {friends.length === 1 ? 'amigo' : 'amigos'}</Badge>
                <Badge tone="positive">{groups.length} {groups.length === 1 ? 'comunidad' : 'comunidades'}</Badge>
              </div>
            </div>
          </div>
        </header>

        {error && <p className="profile-message profile-message--error" role="alert">{error}</p>}
        {feedback && <p className="profile-message" role="status">{feedback}</p>}

        {isEditing && createPortal((
          <div className="profile-editor-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) setIsEditing(false) }}>
            <section aria-labelledby="profile-editor-title" aria-modal="true" className={`profile-editor-dialog profile-editor-dialog--${editorMode}`} role="dialog">
              {(editorMode === 'photo' || editorMode === 'banner') && <div className={`profile-editor-cover profile-editor-cover--${editorMode}`}>
                <button aria-label="Cerrar personalización" className="profile-editor-close" onClick={() => setIsEditing(false)} ref={editorCloseRef} type="button">×</button>
                <div
                  aria-label={selectedImageFile ? 'Arrastra la imagen para ajustar el recorte' : 'Vista previa de la imagen'}
                  className={`profile-image-crop-stage profile-image-crop-stage--${editorMode}${selectedImageFile ? ' is-draggable' : ''}`}
                  onPointerDown={startCropDrag}
                  onPointerMove={moveCrop}
                  onPointerUp={() => { cropDragRef.current = null }}
                  onPointerCancel={() => { cropDragRef.current = null }}
                  ref={cropStageRef}
                  role={selectedImageFile ? 'application' : undefined}
                  style={{ '--crop-x': `${imageOffset.x}px`, '--crop-y': `${imageOffset.y}px`, '--crop-zoom': imageZoom }}
                >
                  {(imagePreviewUrl || (editorMode === 'photo' ? form.foto_perfil : form.banner_perfil))
                    ? <img alt="Vista previa para recortar" className="profile-image-crop-stage__image" draggable="false" src={imagePreviewUrl || (editorMode === 'photo' ? form.foto_perfil : form.banner_perfil)} />
                    : <span>{editorMode === 'photo' ? 'Elige una foto para comenzar' : 'Elige un banner para comenzar'}</span>}
                  {editorMode === 'photo' && <span aria-hidden="true" className="profile-image-crop-stage__guide" />}
                </div>
                {editorMode === 'banner' && <span className="profile-editor-cover__label">VISTA PREVIA DEL BANNER</span>}
              </div>}
              {(editorMode === 'name' || editorMode === 'bio') && <button aria-label="Cerrar edición" className="profile-editor-close profile-editor-close--plain" onClick={() => setIsEditing(false)} ref={editorCloseRef} type="button">×</button>}
              <div className="profile-editor-content">
                <span className="profile-overline">{editorMode === 'photo' ? 'IDENTIDAD VISUAL' : editorMode === 'banner' ? 'PORTADA DEL PERFIL' : editorMode === 'name' ? 'IDENTIDAD DEL JUGADOR' : 'SOBRE MÍ'}</span>
                <h2 id="profile-editor-title">{editorMode === 'photo' ? 'Cambiar foto de perfil' : editorMode === 'banner' ? 'Cambiar banner' : editorMode === 'name' ? 'Editar nombre' : 'Editar biografía'}</h2>
                <p className="profile-editor-intro">{editorMode === 'photo' ? 'Actualiza tu imagen de perfil. El cambio se aplicará en tu cuenta y en tus interacciones.' : editorMode === 'banner' ? 'Elige la imagen panorámica que aparece en la parte superior de tu perfil.' : editorMode === 'name' ? 'Cambia el nombre que aparece en tu perfil.' : 'Comparte un poco sobre tus juegos, intereses y próximos retos.'}</p>
                <form className="profile-edit-form" onSubmit={saveProfile}>
                  {editorMode === 'name' && <label>Nombre visible<input autoComplete="name" maxLength={100} name="nombre" onChange={updateField} required value={form.nombre} /></label>}
                  {(editorMode === 'photo' || editorMode === 'banner') && <label>{editorMode === 'photo' ? 'Elegir foto desde tus archivos' : 'Elegir banner desde tus archivos'}<input accept="image/jpeg,image/png,image/webp" onChange={selectImage} required={!selectedImageFile && !(editorMode === 'photo' ? form.foto_perfil : form.banner_perfil)} type="file" /><small>JPG, PNG o WebP · máximo 5 MB.</small></label>}
                  {(editorMode === 'photo' || editorMode === 'banner') && <label className="profile-image-zoom">Ajustar zoom<input aria-label="Zoom de la imagen" disabled={!selectedImageFile} max="3" min="1" onChange={(event) => setImageZoom(Number(event.target.value))} step="0.01" type="range" value={imageZoom} /><small>{selectedImageFile ? 'Arrastra la imagen para cambiar su posición.' : 'Elige un archivo para ajustar la imagen.'}</small></label>}
                  {editorMode === 'bio' && <label>Biografía<textarea maxLength={10000} name="biografia" onChange={updateField} placeholder="¿Qué juegos te gustan? ¿En qué estás jugando?" rows={4} value={form.biografia} /></label>}
                  <div className="profile-edit-form__footer"><span>Los cambios se guardan en tu cuenta</span><button className="profile-edit-button" disabled={isSaving} type="submit">{isSaving ? 'Guardando…' : 'Guardar cambios'}</button></div>
                </form>
              </div>
            </section>
          </div>
        ), document.body)}

        <section className="profile-game-history" aria-labelledby="profile-games-title">
          <div className="profile-game-history__heading">
            <div><span className="profile-overline">TU RECORRIDO</span><h2 id="profile-games-title">Historial de juegos</h2><p>Lo que juegas, guardas y completas queda reunido aquí.</p></div>
            <Link to="/biblioteca">Abrir biblioteca <span aria-hidden="true">→</span></Link>
          </div>
          <div aria-label="Filtrar historial de juegos" className="profile-game-filters" role="group">
            {[
              ['todos', 'Todos'],
              ['curso', 'En curso'],
              ['guardados', 'Guardados'],
              ['terminados', 'Terminados'],
              ['platinados', 'Platinados'],
            ].map(([filter, label]) => (
              <button aria-pressed={gameFilter === filter} className="profile-game-filter" key={filter} onClick={() => setGameFilter(filter)} type="button">
                {label}<span>{gameCounts[filter]}</span>
              </button>
            ))}
          </div>
          <p className="profile-game-history__count" aria-live="polite">{visibleGames.length} {visibleGames.length === 1 ? 'juego' : 'juegos'} en esta vista</p>
          {visibleGames.length ? (
            <ul className="profile-game-history__list">
              {visibleGames.map((game) => {
                const completed = game.estado?.toLocaleLowerCase('es') === 'completado'
                const platinum = Boolean(Number(game.platinado))
                return (
                  <li className="profile-game-history__item" key={game.videojuego_id}>
                    <div className="profile-game-history__cover">
                      {game.imagen_url ? <img alt="" loading="lazy" src={game.imagen_url} /> : <span aria-hidden="true">{game.videojuego?.slice(0, 2).toUpperCase()}</span>}
                    </div>
                    <div className="profile-game-history__details">
                      <h3>{game.videojuego}</h3>
                      <p>{game.estado} · {Number(game.horas_totales) || 0} h</p>
                      <small>{game.favorito ? 'Guardado en favoritos' : `Añadido ${new Date(game.fecha_agregado).toLocaleDateString('es')}`}</small>
                    </div>
                    <div className="profile-game-history__actions">
                      {platinum
                        ? <Badge tone="purple">Platinado</Badge>
                        : completed
                          ? <button className="profile-platinum-button" onClick={() => togglePlatinum(game)} type="button">Marcar platino</button>
                          : <Badge tone={game.estado === 'En progreso' ? 'cyan' : 'neutral'}>{game.estado}</Badge>}
                    </div>
                  </li>
                )
              })}
            </ul>
          ) : (
            <div className="profile-game-history__empty"><span aria-hidden="true">✦</span><strong>{games.length ? 'Aún no hay juegos en esta categoría' : 'Tu historia empieza con tu próximo juego'}</strong><p>{games.length ? 'Prueba otro filtro o explora tu biblioteca.' : 'Agrega juegos a tu biblioteca para ver aquí tu progreso.'}</p><Link to="/biblioteca">Ver biblioteca <span aria-hidden="true">→</span></Link></div>
          )}
        </section>

        <div className="profile-social-grid">
          <Card className="profile-panel profile-social-card">
            <div className="profile-panel__heading">
              <div><span className="profile-overline">TU CÍRCULO</span><h2>Amigos</h2></div>
              <Badge tone="cyan">{friends.length}</Badge>
            </div>
            {friends.length ? <ul className="profile-social-list">{friends.map((friend) => (
              <li key={friend.id}><ProfileAvatar user={friend} /><span><strong>{friend.nombre || friend.nombre_usuario}</strong><small>@{friend.nombre_usuario}</small></span></li>
            ))}</ul> : <p className="profile-empty">Todavía no tienes amistades aceptadas.</p>}
            <Link className="profile-social-link" to="/comunidad">Buscar amigos <span aria-hidden="true">→</span></Link>
          </Card>

          <Card className="profile-panel profile-social-card">
            <div className="profile-panel__heading">
              <div><span className="profile-overline">JUEGA EN COMPAÑÍA</span><h2>Mis comunidades</h2></div>
              <Badge tone="positive">{groups.length}</Badge>
            </div>
            {groups.length ? <ul className="profile-community-list">{groups.map((group) => (
              <li key={group.id}><span className="profile-community-mark" aria-hidden="true">{group.nombre.slice(0, 1).toUpperCase()}</span><span><strong>{group.nombre}</strong><small>{Number(group.miembros) || 0} miembros · {group.privacidad === 'publico' ? 'Pública' : 'Privada'}</small></span></li>
            ))}</ul> : <p className="profile-empty">Aún no perteneces a ninguna comunidad.</p>}
            <Link className="profile-social-link" to="/comunidad">Explorar comunidades <span aria-hidden="true">→</span></Link>
          </Card>
        </div>

        <Card className="profile-panel profile-about profile-bio-card">
          <span className="profile-overline">SOBRE MÍ</span>
          <h2>Mi biografía</h2>
          <p>{user?.biografia || 'Agrega una biografía para que tus amigos conozcan tus juegos favoritos y tus próximos retos.'}</p>
          <button className="profile-social-link profile-bio-edit" aria-haspopup="dialog" onClick={(event) => openEditor(event, 'bio')} type="button">Editar biografía <span aria-hidden="true">→</span></button>
        </Card>
      </main>
    </LocalizedContent>
  )
}

export default ProfilePage
