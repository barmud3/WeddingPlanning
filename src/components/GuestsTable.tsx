import { useMemo, useState, type ReactNode } from 'react'
import {
  GUEST_SIDES,
  RSVP_LABELS,
  SIDE_LABELS,
  guestFullName,
  type Guest,
  type GuestSide,
  type RsvpStatus,
} from '../types/guest'

type Props = {
  guests: Guest[]
  onAdd: () => void
  onEdit: (guest: Guest) => void
  onDelete: (guest: Guest) => void
  onRestore: (guest: Guest) => void
}

export function GuestsTable({ guests, onAdd, onEdit, onDelete, onRestore }: Props) {
  const [search, setSearch] = useState('')
  const [side, setSide] = useState<GuestSide | 'all'>('all')

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return guests
      .filter((g) => {
        if (side !== 'all' && g.side !== side) return false
        if (!q) return true
        return `${g.first_name} ${g.last_name} ${g.phone}`.toLowerCase().includes(q)
      })
      .sort((a, b) => guestFullName(a).localeCompare(guestFullName(b), 'he'))
  }, [guests, search, side])

  return (
    <section className="grid gap-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-3xl text-[var(--emerald-deep)]">אורחים</h2>
        <button type="button" onClick={onAdd} className="btn-primary">
          הוספה
        </button>
      </div>

      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="חיפוש לפי שם או טלפון"
        className="field"
      />

      <div className="flex flex-wrap gap-2">
        <Chip active={side === 'all'} onClick={() => setSide('all')}>
          הכל
        </Chip>
        {GUEST_SIDES.map((s) => (
          <Chip key={s} active={side === s} onClick={() => setSide(s)}>
            {SIDE_LABELS[s]}
          </Chip>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="empty-box">
          <p className="font-display text-2xl text-[var(--emerald-deep)]">אין אורחים עדיין</p>
          <button type="button" onClick={onAdd} className="btn-primary mt-4">
            הוספת אורח
          </button>
        </div>
      ) : (
        filtered.map((guest) => (
          <article key={guest.id} className={`list-card ${guest.deleted_at ? 'opacity-55' : ''}`}>
            <button type="button" onClick={() => onEdit(guest)} className="w-full text-start">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold">{guestFullName(guest)}</h3>
                  <p className="mt-0.5 text-sm text-[var(--muted)]">{SIDE_LABELS[guest.side]}</p>
                </div>
                <Rsvp status={guest.rsvp_status} />
              </div>
              <p className="mt-2 text-sm text-[var(--ink-soft)]">
                {guest.party_size} מגיעים
                {guest.kids_count > 0 ? ` · ${guest.kids_count} ילדים` : ''}
                {guest.phone ? ` · ${guest.phone}` : ''}
              </p>
            </button>
            <div className="mt-3">
              {guest.deleted_at ? (
                <button type="button" className="btn-ghost" onClick={() => onRestore(guest)}>
                  שחזור
                </button>
              ) : (
                <button
                  type="button"
                  className="btn-ghost text-[var(--coral)]"
                  onClick={() => onDelete(guest)}
                >
                  מחק
                </button>
              )}
            </div>
          </article>
        ))
      )}
    </section>
  )
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full px-3 py-1.5 text-sm ${
        active ? 'bg-[var(--emerald)] text-white' : 'bg-white/80 text-[var(--ink-soft)]'
      }`}
    >
      {children}
    </button>
  )
}

function Rsvp({ status }: { status: RsvpStatus }) {
  const tone =
    status === 'confirmed'
      ? 'bg-[#cfece0] text-[#146047]'
      : status === 'declined'
        ? 'bg-[#f3ddd9] text-[var(--coral)]'
        : 'bg-[#f3ebcf] text-[#6f5720]'
  return (
    <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${tone}`}>{RSVP_LABELS[status]}</span>
  )
}
