import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { FiCpu, FiEdit2, FiPlus, FiTrash2, FiX } from 'react-icons/fi'
import api, { errorMessage } from '../../common/api'
import AllergenSuggestions from '../../components/AllergenSuggestions'
import useApi from '../../common/useApi'
import { formatPrice } from '../../common/format'
import { categories, loadMenu } from '../../data/menu'

const field = 'w-full rounded-2xl bg-cream px-4 py-3 ring-1 ring-line/10 outline-none transition focus:ring-2 focus:ring-brand'
const lines = (text) => text.split('\n').map((t) => t.trim()).filter(Boolean)

const EMPTY = {
  name: '', desc: '', price: '', category: categories[0]?.id ?? '', img: '', emoji: '🍽️',
  time: 20, rating: 4.5, popular: false, available: true,
  ingredients: '', removable: '', allergens: '',
}

const toForm = (d) => ({
  ...EMPTY,
  ...d,
  img: d.img ?? '',
  emoji: d.emoji ?? '',
  ingredients: (d.ingredients ?? []).join('\n'),
  removable: (d.removable ?? []).join('\n'),
  allergens: (d.allergens ?? []).join('\n'),
})

export default function AdminDishes() {
  const { data: dishes, error, reload } = useApi('/admin/dishes')
  const [editing, setEditing] = useState(null) // null | 'new' | dish
  const [search, setSearch] = useState('')

  // Après chaque changement, on rafraîchit aussi le menu public
  const afterChange = () => {
    reload()
    loadMenu().catch(() => {})
  }

  const patch = async (dish, data, message) => {
    try {
      await api.patch(`/admin/dishes/${dish.id}`, data)
      toast.success(message)
      afterChange()
    } catch (e) {
      toast.error(errorMessage(e))
    }
  }

  const remove = async (dish) => {
    if (!window.confirm(`Supprimer « ${dish.name} » ? Les anciennes commandes sont conservées.`)) return
    try {
      await api.delete(`/admin/dishes/${dish.id}`)
      toast.success('Plat supprimé')
      afterChange()
    } catch (e) {
      toast.error(errorMessage(e))
    }
  }

  const shown = (dishes ?? []).filter((d) => d.name.toLowerCase().includes(search.trim().toLowerCase()))
  const catLabel = (id) => categories.find((c) => c.id === id)?.label ?? id

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-4xl font-extrabold">Plats</h1>
          <p className="mt-1 text-ink/60">Les changements apparaissent tout de suite sur le menu du site.</p>
        </div>
        <button onClick={() => setEditing('new')} className="flex items-center gap-2 rounded-full bg-brand px-6 py-3 font-semibold text-white transition hover:bg-brand-dark">
          <FiPlus /> Nouveau plat
        </button>
      </div>

      <input className={`${field} mt-6 max-w-sm bg-surface`} placeholder="Rechercher un plat…" value={search} onChange={(e) => setSearch(e.target.value)} />

      {error && <p className="mt-6 rounded-2xl bg-brand/10 p-4 font-semibold text-brand">{error}</p>}
      {!dishes && !error && <p className="mt-8 text-ink/60">Chargement…</p>}

      <ul className="mt-6 grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
        {shown.map((d) => (
          <li key={d.id} className={`flex gap-4 rounded-[2rem] bg-surface p-4 shadow-sm ring-1 ring-line/5 ${d.available ? '' : 'opacity-60'}`}>
            {d.img ? (
              <img src={d.img} alt="" className="h-24 w-24 shrink-0 rounded-2xl object-cover" loading="lazy" />
            ) : (
              <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl bg-sand text-4xl">{d.emoji || '🍽️'}</div>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold">{d.name}</p>
              <p className="text-sm text-ink/60">{catLabel(d.category)} · {formatPrice(d.price)}</p>
              <div className="mt-2 flex flex-wrap gap-2 text-xs font-semibold">
                <button onClick={() => patch(d, { available: !d.available }, d.available ? 'Plat masqué du menu' : 'Plat de nouveau disponible')} className={`rounded-full px-3 py-1 ${d.available ? 'bg-emerald-100 text-emerald-900' : 'bg-rose-100 text-rose-900'}`}>
                  {d.available ? 'Disponible' : 'Masqué'}
                </button>
                <button onClick={() => patch(d, { popular: !d.popular }, d.popular ? 'Retiré des populaires' : 'Ajouté aux populaires')} className={`rounded-full px-3 py-1 ${d.popular ? 'bg-amber-100 text-amber-900' : 'bg-sand text-ink/60'}`}>
                  {d.popular ? '★ Populaire' : '☆ Populaire'}
                </button>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <button onClick={() => setEditing(d)} aria-label={`Modifier ${d.name}`} className="flex h-9 w-9 items-center justify-center rounded-full bg-sand transition hover:bg-brand hover:text-white"><FiEdit2 /></button>
              <button onClick={() => remove(d)} aria-label={`Supprimer ${d.name}`} className="flex h-9 w-9 items-center justify-center rounded-full bg-sand transition hover:bg-brand hover:text-white"><FiTrash2 /></button>
            </div>
          </li>
        ))}
      </ul>

      {editing && (
        <DishForm
          dish={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            afterChange()
          }}
        />
      )}
    </div>
  )
}

