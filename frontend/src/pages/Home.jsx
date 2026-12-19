import { Link } from 'react-router-dom'
import { FiArrowRight, FiClock, FiShield, FiStar, FiTruck } from 'react-icons/fi'
import FoodImage from '../components/FoodImage'
import DishCard from '../components/DishCard'
import { categories, dishes } from '../data/menu'
import { IMG } from '../data/images'
import Reveal from '../components/Reveal'
import Reviews from '../components/Reviews'
import Faq from '../components/Faq'
import usePageTitle from '../common/usePageTitle'

const words = ['Burgers', 'Pizzas', 'Bowls', 'Pâtes', 'Desserts', 'Frais', 'Rapide', 'Gourmand']

const steps = [
  { icon: FiStar, title: 'Choisis ton plat', text: 'Parcours un menu simple, avec de vraies photos et des prix clairs.' },
  { icon: FiClock, title: 'On le prépare', text: 'Cuisiné à la commande par nos chefs, jamais réchauffé.' },
  { icon: FiTruck, title: 'Livré chaud', text: 'Un livreur dédié, un emballage isotherme, et c’est à ta porte.' },
]

export default function Home() {
  usePageTitle()
  const popular = dishes.filter((d) => d.popular).slice(0, 4)
  const tiles = categories.filter((c) => ['burgers', 'pizzas', 'bowls', 'desserts'].includes(c.id))

  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute -left-32 top-0 h-96 w-96 rounded-full bg-brand/20 blur-3xl" />
        <div className="pointer-events-none absolute -right-24 top-40 h-96 w-96 rounded-full bg-amber-300/30 blur-3xl" />

        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-6 pb-20 pt-16 lg:grid-cols-2 lg:pt-24">
          <div className="animate-rise">
            <span className="inline-flex items-center gap-2 rounded-full bg-surface px-4 py-2 text-sm font-semibold shadow-sm ring-1 ring-line/5">
              <span className="h-2 w-2 animate-pulse rounded-full bg-green-500" />
              Livraison en 25 min
            </span>
            <h1 className="mt-6 text-5xl font-extrabold leading-[0.95] sm:text-7xl">
              Le goût du <span className="text-brand">fast</span>,<br />
              la qualité du <span className="italic">frais</span>.
            </h1>
            <p className="mt-6 max-w-md text-lg text-ink/60">
              Des plats généreux, préparés à la commande et livrés chauds. Commande en quelques clics.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/menu" className="group inline-flex items-center gap-2 rounded-full bg-brand px-7 py-4 font-semibold text-white shadow-xl shadow-brand/30 transition hover:bg-brand-dark">
                Voir le menu
                <FiArrowRight className="transition group-hover:translate-x-1" />
              </Link>
              <Link to="/register" className="rounded-full bg-surface px-7 py-4 font-semibold ring-1 ring-line/10 transition hover:bg-sand">
                Créer un compte
              </Link>
            </div>

            <dl className="mt-12 flex gap-10">
              {[['4.9★', 'Note moyenne'], ['25 min', 'Livraison'], ['120+', 'Plats au menu']].map(([v, l]) => (
                <div key={l}>
                  <dt className="font-display text-3xl font-extrabold">{v}</dt>
                  <dd className="text-sm text-ink/50">{l}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="relative animate-rise [animation-delay:150ms]">
            <div className="aspect-[4/5] overflow-hidden rounded-[3rem] shadow-2xl shadow-black/20 lg:rotate-2">
              <FoodImage src={IMG.hero} alt="Un plat gourmand XFoodie" emoji="🍔" className="h-full w-full" />
            </div>

            <div className="absolute -left-4 top-12 animate-float rounded-3xl bg-surface/90 p-4 shadow-xl backdrop-blur sm:-left-10">
              <div className="flex items-center gap-3">
                <div className="h-14 w-14 overflow-hidden rounded-2xl">
                  <FoodImage src={IMG.heroSmall} alt="Pizza" emoji="🍕" className="h-full w-full" />
                </div>
                <div>
                  <p className="font-bold">Margherita</p>
                  <p className="text-sm text-ink/50">⭐ 4.8 · 25 min</p>
                </div>
              </div>
            </div>

            <div className="absolute -right-2 bottom-10 animate-float rounded-3xl bg-inverse p-4 text-white shadow-xl [animation-delay:2s] sm:-right-8">
              <p className="text-xs text-white/50">Commande en route</p>
              <p className="font-display text-2xl font-extrabold">8 min</p>
            </div>
          </div>
        </div>
      </section>

      {/* MARQUEE */}
      <div className="overflow-hidden bg-inverse py-5 text-white">
        <div className="flex w-max animate-marquee gap-10">
          {[...words, ...words].map((w, i) => (
            <span key={i} className="flex items-center gap-10 font-display text-3xl font-extrabold uppercase">
              {w} <span className="text-brand">✦</span>
            </span>
          ))}
        </div>
      </div>

      {/* CATEGORIES */}
      <Reveal>
      <section className="mx-auto max-w-6xl px-6 pt-24">
        <div className="mb-10 flex items-end justify-between">
          <h2 className="text-4xl font-extrabold sm:text-5xl">Qu’est-ce qui te<br />ferait envie ?</h2>
          <Link to="/menu" className="hidden items-center gap-2 font-semibold hover:text-brand sm:flex">
            Tout voir <FiArrowRight />
          </Link>
        </div>

        <div className="grid auto-rows-[180px] grid-cols-2 gap-4 md:grid-cols-4">
          {tiles.map((c, i) => (
            <Link
              key={c.id}
              to={`/menu?cat=${c.id}`}
              className={`group relative overflow-hidden rounded-[2rem] ${i === 0 ? 'col-span-2 row-span-2' : ''} ${i === 3 ? 'col-span-2' : ''}`}
            >
              <FoodImage src={c.img} alt={c.label} emoji={c.emoji} className="h-full w-full transition duration-700 group-hover:scale-110" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 flex items-center justify-between text-white">
                <span className="font-display text-2xl font-extrabold">{c.label}</span>
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/20 backdrop-blur transition group-hover:bg-brand">
                  <FiArrowRight />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>
      </Reveal>

      {/* POPULAIRES */}
      <Reveal>
      <section className="mx-auto max-w-6xl px-6 pt-24">
        <p className="font-semibold text-brand">Les plus commandés</p>
        <h2 className="mb-10 mt-2 text-4xl font-extrabold sm:text-5xl">Les favoris de la semaine</h2>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {popular.map((d) => (
            <DishCard key={d.id} dish={d} />
          ))}
        </div>
      </section>
      </Reveal>

      {/* COMMENT CA MARCHE */}
      <Reveal>
      <section id="about" className="mx-auto grid max-w-6xl items-center gap-12 px-6 pt-24 lg:grid-cols-2">
        <div className="relative">
          <div className="aspect-[5/4] overflow-hidden rounded-[3rem] shadow-2xl shadow-black/15">
            <FoodImage src={IMG.about} alt="Notre cuisine" emoji="👨‍🍳" className="h-full w-full" />
          </div>
          <div className="absolute -bottom-6 right-6 flex items-center gap-3 rounded-3xl bg-surface p-4 shadow-xl">
            <FiShield className="text-2xl text-brand" />
            <p className="text-sm font-semibold">Ingrédients frais<br />sélectionnés chaque jour</p>
          </div>
        </div>

        <div>
          <p className="font-semibold text-brand">Comment ça marche</p>
          <h2 className="mt-2 text-4xl font-extrabold sm:text-5xl">Simple. Rapide. Délicieux.</h2>
          <ul className="mt-8 space-y-6">
            {steps.map(({ icon: Icon, title, text }, i) => (
              <li key={title} className="flex gap-5">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-sand text-xl text-brand">
                  <Icon />
                </span>
                <div>
                  <h3 className="text-xl font-bold">{i + 1}. {title}</h3>
                  <p className="text-ink/60">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>
      </Reveal>

      {/* AVIS */}
      <Reviews />

      {/* FAQ */}
      <Reveal>
      <Faq />
      </Reveal>

      {/* CTA */}
      <Reveal>
      <section className="mx-auto max-w-6xl px-6 pt-24">
        <div className="relative overflow-hidden rounded-[3rem] bg-inverse">
          <FoodImage src={IMG.cta} alt="" emoji="🍽️" className="absolute inset-0 h-full w-full opacity-40" />
          <div className="relative px-8 py-20 text-center text-white sm:py-28">
            <h2 className="mx-auto max-w-2xl text-4xl font-extrabold sm:text-6xl">Une petite faim ? On s’en occupe.</h2>
            <Link to="/menu" className="mt-8 inline-flex items-center gap-2 rounded-full bg-brand px-8 py-4 font-semibold transition hover:bg-brand-dark">
              Commander maintenant <FiArrowRight />
            </Link>
          </div>
        </div>
      </section>
      </Reveal>

    </>
  )
}
