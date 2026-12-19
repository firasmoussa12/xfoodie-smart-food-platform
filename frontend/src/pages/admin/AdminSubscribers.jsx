import toast from 'react-hot-toast'
import { FiCopy, FiTrash2 } from 'react-icons/fi'
import api, { errorMessage } from '../../common/api'
import useApi from '../../common/useApi'
import { formatDate } from '../../common/status'

export default function AdminSubscribers() {
  const { data: subs, setData: setSubs, error } = useApi('/admin/subscribers')

  const copyAll = async () => {
    try {
      await navigator.clipboard.writeText(subs.map((s) => s.email).join(', '))
      toast.success('Adresses copiées 📋')
    } catch {
      toast.error('Copie impossible depuis ce navigateur.')
    }
  }

  const remove = async (s) => {
    if (!window.confirm(`Retirer ${s.email} de la liste ?`)) return
    try {
      await api.delete(`/admin/subscribers/${s.id}`)
      setSubs((list) => list.filter((x) => x.id !== s.id))
    } catch (e) {
      toast.error(errorMessage(e))
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-4xl font-extrabold">Newsletter</h1>
          <p className="mt-1 text-ink/60">{subs ? `${subs.length} abonné(s)` : 'Chargement…'}</p>
        </div>
        {subs?.length > 0 && (
          <button onClick={copyAll} className="flex items-center gap-2 rounded-full bg-surface px-5 py-2.5 text-sm font-semibold ring-1 ring-line/10 transition hover:bg-sand">
            <FiCopy /> Copier toutes les adresses
          </button>
        )}
      </div>

      {error && <p className="mt-6 rounded-2xl bg-brand/10 p-4 font-semibold text-brand">{error}</p>}
      {subs?.length === 0 && <p className="mt-8 rounded-[2rem] bg-surface p-10 text-center text-ink/60 ring-1 ring-line/5">Personne n’est encore inscrit.</p>}

      <ul className="mt-6 divide-y divide-line/10 rounded-[2rem] bg-surface shadow-sm ring-1 ring-line/5">
        {subs?.map((s) => (
          <li key={s.id} className="flex items-center justify-between gap-3 px-6 py-4">
            <div className="min-w-0">
              <p className="truncate font-semibold">{s.email}</p>
              <p className="text-xs text-ink/50">Inscrit le {formatDate(s.created_at)}</p>
            </div>
            <button onClick={() => remove(s)} aria-label={`Retirer ${s.email}`} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sand transition hover:bg-brand hover:text-white">
              <FiTrash2 />
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
