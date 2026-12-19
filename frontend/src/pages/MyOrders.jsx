import { Link } from 'react-router-dom'
import { FiArrowRight } from 'react-icons/fi'
import useApi from '../common/useApi'
import { formatPrice } from '../common/format'
import { STATUS_LABEL, STATUS_STYLE, formatDate } from '../common/status'
import usePageTitle from '../common/usePageTitle'

export default function MyOrders() {
  usePageTitle('Mes commandes')
  const { data: orders, error } = useApi('/orders')

  return (
    <section className="mx-auto max-w-3xl px-6 pt-16">
      <h1 className="text-5xl font-extrabold">Mes commandes</h1>

      {error && <p className="mt-8 rounded-2xl bg-brand/10 p-4 font-semibold text-brand">{error}</p>}
      {!orders && !error && <p className="mt-8 text-ink/60">Chargement…</p>}

      {orders?.length === 0 && (
        <div className="mt-10 rounded-[2rem] bg-surface p-10 text-center ring-1 ring-line/5">
          <p className="text-xl font-bold">Tu n’as pas encore commandé</p>
          <Link to="/menu" className="mt-4 inline-flex items-center gap-2 font-semibold text-brand">
            Voir le menu <FiArrowRight />
          </Link>
        </div>
      )}

      <ul className="mt-10 space-y-4">
        {orders?.map((o) => (
          <li key={o.id}>
            <Link
              to={`/order/${o.id}`}
              className="flex flex-wrap items-center justify-between gap-3 rounded-[2rem] bg-surface p-6 shadow-sm ring-1 ring-line/5 transition hover:ring-brand"
            >
              <div>
                <p className="font-display text-lg font-extrabold">{o.id}</p>
                <p className="text-sm text-ink/60">
                  {formatDate(o.createdAt)} · {o.lines.reduce((s, l) => s + l.qty, 0)} article(s)
                </p>
              </div>
              <div className="flex items-center gap-4">
                <span className={`rounded-full px-3 py-1 text-sm font-semibold ${STATUS_STYLE[o.status]}`}>
                  {STATUS_LABEL[o.status]}
                </span>
                <span className="font-bold">{formatPrice(o.total)}</span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
