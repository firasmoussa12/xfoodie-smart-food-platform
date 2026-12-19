import axios from 'axios'

export const TOKEN_KEY = 'xfoodie-token'

// URL de l'API Laravel. Pour la changer : crée un fichier .env avec VITE_API_URL=...
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000/api',
  headers: { Accept: 'application/json' }, // obligatoire pour que Laravel réponde en JSON
})

// Ajoute le token à chaque requête quand l'utilisateur est connecté
api.interceptors.request.use((config) => {
  try {
    const token = localStorage.getItem(TOKEN_KEY)
    if (token) config.headers.Authorization = `Bearer ${token}`
  } catch {
    /* stockage indisponible : requête anonyme */
  }
  return config
})

// Jeton expiré ou révoqué : on prévient AuthContext, qui déconnecte proprement
// (les pages protégées renvoient alors vers la connexion, panier conservé).
export const UNAUTHORIZED_EVENT = 'xfoodie:unauthorized'
api.interceptors.response.use(
  (res) => res,
  (error) => {
    const url = error.config?.url ?? ''
    if (error.response?.status === 401 && !url.startsWith('/auth/login')) {
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT))
    }
    return Promise.reject(error)
  },
)

// Transforme une erreur Laravel / réseau en phrase lisible pour l'utilisateur
export function errorMessage(e) {
  if (!e?.response) return 'Serveur injoignable. Vérifie que le backend tourne (php artisan serve).'
  const errors = e.response.data?.errors
  if (errors) return Object.values(errors)[0][0] // 1er message de validation
  if (e.response.status === 401) return 'Ta session a expiré, reconnecte-toi.'
  if (e.response.status === 429) return 'Trop de tentatives, réessaie dans une minute.'
  return e.response.data?.message || 'Une erreur est survenue.'
}

export default api
