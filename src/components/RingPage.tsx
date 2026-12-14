import ringSide from '../assets/ring-side.png'
import ringTop from '../assets/ring-top.png'
import { RingViewer } from './RingViewer'

export function RingPage() {
  return (
    <div className="grid gap-5">
      <div>
        <h2 className="font-display text-3xl text-[var(--emerald-deep)]">הטבעת</h2>
        <p className="mt-1 text-sm text-[var(--muted)]">גררו כדי לסובב, צביטה או גלגלת לזום</p>
      </div>

      <div className="ring-stage">
        <RingViewer />
      </div>

      <section className="grid gap-3">
        <h3 className="font-display text-2xl text-[var(--emerald-deep)]">במציאות</h3>
        <video
          className="ring-media"
          src="/inbar-ring.mp4"
          controls
          playsInline
          muted
          loop
          preload="metadata"
        />
        <div className="grid grid-cols-2 gap-3">
          <img className="ring-media" src={ringTop} alt="הטבעת מלמעלה" />
          <img className="ring-media bg-white object-contain" src={ringSide} alt="הטבעת מהצד" />
        </div>
      </section>
    </div>
  )
}

export default RingPage
