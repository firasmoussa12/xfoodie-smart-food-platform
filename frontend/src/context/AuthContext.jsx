import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import api, { TOKEN_KEY, UNAUTHORIZED_EVENT } from '../common/api'

const AuthContext = createContext(null)
const USER_KEY = 'xfoodie-user'

function readUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY)) || null
  } catch {
    return null
  }
}

function save(user, token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user))
  } catch {
    /* stockage indisponible : la session durera le temps de la page */
  }
}

function wipe() {
  try {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
  } catch {
    /* ignore */
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readUser)
  // "ready" : on a vérifié le token auprès du serveur (évite de rediriger un admin trop tôt)
  const [ready, setReady] = useState(() => {
    try {
      return !localStorage.getItem(TOKEN_KEY)
    } catch {
      return true
    }
  })

  // Au chargement : si un token existe, on vérifie qu'il est toujours valide
  useEffect(() => {
    let token = null
    try {
      token = localStorage.getItem(TOKEN_KEY)
    } catch {
      /* ignore */
    }
    if (!token) return
    api
      .get('/auth/me')
      .then((res) => {
        const me = res.data.data ?? res.data
        setUser(me)
        save(me, null)
      })
      .catch(() => {
        /* 401 : géré par l'écouteur ci-dessous ; serveur injoignable : on garde la session */
      })
      .finally(() => setReady(true))
  }, [])

  // Une requête a répondu 401 : la session n'est plus valable
  useEffect(() => {
    const onUnauthorized = () => {
      wipe()
      setUser(null)
    }
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized)
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized)
  }, [])

  const login = useCallback(async (credentials) => {
    const res = await api.post('/auth/login', credentials)
    save(res.data.user, res.data.token)
    setUser(res.data.user)
    return res.data.user
  }, [])

  const register = useCallback(async (data) => {
    const res = await api.post('/auth/register', data)
    save(res.data.user, res.data.token)
    setUser(res.data.user)
    return res.data.user
  }, [])

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout')
    } catch {
      /* token déjà invalide : on déconnecte quand même */
    }
    wipe()
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({ user, ready, isAdmin: Boolean(user?.isAdmin), login, register, logout }),
    [user, ready, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth doit être utilisé dans <AuthProvider>')
  return ctx
}
