import { useState } from 'react'
import toast from 'react-hot-toast'
import { FiMapPin, FiPhone, FiRefreshCw } from 'react-icons/fi'
import api, { errorMessage } from '../../common/api'
import useApi from '../../common/useApi'
import { formatPrice } from '../../common/format'
import { NEXT_STATUS, PAYMENT_LABEL, STATUS_LABEL, STATUS_STYLE, formatDate } from '../../common/status'

const FILTERS = [{ key: '', label: 'Toutes' }, ...Object.entries(STATUS_LABEL).map(([key, label]) => ({ key, label }))]

export default function AdminOrders() {
  const [filter, setFilter] = useState('')
  const [page, setPage] = useState(1)
  const [openId, setOpenId] = useState(null)
  const [busy, setBusy] = useState(null)
  // Les nouvelles commandes apparaissent toutes seules (toutes les 15 s)
  const { data: orders, meta, error, reload: load, setData: setOrders } = useApi('/admin/orders', {
    params: { status: filter || undefined, page },
    pollMs: 15000,
  })

  const changeStatus = async (order, status) => {
    if (status === 'cancelled' && !window.confirm(`Annuler la commande ${order.id} ?`)) return
    setBusy(order.id)
    try {
      const res = await api.patch(`/admin/orders/${order.id}/status`, { status })
      setOrders((list) => list.map((o) => (o.id === order.id ? res.data.data : o)))
      toast.success(`${order.id} → ${STATUS_LABEL[status]}`)
    } catch (e) {
      toast.error(errorMessage(e))
    } finally {
      setBusy(null)
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-4xl font-extrabold">Commandes</h1>
          <p className="mt-1 text-ink/60">Mise à jour automatique toutes les 15 secondes.</p>
        </div>
        <button onClick={load} className="flex items-center gap-2 rounded-full bg-surface px-5 py-2.5 text-sm font-semibold ring-1 ring-line/10 transition hover:bg-sand">
          <FiRefreshCw /> Actualiser
        </button>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => {
              setFilter(f.key)
              setPage(1)
              setOrders(null)
            }}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
              filter === f.key ? 'bg-inverse text-white' : 'bg-surface ring-1 ring-line/10 hover:bg-sand'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {error && <p className="mt-6 rounded-2xl bg-brand/10 p-4 font-semibold text-brand">{error}</p>}
      {!orders && !error && <p className="mt-8 text-ink/60">Chargement…</p>}
      {orders?.length === 0 && <p className="mt-8 rounded-[2rem] bg-surface p-10 text-center text-ink/60 ring-1 ring-line/5">Aucune commande ici.</p>}

      <ul className="mt-6 space-y-4">
        {orders?.map((o) => {
          const next = NEXT_STATUS[o.status]
          const canCancel = !['delivered', 'cancelled'].includes(o.status)
          const open = openId === o.id
          return (
            <li key={o.id} className="rounded-[2rem] bg-surface p-5 shadow-sm ring-1 ring-line/5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button onClick={() => setOpenId(open ? null : o.id)} className="text-left" aria-expanded={open}>
                  <p className="font-display text-xl font-extrabold">{o.id}</p>
                  <p className="text-sm text-ink/60">
                    {formatDate(o.createdAt)} · {o.customer.name} · {o.customer.city}
                  </p>
                </button>
                <div className="flex items-center gap-3">
                  <span className={`rounded-full px-3 py-1 text-sm font-semibold ${STATUS_STYLE[o.status]}`}>{STATUS_LABEL[o.status]}</span>
                  <span className="text-lg font-bold">{formatPrice(o.total)}</span>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {next && (
                  <button
                    disabled={busy === o.id}
                    onClick={() => changeStatus(o, next.to)}
                    className="rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-dark disabled:opacity-60"
                  >
                    {next.label}
                  </button>
                )}
                {canCancel && (
                  <button
                    disabled={busy === o.id}
                    onClick={() => changeStatus(o, 'cancelled')}
                    className="rounded-full bg-sand px-5 py-2.5 text-sm font-semibold transition hover:bg-brand/10 hover:text-brand disabled:opacity-60"
                  >
                    Annuler
                  </button>
                )}
                <button onClick={() => setOpenId(open ? null : o.id)} className="rounded-full px-4 py-2.5 text-sm font-semibold text-ink/60 hover:text-ink">
                  {open ? 'Masquer les détails' : 'Voir les détails'}
                </button>
              </div>

              {open && (
                <div className="mt-5 grid gap-6 border-t border-line/10 pt-5 md:grid-cols-2">
                  <div className="space-y-2 text-sm">
                    <p className="flex items-center gap-2 font-semibold"><FiPhone /> <a href={`tel:${o.customer.phone}`} className="text-brand">{o.customer.phone}</a></p>
                    <p className="flex items-start gap-2"><FiMapPin className="mt-0.5 shrink-0" /> {o.customer.address}, {o.customer.city}</p>
                    {o.notes && <p className="rounded-2xl bg-sand p-3">📝 {o.notes}</p>}
                    <p className="text-ink/60">
                      Paiement : {PAYMENT_LABEL[o.paymentStatus] ?? o.paymentStatus}
                      {o.promo && <> · Code {o.promo}</>}
                    </p>
                  </div>
                  <div>
                    <ul className="space-y-2 text-sm">
                      {o.lines.map((l, i) => (
                        <li key={i}>
                          <div className="flex justify-between gap-3">
                            <span>{l.qty} × {l.name}</span>
                            <span>{formatPrice(l.lineTotal)}</span>
                          </div>
                          {l.options && <p className="text-xs text-ink/50">{l.options}</p>}
                        </li>
                      ))}
                    </ul>
                    <div className="mt-3 space-y-1 border-t border-line/10 pt-3 text-sm text-ink/70">
                      {o.discount > 0 && <div className="flex justify-between"><span>Réduction</span><span>-{formatPrice(o.discount)}</span></div>}
                      <div className="flex justify-between"><span>Livraison</span><span>{o.delivery === 0 ? 'Offerte' : formatPrice(o.delivery)}</span></div>
                      <div className="flex justify-between font-bold text-ink"><span>Total</span><span>{formatPrice(o.total)}</span></div>
                    </div>
                  </div>
                </div>
              )}
            </li>
          )
        })}
      </ul>

      {meta && meta.last_page > 1 && (
        <div className="mt-8 flex items-center justify-center gap-4">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded-full bg-surface px-5 py-2.5 text-sm font-semibold ring-1 ring-line/10 disabled:opacity-40">← Précédent</button>
          <span className="text-sm text-ink/60">Page {meta.current_page} / {meta.last_page}</span>
          <button disabled={page >= meta.last_page} onClick={() => setPage(page + 1)} className="rounded-full bg-surface px-5 py-2.5 text-sm font-semibold ring-1 ring-line/10 disabled:opacity-40">Suivant →</button>
        </div>
      )}
    </div>
  )
}
