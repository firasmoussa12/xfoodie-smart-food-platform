import { useState } from 'react'
import { FiAlertTriangle, FiCheck, FiHelpCircle, FiX } from 'react-icons/fi'

// Panneau de revue des suggestions du modèle ML (AI Allergen Detection System).
// Rien n'est enregistré ici : l'admin coche / décoche, ajoute la sélection au champ
// « Allergènes » du formulaire, puis enregistre le plat comme d'habitude.
const pct = (c) => `${Math.round(c * 100)} %`
const same = (a, b) => a.toLocaleLowerCase('fr') === b.toLocaleLowerCase('fr')

function SuggestionRow({ item, checked, declared, onToggle }) {
  return (
    <li>
      <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-surface px-3 py-2 ring-1 ring-line/5">
        <input type="checkbox" className="mt-1 h-4 w-4 accent-brand" checked={checked} onChange={() => onToggle(item.label)} />
        <span className="min-w-0 flex-1">
          <span className="flex items-center justify-between gap-2">
            <b>{item.label}</b>
            <span className="text-xs font-semibold text-ink/60">confiance {pct(item.confidence)}</span>
          </span>
          <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-sand">
            <span className="block h-full rounded-full bg-brand" style={{ width: pct(item.confidence) }} />
          </span>
          <span className="mt-1 block truncate text-xs text-ink/60">
            via {item.ingredients.join(', ')}
            {declared && ' · déjà déclaré'}
          </span>
        </span>
      </label>
    </li>
  )
}

export default function AllergenSuggestions({ result, current, stale, onApply, onDismiss }) {
  const [checked, setChecked] = useState(() => new Set(result.suggested.map((a) => a.label)))
  const toggle = (label) =>
    setChecked((s) => {
      const next = new Set(s)
      if (next.has(label)) next.delete(label)
      else next.add(label)
      return next
    })

  const declared = (label) => current.some((c) => same(c, label))
  const unknown = result.ingredients.filter((i) => i.status !== 'known')

  return (
    <section className="rounded-[1.5rem] bg-cream p-4 ring-1 ring-line/10" aria-label="Suggestions d'allergènes">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-bold">Suggestions d'allergènes (à vérifier)</h3>
          <p className="text-xs text-ink/50">Modèle ML · version {result.model_version}</p>
        </div>
        <button type="button" onClick={onDismiss} aria-label="Fermer les suggestions" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sand"><FiX /></button>
      </div>

      <p className="mt-3 flex gap-2 rounded-2xl bg-amber-100 p-3 text-sm text-amber-900">
        <FiAlertTriangle className="mt-0.5 shrink-0" />
        <span>{result.disclaimer}</span>
      </p>

      {stale && (
        <p className="mt-3 rounded-2xl bg-sand p-3 text-sm font-semibold">Les ingrédients ont changé depuis l'analyse : relance « Detect Allergens ».</p>
      )}

      {result.suggested.length > 0 ? (
        <ul className="mt-3 space-y-2">{result.suggested.map((a) => <SuggestionRow key={a.label} item={a} checked={checked.has(a.label)} declared={declared(a.label)} onToggle={toggle} />)}</ul>
      ) : (
        <p className="mt-3 text-sm text-ink/70">Aucun allergène détecté avec une confiance suffisante. Cela ne prouve pas que le plat en est exempt.</p>
      )}

      {result.possible.length > 0 && (
        <>
          <p className="mt-4 flex items-center gap-2 text-sm font-semibold text-ink/70"><FiHelpCircle /> Possibles (confiance faible ou ingrédient incertain), non cochés :</p>
          <ul className="mt-2 space-y-2">{result.possible.map((a) => <SuggestionRow key={a.label} item={a} checked={checked.has(a.label)} declared={declared(a.label)} onToggle={toggle} />)}</ul>
        </>
      )}

      {unknown.length > 0 && (
        <div className="mt-4 rounded-2xl bg-rose-100 p-3 text-sm text-rose-900">
          <p className="font-semibold">Ingrédients non reconnus : vérifie leurs allergènes manuellement.</p>
          <ul className="mt-1 list-disc pl-5">
            {unknown.map((i) => (
              <li key={i.text}>
                {i.text} — {i.status === 'vague' ? 'composition non précisée' : 'inconnu du modèle'}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <button type="button" onClick={onDismiss} className="rounded-full bg-sand px-5 py-2 text-sm font-semibold">Refuser</button>
        <button
          type="button"
          disabled={checked.size === 0}
          onClick={() => onApply([...checked])}
          className="flex items-center gap-2 rounded-full bg-brand px-5 py-2 text-sm font-semibold text-white transition hover:bg-brand-dark disabled:opacity-50"
        >
          <FiCheck /> Ajouter la sélection ({checked.size})
        </button>
      </div>
    </section>
  )
}
