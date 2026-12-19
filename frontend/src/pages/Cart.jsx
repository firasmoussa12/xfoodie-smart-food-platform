import { useState } from 'react'
import { Link } from 'react-router-dom'
import { FiArrowRight, FiShoppingBag, FiTag, FiTrash2, FiX } from 'react-icons/fi'
import toast from 'react-hot-toast'
import FoodImage from '../components/FoodImage'
import QtyStepper from '../components/QtyStepper'
import FreeDeliveryBar from '../components/FreeDeliveryBar'
import Pairings from '../components/Pairings'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import { describeOptions, formatPrice } from '../common/format'
import usePageTitle from '../common/usePageTitle'

export default function Cart() {
  usePageTitle('Mon panier')
  const { items, subtotal, discount, delivery, total, promo, promoInfo, setQty, remove, applyPromo, removePromo } = useCart()
  const { user } = useAuth()
  const [code, setCode] = useState('')

  const [checking, setChecking] = useState(false)

  const onApply = async (e) => {
    e.preventDefault()
    setChecking(true)
    const res = await applyPromo(code)
    setChecking(false)
    if (res.ok) {
      toast.success(res.message)
      setCode('')
    } else {
      toast.error(res.message)
    }
  }

  if (items.length === 0) {
    return (
      <section className="mx-auto max-w-xl px-6 py-28 text-center">
        <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-sand text-4xl text-brand">
          <FiShoppingBag />
        </div>
        <h1 className="mt-8 text-4xl font-extrabold">Ton panier est vide</h1>
        <p className="mt-3 text-ink/60">Il est temps de te faire plaisir.</p>
        <Link to="/menu" className="mt-8 inline-flex items-center gap-2 rounded-full bg-brand px-7 py-4 font-semibold text-white transition hover:bg-brand-dark">
          Découvrir le menu <FiArrowRight />
        </Link>
      </section>
    )
  }

  return (
    <section className="mx-auto max-w-6xl px-6 pt-16">
      <h1 className="text-5xl font-extrabold">Mon panier</h1>

      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div>
          <ul className="space-y-4">
            {items.map((i) => (
              <li key={i.key} className="flex items-center gap-4 rounded-[2rem] bg-surface p-4 shadow-sm ring-1 ring-line/5">
                <Link to={`/menu/${i.id}`} className="shrink-0">
                  <FoodImage src={i.img} alt={i.name} emoji={i.emoji} className="h-24 w-24 rounded-3xl" />
                </Link>
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-lg font-bold">{i.name}</h3>
                  <p className="text-ink/50">{formatPrice(i.unitPrice)}</p>
                  {describeOptions(i) && <p className="text-xs text-ink/50">{describeOptions(i)}</p>}
                  <div className="mt-2">
                    <QtyStepper small qty={i.qty} name={i.name} onChange={(q) => setQty(i.key, q)} />
                  </div>
                </div>
                <div className="flex flex-col items-end gap-3">
                  <span className="font-display text-xl font-extrabold">{formatPrice(i.lineTotal)}</span>
                  <button aria-label={`Supprimer ${i.name}`} onClick={() => remove(i.key)} className="text-ink/40 transition hover:text-brand">
                    <FiTrash2 />
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <Pairings />
        </div>

        <aside className="h-fit rounded-[2rem] bg-inverse p-8 text-white lg:sticky lg:top-28">
          <h2 className="text-2xl font-extrabold">Récapitulatif</h2>

          <div className="mt-5">
            <FreeDeliveryBar subtotal={subtotal} onDark />
          </div>

          {promo ? (
            <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl bg-white/10 px-4 py-3 text-sm">
              <span className="flex items-center gap-2">
                <FiTag className="text-brand" />
                <span><b>{promo}</b> · {promoInfo.label}</span>
              </span>
              <button onClick={removePromo} aria-label="Retirer le code promo" className="text-white/60 transition hover:text-white">
                <FiX />
              </button>
            </div>
          ) : (
            <form onSubmit={onApply} className="mt-5 flex gap-2 rounded-full bg-white/10 p-1.5 focus-within:ring-2 focus-within:ring-brand">
              <label htmlFor="promo" className="sr-only">Code promo</label>
              <input
                id="promo"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Code promo"
                autoCapitalize="characters"
                className="min-w-0 flex-1 bg-transparent px-4 uppercase text-white outline-none placeholder:normal-case placeholder:text-white/40"
              />
              <button disabled={checking} className="rounded-full bg-brand px-5 py-2.5 text-sm font-semibold transition hover:bg-brand-dark disabled:opacity-60">
                {checking ? '…' : 'Appliquer'}
              </button>
            </form>
          )}

          <dl className="mt-6 space-y-3 text-white/70">
            <div className="flex justify-between"><dt>Sous-total</dt><dd>{formatPrice(subtotal)}</dd></div>
            {discount > 0 && <div className="flex justify-between text-emerald-300"><dt>Réduction</dt><dd>-{formatPrice(discount)}</dd></div>}
            <div className="flex justify-between"><dt>Livraison</dt><dd>{delivery === 0 ? 'Offerte' : formatPrice(delivery)}</dd></div>
          </dl>

          <div className="mt-6 flex items-end justify-between border-t border-white/10 pt-6">
            <span>Total</span>
            <span className="font-display text-3xl font-extrabold">{formatPrice(total)}</span>
          </div>
          <Link to="/checkout" className="mt-6 flex items-center justify-center gap-2 rounded-full bg-brand py-4 font-semibold transition hover:bg-brand-dark">
            {user ? 'Passer la commande' : 'Se connecter pour commander'} <FiArrowRight />
          </Link>
          {!user && (
            <p className="mt-3 text-center text-sm text-white/60">Un compte est nécessaire pour commander. Ton panier sera gardé.</p>
          )}
        </aside>
      </div>
    </section>
  )
}
