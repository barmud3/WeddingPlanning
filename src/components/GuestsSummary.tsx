import type { Guest } from '../types/guest'

type Props = {
  guests: Guest[]
}

export function GuestsSummary({ guests }: Props) {
  const active = guests.filter((g) => !g.deleted_at)
  const confirmed = active.filter((g) => g.rsvp_status === 'confirmed')
  const invited = sum(active.map((g) => g.party_size))
  const coming = sum(confirmed.map((g) => g.party_size))
  const kids = sum(confirmed.map((g) => g.kids_count))

  return (
    <section className="surface-panel rounded-3xl px-5 py-4">
      <p className="text-sm text-[var(--muted)]">אישרו הגעה</p>
      <p className="font-display mt-1 text-4xl tabular-nums text-[var(--emerald-deep)]">
        {coming}
        <span className="text-2xl text-[var(--muted)]"> / {invited}</span>
      </p>
      <p className="mt-1 text-sm text-[var(--muted)]">
        {kids} ילדים מאושרים · {active.length} משפחות ברשימה
      </p>
    </section>
  )
}

function sum(values: number[]): number {
  return values.reduce((acc, n) => acc + Number(n || 0), 0)
}
