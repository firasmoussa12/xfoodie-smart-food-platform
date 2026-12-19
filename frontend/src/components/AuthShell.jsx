import FoodImage from './FoodImage'
import { IMG } from '../data/images'

// Mise en page partagée Login / Register : image plein côté + formulaire.
export default function AuthShell({ title, subtitle, notice, children }) {
  return (
    <section className="mx-auto grid max-w-6xl gap-0 px-6 pt-12 lg:grid-cols-2">
      <div className="relative hidden overflow-hidden rounded-l-[3rem] lg:block">
        <FoodImage src={IMG.auth} alt="" emoji="🍢" className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
        <p className="absolute bottom-10 left-10 right-10 font-display text-4xl font-extrabold leading-tight text-white">
          Ton prochain plat préféré t’attend.
        </p>
      </div>
      <div className="rounded-[3rem] bg-surface p-8 shadow-xl shadow-black/5 ring-1 ring-line/5 sm:p-12 lg:rounded-l-none lg:rounded-r-[3rem]">
        <h1 className="text-4xl font-extrabold">{title}</h1>
        <p className="mb-8 mt-2 text-ink/60">{subtitle}</p>
        {notice && (
          <p role="status" className="-mt-4 mb-6 rounded-2xl bg-amber-100 p-4 text-sm font-semibold text-amber-950">
            🔒 {notice}
          </p>
        )}
        {children}
      </div>
    </section>
  )
}
