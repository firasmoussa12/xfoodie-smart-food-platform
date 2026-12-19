// Libellés et couleurs des statuts de commande (partagés entre le site et l'admin)
export const STATUS_LABEL = {
  pending_payment: 'Paiement en attente',
  confirmed: 'Confirmée',
  preparing: 'En cuisine',
  on_the_way: 'En route',
  delivered: 'Livrée',
  cancelled: 'Annulée',
}

export const STATUS_STYLE = {
  pending_payment: 'bg-amber-100 text-amber-900',
  confirmed: 'bg-sky-100 text-sky-900',
  preparing: 'bg-orange-100 text-orange-900',
  on_the_way: 'bg-violet-100 text-violet-900',
  delivered: 'bg-emerald-100 text-emerald-900',
  cancelled: 'bg-rose-100 text-rose-900',
}

// Étape suivante "normale" d'une commande (le bouton principal dans l'admin)
export const NEXT_STATUS = {
  confirmed: { to: 'preparing', label: 'Lancer la préparation' },
  preparing: { to: 'on_the_way', label: 'Envoyer le livreur' },
  on_the_way: { to: 'delivered', label: 'Marquer livrée' },
}

export const PAYMENT_LABEL = {
  paid: 'Payée en ligne',
  cash_on_delivery: 'Espèces à la livraison',
  pending: 'Paiement en attente',
  failed: 'Paiement refusé',
  cancelled: 'Paiement annulé',
}

export const formatDate = (iso) =>
  iso
    ? new Date(iso).toLocaleString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
    : '—'
