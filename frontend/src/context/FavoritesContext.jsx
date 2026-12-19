import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import api from '../common/api'
import { useAuth } from './AuthContext'

const FavoritesContext = createContext(null)
const KEY = 'xfoodie-favs'

// Invité : favoris gardés dans le navigateur.
// Connecté : favoris synchronisés avec le compte (les favoris locaux sont fusionnés à la connexion).
export function FavoritesProvider({ children }) {
  const { user } = useAuth()
  const userId = user?.id ?? null
  const [ids, setIds] = useState(() => {
    try {
      const v = JSON.parse(localStorage.getItem(KEY))
      return Array.isArray(v) ? v : []
    } catch {
      return []
    }
  })

  // Déconnexion : les favoris du compte ne restent pas dans ce navigateur
  const [prevUserId, setPrevUserId] = useState(userId)
  if (prevUserId !== userId) {
    setPrevUserId(userId)
    if (prevUserId && !userId) setIds([])
  }

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(ids))
    } catch {
      /* stockage indisponible : on ignore */
    }
  }, [ids])

  // À la connexion : fusion locale → serveur, puis on affiche la liste du serveur
  useEffect(() => {
    if (!userId) return
    let local = []
    try {
      local = JSON.parse(localStorage.getItem(KEY)) || []
    } catch {
      /* ignore */
    }
    api
      .post('/favorites/sync', { ids: local })
      .then((res) => setIds(res.data.data))
      .catch(() => {
        /* serveur indisponible : on garde la liste locale */
      })
  }, [userId])

  const value = useMemo(
    () => ({
      ids,
      count: ids.length,
      has: (id) => ids.includes(id),
      toggle: (id) => {
        const adding = !ids.includes(id)
        setIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
        if (userId) {
          const call = adding ? api.put(`/favorites/${id}`) : api.delete(`/favorites/${id}`)
          call.catch(() => {
            /* on garde le changement local, il sera resynchronisé à la prochaine connexion */
          })
        }
      },
    }),
    [ids, userId],
  )

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useFavorites() {
  const ctx = useContext(FavoritesContext)
  if (!ctx) throw new Error('useFavorites doit être utilisé dans <FavoritesProvider>')
  return ctx
}
