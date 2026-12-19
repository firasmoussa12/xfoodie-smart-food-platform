import { FiMinus, FiPlus } from 'react-icons/fi'

export default function QtyStepper({ qty, onChange, name = '', small = false }) {
  const btn = `flex ${small ? 'h-8 w-8' : 'h-9 w-9'} items-center justify-center rounded-full bg-surface transition hover:bg-brand hover:text-white`
  return (
    <div className="inline-flex items-center gap-1 rounded-full bg-sand p-1">
      <button type="button" aria-label={`Retirer un ${name}`.trim()} onClick={() => onChange(qty - 1)} className={btn}>
        <FiMinus />
      </button>
      <span className="w-8 text-center font-bold tabular-nums" aria-live="polite">{qty}</span>
      <button type="button" aria-label={`Ajouter un ${name}`.trim()} onClick={() => onChange(qty + 1)} className={btn}>
        <FiPlus />
      </button>
    </div>
  )
}
