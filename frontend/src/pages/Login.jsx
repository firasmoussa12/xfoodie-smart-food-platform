import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import AuthShell from '../components/AuthShell'
import usePageTitle from '../common/usePageTitle'
import { errorMessage } from '../common/api'
import { EMAIL_RULE, checkoutNotice } from '../common/validation'
import { useAuth } from '../context/AuthContext'

const field = 'w-full rounded-2xl bg-cream px-4 py-3.5 ring-1 ring-line/10 outline-none transition focus:ring-2 focus:ring-brand'

export default function Login() {
  usePageTitle('Connexion')
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from
  const { login } = useAuth()
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm()

  const onSubmit = async (data) => {
    try {
      const user = await login({ email: data.email.trim(), password: data.password })
      toast.success(`Content de te revoir ${user.name.split(' ')[0]} !`)
      // Reprise de l'achat si on venait du panier ; l'équipe arrive sur l'espace admin
      navigate(from || (user.isAdmin ? '/admin' : '/'), { replace: true })
    } catch (e) {
      toast.error(errorMessage(e))
    }
  }

  return (
    <AuthShell title="Bon retour 👋" subtitle="Connecte-toi pour commander et suivre tes commandes." notice={checkoutNotice(from)}>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <div>
          <label htmlFor="email" className="sr-only">Email</label>
          <input id="email" className={field} type="email" autoComplete="email" placeholder="Email" {...register('email', EMAIL_RULE)} />
          {errors.email && <p className="mt-1 text-sm text-brand">{errors.email.message}</p>}
        </div>
        <div>
          <label htmlFor="password" className="sr-only">Mot de passe</label>
          <input id="password" className={field} type="password" autoComplete="current-password" placeholder="Mot de passe" {...register('password', { required: 'Mot de passe requis' })} />
          {errors.password && <p className="mt-1 text-sm text-brand">{errors.password.message}</p>}
        </div>
        <button disabled={isSubmitting} className="w-full rounded-full bg-inverse py-4 font-semibold text-white transition hover:bg-brand disabled:opacity-60">
          {isSubmitting ? 'Connexion…' : 'Se connecter'}
        </button>
      </form>
      <p className="mt-6 text-center text-ink/60">
        Pas encore de compte ?{' '}
        <Link to="/register" state={{ from }} className="font-semibold text-brand">S’inscrire</Link>
      </p>
    </AuthShell>
  )
}
