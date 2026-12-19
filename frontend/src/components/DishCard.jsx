import { Link } from 'react-router-dom'
import { FiClock, FiHeart, FiPlus, FiStar } from 'react-icons/fi'
import toast from 'react-hot-toast'
import FoodImage from './FoodImage'
import QtyStepper from './QtyStepper'
import { useCart } from '../context/CartContext'
import { useFavorites } from '../context/FavoritesContext'
import { lineKey } from '../data/menu'
import { formatPrice } from '../common/format'

export default function DishCard({ dish }) {
  const { items, add, setQty } = useCart()
  const { has, toggle } = useFavorites()

  const fav = has(dish.id)
  const plainKey = lineKey(dish.id)
  const plainQty = items.find((i) => i.key === plainKey)?.qty ?? 0
  const href = `/menu/${dish.id}`

  const handleAdd = () => {
    add(dish.id)
    toast.success(`${dish.name} ajouté au panier`)
  }

  return (
    <article className="group flex flex-col overflow-hidden rounded-[2rem] bg-surface shadow-sm ring-1 ring-line/5 transition duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-black/10">
      <div className="relative aspect-[4/3] overflow-hidden">
        <Link to={href} aria-label={`Voir ${dish.name}`} className="block h-full w-full">
          <FoodImage
            src={dish.img}
            alt={dish.name}
            emoji={dish.emoji}
            className="h-full w-full transition duration-700 group-hover:scale-110"
          />
          <span className="absolute left-4 top-4 flex items-center gap-1 rounded-full bg-surface/90 px-3 py-1 text-sm font-semibold backdrop-blur">
            <FiStar className="fill-amber-400 text-amber-400" /> {dish.rating}
          </span>
          <span className="absolute bottom-4 left-4 flex items-center gap-1 rounded-full bg-inverse/70 px-3 py-1 text-xs font-medium text-white backdrop-blur">
            <FiClock /> {dish.time} min
          </span>
          {dish.popular && (
            <span className="absolute bottom-4 right-4 rounded-full bg-brand px-3 py-1 text-xs font-semibold text-white">
              🔥 Populaire
            </span>
          )}
        </Link>

        <button
          type="button"
          onClick={() => toggle(dish.id)}
          aria-pressed={fav}
          aria-label={fav ? `Retirer ${dish.name} des favoris` : `Ajouter ${dish.name} aux favoris`}
          className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-surface/90 backdrop-blur transition hover:scale-110"
        >
          <span key={String(fav)} className={fav ? 'animate-pop' : ''}>
            <FiHeart className={fav ? 'fill-brand text-brand' : ''} />
          </span>
        </button>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-5">
        <h3 className="text-xl font-bold leading-tight">
          <Link to={href} className="hover:text-brand">{dish.name}</Link>
        </h3>
        <p className="line-clamp-2 text-sm text-ink/60">{dish.desc}</p>
        <div className="mt-auto flex items-center justify-between pt-4">
          <span className="font-display text-2xl font-extrabold">{formatPrice(dish.price)}</span>

          {plainQty > 0 ? (
            <div className="animate-pop">
              <QtyStepper qty={plainQty} name={dish.name} onChange={(q) => setQty(plainKey, q)} />
            </div>
          ) : (
            <button
              onClick={handleAdd}
              aria-label={`Ajouter ${dish.name} au panier`}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-inverse text-white transition hover:rotate-90 hover:bg-brand"
            >
              <FiPlus size={20} />
            </button>
          )}
        </div>
      </div>
    </article>
  )
}
