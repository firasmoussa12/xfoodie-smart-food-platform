import { FiChevronDown } from 'react-icons/fi'
import { formatPrice, shop } from '../common/format'

// Adapte les réponses à ton vrai fonctionnement.
const getQuestions = () => [
  { q: 'Combien de temps pour être livré ?', a: 'En moyenne 25 minutes, selon ta distance et l’affluence. Le temps de préparation de chaque plat est indiqué sur sa fiche.' },
  { q: 'À partir de quel montant la livraison est-elle offerte ?', a: `Dès ${formatPrice(shop.freeDeliveryFrom)} de commande. En dessous, les frais de livraison sont affichés dans ton panier avant de payer.` },
  { q: 'Quels moyens de paiement acceptez-vous ?', a: 'Tu peux payer en espèces à la livraison, ou par carte bancaire en ligne (paiement sécurisé : on ne voit ni ne garde jamais ton numéro de carte).' },
  { q: 'J’ai une allergie, comment savoir ce que contient un plat ?', a: 'Chaque fiche plat liste les ingrédients et les allergènes. En cas de doute, indique-le dans les instructions de livraison ou contacte-nous avant de commander.' },
  { q: 'Faut-il un compte pour commander ?', a: 'Tu peux parcourir le menu et remplir ton panier librement. Pour commander, il faut un compte (gratuit, 30 secondes) : c’est ce qui te permet de suivre ta commande et de retrouver ton historique.' },
  { q: 'Comment utiliser un code promo ?', a: 'Saisis-le dans ton panier, sous le récapitulatif. Essaie BIENVENUE10 pour 10 % sur ta première commande.' },
  { q: 'Puis-je modifier ou annuler ma commande ?', a: 'Tant que ta commande n’est pas passée en cuisine, contacte-nous et on s’en occupe. Ensuite, les plats sont déjà en préparation.' },
]

export default function Faq() {
  return (
    <section aria-labelledby="faq" className="mx-auto grid max-w-6xl gap-10 px-6 pt-24 lg:grid-cols-[1fr_1.6fr]">
      <div>
        <h2 id="faq" className="text-4xl font-extrabold sm:text-5xl">Des questions ?</h2>
        <p className="mt-3 max-w-xs text-ink/60">Les réponses aux questions qu’on nous pose le plus souvent.</p>
      </div>

      <div className="space-y-3">
        {getQuestions().map(({ q, a }) => (
          <details key={q} className="group rounded-3xl bg-surface px-6 py-5 shadow-sm ring-1 ring-line/5">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold [&::-webkit-details-marker]:hidden">
              {q}
              <FiChevronDown className="shrink-0 transition group-open:rotate-180" />
            </summary>
            <p className="mt-3 text-ink/60">{a}</p>
          </details>
        ))}
      </div>
    </section>
  )
}
