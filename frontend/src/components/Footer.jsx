import { useState } from 'react'
import { Link } from 'react-router-dom'
import { FiFacebook, FiInstagram, FiSend, FiTwitter } from 'react-icons/fi'
import toast from 'react-hot-toast'
import api, { errorMessage } from '../common/api'

// Remplace ces liens par les vrais comptes de ton restaurant.
const socials = [
  { Icon: FiInstagram, label: 'Instagram', href: 'https://www.instagram.com/' },
  { Icon: FiFacebook, label: 'Facebook', href: 'https://www.facebook.com/' },
  { Icon: FiTwitter, label: 'X (Twitter)', href: 'https://x.com/' },
]

function Newsletter() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')

  const onSubmit = async (e) => {
    e.preventDefault()
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setError('Entre une adresse email valide.')
      return
    }
    try {
      await api.post('/newsletter', { email })
      setError('')
      setEmail('')
      toast.success('Merci ! Tu recevras nos bons plans 💌')
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="mt-6 max-w-sm">
      <label htmlFor="newsletter" className="mb-2 block font-semibold">Les bons plans, dans ta boîte mail</label>
      <div className="flex gap-2 rounded-full bg-white/10 p-1.5 focus-within:ring-2 focus-within:ring-brand">
        <input
          id="newsletter"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="ton@email.com"
          aria-invalid={Boolean(error)}
          className="min-w-0 flex-1 bg-transparent px-4 text-white outline-none placeholder:text-white/40"
        />
        <button
          aria-label="S’abonner à la newsletter"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand transition hover:bg-brand-dark"
        >
          <FiSend />
        </button>
      </div>
      {error && <p className="mt-2 text-sm text-brand">{error}</p>}
    </form>
  )
}

export default function Footer() {
  return (
    <footer id="contact" className="mt-24 bg-inverse text-white">
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-16 md:grid-cols-[1.5fr_1fr_1fr]">
        <div>
          <p className="font-display text-3xl font-extrabold">
            <span className="text-brand">X</span>Foodie
          </p>
          <p className="mt-3 max-w-xs text-white/60">
            Des plats frais, préparés à la commande et livrés chauds jusqu’à ta porte.
          </p>
          <Newsletter />
        </div>

        <div>
          <p className="mb-3 font-semibold">Navigation</p>
          <ul className="space-y-2 text-white/60">
            <li><Link className="hover:text-white" to="/">Accueil</Link></li>
            <li><Link className="hover:text-white" to="/menu">Menu</Link></li>
            <li><Link className="hover:text-white" to="/favorites">Favoris</Link></li>
            <li><Link className="hover:text-white" to="/cart">Panier</Link></li>
            <li><Link className="hover:text-white" to="/login">Connexion</Link></li>
          </ul>
        </div>

        <div>
          <p className="mb-3 font-semibold">Suis-nous</p>
          <div className="flex gap-3">
            {socials.map(({ Icon, label, href }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noreferrer noopener"
                aria-label={label}
                className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 transition hover:bg-brand"
              >
                <Icon />
              </a>
            ))}
          </div>
        </div>
      </div>
      <p className="border-t border-white/10 py-6 text-center text-sm text-white/40">
        © {new Date().getFullYear()} XFoodie. Tous droits réservés.
      </p>
    </footer>
  )
}
