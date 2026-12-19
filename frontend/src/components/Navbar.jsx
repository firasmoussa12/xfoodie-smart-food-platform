import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { FiHeart, FiLogOut, FiMenu, FiMoon, FiShield, FiShoppingBag, FiSun, FiX } from 'react-icons/fi'
import toast from 'react-hot-toast'
import { useCart } from '../context/CartContext'
import { useFavorites } from '../context/FavoritesContext'
import { useAuth } from '../context/AuthContext'
import useTheme from '../common/useTheme'

const links = [
  { to: '/', label: 'Accueil' },
  { to: '/menu', label: 'Menu' },
]

const roundBtn =
  'relative flex h-10 w-10 items-center justify-center rounded-full bg-sand transition hover:bg-brand hover:text-white'

function Badge({ n }) {
  if (n <= 0) return null
  // key={n} : le badge se remonte à chaque changement et rejoue l'animation "pop"
  return (
    <span
      key={n}
      className="absolute -right-1 -top-1 flex h-5 min-w-5 animate-pop items-center justify-center rounded-full bg-brand px-1 text-xs font-bold text-white"
    >
      {n}
    </span>
  )
}

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const { count, openDrawer, clear } = useCart()
  const { count: favCount } = useFavorites()
  const { dark, toggle } = useTheme()
  const { user, isAdmin, logout } = useAuth()
  const navigate = useNavigate()

  const onLogout = async () => {
    await logout()
    clear() // appareil partagé : le panier ne reste pas après la déconnexion
    setOpen(false)
    toast.success('À bientôt !')
    navigate('/')
  }

  const linkClass = ({ isActive }) =>
    `rounded-full px-4 py-2 text-sm font-semibold transition ${
      isActive ? 'bg-inverse text-white' : 'text-ink/70 hover:bg-line/5 hover:text-ink'
    }`

  return (
    <header className="sticky top-0 z-50 px-4 pt-4">
      <div className="mx-auto max-w-6xl rounded-full border border-line/10 bg-surface/70 px-4 py-2 shadow-lg shadow-black/5 backdrop-blur-xl sm:px-6">
        <div className="flex items-center justify-between">
          <Link to="/" className="font-display text-2xl font-extrabold tracking-tight">
            <span className="text-brand">X</span>Foodie
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.to === '/'} className={linkClass}>
                {l.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button
              onClick={toggle}
              aria-label={dark ? 'Passer en mode clair' : 'Passer en mode sombre'}
              className={roundBtn}
            >
              {dark ? <FiSun /> : <FiMoon />}
            </button>
            <Link to="/favorites" aria-label="Mes favoris" className={roundBtn}>
              <FiHeart />
              <Badge n={favCount} />
            </Link>
            <button onClick={openDrawer} aria-label="Ouvrir le panier" className={roundBtn}>
              <FiShoppingBag />
              <Badge n={count} />
            </button>
            {isAdmin && (
              <Link to="/admin" aria-label="Espace admin" title="Espace admin" className={roundBtn}>
                <FiShield />
              </Link>
            )}
            {user ? (
              <>
                <Link
                  to="/orders"
                  className="hidden rounded-full bg-sand px-5 py-2.5 text-sm font-semibold transition hover:bg-brand hover:text-white sm:block"
                >
                  {user.name.split(' ')[0]}
                </Link>
                <button onClick={onLogout} aria-label="Se déconnecter" title="Se déconnecter" className={`${roundBtn} hidden sm:flex`}>
                  <FiLogOut />
                </button>
              </>
            ) : (
              <Link
                to="/login"
                className="hidden rounded-full bg-inverse px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand sm:block"
              >
                Connexion
              </Link>
            )}
            <button
              className="flex h-10 w-10 items-center justify-center rounded-full bg-sand md:hidden"
              onClick={() => setOpen((o) => !o)}
              aria-label="Menu"
              aria-expanded={open}
            >
              {open ? <FiX /> : <FiMenu />}
            </button>
          </div>
        </div>

        {open && (
          <nav className="flex flex-col gap-1 pb-3 pt-3 md:hidden">
            {[
              ...links,
              { to: '/favorites', label: 'Favoris' },
              ...(user ? [{ to: '/orders', label: 'Mes commandes' }] : [{ to: '/login', label: 'Connexion' }]),
              ...(isAdmin ? [{ to: '/admin', label: 'Espace admin' }] : []),
            ].map((l) => (
              <NavLink key={l.to} to={l.to} end className={linkClass} onClick={() => setOpen(false)}>
                {l.label}
              </NavLink>
            ))}
            {user && (
              <button onClick={onLogout} className={`${linkClass({ isActive: false })} text-left`}>
                Se déconnecter
              </button>
            )}
          </nav>
        )}
      </div>
    </header>
  )
}
