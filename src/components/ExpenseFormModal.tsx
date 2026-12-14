import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import type { Expense, ExpenseFormValues } from '../types/expense'

type Props = {
  open: boolean
  initial?: Expense | null
  onClose: () => void
  onSubmit: (values: ExpenseFormValues) => Promise<void>
}

const empty: ExpenseFormValues = {
  name: '',
  final_cost: 0,
  notes: '',
}

export function ExpenseFormModal({ open, initial, onClose, onSubmit }: Props) {
  const [values, setValues] = useState<ExpenseFormValues>(empty)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    if (initial) {
      setValues({
        name: initial.name,
        final_cost: Number(initial.final_cost),
        notes: initial.notes,
      })
    } else {
      setValues(empty)
    }
    setError(null)
    setBusy(false)
  }, [open, initial])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!values.name.trim()) {
      setError('שם ההוצאה הוא שדה חובה')
      return
    }
    setBusy(true)
    setError(null)
    try {
      await onSubmit(values)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'שמירה נכשלה')
      setBusy(false)
    }
  }

  function set<K extends keyof ExpenseFormValues>(key: K, value: ExpenseFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }))
  }

  return (
    <div className="animate-fade-in fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
      <button
        type="button"
        aria-label="סגירה"
        className="absolute inset-0 bg-[var(--ink)]/45 backdrop-blur-[3px]"
        onClick={onClose}
      />
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="animate-scale-in relative z-10 flex max-h-[94vh] w-full max-w-lg flex-col overflow-hidden rounded-t-[1.75rem] border border-[var(--line)] bg-[var(--pearl)] shadow-[var(--shadow)] sm:rounded-[1.75rem]"
      >
        <div className="border-b border-[var(--line)] bg-white/70 px-5 py-4 sm:px-6">
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[var(--mist)] sm:hidden" />
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl text-[var(--emerald-deep)]">
                {initial ? 'עריכת הוצאה' : 'הוצאה חדשה'}
              </h2>
              <p className="mt-1 text-sm text-[var(--muted)]">מלאו את הפרטים ושמרו</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full px-3 py-1 text-[var(--muted)] hover:bg-black/5"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="overflow-y-auto px-5 py-5 sm:px-6">
          <div className="grid gap-4">
            <Field label="שם ההוצאה">
              <input
                required
                autoFocus
                value={values.name}
                onChange={(e) => set('name', e.target.value)}
                className="field"
                placeholder="למשל: צלם חתונה"
              />
            </Field>

            <Field label="סכום (₪)">
              <input
                type="number"
                min={0}
                step="0.01"
                value={values.final_cost}
                onChange={(e) => set('final_cost', Number(e.target.value))}
                className="field"
              />
            </Field>

            <Field label="הערות">
              <textarea
                rows={3}
                value={values.notes}
                onChange={(e) => set('notes', e.target.value)}
                className="field resize-y"
                placeholder="פרטים נוספים…"
              />
            </Field>
          </div>

          {error && <p className="mt-4 text-sm text-[var(--coral)]">{error}</p>}
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-[var(--line)] bg-white/80 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
          <button type="button" onClick={onClose} className="btn-ghost py-2.5">
            ביטול
          </button>
          <button type="submit" disabled={busy} className="btn-primary">
            {busy ? 'שומר…' : 'שמירה'}
          </button>
        </div>
      </form>
    </div>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="grid gap-1.5 text-sm">
      <span className="font-medium text-[var(--ink-soft)]">{label}</span>
      {children}
    </label>
  )
}
