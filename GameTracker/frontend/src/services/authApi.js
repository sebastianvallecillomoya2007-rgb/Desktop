import { buildApiUrl } from './gamesApi.js'

const authSessionKey = 'gametracker:auth-session'

const loginErrors = {
  400: 'Escribe tu correo o nombre de usuario y tu contraseña.',
  401: 'El correo, nombre de usuario o contraseña no son correctos.',
  403: 'La cuenta no está activa.',
  429: 'Demasiados intentos de inicio de sesión. Intenta más tarde.',
}

function hasSessionShape(session) {
  const userId = Number(session?.usuario?.id)
  return (
    typeof session?.token === 'string'
    && session.token.length > 0
    && session.usuario
    && Number.isSafeInteger(userId)
    && userId > 0
  )
}

function saveSession(session, remember) {
  try {
    window.localStorage.removeItem(authSessionKey)
    window.sessionStorage.removeItem(authSessionKey)
    const storage = remember ? window.localStorage : window.sessionStorage
    storage.setItem(authSessionKey, JSON.stringify(session))
  } catch {
    throw new Error('No se pudo guardar la sesión en este dispositivo.')
  }
}

export function getAuthSession() {
  const savedSession = window.localStorage.getItem(authSessionKey)
    || window.sessionStorage.getItem(authSessionKey)
  if (!savedSession) return null

  let session
  try {
    session = JSON.parse(savedSession)
  } catch {
    window.localStorage.removeItem(authSessionKey)
    window.sessionStorage.removeItem(authSessionKey)
    throw new Error('La sesión guardada no es válida. Inicia sesión nuevamente.')
  }

  if (!hasSessionShape(session)) {
    window.localStorage.removeItem(authSessionKey)
    window.sessionStorage.removeItem(authSessionKey)
    throw new Error('La sesión guardada no es válida. Inicia sesión nuevamente.')
  }

  return session
}

export async function getCurrentUser() {
  const session = getAuthSession()
  if (!session) return null

  const response = await fetch(buildApiUrl('/auth/perfil'), {
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${session.token}`,
    },
  })
  if (!response.ok) throw new Error('No se pudo verificar la sesión.')

  const result = await response.json()
  return result?.usuario ?? null
}

export async function authenticatedRequest(path, { method = 'GET', body, signal } = {}) {
  const session = getAuthSession()
  if (!session) throw new Error('Inicia sesión para continuar.')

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

  let result
  try {
    result = await response.json()
  } catch {
    throw new Error('La API devolvió una respuesta no válida.')
  }
  if (!response.ok) throw new Error(result.error || 'No se pudo completar la solicitud.')
  return result
}

export async function uploadProfileImage(kind, file) {
  const session = getAuthSession()
  if (!session) throw new Error('Inicia sesión para continuar.')

  let response
  try {
    response = await fetch(buildApiUrl(`/auth/perfil/imagen/${kind}`), {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${session.token}`,
        'Content-Type': file.type,
      },
      body: file,
    })
  } catch {
    throw new Error('No se pudo conectar con GameTracker API.')
  }

  const result = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(result.error || 'No se pudo guardar la imagen.')
  return result
}

export async function registerUser({ name, username, email, password }) {
  let response
  try {
    response = await fetch(buildApiUrl('/auth/registro'), {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        nombre: name.trim(),
        nombre_usuario: username.trim(),
        correo: email.trim(),
        password,
      }),
    })
  } catch {
    throw new Error('No se pudo conectar con GameTracker API. Verifica que el backend esté en ejecución.')
  }

  const result = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(result.error || 'No se pudo crear la cuenta. Intenta nuevamente.')
  }
  if (!hasSessionShape(result)) {
    throw new Error('La API devolvió una respuesta no válida.')
  }

  const session = { token: result.token, usuario: result.usuario }
  saveSession(session, false)
  return session
}
export async function loginUser({ identifier, password, remember }) {
  let response
  try {
    response = await fetch(buildApiUrl('/auth/login'), {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        identificador: identifier.trim(),
        password,
      }),
    })
  } catch {
    throw new Error('No se pudo conectar con GameTracker API. Verifica que el backend esté en ejecución.')
  }

  let result
  try {
    result = await response.json()
  } catch {
    throw new Error('La API devolvió una respuesta no válida.')
  }

  if (!response.ok) {
    throw new Error(loginErrors[response.status] || 'No se pudo iniciar sesión. Intenta nuevamente.')
  }

  if (!hasSessionShape(result)) {
    throw new Error('La API devolvió una respuesta no válida.')
  }

  const session = {
    token: result.token,
    usuario: result.usuario,
  }
  saveSession(session, remember)

  return session
}
