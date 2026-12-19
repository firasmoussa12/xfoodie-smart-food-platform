import { Link } from 'react-router-dom'
import { FiArrowRight } from 'react-icons/fi'
import usePageTitle from '../common/usePageTitle'

export default function NotFound({ title = 'Cette page n’existe pas', text = 'Le lien est peut-être cassé, ou la page a été déplacée.' }) {
  usePageTitle('Page introuvable')

  return (
    <section className="mx-auto max-w-xl px-6 py-24 text-center">
      <div className="mx-auto flex h-32 w-32 animate-wobble items-center justify-center rounded-full bg-sand text-6xl" aria-hidden="true">
        🍽️
      </div>
      <p className="mt-8 font-display text-7xl font-extrabold text-brand">404</p>
      <h1 className="mt-2 text-3xl font-extrabold">{title}</h1>
      <p className="mt-3 text-ink/60">{text}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/menu" className="inline-flex items-center gap-2 rounded-full bg-brand px-7 py-4 font-semibold text-white transition hover:bg-brand-dark">
          Voir le menu <FiArrowRight />
        </Link>
        <Link to="/" className="rounded-full bg-surface px-7 py-4 font-semibold ring-1 ring-line/10 transition hover:bg-sand">
          Retour à l’accueil
        </Link>
      </div>
    </section>
  )
}
