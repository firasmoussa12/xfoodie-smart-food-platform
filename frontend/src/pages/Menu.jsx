import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { FiSearch } from 'react-icons/fi'
import DishCard from '../components/DishCard'
import { categories, dishes } from '../data/menu'
import usePageTitle from '../common/usePageTitle'

const SORTS = [
  { id: 'reco', label: 'Recommandés' },
  { id: 'price-asc', label: 'Prix croissant' },
  { id: 'price-desc', label: 'Prix décroissant' },
  { id: 'rating', label: 'Mieux notés' },
  { id: 'time', label: 'Plus rapides' },
]

const FILTERS = [
  { id: 'popular', label: '🔥 Populaires', test: (d) => d.popular },
  { id: 'fast', label: '⚡ 15 min ou moins', test: (d) => d.time <= 15 },
  { id: 'top', label: '⭐ 4,8 et plus', test: (d) => d.rating >= 4.8 },
]

// "pâtes" et "pates" doivent donner le même résultat
const normalize = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')

export default function Menu() {
  usePageTitle('Menu')
  const [params, setParams] = useSearchParams()
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState('reco')
  const [filters, setFilters] = useState([])
  const active = params.get('cat') || 'all'

  const filtered = useMemo(() => {
    const q = normalize(query.trim())
    const tests = FILTERS.filter((f) => filters.includes(f.id)).map((f) => f.test)
    const list = dishes.filter(
      (d) =>
        (active === 'all' || d.category === active) &&
        (!q || normalize(d.name).includes(q) || normalize(d.desc).includes(q)) &&
        tests.every((t) => t(d)),
    )
    const sorters = {
      'price-asc': (a, b) => a.price - b.price,
      'price-desc': (a, b) => b.price - a.price,
      rating: (a, b) => b.rating - a.rating,
      time: (a, b) => a.time - b.time,
    }
    return sorters[sort] ? [...list].sort(sorters[sort]) : list
  }, [active, query, sort, filters])

  const setCat = (id) => (id === 'all' ? setParams({}) : setParams({ cat: id }))
  const toggleFilter = (id) => setFilters((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id]))
  const reset = () => {
    setQuery('')
    setFilters([])
    setSort('reco')
    setParams({})
  }

  const pill = (isActive) =>
    `whitespace-nowrap rounded-full px-5 py-2.5 text-sm font-semibold transition ${
      isActive ? 'bg-inverse text-white' : 'bg-surface ring-1 ring-line/10 hover:bg-sand'
    }`

  return (
    <section className="mx-auto max-w-6xl px-6 pb-8 pt-16">
      <p className="font-semibold text-brand">Notre carte</p>
      <h1 className="mt-2 text-5xl font-extrabold sm:text-6xl">Le menu</h1>

      <div className="mt-10 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="-mx-6 flex gap-2 overflow-x-auto px-6 pb-1 lg:mx-0 lg:px-0">
          <button className={pill(active === 'all')} onClick={() => setCat('all')}>Tout</button>
          {categories.map((c) => (
            <button key={c.id} className={pill(active === c.id)} onClick={() => setCat(c.id)}>
              {c.emoji} {c.label}
            </button>
          ))}
        </div>

        <label className="relative block lg:w-72">
          <span className="sr-only">Rechercher un plat</span>
          <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-ink/40" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher un plat…"
            className="w-full rounded-full bg-surface py-3 pl-11 pr-4 ring-1 ring-line/10 outline-none transition focus:ring-2 focus:ring-brand"
          />
        </label>
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              aria-pressed={filters.includes(f.id)}
              onClick={() => toggleFilter(f.id)}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                filters.includes(f.id) ? 'bg-brand text-white' : 'bg-sand hover:bg-line/10'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <label className="flex items-center gap-2 text-sm text-ink/60">
          Trier par
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="rounded-full bg-surface px-4 py-2 font-semibold text-ink ring-1 ring-line/10 outline-none focus:ring-2 focus:ring-brand"
          >
            {SORTS.map((s) => (
              <option key={s.id} value={s.id}>{s.label}</option>
            ))}
          </select>
        </label>
      </div>

      <p className="mt-6 text-sm text-ink/50" aria-live="polite">
        {filtered.length} plat{filtered.length > 1 ? 's' : ''}
      </p>

      {filtered.length === 0 ? (
        <div className="py-20 text-center">
          <p className="text-ink/50">Aucun plat ne correspond à ta recherche 🤷</p>
          <button onClick={reset} className="mt-4 rounded-full bg-brand px-6 py-3 font-semibold text-white transition hover:bg-brand-dark">
            Réinitialiser les filtres
          </button>
        </div>
      ) : (
        <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((d) => (
            <DishCard key={d.id} dish={d} />
          ))}
        </div>
      )}
    </section>
  )
}
