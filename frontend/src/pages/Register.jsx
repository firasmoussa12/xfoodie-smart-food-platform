import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import AuthShell from '../components/AuthShell'
import usePageTitle from '../common/usePageTitle'
import { errorMessage } from '../common/api'
import { EMAIL_RULE, PASSWORD_RULE, checkoutNotice } from '../common/validation'
import { useAuth } from '../context/AuthContext'

const field = 'w-full rounded-2xl bg-cream px-4 py-3.5 ring-1 ring-line/10 outline-none transition focus:ring-2 focus:ring-brand'

export default function Register() {
  usePageTitle('Inscription')
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from
  const { register: signUp } = useAuth()
  const { register, handleSubmit, getValues, formState: { errors, isSubmitting } } = useForm()

  const onSubmit = async (data) => {
    try {
      const user = await signUp({ ...data, name: data.name.trim(), email: data.email.trim() })
      toast.success(`Compte créé, bienvenue ${user.name.split(' ')[0]} ! 🎉`)
      navigate(from || '/', { replace: true }) // reprise de l'achat si besoin
    } catch (e) {
      toast.error(errorMessage(e))
    }
  }

  const err = (n) => errors[n] && <p className="mt-1 text-sm text-brand">{errors[n].message}</p>

  return (
    <AuthShell title="Rejoins XFoodie" subtitle="Crée ton compte en 30 secondes." notice={checkoutNotice(from)}>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <div>
          <label htmlFor="name" className="sr-only">Nom complet</label>
          <input id="name" className={field} autoComplete="name" placeholder="Nom complet" {...register('name', {
            required: 'Nom requis',
            validate: (v) => v.trim().length >= 2 || 'Nom trop court',
            maxLength: { value: 100, message: '100 caractères maximum' },
          })} />
          {err('name')}
        </div>
        <div>
          <label htmlFor="email" className="sr-only">Email</label>
          <input id="email" className={field} type="email" autoComplete="email" placeholder="Email" {...register('email', EMAIL_RULE)} />
          {err('email')}
        </div>
        <div>
          <label htmlFor="password" className="sr-only">Mot de passe</label>
          <input id="password" className={field} type="password" autoComplete="new-password" placeholder="Mot de passe (8 caractères, lettres et chiffres)" {...register('password', PASSWORD_RULE)} />
          {err('password')}
        </div>
        <div>
          <label htmlFor="confirm" className="sr-only">Confirmer le mot de passe</label>
          <input id="confirm" className={field} type="password" autoComplete="new-password" placeholder="Confirmer le mot de passe" {...register('confirm', {
            required: 'Confirme ton mot de passe',
            validate: (v) => v === getValues('password') || 'Les mots de passe diffèrent',
          })} />
          {err('confirm')}
        </div>
        <button disabled={isSubmitting} className="w-full rounded-full bg-brand py-4 font-semibold text-white transition hover:bg-brand-dark disabled:opacity-60">
          {isSubmitting ? 'Création…' : 'Créer mon compte'}
        </button>
      </form>
      <p className="mt-6 text-center text-ink/60">
        Déjà un compte ?{' '}
        <Link to="/login" state={{ from }} className="font-semibold text-brand">Se connecter</Link>
      </p>
    </AuthShell>
  )
}