function DishForm({ dish, onClose, onSaved }) {
  const [form, setForm] = useState(dish ? toForm(dish) : EMPTY)
  const [saving, setSaving] = useState(false)
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  // AI Allergen Detection System : suggestions à valider, jamais enregistrées automatiquement
  const [detection, setDetection] = useState(null) // { result, ingredients }
  const [detecting, setDetecting] = useState(false)

  const detectAllergens = async () => {
    const ingredients = lines(form.ingredients)
    if (ingredients.length === 0) return toast.error('Ajoute d’abord les ingrédients (un par ligne).')
    setDetecting(true)
    try {
      const { data } = await api.post('/admin/allergens/detect', { ingredients })
      setDetection({ result: data.data, ingredients: ingredients.join('\n') })
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setDetecting(false)
    }
  }

  const applyAllergens = (labels) => {
    const current = lines(form.allergens)
    const added = labels.filter((l) => !current.some((c) => c.toLocaleLowerCase('fr') === l.toLocaleLowerCase('fr')))
    set('allergens', [...current, ...added].join('\n'))
    setDetection(null)
    toast.success(added.length ? `${added.length} allergène(s) ajouté(s) : vérifie puis enregistre.` : 'Ces allergènes étaient déjà déclarés.')
  }

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const submit = async (e) => {
    e.preventDefault()
    if (form.name.trim().length < 2) return toast.error('Donne un nom au plat.')
    if (!(Number(form.price) >= 0) || form.price === '') return toast.error('Indique un prix valide (en DT).')
    const ingredients = lines(form.ingredients)
    if (ingredients.length === 0) return toast.error('Ajoute au moins un ingrédient (un par ligne).')

    const payload = {
      name: form.name.trim(),
      desc: form.desc.trim() || form.name.trim(),
      price: Number(form.price),
      category: form.category,
      img: form.img.trim() || null,
      emoji: form.emoji.trim() || null,
      time: Number(form.time) || 20,
      rating: Number(form.rating) || 0,
      popular: form.popular,
      available: form.available,
      ingredients,
      removable: lines(form.removable),
      allergens: lines(form.allergens),
    }

    setSaving(true)
    try {
      if (dish) await api.patch(`/admin/dishes/${dish.id}`, payload)
      else await api.post('/admin/dishes', payload)
      toast.success(dish ? 'Plat modifié ✓' : 'Plat ajouté ✓')
      onSaved()
    } catch (err) {
      toast.error(errorMessage(err))
      setSaving(false)
    }
  }

  const label = 'mb-1.5 block text-sm font-semibold'

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4 sm:p-8" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form onSubmit={submit} className="w-full max-w-2xl rounded-[2rem] bg-surface p-6 shadow-2xl sm:p-8" role="dialog" aria-modal="true" aria-label={dish ? 'Modifier le plat' : 'Nouveau plat'}>
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-extrabold">{dish ? 'Modifier le plat' : 'Nouveau plat'}</h2>
          <button type="button" onClick={onClose} aria-label="Fermer" className="flex h-10 w-10 items-center justify-center rounded-full bg-sand"><FiX /></button>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className={label} htmlFor="d-name">Nom</label>
            <input id="d-name" className={field} value={form.name} onChange={(e) => set('name', e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <label className={label} htmlFor="d-desc">Description</label>
            <textarea id="d-desc" rows={2} className={field} value={form.desc} onChange={(e) => set('desc', e.target.value)} />
          </div>
          <div>
            <label className={label} htmlFor="d-price">Prix (DT)</label>
            <input id="d-price" type="number" step="0.001" min="0" className={field} value={form.price} onChange={(e) => set('price', e.target.value)} />
          </div>
          <div>
            <label className={label} htmlFor="d-cat">Catégorie</label>
            <select id="d-cat" className={field} value={form.category} onChange={(e) => set('category', e.target.value)}>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className={label} htmlFor="d-img">Image (lien https://…)</label>
            <input id="d-img" type="url" className={field} placeholder="https://…" value={form.img} onChange={(e) => set('img', e.target.value)} />
          </div>
          <div>
            <label className={label} htmlFor="d-emoji">Emoji</label>
            <input id="d-emoji" className={field} value={form.emoji} onChange={(e) => set('emoji', e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={label} htmlFor="d-time">Minutes</label>
              <input id="d-time" type="number" min="1" className={field} value={form.time} onChange={(e) => set('time', e.target.value)} />
            </div>
            <div>
              <label className={label} htmlFor="d-rating">Note /5</label>
              <input id="d-rating" type="number" step="0.1" min="0" max="5" className={field} value={form.rating} onChange={(e) => set('rating', e.target.value)} />
            </div>
          </div>
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label className="text-sm font-semibold" htmlFor="d-ing">Ingrédients (un par ligne)</label>
              <button
                type="button"
                onClick={detectAllergens}
                disabled={detecting}
                title="Suggérer les allergènes à partir des ingrédients (modèle ML, à vérifier)"
                className="flex shrink-0 items-center gap-1.5 rounded-full bg-brand/10 px-3 py-1 text-xs font-semibold text-brand transition hover:bg-brand hover:text-white disabled:opacity-60"
              >
                <FiCpu /> {detecting ? 'Analyse…' : 'Detect Allergens'}
              </button>
            </div>
            <textarea id="d-ing" rows={5} className={field} value={form.ingredients} onChange={(e) => set('ingredients', e.target.value)} />
          </div>
          <div className="space-y-4">
            <div>
              <label className={label} htmlFor="d-rem">Retirables (un par ligne)</label>
              <textarea id="d-rem" rows={2} className={field} value={form.removable} onChange={(e) => set('removable', e.target.value)} />
            </div>
            <div>
              <label className={label} htmlFor="d-all">Allergènes (un par ligne)</label>
              <textarea id="d-all" rows={2} className={field} value={form.allergens} onChange={(e) => set('allergens', e.target.value)} />
            </div>
          </div>
          {detection && (
            <div className="sm:col-span-2">
              <AllergenSuggestions
                key={detection.ingredients}
                result={detection.result}
                current={lines(form.allergens)}
                stale={lines(form.ingredients).join('\n') !== detection.ingredients}
                onApply={applyAllergens}
                onDismiss={() => setDetection(null)}
              />
            </div>
          )}
          <label className="flex items-center gap-3 font-semibold">
            <input type="checkbox" className="h-5 w-5 accent-brand" checked={form.available} onChange={(e) => set('available', e.target.checked)} /> Disponible sur le menu
          </label>
          <label className="flex items-center gap-3 font-semibold">
            <input type="checkbox" className="h-5 w-5 accent-brand" checked={form.popular} onChange={(e) => set('popular', e.target.checked)} /> Plat populaire
          </label>
        </div>

        <div className="mt-8 flex justify-end gap-3">
          <button type="button" onClick={onClose} className="rounded-full bg-sand px-6 py-3 font-semibold">Annuler</button>
          <button disabled={saving} className="rounded-full bg-brand px-8 py-3 font-semibold text-white transition hover:bg-brand-dark disabled:opacity-60">
            {saving ? 'Enregistrement…' : 'Enregistrer'}
          </button>
        </div>
      </form>
    </div>
  )
}
