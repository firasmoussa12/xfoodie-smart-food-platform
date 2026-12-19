import { createContext, useContext, useEffect, useMemo, useReducer, useState } from 'react'
import api, { errorMessage } from '../common/api'
import { shop } from '../common/format'
import { extrasFor, getDish, lineKey } from '../data/menu'

const CartContext = createContext(null)
const STORAGE_KEY = 'xfoodie-cart-v2'
const PROMO_KEY = 'xfoodie-promo-v2'

// Le panier ne garde que { key, id, qty, extras, removed } : le plat lui-même
// (nom, prix, image) est relu depuis le menu chargé depuis l'API.
// Les totaux affichés ici sont indicatifs : le serveur recalcule tout à la commande.
function reducer(state, action) {
  switch (action.type) {
    case 'ADD': {
      const { id, qty, extras, removed } = action
      const key = lineKey(id, extras, removed)
      if (state.some((l) => l.key === key)) {
        return state.map((l) => (l.key === key ? { ...l, qty: Math.min(20, l.qty + qty) } : l))
      }
      return [...state, { key, id, qty: Math.min(20, qty), extras, removed }]
    }
    case 'SET_QTY':
      return state
        .map((l) => (l.key === action.key ? { ...l, qty: Math.min(20, action.qty) } : l))
        .filter((l) => l.qty > 0)
    case 'REMOVE':
      return state.filter((l) => l.key !== action.key)
    case 'CLEAR':
      return []
    default:
      return state
  }
}

function readJson(key) {
  try {
    return JSON.parse(localStorage.getItem(key))
  } catch {
    return null
  }
}

function load() {
  const raw = readJson(STORAGE_KEY)
  if (!Array.isArray(raw)) return []
  return raw
    .filter((l) => l && l.key && getDish(l.id) && l.qty > 0)
    .map((l) => ({ ...l, extras: l.extras || [], removed: l.removed || [] }))
}

function loadPromo() {
  const p = readJson(PROMO_KEY)
  return p && typeof p.code === 'string' ? p : null
}

function persist(key, value) {
  try {
    if (value == null) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* stockage indisponible : on ignore */
  }
}

export function CartProvider({ children }) {
  const [lines, dispatch] = useReducer(reducer, [], load)
  const [promo, setPromo] = useState(loadPromo) // { code, type, value, label } validé par le serveur
  const [drawerOpen, setDrawerOpen] = useState(false)

  useEffect(() => persist(STORAGE_KEY, lines), [lines])
  useEffect(() => persist(PROMO_KEY, promo), [promo])

  // Actions stables (ne changent jamais d'identité)
  const actions = useMemo(
    () => ({
      add: (id, { qty = 1, extras = [], removed = [], open = false } = {}) => {
        dispatch({ type: 'ADD', id, qty, extras, removed })
        if (open) setDrawerOpen(true)
      },
      setQty: (key, qty) => dispatch({ type: 'SET_QTY', key, qty }),
      remove: (key) => dispatch({ type: 'REMOVE', key }),
      clear: () => {
        dispatch({ type: 'CLEAR' })
        setPromo(null)
      },
      openDrawer: () => setDrawerOpen(true),
      closeDrawer: () => setDrawerOpen(false),
      // Le code est vérifié par Laravel (codes gérés dans l'espace admin)
      applyPromo: async (raw) => {
        const code = raw.trim().toUpperCase()
        if (!code) return { ok: false, message: 'Entre un code promo.' }
        try {
          const res = await api.post('/promo-codes/validate', { code })
          const p = res.data.data
          // "fixed" : le serveur parle en millimes, le panier en DT
          setPromo({ ...p, value: p.type === 'fixed' ? p.value / 1000 : p.value })
          return { ok: true, message: `Code ${p.code} appliqué : ${p.label}` }
        } catch (e) {
          return { ok: false, message: errorMessage(e) }
        }
      },
      removePromo: () => setPromo(null),
    }),
    [],
  )

  const items = useMemo(
    () =>
      lines
        .filter((l) => getDish(l.id))
        .map((l) => {
          const dish = getDish(l.id)
          const extras = extrasFor(dish).filter((e) => l.extras.includes(e.id))
          const unitPrice = dish.price + extras.reduce((s, e) => s + e.price, 0)
          return { ...dish, key: l.key, qty: l.qty, extras, removed: l.removed, unitPrice, lineTotal: unitPrice * l.qty }
        }),
    [lines],
  )

  const totals = useMemo(() => {
    const count = items.reduce((s, i) => s + i.qty, 0)
    const subtotal = items.reduce((s, i) => s + i.lineTotal, 0)
    let discount = 0
    if (promo?.type === 'percent') discount = Math.round((subtotal * promo.value) / 100 * 1000) / 1000
    if (promo?.type === 'fixed') discount = Math.min(promo.value, subtotal)
    const freeShipping = promo?.type === 'shipping' || subtotal >= shop.freeDeliveryFrom
    const delivery = items.length === 0 || freeShipping ? 0 : shop.deliveryFee
    return { count, subtotal, discount, delivery, total: subtotal - discount + delivery }
  }, [items, promo])

  const value = useMemo(
    () => ({ items, ...totals, promo: promo?.code ?? null, promoInfo: promo, drawerOpen, ...actions }),
    [items, totals, promo, drawerOpen, actions],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart doit être utilisé dans <CartProvider>')
  return ctx
}
