import { useEffect, useState } from 'react'
import { Route, Routes } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider } from './context/AuthContext'
import { CartProvider } from './context/CartContext'
import { FavoritesProvider } from './context/FavoritesContext'
import { loadMenu } from './data/menu'
import CartDrawer from './components/CartDrawer'
import RequireAdmin from './components/RequireAdmin'
import RequireAuth from './components/RequireAuth'
import MainLayout from './layouts/MainLayout'
import AdminLayout from './layouts/AdminLayout'
import Home from './pages/Home'
import Menu from './pages/Menu'
import Dish from './pages/Dish'
import Favorites from './pages/Favorites'
import Cart from './pages/Cart'
import Checkout from './pages/Checkout'
import Order from './pages/Order'
import MyOrders from './pages/MyOrders'
// (import de la page Pay supprimé : plus de paiement par carte)
import Login from './pages/Login'
import Register from './pages/Register'
import NotFound from './pages/NotFound'
import Dashboard from './pages/admin/Dashboard'
import AdminOrders from './pages/admin/AdminOrders'
import AdminDishes from './pages/admin/AdminDishes'
// (import de AdminPromos supprimé : l'admin ne gère plus les codes promo)
import AdminSubscribers from './pages/admin/AdminSubscribers'

// Le menu vient de l'API Laravel (ce que l'équipe modifie dans l'admin) :
// on attend qu'il soit chargé avant d'afficher le site.
function useMenu() {
  const [state, setState] = useState('loading') // loading | ready | error
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let alive = true
    loadMenu()
      .then(() => alive && setState('ready'))
      .catch(() => alive && setState('error'))
    return () => {
      alive = false
    }
  }, [attempt])
  const retry = () => {
    setState('loading')
    setAttempt((a) => a + 1)
  }
  return { state, retry }
}

function App() {
  const menu = useMenu()

  if (menu.state !== 'ready') {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
        <p className="font-display text-3xl font-extrabold">
          <span className="text-brand">X</span>Foodie{menu.state === 'loading' && '…'}
        </p>
        {menu.state === 'error' && (
          <>
            <p className="max-w-sm text-ink/60">Impossible de joindre le serveur. Vérifie que l’API Laravel tourne (php artisan serve), puis réessaie.</p>
            <button onClick={menu.retry} className="rounded-full bg-brand px-6 py-3 font-semibold text-white transition hover:bg-brand-dark">
              Réessayer
            </button>
          </>
        )}
      </div>
    )
  }

  return (
    <AuthProvider>
      <CartProvider>
        <FavoritesProvider>
          <Toaster position="bottom-right" toastOptions={{ style: { borderRadius: '999px', fontWeight: 600 } }} />
          <CartDrawer />
          <Routes>
            <Route element={<MainLayout />}>
              <Route path="/" element={<Home />} />
              <Route path="/menu" element={<Menu />} />
              <Route path="/menu/:id" element={<Dish />} />
              <Route path="/favorites" element={<Favorites />} />
              <Route path="/cart" element={<Cart />} />
              {/* Achat : compte obligatoire */}
              <Route path="/checkout" element={<RequireAuth><Checkout /></RequireAuth>} />
              {/* (route /pay/:id supprimée : plus de page de paiement par carte) */}
              <Route path="/order/:id" element={<RequireAuth><Order /></RequireAuth>} />
              <Route path="/orders" element={<RequireAuth><MyOrders /></RequireAuth>} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="*" element={<NotFound />} />
            </Route>

            {/* Espace équipe : réservé aux comptes admin */}
            <Route
              path="/admin"
              element={
                <RequireAdmin>
                  <AdminLayout />
                </RequireAdmin>
              }
            >
              <Route index element={<Dashboard />} />
              <Route path="orders" element={<AdminOrders />} />
              <Route path="dishes" element={<AdminDishes />} />
              {/* (route /admin/promos supprimée : plus de gestion des codes promo dans l'admin) */}
              <Route path="subscribers" element={<AdminSubscribers />} />
            </Route>
          </Routes>
        </FavoritesProvider>
      </CartProvider>
    </AuthProvider>
  )
}

export default App
