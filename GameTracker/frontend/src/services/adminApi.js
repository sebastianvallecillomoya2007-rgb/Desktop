import { getAuthSession } from './authApi.js'
import { buildApiUrl } from './gamesApi.js'

export async function adminRequest(path, { method = 'GET', body, signal } = {}) {
  const session = getAuthSession()
  if (!session) throw new Error('Inicia sesión como administrador para continuar.')

  let response
  try {
    response = await fetch(buildApiUrl(path), {
      method,
      signal,
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${session.token}`,
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    })
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new Error('No se pudo conectar con GameTracker API.')
  }

  let result = {}
  try {
    result = await response.json()
  } catch {
    throw new Error('La API devolvió una respuesta no válida.')
  }
  if (!response.ok) {
    throw new Error(result.error || 'No se pudo completar la acción administrativa.')
  }
  return result
}
