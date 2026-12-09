import { useState } from 'react'
import Badge from '../components/Badge.jsx'
import Card from '../components/Card.jsx'
import './CommunityPage.css'

const initialPosts = [
  {
    id: 'post-hades',
    author: 'LunaXP',
    initials: 'LX',
    time: 'Hace 14 min',
    type: 'achievement',
    game: 'Hades II',
    body: '¡Por fin superé mi mejor marca en Hades II! El progreso pequeño también cuenta.',
    likes: 18,
    liked: false,
    comments: [
      { id: 'comment-hades', author: 'NexusFox', text: '¡Bien jugado! Cada intento suma.' },
    ],
  },
  {
    id: 'post-hollow',
    author: 'PixelRogue',
    initials: 'PR',
    time: 'Hace 1 h',
    type: 'session',
    game: 'Hollow Knight',
    body: 'Sesión tranquila de exploración. ¿Qué zona les costó más completar?',
    likes: 12,
    liked: false,
    comments: [
      { id: 'comment-hollow', author: 'MikaCore', text: 'Estoy retomando la partida esta semana.' },
      { id: 'comment-hollow-2', author: 'LumaPlay', text: 'Yo me perdí un buen rato en los caminos verdes.' },
    ],
  },
  {
    id: 'post-community',
    author: 'KoraX',
    initials: 'KX',
    time: 'Ayer',
    type: 'discussion',
    game: 'General',
    body: 'Reto de la semana: prueba un género que normalmente no elegirías y comparte qué te sorprendió.',
    likes: 26,
    liked: false,
    comments: [],
  },
]

const initialGroups = [
  { id: 'indie-quest', name: 'Indie Quest', description: 'Descubrimientos y juegos independientes.', members: 128, joined: true, tone: 'cyan' },
  { id: 'coop-hub', name: 'Co-op Hub', description: 'Partidas cooperativas y retos en equipo.', members: 84, joined: false, tone: 'purple' },
  { id: 'speedrun-lab', name: 'Speedrun Lab', description: 'Rutas, marcas y práctica de velocidad.', members: 56, joined: false, tone: 'magenta' },
]

const friends = [
  { name: 'NexusFox', initials: 'NF', status: 'En línea', game: 'Hades II', online: true },
  { name: 'MikaCore', initials: 'MC', status: 'En línea', game: 'Stardew Valley', online: true },
  { name: 'LumaPlay', initials: 'LP', status: 'Hace 20 min', game: 'Última vez hace 20 min', online: false },
  { name: 'ByteFox', initials: 'BF', status: 'Ayer', game: 'Última vez ayer', online: false },
]

const notifications = [
  { id: 'notice-reaction', title: 'NexusFox reaccionó a tu publicación', time: 'Hace 8 min', tone: 'magenta' },
  { id: 'notice-group', title: 'Nuevo reto en Indie Quest', time: 'Hace 1 h', tone: 'cyan' },
  { id: 'notice-friend', title: 'LumaPlay compartió un logro', time: 'Ayer', tone: 'purple' },
]

const postFilters = [
  { id: 'all', label: 'Todo' },
  { id: 'achievement', label: 'Logros' },
  { id: 'session', label: 'Sesiones' },
  { id: 'discussion', label: 'Conversación' },
]

function CommunityPost({ post, onLike, onToggleComments, onAddComment, isCommentOpen, commentDraft, onDraftChange }) {
  const commentsLabel = post.comments.length === 1 ? 'comentario' : 'comentarios'

  function handleCommentSubmit(event) {
    event.preventDefault()
    const text = commentDraft.trim()
    if (!text) return
    onAddComment(post.id, text)
  }

  return (
    <Card className="community-post">
      <header className="community-post__header">
        <span className="community-avatar" aria-hidden="true">{post.initials}</span>
        <div className="community-post__author">
          <strong>{post.author}</strong>
          <span>{post.time} <span aria-hidden="true">·</span> Demo</span>
        </div>
        <Badge tone={post.type === 'achievement' ? 'positive' : post.type === 'session' ? 'cyan' : 'purple'}>
          {post.game}
        </Badge>
      </header>
      <p className="community-post__body">{post.body}</p>
      <div className="community-post__actions">
        <button
          aria-label={`${post.liked ? 'Quitar reacción' : 'Me gusta'}: ${post.likes} reacciones`}
          aria-pressed={post.liked}
          className={post.liked ? 'community-action community-action--liked' : 'community-action'}
          onClick={() => onLike(post.id)}
          type="button"
        >
          <span aria-hidden="true">♥</span> {post.likes}
        </button>
        <button
          aria-expanded={isCommentOpen}
          className="community-action"
          onClick={() => onToggleComments(post.id)}
          type="button"
        >
          <span aria-hidden="true">◌</span> {post.comments.length} {commentsLabel}
        </button>
      </div>
      {isCommentOpen && (
        <div className="community-comments">
          {post.comments.length > 0 && (
            <ul>
              {post.comments.map((comment) => (
                <li key={comment.id}>
                  <strong>{comment.author}</strong>
                  <span>{comment.text}</span>
                </li>
              ))}
            </ul>
          )}
          <form onSubmit={handleCommentSubmit}>
            <label>
              <span className="community-visually-hidden">Escribe un comentario</span>
              <input
                onChange={(event) => onDraftChange(event.target.value)}
                placeholder="Escribe un comentario…"
                required
                value={commentDraft}
              />
            </label>
            <button className="community-post__submit" disabled={!commentDraft.trim()} type="submit">
              Enviar
            </button>
          </form>
        </div>
      )}
    </Card>
  )
}

