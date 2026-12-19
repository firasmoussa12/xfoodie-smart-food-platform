import { FiStar } from 'react-icons/fi'
import Reveal from './Reveal'

// Exemples : remplace par de vrais avis de tes clients.
const reviews = [
  { name: 'Sarra B.', dish: 'Smash Double Cheese', rating: 5, color: 'bg-rose-200 text-rose-900',
    text: 'Le meilleur burger que j’ai commandé depuis longtemps : chaud, juteux, arrivé en moins de 25 minutes.' },
  { name: 'Karim M.', dish: 'Carbonara Cremosa', rating: 5, color: 'bg-amber-200 text-amber-900',
    text: 'Des pâtes vraiment fraîches et une sauce onctueuse, sans aucune crème. On sent que c’est fait à la minute.' },
  { name: 'Ines T.', dish: 'Salmon Poke', rating: 4, color: 'bg-emerald-200 text-emerald-900',
    text: 'Portions généreuses et ingrédients bien frais. J’ai ajouté un avocat en plus, je ne regrette rien.' },
]

export default function Reviews() {
  return (
    <section aria-labelledby="avis" className="mx-auto max-w-6xl px-6 pt-24">
      <h2 id="avis" className="text-4xl font-extrabold sm:text-5xl">Ils se sont régalés</h2>
      <div className="mt-10 grid gap-6 md:grid-cols-3">
        {reviews.map((r, i) => (
          <Reveal key={r.name} delay={i * 100}>
            <figure className="flex h-full flex-col rounded-[2rem] bg-surface p-7 shadow-sm ring-1 ring-line/5">
              <div className="flex gap-1" role="img" aria-label={`${r.rating} étoiles sur 5`}>
                {Array.from({ length: 5 }, (_, n) => (
                  <FiStar key={n} className={n < r.rating ? 'fill-amber-400 text-amber-400' : 'text-ink/20'} />
                ))}
              </div>
              <blockquote className="mt-4 flex-1 text-lg leading-relaxed">{r.text}</blockquote>
              <figcaption className="mt-6 flex items-center gap-3">
                <span className={`flex h-11 w-11 items-center justify-center rounded-full font-bold ${r.color}`}>
                  {r.name[0]}
                </span>
                <span>
                  <span className="block font-bold">{r.name}</span>
                  <span className="text-sm text-ink/50">a commandé : {r.dish}</span>
                </span>
              </figcaption>
            </figure>
          </Reveal>
        ))}
      </div>
    </section>
  )
}
