import { useEffect } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
// icônes de la page (FiAlertCircle retirée : elle servait à l'encadré de paiement par carte)
import { FiArrowRight, FiCheck, FiCheckCircle, FiClock, FiInbox, FiTruck, FiXCircle } from 'react-icons/fi'
import { fireConfetti } from '../common/confetti'
import { formatPrice } from '../common/format'
import useOrder from '../common/useOrder'
import usePageTitle from '../common/usePageTitle'
import NotFound from './NotFound'

// Suivi en direct : `order.stage` (0 à 3) vient du serveur et change quand l'équipe
// fait avancer la commande dans l'espace admin. La page se rafraîchit toute seule.
const STAGES = [
  { icon: FiInbox, title: 'Commande reçue', text: 'Le restaurant a bien reçu ta commande.' },
  { icon: FiClock, title: 'En cuisine', text: 'Tes plats sont préparés à la minute.' },
  { icon: FiTruck, title: 'En route', text: 'Ton livreur arrive, garde ton téléphone près de toi.' },
  { icon: FiCheckCircle, title: 'Livrée', text: 'Bon appétit !' },
]

const PAYMENT_LABEL = {
  paid: 'payée en ligne ✓',
  cash_on_delivery: 'espèces à la livraison',
  pending: 'en attente de paiement',
  failed: 'paiement refusé, à refaire',
}

export default function Order() {
  const { id } = useParams()
  const { order, status } = useOrder(id, { pollMs: 8000 })

  if (status === 'loading') return <p className="px-6 py-28 text-center text-ink/60">Chargement de ta commande…</p>
  if (status === 'notfound') return <NotFound title="Commande introuvable" text="Cette référence de commande n’existe pas." />
  if (status === 'error' && !order) {
    return <p className="px-6 py-28 text-center text-ink/60">Impossible de charger la commande. Vérifie que le serveur tourne, puis recharge la page.</p>
  }
  return <OrderView order={order} />
}

function OrderView({ order }) {
  usePageTitle(`Commande ${order.id}`)
  const { state } = useLocation()

  useEffect(() => {
    if (state?.fresh) fireConfetti()
  }, [state])

  const needsPayment = order.status === 'pending_payment'
  const cancelled = order.status === 'cancelled'
  const current = needsPayment || cancelled ? -1 : order.stage
  const done = current === STAGES.length - 1

  return (
    <section className="mx-auto max-w-4xl px-6 pt-16">
      <p className="font-semibold text-brand">Commande {order.id}</p>
      <h1 className="mt-2 text-4xl font-extrabold sm:text-5xl">
        {cancelled ? 'Commande annulée' : needsPayment ? 'Il ne manque que le paiement' : done ? 'Ta commande est arrivée !' : 'Merci, on s’en occupe !'}
      </h1>
      <p className="mt-3 text-ink/60">
        Livraison à {order.customer.address}, {order.customer.city}.
      </p>

      {cancelled && (
        <div className="mt-6 flex items-center gap-3 rounded-2xl bg-brand/10 p-5 font-semibold text-brand">
          <FiXCircle className="shrink-0" /> Cette commande a été annulée. Contacte-nous si tu as une question.
        </div>
      )}

      {/* (encadré "Payer par carte" avec le lien vers /pay supprimé : plus de paiement par carte) */}

      <div className="mt-10 grid gap-8 md:grid-cols-[1.2fr_1fr]">
        <ol className="rounded-[2rem] bg-surface p-8 shadow-sm ring-1 ring-line/5" aria-label="Étapes de la commande">
          {STAGES.map(({ icon: Icon, title, text }, i) => {
            const reached = i <= current
            return (
              <li key={title} className="relative flex gap-5 pb-8 last:pb-0" aria-current={i === current ? 'step' : undefined}>
                {i < STAGES.length - 1 && (
                  <span
                    aria-hidden="true"
                    className={`absolute left-6 top-12 h-[calc(100%-3rem)] w-0.5 -translate-x-1/2 ${i < current ? 'bg-brand' : 'bg-line/10'}`}
                  />
                )}
                <span
                  className={`relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-xl transition ${
                    reached ? 'bg-brand text-white' : 'bg-sand text-ink/40'
                  } ${i === current && !done ? 'animate-pop' : ''}`}
                >
                  {i < current ? <FiCheck /> : <Icon />}
                </span>
                <div className={reached ? '' : 'opacity-40'}>
                  <h2 className="text-xl font-bold">{title}</h2>
                  <p className="text-ink/60">{text}</p>
                </div>
              </li>
            )
          })}
          <p className="mt-8 rounded-2xl bg-sand p-3 text-sm text-ink/60">
            Le suivi se met à jour automatiquement, pas besoin de recharger la page.
          </p>
        </ol>

        <aside className="h-fit rounded-[2rem] bg-inverse p-8 text-white">
          <h2 className="text-2xl font-extrabold">Récapitulatif</h2>
          <ul className="mt-5 space-y-3 text-white/70">
            {order.lines.map((l, i) => (
              <li key={i}>
                <div className="flex justify-between gap-3">
                  <span className="truncate">{l.qty} × {l.name}</span>
                  <span>{formatPrice(l.lineTotal)}</span>
                </div>
                {l.options && <p className="text-xs text-white/40">{l.options}</p>}
              </li>
            ))}
          </ul>
          <div className="mt-5 space-y-2 border-t border-white/10 pt-5 text-white/70">
            {order.discount > 0 && (
              <div className="flex justify-between text-emerald-300"><span>Réduction</span><span>-{formatPrice(order.discount)}</span></div>
            )}
            <div className="flex justify-between"><span>Livraison</span><span>{order.delivery === 0 ? 'Offerte' : formatPrice(order.delivery)}</span></div>
          </div>
          <div className="mt-5 flex items-end justify-between border-t border-white/10 pt-5">
            <span>Total</span>
            <span className="font-display text-3xl font-extrabold">{formatPrice(order.total)}</span>
          </div>
          <p className="mt-4 text-sm text-white/50">Paiement : {PAYMENT_LABEL[order.paymentStatus] ?? order.paymentStatus}</p>
        </aside>
      </div>

      <Link to="/menu" className="mt-10 inline-flex items-center gap-2 font-semibold hover:text-brand">
        Commander autre chose <FiArrowRight />
      </Link>
    </section>
  )
}
