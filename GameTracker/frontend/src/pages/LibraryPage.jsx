import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Badge from '../components/Badge.jsx'
import Card from '../components/Card.jsx'
import LocalizedContent from '../i18n/LocalizedContent.jsx'
import ProgressBar from '../components/ProgressBar.jsx'
import { demoGames } from '../data/demoGames.js'
import {
  fetchGame,
  fetchGames,
  gamesApiBaseUrl,
} from '../services/gamesApi.js'
import './LibraryPage.css'

const pageSize = 6
const apiPageSize = 12

const statusTones = {
  playing: 'cyan',
  completed: 'positive',
  backlog: 'purple',
}

function LibraryIcon({ name }) {
  const paths = {
    search: <><circle cx="10.8" cy="10.8" r="6.3" /><path d="m16 16 4 4" /></>,
    arrow: <><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>,
    back: <><path d="M19 12H5" /><path d="m11 18-6-6 6-6" /></>,
  }

  return (
    <svg
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      {paths[name]}
    </svg>
  )
}

function GameCover({ game, detail = false }) {
  return (
    <LocalizedContent>
    <div
      className={`library-cover library-cover--${game.tone}${detail ? ' library-cover--detail' : ''}`}
      aria-hidden="true"
    >
      <span className="library-cover__grid" />
      <span className="library-cover__orb" />
      <span className="library-cover__initials">{game.initials}</span>
      <span className="library-cover__caption">GAMETRACKER</span>
    </div>
    </LocalizedContent>
  )
}

function getRelatedNames(items = []) {
  return Array.isArray(items)
    ? items
      .map((item) => (typeof item === 'string' ? item : item?.nombre))
      .filter(Boolean)
    : []
}

function formatReleaseDate(value) {
  if (!value) return 'No disponible'

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value

  return new Intl.DateTimeFormat('es', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date)
}

function ApiGameCover({ game, detail = false }) {
  const [imageFailed, setImageFailed] = useState(false)
  const title = game.nombre || 'Videojuego'
  const initials = title
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase()

  return (
    <LocalizedContent>
    <div className={`library-api-cover${detail ? ' library-api-cover--detail' : ''}`}>
      {game.imagen_url && !imageFailed ? (
        <img
          alt={detail ? `Portada de ${title}` : ''}
          loading={detail ? 'eager' : 'lazy'}
          onError={() => setImageFailed(true)}
          src={game.imagen_url}
        />
      ) : (
        <span className="library-api-cover__fallback" aria-hidden="true">
          {initials}
        </span>
      )}
      <span className="library-api-cover__source">CATÁLOGO · API</span>
    </div>
    </LocalizedContent>
  )
}

function GameCard({ game }) {
  const progressTone = game.tone === 'green' ? 'positive' : game.tone

  return (
    <LocalizedContent>
    <Card className="library-game-card">
      <Link
        aria-label={`Ver detalles de ${game.title}`}
        className="library-game-card__cover-link"
        to={`/biblioteca/${game.id}`}
      >
        <GameCover game={game} />
        <span className="library-game-card__cover-action">
          Ver juego <LibraryIcon name="arrow" />
        </span>
      </Link>
      <div className="library-game-card__body">
        <div className="library-game-card__meta">
          <Badge tone={statusTones[game.status]}>{game.statusLabel}</Badge>
          <span>{game.hours} h</span>
        </div>
        <h2>
          <Link to={`/biblioteca/${game.id}`}>{game.title}</Link>
        </h2>
        <p className="library-game-card__details">{game.platform} <span aria-hidden="true">·</span> {game.genre}</p>
        <ProgressBar
          label={`Progreso de ${game.title}`}
          tone={progressTone}
          value={game.progress}
        />
      </div>
    </Card>
    </LocalizedContent>
  )
}

