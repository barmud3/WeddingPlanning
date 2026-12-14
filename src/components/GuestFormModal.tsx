import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import {
  GUEST_SIDES,
  RSVP_STATUSES,
  RSVP_LABELS,
  SIDE_LABELS,
  type Guest,
  type GuestFormValues,
} from '../types/guest'

type Props = {
  open: boolean
  initial?: Guest | null
  onClose: () => void
  onSubmit: (values: GuestFormValues) => Promise<void>
}

const empty: GuestFormValues = {
  first_name: '',
  last_name: '',
  side: 'friends',
  phone: '',
  party_size: 1,
  kids_count: 0,
  rsvp_status: 'pending',
  notes: '',
}

export function GuestFormModal({ open, initial, onClose, onSubmit }: Props) {
  const [values, setValues] = useState<GuestFormValues>(empty)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    if (initial) {
      setValues({
        first_name: initial.first_name,
        last_name: initial.last_name,
        side: initial.side,
        phone: initial.phone,
        party_size: Number(initial.party_size),
        kids_count: Number(initial.kids_count),
        rsvp_status: initial.rsvp_status,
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
    if (!values.first_name.trim()) {
      setError('שם פרטי הוא שדה חובה')
      return
    }
    if (values.kids_count > values.party_size) {
      setError('מספר הילדים לא יכול להיות גדול ממספר המגיעים')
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

  function set<K extends keyof GuestFormValues>(key: K, value: GuestFormValues[K]) {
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
                {initial ? 'עריכת אורח' : 'אורח חדש'}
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
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="שם פרטי">
                <input
                  required
                  autoFocus
                  value={values.first_name}
                  onChange={(e) => set('first_name', e.target.value)}
                  className="field"
                />
              </Field>
              <Field label="שם משפחה">
                <input
                  value={values.last_name}
                  onChange={(e) => set('last_name', e.target.value)}
                  className="field"
                />
              </Field>
            </div>

            <Field label="צד">
              <select
                value={values.side}
                onChange={(e) => set('side', e.target.value as GuestFormValues['side'])}
                className="field"
              >
                {GUEST_SIDES.map((side) => (
                  <option key={side} value={side}>
                    {SIDE_LABELS[side]}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="טלפון">
              <input
                type="tel"
                value={values.phone}
                onChange={(e) => set('phone', e.target.value)}
                className="field"
                placeholder="050-0000000"
                dir="ltr"
              />
            </Field>

            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="כמה מגיעים">
                <input
                  type="number"
                  min={0}
                  step={1}
                  value={values.party_size}
                  onChange={(e) => set('party_size', Number(e.target.value))}
                  className="field"
                />
              </Field>
              <Field label="מתוכם ילדים">
                <input
                  type="number"
                  min={0}
                  step={1}
                  value={values.kids_count}
                  onChange={(e) => set('kids_count', Number(e.target.value))}
                  className="field"
                />
              </Field>
              <Field label="אישור הגעה">
                <select
                  value={values.rsvp_status}
                  onChange={(e) => set('rsvp_status', e.target.value as GuestFormValues['rsvp_status'])}
                  className="field"
                >
                  {RSVP_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {RSVP_LABELS[status]}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <Field label="הערות">
              <textarea
                rows={3}
                value={values.notes}
                onChange={(e) => set('notes', e.target.value)}
                className="field resize-y"
                placeholder="הערות נוספות…"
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
