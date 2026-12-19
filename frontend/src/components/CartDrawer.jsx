import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { FiArrowRight, FiShoppingBag, FiTrash2, FiX } from 'react-icons/fi'
import FoodImage from './FoodImage'
import QtyStepper from './QtyStepper'
import FreeDeliveryBar from './FreeDeliveryBar'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import { describeOptions, formatPrice } from '../common/format'

// Mini-panier qui glisse depuis la droite.
export default function CartDrawer() {
  const { drawerOpen, closeDrawer, items, count, subtotal, discount, total, setQty, remove } = useCart()
  const { user } = useAuth()
  const closeRef = useRef(null)

  useEffect(() => {
    if (!drawerOpen) return
    const onKey = (e) => e.key === 'Escape' && closeDrawer()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [drawerOpen, closeDrawer])

  return (
    <>
      <div
        onClick={closeDrawer}
        aria-hidden="true"
        className={`fixed inset-0 z-[60] bg-black/40 backdrop-blur-sm transition-opacity duration-300 ${
          drawerOpen ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Mon panier"
        inert={!drawerOpen}
        className={`fixed inset-y-0 right-0 z-[70] flex w-full max-w-md flex-col bg-cream shadow-2xl transition-transform duration-300 ease-out ${
          drawerOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-6 pb-4 pt-6">
          <h2 className="text-2xl font-extrabold">
            Mon panier {count > 0 && <span className="text-ink/40">({count})</span>}
          </h2>
          <button
            ref={closeRef}
            onClick={closeDrawer}
            aria-label="Fermer le panier"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-sand transition hover:bg-brand hover:text-white"
          >
            <FiX />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-sand text-3xl text-brand">
              <FiShoppingBag />
            </div>
            <p className="mt-6 text-xl font-bold">Ton panier est vide</p>
            <p className="mt-1 text-ink/60">Ajoute un plat pour commencer.</p>
            <Link
              to="/menu"
              onClick={closeDrawer}
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-brand px-6 py-3 font-semibold text-white transition hover:bg-brand-dark"
            >
              Voir le menu <FiArrowRight />
            </Link>
          </div>
        ) : (
          <>
            <div className="px-6 pb-4">
              <FreeDeliveryBar subtotal={subtotal} />
            </div>

            <ul className="flex-1 space-y-3 overflow-y-auto px-6 pb-4">
              {items.map((i) => (
                <li key={i.key} className="flex gap-3 rounded-3xl bg-surface p-3 ring-1 ring-line/5">
                  <FoodImage src={i.img} alt="" emoji={i.emoji} className="h-20 w-20 shrink-0 rounded-2xl" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-bold leading-tight">{i.name}</p>
                      <button
                        onClick={() => remove(i.key)}
                        aria-label={`Supprimer ${i.name}`}
                        className="text-ink/40 transition hover:text-brand"
                      >
                        <FiTrash2 />
                      </button>
                    </div>
                    {describeOptions(i) && <p className="mt-0.5 text-xs text-ink/50">{describeOptions(i)}</p>}
                    <div className="mt-2 flex items-center justify-between">
                      <QtyStepper small qty={i.qty} name={i.name} onChange={(q) => setQty(i.key, q)} />
                      <span className="font-display text-lg font-extrabold">{formatPrice(i.lineTotal)}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <div className="border-t border-line/10 bg-surface px-6 py-5">
              {discount > 0 && (
                <div className="mb-2 flex justify-between text-sm text-ink/60">
                  <span>Réduction</span>
                  <span>-{formatPrice(discount)}</span>
                </div>
              )}
              <div className="flex items-end justify-between">
                <span className="text-ink/60">Total</span>
                <span className="font-display text-3xl font-extrabold">{formatPrice(total)}</span>
              </div>
              <Link
                to="/checkout"
                onClick={closeDrawer}
                className="mt-4 flex items-center justify-center gap-2 rounded-full bg-brand py-4 font-semibold text-white transition hover:bg-brand-dark"
              >
                {user ? 'Commander' : 'Se connecter pour commander'} <FiArrowRight />
              </Link>
              <Link
                to="/cart"
                onClick={closeDrawer}
                className="mt-2 block py-2 text-center text-sm font-semibold text-ink/60 hover:text-brand"
              >
                Voir le panier complet
              </Link>
            </div>
          </>
        )}
      </aside>
    </>
  )
}
