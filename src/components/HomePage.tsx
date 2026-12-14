import { CouplePhoto } from './CouplePhoto'
import { WeddingCountdown } from './WeddingCountdown'
import { WEDDING_DATE_LABEL } from '../config/wedding'

type Props = {
  onOpenBudget: () => void
  onOpenGuests: () => void
  onOpenRing: () => void
}

export function HomePage({ onOpenBudget, onOpenGuests, onOpenRing }: Props) {
  return (
    <div className="grid gap-5">
      <section className="flex flex-col items-center px-2 pt-2 text-center">
        <CouplePhoto size="lg" />
        <h2 className="font-display mt-5 text-4xl text-[var(--emerald-deep)]">בר & ענבר</h2>
        <p className="mt-2 text-[var(--ink-soft)]">החתונה · {WEDDING_DATE_LABEL}</p>
      </section>

      <WeddingCountdown />

      <div className="grid gap-3">
        <button type="button" onClick={onOpenBudget} className="home-link">
          <span>
            <span className="block font-display text-2xl text-[var(--emerald-deep)]">תקציב</span>
            <span className="mt-1 block text-sm text-[var(--muted)]">כל ההוצאות במקום אחד</span>
          </span>
          <span aria-hidden className="text-xl text-[var(--emerald)]">‹</span>
        </button>
        <button type="button" onClick={onOpenGuests} className="home-link">
          <span>
            <span className="block font-display text-2xl text-[var(--emerald-deep)]">אורחים</span>
            <span className="mt-1 block text-sm text-[var(--muted)]">מי מגיע, מאיזה צד</span>
          </span>
          <span aria-hidden className="text-xl text-[var(--emerald)]">‹</span>
        </button>
        <button type="button" onClick={onOpenRing} className="home-link">
          <span>
            <span className="block font-display text-2xl text-[var(--emerald-deep)]">הטבעת</span>
            <span className="mt-1 block text-sm text-[var(--muted)]">בתלת מימד, לסובב מכל כיוון</span>
          </span>
          <span aria-hidden className="text-xl text-[var(--emerald)]">‹</span>
        </button>
      </div>
    </div>
  )
}