function CommunityPage() {
  const [posts, setPosts] = useState(initialPosts)
  const [postText, setPostText] = useState('')
  const [postGame, setPostGame] = useState('General')
  const [postFilter, setPostFilter] = useState('all')
  const [openCommentsId, setOpenCommentsId] = useState(null)
  const [commentDraft, setCommentDraft] = useState('')
  const [joinedGroups, setJoinedGroups] = useState(initialGroups)
  const [readNotifications, setReadNotifications] = useState([])
  const [feedback, setFeedback] = useState('')

  const visiblePosts = postFilter === 'all'
    ? posts
    : posts.filter((post) => post.type === postFilter)
  const joinedGroupCount = joinedGroups.filter((group) => group.joined).length
  const unreadNotificationCount = notifications
    .filter((notification) => !readNotifications.includes(notification.id))
    .length

  function handlePostSubmit(event) {
    event.preventDefault()
    const body = postText.trim()
    if (!body) return
    const newPost = {
      id: `post-${Date.now()}`,
      author: 'Player_07',
      initials: 'P7',
      time: 'Ahora',
      type: 'discussion',
      game: postGame,
      body,
      likes: 0,
      liked: false,
      comments: [],
    }
    setPosts((current) => [newPost, ...current])
    setPostText('')
    setFeedback('Publicación añadida a esta sesión de demostración.')
  }

  function handleLike(postId) {
    setPosts((current) => current.map((post) => {
      if (post.id !== postId) return post
      return {
        ...post,
        liked: !post.liked,
        likes: post.likes + (post.liked ? -1 : 1),
      }
    }))
    setFeedback('Tu reacción se actualizó localmente.')
  }

  function toggleComments(postId) {
    setOpenCommentsId((current) => current === postId ? null : postId)
    setCommentDraft('')
  }

  function addComment(postId, text) {
    setPosts((current) => current.map((post) => (
      post.id === postId
        ? {
          ...post,
          comments: [...post.comments, {
            id: `comment-${Date.now()}`,
            author: 'Player_07',
            text,
          }],
        }
        : post
    )))
    setCommentDraft('')
    setFeedback('Comentario añadido a esta sesión de demostración.')
  }

  function toggleGroup(groupId) {
    const selectedGroup = joinedGroups.find((group) => group.id === groupId)
    if (!selectedGroup) return
    const joined = !selectedGroup.joined
    setJoinedGroups((current) => current.map((group) => (
      group.id === groupId
        ? { ...group, joined, members: group.members + (joined ? 1 : -1) }
        : group
    )))
    setFeedback(joined ? `Te uniste a ${selectedGroup.name}.` : `Saliste de ${selectedGroup.name}.`)
  }

  function markNotificationRead(notificationId) {
    setReadNotifications((current) => (
      current.includes(notificationId) ? current : [...current, notificationId]
    ))
    setFeedback('Notificación marcada como leída.')
  }

  return (
    <main className="community-page" aria-labelledby="community-title">
      <header className="community-header">
        <div>
          <span className="community-overline">JUEGA, COMPARTE, CONECTA</span>
          <h1 id="community-title">Comunidad</h1>
          <p>Un espacio para celebrar tus partidas y descubrir nuevas ideas.</p>
        </div>
        <Badge tone="cyan">COMUNIDAD DEMO</Badge>
      </header>

      <div className="community-layout">
        <section className="community-feed" aria-label="Publicaciones de la comunidad">
          <Card className="community-composer">
            <form onSubmit={handlePostSubmit}>
              <label className="community-composer__label" htmlFor="community-post">
                Comparte algo con la comunidad
              </label>
              <textarea
                id="community-post"
                maxLength={280}
                onChange={(event) => setPostText(event.target.value)}
                placeholder="¿Qué estás jugando o qué logro conseguiste?"
                value={postText}
              />
              <div className="community-composer__footer">
                <label className="community-composer__game">
                  <span>Juego relacionado</span>
                  <select onChange={(event) => setPostGame(event.target.value)} value={postGame}>
                    <option>General</option>
                    <option>Hades II</option>
                    <option>The Witcher 3</option>
                    <option>Hollow Knight</option>
                  </select>
                </label>
                <span className="community-composer__count">{postText.length}/280</span>
                <button className="button button--primary" disabled={!postText.trim()} type="submit">
                  Publicar
                </button>
              </div>
            </form>
          </Card>

          <div className="community-feed__heading">
            <div>
              <span className="community-overline">LO QUE ESTÁ PASANDO</span>
              <h2>Actividad de la comunidad</h2>
            </div>
            <span>{posts.length} publicaciones <span aria-hidden="true">·</span> Demo</span>
          </div>

          <div className="community-feed__filters" role="group" aria-label="Filtrar publicaciones">
            {postFilters.map((filter) => (
              <button
                aria-pressed={postFilter === filter.id}
                className={postFilter === filter.id ? 'community-filter community-filter--active' : 'community-filter'}
                key={filter.id}
                onClick={() => setPostFilter(filter.id)}
                type="button"
              >
                {filter.label}
              </button>
            ))}
          </div>

          <p className="community-feedback" role="status" aria-live="polite">{feedback}</p>

          {visiblePosts.length > 0 ? (
            <div className="community-post-list">
              {visiblePosts.map((post) => (
                <CommunityPost
                  commentDraft={commentDraft}
                  isCommentOpen={openCommentsId === post.id}
                  key={post.id}
                  onAddComment={addComment}
                  onDraftChange={setCommentDraft}
                  onLike={handleLike}
                  onToggleComments={toggleComments}
                  post={post}
                />
              ))}
            </div>
          ) : (
            <Card className="community-empty">
              <h3>No hay publicaciones en este filtro</h3>
              <p>Prueba otra categoría o comparte la primera publicación.</p>
            </Card>
          )}
        </section>

        <aside className="community-sidebar" aria-label="Tu comunidad">
          <Card className="community-side-panel">
            <div className="community-side-panel__heading">
              <div>
                <span className="community-overline">EN CONTACTO</span>
                <h2>Amigos</h2>
              </div>
              <Badge tone="positive">2 EN LÍNEA</Badge>
            </div>
            <ul className="community-friends">
              {friends.map((friend) => (
                <li key={friend.name}>
                  <span className="community-friend__avatar" aria-hidden="true">{friend.initials}</span>
                  <span className="community-friend__copy">
                    <strong>{friend.name}</strong>
                    <small>{friend.game}</small>
                  </span>
                  <span className={friend.online ? 'community-friend__status community-friend__status--online' : 'community-friend__status'}>
                    <i aria-hidden="true" />{friend.status}
                  </span>
                </li>
              ))}
            </ul>
            <p className="community-panel-note">Perfiles y presencia ficticios para la demo.</p>
          </Card>

          <Card className="community-side-panel">
            <div className="community-side-panel__heading">
              <div>
                <span className="community-overline">JUEGA EN EQUIPO</span>
                <h2>Grupos</h2>
              </div>
              <span className="community-side-panel__count">
                {joinedGroupCount} {joinedGroupCount === 1 ? 'grupo unido' : 'grupos unidos'}
              </span>
            </div>
            <ul className="community-groups">
              {joinedGroups.map((group) => (
                <li className={`community-group community-group--${group.tone}`} key={group.id}>
                  <span className="community-group__mark" aria-hidden="true">{group.name.slice(0, 2).toUpperCase()}</span>
                  <span className="community-group__copy">
                    <strong>{group.name}</strong>
                    <small>{group.description}</small>
                    <small>{group.members} jugadores · Demo</small>
                  </span>
                  <button
                    aria-label={`${group.joined ? 'Salir de' : 'Unirse a'} ${group.name}`}
                    className={group.joined ? 'community-group__button community-group__button--joined' : 'community-group__button'}
                    onClick={() => toggleGroup(group.id)}
                    type="button"
                  >
                    {group.joined ? 'Unido' : 'Unirme'}
                  </button>
                </li>
              ))}
            </ul>
          </Card>

          <Card className="community-side-panel">
            <div className="community-side-panel__heading">
              <div>
                <span className="community-overline">AL DÍA</span>
                <h2>Notificaciones</h2>
              </div>
              <Badge tone="magenta">
                {unreadNotificationCount} {unreadNotificationCount === 1 ? 'NUEVA' : 'NUEVAS'}
              </Badge>
            </div>
            <ul className="community-notifications">
              {notifications.map((notification) => {
                const isRead = readNotifications.includes(notification.id)
                return (
                  <li className={isRead ? 'community-notification community-notification--read' : 'community-notification'} key={notification.id}>
                    <span className={`community-notification__marker community-notification__marker--${notification.tone}`} aria-hidden="true" />
                    <div>
                      <strong>{notification.title}</strong>
                      <time>{notification.time}</time>
                    </div>
                    <button
                      aria-label={isRead ? 'Notificación leída' : `Marcar como leída: ${notification.title}`}
                      disabled={isRead}
                      onClick={() => markNotificationRead(notification.id)}
                      type="button"
                    >
                      {isRead ? 'Leída' : 'Leer'}
                    </button>
                  </li>
                )
              })}
            </ul>
            <p className="community-panel-note">Notificaciones de muestra; no se envían avisos reales.</p>
          </Card>
        </aside>
      </div>
    </main>
  )
}

export default CommunityPage
