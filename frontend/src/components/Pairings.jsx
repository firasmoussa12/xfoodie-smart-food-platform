import { FiPlus } from 'react-icons/fi'
import toast from 'react-hot-toast'
import FoodImage from './FoodImage'
import { useCart } from '../context/CartContext'
import { dishes } from '../data/menu'
import { formatPrice } from '../common/format'

// "Ça va bien avec…" : boisson ou dessert à ajouter en un clic.
export default function Pairings({ title = 'Ça va bien avec…', limit = 3 }) {
  const { items, add } = useCart()
  const inCart = new Set(items.map((i) => i.id))
  const hasDrink = items.some((i) => i.category === 'boissons')
  const preferred = hasDrink ? 'desserts' : 'boissons'

  const picks = dishes
    .filter((d) => (d.category === 'boissons' || d.category === 'desserts') && !inCart.has(d.id))
    .sort((a, b) => (a.category === preferred ? 0 : 1) - (b.category === preferred ? 0 : 1))
    .slice(0, limit)

  if (picks.length === 0) return null

  return (
    <section aria-label={title} className="mt-10">
      <h2 className="text-2xl font-extrabold">{title}</h2>
      <ul className="mt-4 grid gap-3 sm:grid-cols-3">
        {picks.map((d) => (
          <li key={d.id} className="flex items-center gap-3 rounded-3xl bg-surface p-3 shadow-sm ring-1 ring-line/5">
            <FoodImage src={d.img} alt="" emoji={d.emoji} className="h-16 w-16 shrink-0 rounded-2xl" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold">{d.name}</p>
              <p className="text-sm text-ink/60">{formatPrice(d.price)}</p>
            </div>
            <button
              onClick={() => {
                add(d.id)
                toast.success(`${d.name} ajouté au panier`)
              }}
              aria-label={`Ajouter ${d.name} au panier`}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-inverse text-white transition hover:rotate-90 hover:bg-brand"
            >
              <FiPlus />
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
