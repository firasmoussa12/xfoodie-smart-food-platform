import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

// Pages réservées aux clients connectés (commande, paiement, suivi, historique).
// Un visiteur est envoyé vers la connexion ; après connexion ou inscription,
// il revient exactement là où il était (ex. /checkout avec son panier intact).
// La vraie protection est côté serveur : l'API refuse toute commande sans jeton.
export default function RequireAuth({ children }) {
  const { user, ready } = useAuth()
  const location = useLocation()

  if (!ready) return <p className="px-6 py-28 text-center text-ink/60">Vérification…</p>
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  }
  return children
}