function ApiGameCard({ game }) {
  const genres = getRelatedNames(game.generos)
  const platforms = getRelatedNames(game.plataformas)
  const score = Number(game.puntuacion_rawg)

  return (
    <LocalizedContent>
    <Card className="library-game-card library-game-card--api">
      <Link
        aria-label={`Ver detalles de ${game.nombre}`}
        className="library-game-card__cover-link"
        to={`/biblioteca/${game.id}`}
      >
        <ApiGameCover game={game} />
        <span className="library-game-card__cover-action">
          Ver juego <LibraryIcon name="arrow" />
        </span>
      </Link>
      <div className="library-game-card__body">
        <div className="library-game-card__meta">
          <Badge tone="cyan">CATÁLOGO API</Badge>
          {Number.isFinite(score) && score > 0 && (
            <span className="library-api-score">
              ★ {score.toFixed(1)}
            </span>
          )}
        </div>
        <h2>
          <Link to={`/biblioteca/${game.id}`}>{game.nombre}</Link>
        </h2>
        <p className="library-game-card__details">
          {genres.join(', ') || (
            game.desarrollador
              ? `Estudio: ${game.desarrollador}`
              : 'Género no disponible'
          )}
        </p>
        <p className="library-api-card__platforms">
          {platforms.join(' · ') || (
            game.fecha_lanzamiento
              ? `Lanzamiento: ${formatReleaseDate(game.fecha_lanzamiento)}`
              : 'Plataforma no disponible'
          )}
        </p>
      </div>
    </Card>
    </LocalizedContent>
  )
}

function Pagination({ page, pageCount, onChange }) {
  if (pageCount <= 1) return null

  const firstVisible = Math.max(1, Math.min(page - 2, pageCount - 4))
  const lastVisible = Math.min(pageCount, firstVisible + 4)
  const visiblePages = Array.from(
    { length: lastVisible - firstVisible + 1 },
    (_, index) => firstVisible + index,
  )

  return (
    <LocalizedContent>
    <nav className="library-pagination" aria-label="Paginación de la biblioteca">
      <button
        aria-label="Página anterior"
        className="library-pagination__arrow"
        disabled={page === 1}
        onClick={() => onChange(page - 1)}
        type="button"
      >
        ←
      </button>
      {firstVisible > 1 && (
        <>
          <button
            aria-label="Página 1"
            className="library-pagination__page"
            onClick={() => onChange(1)}
            type="button"
          >
            1
          </button>
          {firstVisible > 2 && <span aria-hidden="true">…</span>}
        </>
      )}
      {visiblePages.map((pageNumber) => (
        <button
          aria-current={pageNumber === page ? 'page' : undefined}
          aria-label={`Página ${pageNumber}`}
          className="library-pagination__page"
          key={pageNumber}
          onClick={() => onChange(pageNumber)}
          type="button"
        >
          {pageNumber}
        </button>
      ))}
      {lastVisible < pageCount && (
        <>
          {lastVisible < pageCount - 1 && <span aria-hidden="true">…</span>}
          <button
            aria-label={`Página ${pageCount}`}
            className="library-pagination__page"
            onClick={() => onChange(pageCount)}
            type="button"
          >
            {pageCount}
          </button>
        </>
      )}
      <button
        aria-label="Página siguiente"
        className="library-pagination__arrow"
        disabled={page === pageCount}
        onClick={() => onChange(page + 1)}
        type="button"
      >
        →
      </button>
    </nav>
    </LocalizedContent>
  )
}

