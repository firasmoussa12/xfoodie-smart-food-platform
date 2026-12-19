import { Link } from 'react-router-dom'
import { FiArrowRight, FiHeart } from 'react-icons/fi'
import DishCard from '../components/DishCard'
import { useFavorites } from '../context/FavoritesContext'
import { dishes } from '../data/menu'
import usePageTitle from '../common/usePageTitle'

export default function Favorites() {
  usePageTitle('Mes favoris')
  const { ids } = useFavorites()
  const favorites = dishes.filter((d) => ids.includes(d.id))

  if (favorites.length === 0) {
    return (
      <section className="mx-auto max-w-xl px-6 py-28 text-center">
        <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-sand text-4xl text-brand">
          <FiHeart />
        </div>
        <h1 className="mt-8 text-4xl font-extrabold">Pas encore de favoris</h1>
        <p className="mt-3 text-ink/60">Touche le cœur d’un plat pour le retrouver ici en un clin d’œil.</p>
        <Link to="/menu" className="mt-8 inline-flex items-center gap-2 rounded-full bg-brand px-7 py-4 font-semibold text-white transition hover:bg-brand-dark">
          Découvrir le menu <FiArrowRight />
        </Link>
      </section>
    )
  }

  return (
    <section className="mx-auto max-w-6xl px-6 pt-16">
      <h1 className="text-5xl font-extrabold">Mes favoris</h1>
      <p className="mt-2 text-ink/60">{favorites.length} plat{favorites.length > 1 ? 's' : ''} que tu adores.</p>
      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {favorites.map((d) => (
          <DishCard key={d.id} dish={d} />
        ))}
      </div>
    </section>
  )
}
