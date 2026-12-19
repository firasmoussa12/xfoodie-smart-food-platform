import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { FiArrowLeft, FiBarChart2, FiLogOut, FiMail, FiPackage, FiShoppingBag } from 'react-icons/fi' // icônes du menu admin (FiTag retirée car le lien "Codes promo" n'existe plus)
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'
import usePageTitle from '../common/usePageTitle'

const NAV = [
  { to: '/admin', label: 'Tableau de bord', icon: FiBarChart2, end: true },
  { to: '/admin/orders', label: 'Commandes', icon: FiShoppingBag },
  { to: '/admin/dishes', label: 'Plats', icon: FiPackage },
  // (lien "Codes promo" supprimé du menu admin)
  { to: '/admin/subscribers', label: 'Newsletter', icon: FiMail },
]

const linkClass = ({ isActive }) =>
  `flex shrink-0 items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold transition ${
    isActive ? 'bg-brand text-white' : 'text-ink/70 hover:bg-line/5 hover:text-ink'
  }`

export default function AdminLayout() {
  usePageTitle('Espace admin')
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const onLogout = async () => {
    await logout()
    toast.success('Déconnecté')
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-cream text-ink lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="border-b border-line/10 bg-surface p-4 lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:border-b-0 lg:border-r lg:p-6">
        <div className="flex items-center justify-between lg:block">
          <Link to="/admin" className="font-display text-2xl font-extrabold tracking-tight">
            <span className="text-brand">X</span>Foodie <span className="text-sm font-semibold text-ink/50">admin</span>
          </Link>
          <p className="hidden pt-1 text-sm text-ink/50 lg:block">{user?.name}</p>
        </div>

        <nav className="mt-4 flex gap-1 overflow-x-auto lg:mt-8 lg:flex-col" aria-label="Navigation admin">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={linkClass}>
              <Icon aria-hidden="true" /> {label}
            </NavLink>
          ))}
        </nav>

        <div className="mt-4 flex gap-1 border-t border-line/10 pt-4 lg:mt-auto lg:flex-col">
          <Link to="/" className="flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold text-ink/70 transition hover:bg-line/5">
            <FiArrowLeft /> Voir le site
          </Link>
          <button onClick={onLogout} className="flex items-center gap-3 rounded-2xl px-4 py-3 text-left text-sm font-semibold text-ink/70 transition hover:bg-line/5">
            <FiLogOut /> Se déconnecter
          </button>
        </div>
      </aside>

      <main className="min-w-0 p-4 sm:p-8">
        <Outlet />
      </main>
    </div>
  )
}