function ApiCatalog() {
  const [query, setQuery] = useState('')
  const [genre, setGenre] = useState('')
  const [platform, setPlatform] = useState('')
  const [sort, setSort] = useState('nombre')
  const [page, setPage] = useState(1)
  const [games, setGames] = useState([])
  const [total, setTotal] = useState(0)
  const [pageCount, setPageCount] = useState(0)
  const [genres, setGenres] = useState([])
  const [platforms, setPlatforms] = useState([])
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState('')
  const [facetError, setFacetError] = useState('')
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    async function loadGames() {
      setStatus('loading')
      setError('')

      try {
        const [order, direction] = sort === 'lanzamiento'
          ? ['fecha_lanzamiento', 'desc']
          : sort === 'puntuacion'
            ? ['puntuacion_rawg', 'desc']
            : sort === 'metacritic'
              ? ['puntuacion_metacritic', 'desc']
              : ['nombre', 'asc']
        const result = await fetchGames({
          page,
          pageSize: apiPageSize,
          search: query,
          genre,
          platform,
          order,
          direction,
        }, { signal: controller.signal })

        if (!active) return

        setGames(result.juegos)
        setTotal(result.total)
        setPageCount(result.paginas)
        setStatus('ready')
      } catch (requestError) {
        if (requestError.name === 'AbortError') return
        if (!active) return

        setError(requestError instanceof TypeError
          ? `No se pudo conectar con GameTracker API en ${gamesApiBaseUrl}. Comprueba que el backend esté ejecutándose.`
          : requestError.message)
        setStatus('error')
      }
    }

    const timeoutId = window.setTimeout(loadGames, query ? 300 : 0)

    return () => {
      active = false
      window.clearTimeout(timeoutId)
      controller.abort()
    }
  }, [genre, page, platform, query, retryCount, sort])

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    async function loadFacets() {
      setFacetError('')
      try {
        const result = await fetchGames({
          page: 1,
          pageSize: 100,
          order: 'nombre',
          direction: 'asc',
        }, { signal: controller.signal })

        if (!active) return

        setGenres([...new Set(result.juegos.flatMap((game) => (
          getRelatedNames(game.generos)
        )))].sort((first, second) => first.localeCompare(second, 'es')))
        setPlatforms([...new Set(result.juegos.flatMap((game) => (
          getRelatedNames(game.plataformas)
        )))].sort((first, second) => first.localeCompare(second, 'es')))
      } catch (requestError) {
        if (requestError.name === 'AbortError' || !active) return
        setFacetError(requestError instanceof TypeError
          ? 'No se pudieron cargar los filtros del catálogo.'
          : requestError.message)
      }
    }

    loadFacets()

    return () => {
      active = false
      controller.abort()
    }
  }, [retryCount])

  function resetFilters() {
    setQuery('')
    setGenre('')
    setPlatform('')
    setSort('nombre')
    setPage(1)
  }

  const firstResult = total === 0 ? 0 : (page - 1) * apiPageSize + 1
  const lastResult = Math.min(page * apiPageSize, total)

  return (
    <LocalizedContent>
    <section className="library-api" aria-label="Catálogo de videojuegos conectado">
      <div className="library-api__summary" aria-label="Resumen del catálogo API">
        <div>
          <strong>{status === 'ready' ? total : '—'}</strong>
          <span>Juegos en el catálogo</span>
        </div>
        <div>
          <strong>{status === 'ready' ? games.length : '—'}</strong>
          <span>Juegos en esta página</span>
        </div>
        <div>
          <strong>{status === 'ready'
            ? games.filter((game) => Boolean(game.imagen_url)).length
            : '—'}
          </strong>
          <span>Con portada</span>
        </div>
      </div>

      <div className="library-toolbar">
        <label className="library-search">
          <span className="library-visually-hidden">Buscar en el catálogo</span>
          <LibraryIcon name="search" />
          <input
            onChange={(event) => {
              setQuery(event.target.value)
              setPage(1)
            }}
            placeholder="Buscar videojuegos del catálogo"
            type="search"
            value={query}
          />
        </label>
        <div className="library-filters library-filters--api">
          <label>
            <span className="library-visually-hidden">Filtrar por género</span>
            <select
              onChange={(event) => {
                setGenre(event.target.value)
                setPage(1)
              }}
              value={genre}
            >
              <option value="">Todos los géneros</option>
              {genres.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
          <label>
            <span className="library-visually-hidden">Filtrar por plataforma</span>
            <select
              onChange={(event) => {
                setPlatform(event.target.value)
                setPage(1)
              }}
              value={platform}
            >
              <option value="">Todas las plataformas</option>
              {platforms.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
          <label>
            <span className="library-visually-hidden">Ordenar catálogo</span>
            <select
              onChange={(event) => {
                setSort(event.target.value)
                setPage(1)
              }}
              value={sort}
            >
              <option value="nombre">Nombre A-Z</option>
              <option value="lanzamiento">Lanzamiento reciente</option>
              <option value="puntuacion">Mejor puntuación RAWG</option>
              <option value="metacritic">Mejor Metacritic</option>
            </select>
          </label>
        </div>
      </div>

      <div className="library-results">
        <p aria-live="polite">
          {status === 'ready'
            ? `${total} juegos del catálogo`
            : status === 'loading'
              ? 'Consultando el catálogo…'
              : 'No se pudo consultar el catálogo'}
          {status === 'ready' && total > 0 && (
            <span> · Mostrando {firstResult}–{lastResult}</span>
          )}
        </p>
        {(query || genre || platform || sort !== 'nombre') && (
          <button className="library-reset" onClick={resetFilters} type="button">
            Limpiar filtros
          </button>
        )}
      </div>

      {facetError && (
        <p className="library-api__notice" role="status">{facetError}</p>
      )}

      {status === 'loading' && (
        <div aria-label="Cargando juegos" className="library-api__loading" role="status">
          <span className="library-api__spinner" />
          Cargando catálogo de juegos…
        </div>
      )}

      {status === 'error' && (
        <Card className="library-empty library-api__error" role="alert">
          <span className="library-empty__mark" aria-hidden="true">!</span>
          <h2>No se pudo cargar el catálogo</h2>
          <p>{error}</p>
          <button
            className="button button--secondary"
            onClick={() => setRetryCount((count) => count + 1)}
            type="button"
          >
            Reintentar conexión
          </button>
        </Card>
      )}

      {status === 'ready' && games.length > 0 && (
        <div className="library-grid library-grid--api">
          {games.map((game) => <ApiGameCard game={game} key={game.id} />)}
        </div>
      )}

      {status === 'ready' && games.length === 0 && (
        <Card className="library-empty">
          <span className="library-empty__mark" aria-hidden="true">?</span>
          <h2>{total === 0 ? 'El catálogo está vacío' : 'No encontramos juegos'}</h2>
          <p>
            {total === 0
              ? 'La API respondió correctamente, pero no hay juegos registrados. El catálogo debe contener datos antes de mostrarlos.'
              : 'Prueba otra búsqueda o ajusta los filtros del catálogo.'}
          </p>
          {total > 0 && (
            <button className="button button--secondary" onClick={resetFilters} type="button">
              Limpiar búsqueda y filtros
            </button>
          )}
        </Card>
      )}

      {status === 'ready' && (
        <Pagination onChange={setPage} page={page} pageCount={pageCount} />
      )}
      <p className="library-api__source">
        Catálogo recibido desde GameTracker API. Los tiempos de juego y el progreso
        personal no son proporcionados por esta API.
      </p>
    </section>
    </LocalizedContent>
  )
}

function LibraryCatalog() {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('all')
  const [genre, setGenre] = useState('all')
  const [platform, setPlatform] = useState('all')
  const [sort, setSort] = useState('featured')
  const [page, setPage] = useState(1)

  const filteredGames = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase('es')
    const games = demoGames.filter((game) => {
      const matchesQuery = !normalizedQuery
        || `${game.title} ${game.genre} ${game.platform}`
          .toLocaleLowerCase('es')
          .includes(normalizedQuery)

      return matchesQuery
        && (status === 'all' || game.status === status)
        && (genre === 'all' || game.genre === genre)
        && (platform === 'all' || game.platform === platform)
    })

    if (sort === 'name') {
      games.sort((first, second) => first.title.localeCompare(second.title, 'es'))
    } else if (sort === 'hours') {
      games.sort((first, second) => second.hours - first.hours)
    } else if (sort === 'progress') {
      games.sort((first, second) => second.progress - first.progress)
    }

    return games
  }, [genre, platform, query, sort, status])

  const pageCount = Math.ceil(filteredGames.length / pageSize)
  const currentPage = Math.min(page, Math.max(pageCount, 1))
  const pageGames = filteredGames.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  )
  const firstResult = filteredGames.length === 0
    ? 0
    : (currentPage - 1) * pageSize + 1
  const lastResult = Math.min(currentPage * pageSize, filteredGames.length)

  function resetFilters() {
    setQuery('')
    setStatus('all')
    setGenre('all')
    setPlatform('all')
    setSort('featured')
    setPage(1)
  }

  return (
    <LocalizedContent>
    <section className="library-collection" aria-label="Colección personal">
      <section className="library-summary" aria-label="Resumen de la biblioteca">
        <div>
          <strong>{demoGames.length}</strong>
          <span>Juegos en la colección</span>
        </div>
        <div>
          <strong>{demoGames.filter((game) => game.status === 'playing').length}</strong>
          <span>En progreso</span>
        </div>
        <div>
          <strong>{demoGames.filter((game) => game.status === 'completed').length}</strong>
          <span>Completados</span>
        </div>
        <div>
          <strong>{demoGames.reduce((total, game) => total + game.hours, 0)}<small> h</small></strong>
          <span>Horas registradas</span>
        </div>
      </section>

      <section className="library-catalog" aria-label="Catálogo de videojuegos">
        <div className="library-toolbar">
          <label className="library-search">
            <span className="library-visually-hidden">Buscar juegos</span>
            <LibraryIcon name="search" />
            <input
              onChange={(event) => {
                setQuery(event.target.value)
                setPage(1)
              }}
              placeholder="Buscar por título, género o plataforma"
              type="search"
              value={query}
            />
          </label>
          <div className="library-filters">
            <label>
              <span className="library-visually-hidden">Filtrar por estado</span>
              <select onChange={(event) => {
                setStatus(event.target.value)
                setPage(1)
              }} value={status}>
                <option value="all">Todos los estados</option>
                <option value="playing">En progreso</option>
                <option value="completed">Completados</option>
                <option value="backlog">Pendientes</option>
              </select>
            </label>
            <label>
              <span className="library-visually-hidden">Filtrar por género</span>
              <select onChange={(event) => {
                setGenre(event.target.value)
                setPage(1)
              }} value={genre}>
                <option value="all">Todos los géneros</option>
                {[...new Set(demoGames.map((game) => game.genre))]
                  .sort((first, second) => first.localeCompare(second, 'es'))
                  .map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>
            <label>
              <span className="library-visually-hidden">Filtrar por plataforma</span>
              <select onChange={(event) => {
                setPlatform(event.target.value)
                setPage(1)
              }} value={platform}>
                <option value="all">Todas las plataformas</option>
                {[...new Set(demoGames.map((game) => game.platform))]
                  .sort((first, second) => first.localeCompare(second, 'es'))
                  .map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>
            <label>
              <span className="library-visually-hidden">Ordenar juegos</span>
              <select onChange={(event) => {
                setSort(event.target.value)
                setPage(1)
              }} value={sort}>
                <option value="featured">Recomendados</option>
                <option value="name">Nombre A-Z</option>
                <option value="hours">Más horas</option>
                <option value="progress">Más progreso</option>
              </select>
            </label>
          </div>
        </div>

        <div className="library-results">
          <p aria-live="polite">
            {filteredGames.length === demoGames.length
              ? `${filteredGames.length} juegos`
              : `${filteredGames.length} resultados`}
            {filteredGames.length > 0 && (
              <span> · Mostrando {firstResult}–{lastResult}</span>
            )}
          </p>
          {(query || status !== 'all' || genre !== 'all' || platform !== 'all') && (
            <button className="library-reset" onClick={resetFilters} type="button">
              Limpiar filtros
            </button>
          )}
        </div>

        {pageGames.length > 0 ? (
          <div className="library-grid">
            {pageGames.map((game) => <GameCard game={game} key={game.id} />)}
          </div>
        ) : (
          <Card className="library-empty">
            <span className="library-empty__mark" aria-hidden="true">?</span>
            <h2>No encontramos juegos</h2>
            <p>Prueba otra búsqueda o ajusta los filtros para ver tu colección.</p>
            <button className="button button--secondary" onClick={resetFilters} type="button">
              Limpiar búsqueda y filtros
            </button>
          </Card>
        )}

        <Pagination onChange={setPage} page={currentPage} pageCount={pageCount} />
      </section>
    </section>
    </LocalizedContent>
  )
}

function DemoGameDetail({ gameId }) {
  const game = demoGames.find((item) => item.id === gameId)

  if (!game) {
    return (
      <LocalizedContent>
      <main className="library-page" aria-labelledby="library-title">
        <Card className="library-empty library-empty--detail">
          <span className="library-overline">BIBLIOTECA</span>
          <h1 id="library-title">Juego no encontrado</h1>
          <p>Este juego no está disponible en tu colección.</p>
          <Link className="button button--secondary" to="/biblioteca">
            <LibraryIcon name="back" /> Volver a la biblioteca
          </Link>
        </Card>
      </main>
      </LocalizedContent>
    )
  }

  const progressTone = game.tone === 'green' ? 'positive' : game.tone

  return (
    <LocalizedContent>
    <main className="library-page library-page--detail" aria-labelledby="game-title">
      <Link className="library-back" to="/biblioteca">
        <LibraryIcon name="back" /> Volver a la biblioteca
      </Link>
      <Card className="library-detail">
        <GameCover detail game={game} />
        <div className="library-detail__content">
          <span className="library-overline">DETALLE DEL JUEGO</span>
          <h1 id="game-title">{game.title}</h1>
          <div className="library-detail__badges">
            <Badge tone={statusTones[game.status]}>{game.statusLabel}</Badge>
            <Badge>{game.genre}</Badge>
          </div>
          <p>{game.description}</p>
          <div className="library-detail__stats">
            <div><strong>{game.hours} h</strong><span>Tiempo de juego</span></div>
            <div><strong>{game.platform}</strong><span>Plataforma</span></div>
            <div><strong>{game.progress}%</strong><span>Progreso</span></div>
          </div>
          <ProgressBar
            label={`Progreso de ${game.title}`}
            tone={progressTone}
            value={game.progress}
          />
        </div>
      </Card>
    </main>
    </LocalizedContent>
  )
}

function ApiGameDetail({ gameId }) {
  const [game, setGame] = useState(null)
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    async function loadGame() {
      setStatus('loading')
      setError('')

      try {
        const result = await fetchGame(gameId, { signal: controller.signal })
        if (!active) return
        setGame(result)
        setStatus('ready')
      } catch (requestError) {
        if (requestError.name === 'AbortError' || !active) return
        setError(requestError instanceof TypeError
          ? `No se pudo conectar con GameTracker API en ${gamesApiBaseUrl}. Comprueba que el backend esté ejecutándose.`
          : requestError.message)
        setStatus('error')
      }
    }

    loadGame()

    return () => {
      active = false
      controller.abort()
    }
  }, [gameId])

  if (status === 'loading') {
    return (
      <LocalizedContent>
      <main className="library-page library-page--detail">
        <Link className="library-back" to="/biblioteca">
          <LibraryIcon name="back" /> Volver a la biblioteca
        </Link>
        <div className="library-api__loading" role="status">
          <span className="library-api__spinner" />
          Cargando detalle del juego…
        </div>
      </main>
      </LocalizedContent>
    )
  }

  if (status === 'error' || !game) {
    return (
      <LocalizedContent>
      <main className="library-page library-page--detail">
        <Link className="library-back" to="/biblioteca">
          <LibraryIcon name="back" /> Volver a la biblioteca
        </Link>
        <Card className="library-empty library-empty--detail" role="alert">
          <span className="library-empty__mark" aria-hidden="true">!</span>
          <h1>Detalle no disponible</h1>
          <p>{error || 'La API no devolvió este videojuego.'}</p>
          <Link className="button button--secondary" to="/biblioteca">
            Volver al catálogo
          </Link>
        </Card>
      </main>
      </LocalizedContent>
    )
  }

  const genres = getRelatedNames(game.generos)
  const platforms = getRelatedNames(game.plataformas)

  return (
    <LocalizedContent>
    <main className="library-page library-page--detail" aria-labelledby="game-title">
      <Link className="library-back" to="/biblioteca">
        <LibraryIcon name="back" /> Volver a la biblioteca
      </Link>
      <Card className="library-detail library-detail--api">
        <ApiGameCover detail game={game} />
        <div className="library-detail__content">
          <span className="library-overline">DETALLE DEL JUEGO · API</span>
          <h1 id="game-title">{game.nombre}</h1>
          <div className="library-detail__badges">
            {genres.map((item) => <Badge key={item}>{item}</Badge>)}
          </div>
          <p>{game.descripcion || 'La API no incluye una descripción para este juego.'}</p>
          <div className="library-detail__stats">
            <div>
              <strong>{formatReleaseDate(game.fecha_lanzamiento)}</strong>
              <span>Fecha de lanzamiento</span>
            </div>
            <div>
              <strong>{platforms.join(', ') || '—'}</strong>
              <span>Plataformas</span>
            </div>
            <div>
              <strong>{game.puntuacion_rawg ?? '—'}</strong>
              <span>Puntuación RAWG</span>
            </div>
          </div>
          <dl className="library-detail__credits">
            <div><dt>Desarrollador</dt><dd>{game.desarrollador || 'No disponible'}</dd></div>
            <div><dt>Distribuidor</dt><dd>{game.distribuidor || 'No disponible'}</dd></div>
          </dl>
          {game.url_juego && (
            <a
              className="button button--primary library-api__external"
              href={game.url_juego}
              rel="noreferrer"
              target="_blank"
            >
              Abrir página del juego
              <span className="library-visually-hidden">(se abre en una pestaña nueva)</span>
            </a>
          )}
          <p className="library-detail__note">
            Los datos de esta vista proceden del catálogo API. No incluyen horas ni progreso personal.
          </p>
        </div>
      </Card>
    </main>
    </LocalizedContent>
  )
}

