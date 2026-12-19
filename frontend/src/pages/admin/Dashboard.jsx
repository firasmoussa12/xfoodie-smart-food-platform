import { Link } from 'react-router-dom'
import useApi from '../../common/useApi'
import { formatPrice } from '../../common/format'
import { STATUS_LABEL, STATUS_STYLE } from '../../common/status'

function Stat({ label, value, hint, accent }) {
  return (
    <div className="rounded-[2rem] bg-surface p-6 shadow-sm ring-1 ring-line/5">
      <p className="text-sm font-semibold text-ink/60">{label}</p>
      <p className={`mt-2 font-display text-4xl font-extrabold ${accent ? 'text-brand' : ''}`}>{value}</p>
      {hint && <p className="mt-1 text-sm text-ink/50">{hint}</p>}
    </div>
  )
}

export default function Dashboard() {
  const { data: stats, error } = useApi('/admin/stats')

  if (error) return <p className="rounded-2xl bg-brand/10 p-4 font-semibold text-brand">{error}</p>
  if (!stats) return <p className="text-ink/60">Chargement…</p>

  const max = Math.max(1, ...stats.last7Days.map((d) => d.revenue))

  return (
    <div>
      <h1 className="text-4xl font-extrabold">Tableau de bord</h1>
      <p className="mt-1 text-ink/60">Vue d’ensemble de ton restaurant.</p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Commandes aujourd’hui" value={stats.today.orders} hint={formatPrice(stats.today.revenue)} accent />
        <Stat label="À traiter maintenant" value={stats.toProcess} hint="confirmées, en cuisine ou en route" />
        <Stat label="Chiffre d’affaires total" value={formatPrice(stats.allTime.revenue)} hint={`${stats.allTime.orders} commande(s)`} />
        <Stat label="Clients inscrits" value={stats.counts.customers} hint={`${stats.counts.subscribers} abonné(s) newsletter`} />
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <section className="rounded-[2rem] bg-surface p-6 shadow-sm ring-1 ring-line/5">
          <h2 className="text-xl font-extrabold">7 derniers jours</h2>
          <div className="mt-6 flex h-48 items-end gap-3" role="img" aria-label="Chiffre d’affaires des 7 derniers jours">
            {stats.last7Days.map((d) => (
              <div key={d.date} className="flex flex-1 flex-col items-center justify-end gap-2">
                <span className="text-xs font-semibold text-ink/60">{d.revenue > 0 ? formatPrice(d.revenue) : ''}</span>
                <div
                  className="w-full rounded-t-xl bg-brand transition-all"
                  style={{ height: `${Math.max(4, (d.revenue / max) * 100)}%`, opacity: d.revenue > 0 ? 1 : 0.2 }}
                  title={`${d.orders} commande(s)`}
                />
                <span className="text-xs text-ink/60">{d.label}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-[2rem] bg-surface p-6 shadow-sm ring-1 ring-line/5">
          <h2 className="text-xl font-extrabold">Plats les plus vendus</h2>
          {stats.topDishes.length === 0 ? (
            <p className="mt-4 text-ink/60">Pas encore de ventes.</p>
          ) : (
            <ol className="mt-4 space-y-3">
              {stats.topDishes.map((d, i) => (
                <li key={d.name} className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-sand text-sm font-bold">{i + 1}</span>
                    {d.name}
                  </span>
                  <span className="text-sm font-semibold text-ink/60">{d.qty} vendu(s)</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      <section className="mt-6 rounded-[2rem] bg-surface p-6 shadow-sm ring-1 ring-line/5">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-extrabold">Commandes par statut</h2>
          <Link to="/admin/orders" className="text-sm font-semibold text-brand">Gérer les commandes →</Link>
        </div>
        <div className="mt-4 flex flex-wrap gap-3">
          {Object.entries(STATUS_LABEL).map(([key, label]) => (
            <span key={key} className={`rounded-full px-4 py-2 text-sm font-semibold ${STATUS_STYLE[key]}`}>
              {label} · {stats.byStatus[key] ?? 0}
            </span>
          ))}
        </div>
      </section>
    </div>
  )
}
