import { Link, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

// Protège l'espace /admin : non connecté → page de connexion, connecté sans droits → message.
// (La vraie protection est côté serveur : l'API refuse tout compte non admin.)
export default function RequireAdmin({ children }) {
  const { user, ready, isAdmin } = useAuth()
  const location = useLocation()

  if (!ready) return <p className="px-6 py-28 text-center text-ink/60">Vérification…</p>
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />
  if (!isAdmin) {
    return (
      <section className="mx-auto max-w-xl px-6 py-28 text-center">
        <h1 className="text-4xl font-extrabold">Accès réservé à l’équipe</h1>
        <p className="mt-3 text-ink/60">Ton compte n’a pas les droits d’administration.</p>
        <Link to="/" className="mt-6 inline-block font-semibold text-brand">Retour à l’accueil →</Link>
      </section>
    )
  }
  return children
}
