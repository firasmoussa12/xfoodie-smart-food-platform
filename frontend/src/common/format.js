// Prix en dinars tunisiens (DT). 1 DT = 1000 millimes.
// "17,500 DT" quand il y a des millimes, "12 DT" quand le compte est rond.
export const formatPrice = (n) => {
  const millimes = Math.round(n * 1000)
  const round = millimes % 1000 === 0
  const num = new Intl.NumberFormat('fr-FR', {
    minimumFractionDigits: round ? 0 : 3,
    maximumFractionDigits: round ? 0 : 3,
  }).format(millimes / 1000)
  return `${num}\u00A0DT`
}

// Règles de livraison (en DT) : remplacées au démarrage par celles du serveur (GET /api/settings).
export const shop = { deliveryFee: 4, freeDeliveryFrom: 60 }

// "+ Fromage en plus · Sans pickles" : résumé des options d'une ligne du panier
export const describeOptions = (item) =>
  [...item.extras.map((e) => `+ ${e.label}`), ...item.removed.map((r) => `Sans ${r.toLowerCase()}`)].join(' · ')
