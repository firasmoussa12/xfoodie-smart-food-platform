import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { FiArrowLeft, FiCheck, FiClock, FiHeart, FiStar } from 'react-icons/fi'
import toast from 'react-hot-toast'
import FoodImage from '../components/FoodImage'
import QtyStepper from '../components/QtyStepper'
import DishCard from '../components/DishCard'
import Pairings from '../components/Pairings'
import NotFound from './NotFound'
import { useCart } from '../context/CartContext'
import { useFavorites } from '../context/FavoritesContext'
import { dishes, extrasFor, getDish } from '../data/menu'
import { formatPrice } from '../common/format'
import usePageTitle from '../common/usePageTitle'

export default function Dish() {
  const { id } = useParams()
  const dish = getDish(Number(id))
  if (!dish) return <NotFound title="Ce plat n’existe pas" text="Il a peut-être quitté la carte. Jette un œil au menu !" />
  // key : repart de zéro quand on passe d'un plat à un autre
  return <DishView key={dish.id} dish={dish} />
}

function DishView({ dish }) {
  usePageTitle(dish.name)
  const { add } = useCart()
  const { has, toggle } = useFavorites()
  const [qty, setQty] = useState(1)
  const [extras, setExtras] = useState([])
  const [removed, setRemoved] = useState([])

  const extraList = extrasFor(dish)
  const unit = dish.price + extraList.filter((e) => extras.includes(e.id)).reduce((s, e) => s + e.price, 0)
  const fav = has(dish.id)
  const related = dishes.filter((d) => d.category === dish.category && d.id !== dish.id).slice(0, 3)

  const flip = (setter, value) => setter((p) => (p.includes(value) ? p.filter((x) => x !== value) : [...p, value]))

  const handleAdd = () => {
    add(dish.id, { qty, extras, removed, open: true })
    toast.success(`${dish.name} ajouté au panier`)
  }

  return (
    <section className="mx-auto max-w-6xl px-6 pt-10">
      <Link to={`/menu?cat=${dish.category}`} className="inline-flex items-center gap-2 font-semibold text-ink/60 hover:text-brand">
        <FiArrowLeft /> Retour au menu
      </Link>

      <div className="mt-6 grid gap-12 lg:grid-cols-2">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <div className="aspect-square overflow-hidden rounded-[3rem] shadow-2xl shadow-black/15">
            <FoodImage src={dish.img} alt={dish.name} emoji={dish.emoji} className="h-full w-full" />
          </div>
        </div>

        <div>
          <div className="flex items-start justify-between gap-4">
            <h1 className="text-4xl font-extrabold leading-tight sm:text-5xl">{dish.name}</h1>
            <button
              onClick={() => toggle(dish.id)}
              aria-pressed={fav}
              aria-label={fav ? 'Retirer des favoris' : 'Ajouter aux favoris'}
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-sand transition hover:scale-110"
            >
              <span key={String(fav)} className={fav ? 'animate-pop' : ''}>
                <FiHeart className={fav ? 'fill-brand text-brand' : ''} size={20} />
              </span>
            </button>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm font-semibold">
            <span className="flex items-center gap-1 rounded-full bg-sand px-3 py-1">
              <FiStar className="fill-amber-400 text-amber-400" /> {dish.rating}
            </span>
            <span className="flex items-center gap-1 rounded-full bg-sand px-3 py-1">
              <FiClock /> {dish.time} min
            </span>
            {dish.popular && <span className="rounded-full bg-brand px-3 py-1 text-white">🔥 Populaire</span>}
          </div>

          <p className="mt-6 text-lg text-ink/70">{dish.desc}</p>

          <h2 className="mt-8 text-xl font-bold">Composition</h2>
          {dish.removable.length > 0 && <p className="mt-1 text-sm text-ink/50">Touche un ingrédient pour le retirer.</p>}
          <ul className="mt-3 flex flex-wrap gap-2">
            {dish.ingredients.map((ing) => {
              const canRemove = dish.removable.includes(ing)
              const isRemoved = removed.includes(ing)
              return (
                <li key={ing}>
                  {canRemove ? (
                    <button
                      type="button"
                      aria-pressed={isRemoved}
                      onClick={() => flip(setRemoved, ing)}
                      className={`rounded-full px-4 py-2 text-sm font-semibold ring-1 transition ${
                        isRemoved ? 'bg-sand text-ink/40 line-through ring-line/5' : 'bg-surface ring-line/15 hover:ring-brand'
                      }`}
                    >
                      {isRemoved ? `Sans ${ing.toLowerCase()}` : ing}
                    </button>
                  ) : (
                    <span className="block rounded-full bg-sand px-4 py-2 text-sm font-semibold">{ing}</span>
                  )}
                </li>
              )
            })}
          </ul>

          {extraList.length > 0 && (
            <>
              <h2 className="mt-8 text-xl font-bold">Un petit plus ?</h2>
              <ul className="mt-3 space-y-2">
                {extraList.map((e) => (
                  <li key={e.id}>
                    <label className="has-[:checked]:bg-inverse flex cursor-pointer items-center justify-between gap-3 rounded-2xl bg-sand px-5 py-3.5 font-semibold transition has-[:checked]:text-white">
                      <span className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          checked={extras.includes(e.id)}
                          onChange={() => flip(setExtras, e.id)}
                          className="h-4 w-4 accent-brand"
                        />
                        {e.label}
                      </span>
                      <span>+ {formatPrice(e.price)}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </>
          )}

          <p className="mt-8 text-sm text-ink/60">
            <b className="text-ink">Allergènes :</b> {dish.allergens.length ? dish.allergens.join(', ') : 'aucun allergène majeur déclaré'}.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4 rounded-[2rem] bg-surface p-4 shadow-sm ring-1 ring-line/5">
            <QtyStepper qty={qty} name={dish.name} onChange={(q) => setQty(Math.max(1, q))} />
            <button
              onClick={handleAdd}
              className="flex flex-1 items-center justify-center gap-2 rounded-full bg-brand px-6 py-4 font-semibold text-white shadow-xl shadow-brand/30 transition hover:bg-brand-dark"
            >
              <FiCheck /> Ajouter · {formatPrice(unit * qty)}
            </button>
          </div>
        </div>
      </div>

      <Pairings />

      {related.length > 0 && (
        <div className="mt-16">
          <h2 className="text-2xl font-extrabold">Dans la même catégorie</h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((d) => (
              <DishCard key={d.id} dish={d} />
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
