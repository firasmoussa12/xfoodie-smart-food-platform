import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form' // gestion du formulaire (useWatch retiré, il ne servait qu'au choix de la carte)
import toast from 'react-hot-toast'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import { describeOptions, formatPrice } from '../common/format'
import api, { errorMessage } from '../common/api'
import usePageTitle from '../common/usePageTitle'
import { phoneOk } from '../common/validation'

const field = 'w-full rounded-2xl bg-surface px-4 py-3.5 ring-1 ring-line/10 outline-none transition focus:ring-2 focus:ring-brand'

const CITIES = ['Tunis', 'Ariana', 'La Marsa', 'La Soukra', 'Ben Arous', 'Manouba', 'Nabeul', 'Hammamet', 'Bizerte', 'Sousse', 'Monastir', 'Sfax']

// Liste des modes de paiement proposés au client
const PAYMENTS = [
  { id: 'cash', icon: '💵', label: 'Espèces à la livraison', hint: 'Tu paies ton livreur à la porte' }, // seul mode de paiement disponible
  // (option "Carte bancaire en ligne" supprimée)
]

export default function Checkout() {
  usePageTitle('Commande')
  const cart = useCart()
  const { items, promo, clear, removePromo } = cart
  const { user } = useAuth()
  const navigate = useNavigate()
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ // formulaire de commande (control retiré : il servait à surveiller le choix carte/espèces)
    defaultValues: { payment: 'cash', city: 'Tunis', name: user?.name ?? '' }, // "cash" (espèces) coché par défaut
  }) // fin de la configuration du formulaire
  // (useWatch sur "payment" supprimé : il n'y a plus de choix carte à surveiller)

  // Ce qu'on envoie au serveur : uniquement des identifiants, des options et des quantités
  const body = useMemo(
    () => ({
      promo: promo || null,
      items: items.map((i) => ({ dish_id: i.id, qty: i.qty, extras: i.extras.map((e) => e.id), removed: i.removed })),
    }),
    [items, promo],
  )

  // Totaux recalculés par Laravel (prix de la base de données) : c'est ce montant qui sera payé
  const [quote, setQuote] = useState(null)
  const [quoteError, setQuoteError] = useState('')
  useEffect(() => {
    if (body.items.length === 0) return
    let alive = true
    api
      .post('/quote', body)
      .then((res) => {
        if (!alive) return
        setQuote(res.data.data)
        setQuoteError('')
      })
      .catch((e) => {
        if (!alive) return
        if (e.response?.data?.errors?.promo) {
          removePromo()
          toast.error('Ton code promo n’est plus valide, il a été retiré.')
        } else {
          setQuoteError(errorMessage(e))
        }
      })
    return () => {
      alive = false
    }
  }, [body, removePromo])

  const { subtotal, discount, delivery, total } = quote ?? cart

  if (items.length === 0) {
    return (
      <section className="mx-auto max-w-xl px-6 py-28 text-center">
        <h1 className="text-4xl font-extrabold">Rien à payer pour l’instant</h1>
        <Link to="/menu" className="mt-6 inline-block font-semibold text-brand">Retour au menu →</Link>
      </section>
    )
  }

  const onSubmit = async (data) => {
    try {
      // Le serveur recalcule les prix : on n'envoie que les identifiants et les options
      const res = await api.post('/orders', {
        ...body,
        name: data.name.trim(),
        phone: data.phone.replace(/\s/g, ''),
        address: data.address.trim(),
        city: data.city.trim(),
        notes: data.notes?.trim() || null,
        payment: data.payment,
      })
      const order = res.data.data // la commande créée renvoyée par Laravel
      clear() // on vide le panier une fois la commande enregistrée

      toast.success('Commande confirmée, bon appétit ! 🎉') // message de succès (paiement en espèces uniquement)
      navigate(`/order/${order.id}`, { state: { fresh: true } }) // on va directement au suivi de la commande
    } catch (e) {
      toast.error(errorMessage(e))
    }
  }

  // (fonction goToPayment supprimée : elle redirigeait vers la page de paiement par carte)

  const err = (name) => errors[name] && <p className="mt-1 text-sm text-brand">{errors[name].message}</p>

  return (
    <section className="mx-auto max-w-6xl px-6 pt-16">
      <h1 className="text-5xl font-extrabold">Finaliser la commande</h1>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-10 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-5 rounded-[2rem] bg-surface p-8 shadow-sm ring-1 ring-line/5">
          <h2 className="text-2xl font-extrabold">Livraison</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <input className={field} placeholder="Nom complet" autoComplete="name" {...register('name', { required: 'Nom requis', maxLength: { value: 100, message: '100 caractères maximum' } })} />
              {err('name')}
            </div>
            <div>
              <input
                className={field}
                placeholder="Téléphone (ex : 22 123 456)"
                type="tel"
                autoComplete="tel"
                {...register('phone', {
                  required: 'Téléphone requis',
                  validate: (v) => phoneOk(v) || 'Numéro tunisien invalide (8 chiffres)',
                })}
              />
              {err('phone')}
            </div>
          </div>
          <div>
            <input className={field} placeholder="Adresse (rue, immeuble, repère…)" autoComplete="street-address" {...register('address', { required: 'Adresse requise', maxLength: { value: 255, message: 'Adresse trop longue' } })} />
            {err('address')}
          </div>
          <div>
            <input className={field} placeholder="Ville" list="cities" autoComplete="address-level2" {...register('city', { required: 'Ville requise', maxLength: { value: 100, message: 'Ville trop longue' } })} />
            <datalist id="cities">
              {CITIES.map((c) => <option key={c} value={c} />)}
            </datalist>
            {err('city')}
          </div>
          <textarea rows={3} className={field} placeholder="Instructions pour le livreur (optionnel)" maxLength={500} {...register('notes', { maxLength: { value: 500, message: '500 caractères maximum' } })} />

          <h2 className="pt-4 text-2xl font-extrabold">Paiement</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {PAYMENTS.map((p) => (
              <label key={p.id} className="has-[:checked]:bg-inverse has-[:checked]:text-white flex cursor-pointer items-start gap-3 rounded-2xl bg-sand px-5 py-4 transition">
                <input type="radio" value={p.id} className="mt-1.5 accent-brand" {...register('payment')} />
                <span>
                  <span className="block font-semibold">{p.icon} {p.label}</span>
                  <span className="block text-sm opacity-60">{p.hint}</span>
                </span>
              </label>
            ))}
          </div>
          {/* (message "paiement sécurisé par carte" supprimé) */}
        </div>

        <aside className="h-fit rounded-[2rem] bg-inverse p-8 text-white lg:sticky lg:top-28">
          <h2 className="text-2xl font-extrabold">Ta commande</h2>
          <ul className="mt-5 space-y-3 text-white/70">
            {items.map((i) => (
              <li key={i.key}>
                <div className="flex justify-between gap-3">
                  <span className="truncate">{i.qty} × {i.name}</span>
                  <span>{formatPrice(i.lineTotal)}</span>
                </div>
                {describeOptions(i) && <p className="text-xs text-white/40">{describeOptions(i)}</p>}
              </li>
            ))}
          </ul>
          <div className="mt-5 space-y-2 border-t border-white/10 pt-5 text-white/70">
            <div className="flex justify-between"><span>Sous-total</span><span>{formatPrice(subtotal)}</span></div>
            {discount > 0 && <div className="flex justify-between text-emerald-300"><span>Réduction ({promo})</span><span>-{formatPrice(discount)}</span></div>}
            <div className="flex justify-between"><span>Livraison</span><span>{delivery === 0 ? 'Offerte' : formatPrice(delivery)}</span></div>
          </div>
          <div className="mt-5 flex items-end justify-between border-t border-white/10 pt-5">
            <span>Total</span>
            <span className="font-display text-3xl font-extrabold">{formatPrice(total)}</span>
          </div>
          {quoteError && <p className="mt-4 rounded-2xl bg-white/10 p-3 text-sm text-amber-200">{quoteError}</p>}
          <p className="mt-4 text-xs text-white/40">{quote ? 'Montant vérifié par le serveur.' : 'Vérification des prix…'}</p>
          <button disabled={isSubmitting || !quote} className="mt-6 w-full rounded-full bg-brand py-4 font-semibold transition hover:bg-brand-dark disabled:opacity-60">
            {isSubmitting ? 'Envoi…' : 'Confirmer la commande' /* texte du bouton : "Envoi…" pendant l'envoi, sinon "Confirmer la commande" */}
          </button>
        </aside>
      </form>
    </section>
  )
}