function LibraryPage() {
  const { gameId } = useParams()
  const [view, setView] = useState('api')

  if (gameId) {
    return /^\d+$/.test(gameId)
      ? <ApiGameDetail gameId={gameId} />
      : <DemoGameDetail gameId={gameId} />
  }

  return (
    <LocalizedContent>
    <main className="library-page" aria-labelledby="library-title">
      <header className="library-header">
        <div>
          <span className="library-overline">VAULT // REPOSITORIO DE VIDEOJUEGOS</span>
          <h1 id="library-title">Biblioteca de videojuegos</h1>
          <p>Explora el catálogo disponible y consulta tu progreso.</p>
        </div>
      </header>

      <div className="library-view-switch" aria-label="Vistas de la biblioteca">
        <button
          aria-pressed={view === 'api'}
          className={view === 'api' ? 'library-view-switch__active' : ''}
          onClick={() => setView('api')}
          type="button"
        >
          Catálogo API
        </button>
        <button
          aria-pressed={view === 'collection'}
          className={view === 'collection' ? 'library-view-switch__active' : ''}
          onClick={() => setView('collection')}
          type="button"
        >
          Mi colección
        </button>
      </div>

      {view === 'api' ? <ApiCatalog /> : <LibraryCatalog />}
    </main>
    </LocalizedContent>
  )
}

export default LibraryPage
