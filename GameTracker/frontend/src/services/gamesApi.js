const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || ''
).replace(/\/+$/, '')

export const gamesApiBaseUrl = API_BASE_URL || '/api'

export function buildApiUrl(path) {
  const apiPath = path.startsWith('/') ? path : `/${path}`
  return `${API_BASE_URL}/api${apiPath}`
}

function buildGamesUrl(options) {
  const params = new URLSearchParams({
    pagina: String(options.page ?? 1),
    limite: String(options.pageSize ?? 12),
    orden: options.order ?? 'nombre',
    direccion: options.direction ?? 'asc',
  })

  if (options.search?.trim()) params.set('buscar', options.search.trim())
  if (options.genre) params.set('genero', options.genre)
  if (options.platform) params.set('plataforma', options.platform)

  return `${buildApiUrl('/juegos')}?${params}`
}

async function readJson(response, resourceName) {
  if (!response.ok) {
    throw new Error(
      `${resourceName}: el servidor respondió con el estado ${response.status}.`,
    )
  }

  return response.json()
}

export async function fetchGames(options = {}, { signal } = {}) {
  const response = await fetch(buildGamesUrl(options), {
    headers: { Accept: 'application/json' },
    signal,
  })
  const result = await readJson(response, 'Catálogo de juegos')

  if (
    !result
    || !Array.isArray(result.juegos)
    || !Number.isFinite(Number(result.total))
    || !Number.isFinite(Number(result.paginas))
  ) {
    throw new Error('El catálogo devolvió una respuesta con formato no válido.')
  }

  return {
    ...result,
    total: Number(result.total),
    paginas: Number(result.paginas),
  }
}

export async function fetchGame(gameId, { signal } = {}) {
  const response = await fetch(
    buildApiUrl(`/juegos/${encodeURIComponent(gameId)}`),
    {
      headers: { Accept: 'application/json' },
      signal,
    },
  )
  const result = await readJson(response, 'Detalle del juego')

  if (!result?.juego || !Number.isSafeInteger(Number(result.juego.id))) {
    throw new Error('El detalle del juego devolvió una respuesta con formato no válido.')
  }

  return result.juego
}
