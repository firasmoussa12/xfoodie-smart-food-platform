import { formatPrice, shop } from '../common/format'

// Barre de progression vers la livraison offerte.
export default function FreeDeliveryBar({ subtotal, onDark = false }) {
  const missing = Math.max(0, shop.freeDeliveryFrom - subtotal)
  const pct = Math.min(100, (subtotal / shop.freeDeliveryFrom) * 100)

  return (
    <div>
      <p className="text-sm font-semibold">
        {missing > 0 ? (
          <>Plus que <b className="text-brand">{formatPrice(missing)}</b> pour la livraison offerte 🚚</>
        ) : (
          'Livraison offerte 🎉'
        )}
      </p>
      <div
        role="progressbar"
        aria-label="Progression vers la livraison offerte"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pct)}
        className={`mt-2 h-2.5 overflow-hidden rounded-full ${onDark ? 'bg-white/15' : 'bg-line/10'}`}
      >
        <div className="h-full rounded-full bg-brand transition-[width] duration-500" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}
