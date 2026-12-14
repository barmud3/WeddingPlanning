import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { JOURNEY_START, WEDDING_DATE, WEDDING_DATE_LABEL } from '../config/wedding'

type Unit = {
  key: 'days' | 'hours' | 'minutes' | 'seconds'
  value: number
  label: string
  digits: number
}

type Props = {
  compact?: boolean
  className?: string
}

const SPRINKLES = [
  { left: '8%', delay: '0s', color: '#e9c46a' },
  { left: '19%', delay: '-2.6s', color: '#f2b5bd' },
  { left: '31%', delay: '-5.1s', color: '#9fd3c0' },
  { left: '72%', delay: '-1.3s', color: '#f2b5bd' },
  { left: '83%', delay: '-4.2s', color: '#e9c46a' },
  { left: '93%', delay: '-6.1s', color: '#9fd3c0' },
]

function getRemaining(now: Date): { units: Unit[]; done: boolean } {
  const diff = WEDDING_DATE.getTime() - now.getTime()
  if (diff <= 0) {
    return { done: true, units: [] }
  }

  const totalSeconds = Math.floor(diff / 1000)
  return {
    done: false,
    units: [
      { key: 'seconds', value: totalSeconds % 60, label: 'שניות', digits: 2 },
      { key: 'minutes', value: Math.floor((totalSeconds % 3600) / 60), label: 'דקות', digits: 2 },
      { key: 'hours', value: Math.floor((totalSeconds % 86400) / 3600), label: 'שעות', digits: 2 },
      { key: 'days', value: Math.floor(totalSeconds / 86400), label: 'ימים', digits: 3 },
    ],
  }
}

function journeyPercent(now: Date): number {
  const total = WEDDING_DATE.getTime() - JOURNEY_START.getTime()
  const passed = now.getTime() - JOURNEY_START.getTime()
  return Math.min(100, Math.max(0, (passed / total) * 100))
}

export function WeddingCountdown({ compact = false, className = '' }: Props) {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(id)
  }, [])

  const { units, done } = getRemaining(now)

  if (done) {
    return (
      <div className={`countdown-shell ${className}`}>
        <p className="countdown-phrase">היום הגדול הגיע</p>
        <p className="mt-1 text-center text-sm text-[var(--muted)]">{WEDDING_DATE_LABEL}</p>
      </div>
    )
  }

  const percent = journeyPercent(now)

  return (
    <div className={`countdown-shell ${compact ? 'countdown-compact' : ''} ${className}`}>
      <p className="countdown-phrase">עד החתונה זה יעבור</p>

      <WeddingCake units={units} />

      {!compact && (
        <>
          <p className="cake-hint">הקישו על העוגה</p>
          <div className="journey">
            <div className="journey-track">
              <div className="journey-fill" style={{ width: `${percent}%` }} />
              <span className="journey-runner" style={{ insetInlineStart: `${percent}%` }} />
              <span className="journey-goal" aria-hidden>
                <HeartIcon />
              </span>
            </div>
            <p className="journey-text">{Math.floor(percent)}% מהדרך לחופה</p>
          </div>
        </>
      )}
    </div>
  )
}

function WeddingCake({ units }: { units: Unit[] }) {
  const [hearts, setHearts] = useState<{ id: number; dx: number }[]>([])

  function celebrate() {
    const base = Date.now()
    const burst = [-1.6, -0.6, 0.5, 1.5].map((dx, index) => ({ id: base + index, dx }))
    setHearts((list) => [...list.slice(-8), ...burst])
    window.setTimeout(() => {
      const ids = new Set(burst.map((h) => h.id))
      setHearts((list) => list.filter((h) => !ids.has(h.id)))
    }, 1400)
  }

  return (
    <button
      type="button"
      className="cake"
      onClick={celebrate}
      aria-label={`עוד ${[...units]
        .reverse()
        .map((unit) => `${unit.value} ${unit.label}`)
        .join(', ')}`}
    >
      {SPRINKLES.map((s, index) => (
        <span
          key={index}
          className="cake-sprinkle"
          style={{ left: s.left, animationDelay: s.delay, background: s.color }}
          aria-hidden
        />
      ))}

      <span className="cake-topper" aria-hidden>
        <CoupleTopper />
      </span>

      {hearts.map((heart) => (
        <span
          key={heart.id}
          className="cake-heart"
          style={{ '--dx': `${heart.dx}em` } as CSSProperties}
          aria-hidden
        >
          <HeartIcon />
        </span>
      ))}

      {units.map((unit) => (
        <CakeTier key={unit.key} unit={unit} />
      ))}
      <span className="cake-plate" aria-hidden />
    </button>
  )
}

function CakeTier({ unit }: { unit: Unit }) {
  const previous = useRef(unit.value)
  const [jiggle, setJiggle] = useState<'a' | 'b' | null>(null)

  useEffect(() => {
    if (unit.value === previous.current) return
    previous.current = unit.value
    setJiggle((current) => (current === 'a' ? 'b' : 'a'))
  }, [unit.value])

  return (
    <span
      className={`cake-tier cake-tier-${unit.key} ${jiggle ? `jiggle-${jiggle}` : ''}`}
      aria-hidden
    >
      <span className="cake-tier-digits">
        {String(unit.value)
          .padStart(unit.digits, '0')
          .split('')
          .map((digit, index) => (
            <RollingDigit key={index} digit={Number(digit)} />
          ))}
      </span>
      <span className="cake-tier-label">{unit.label}</span>
    </span>
  )
}

function CoupleTopper() {
  return (
    <svg viewBox="0 0 56 48">
      <g className="leg">
        <line x1="15" y1="34" x2="14" y2="46" />
        <line x1="17" y1="34" x2="18" y2="46" />
      </g>
      <rect x="11" y="20" width="10" height="15" rx="3" fill="#22313f" />
      <polygon points="14,20 18,20 16,25" fill="#ffffff" />
      <circle cx="16" cy="14" r="6" fill="#f2c8a4" />
      <path d="M10 13 Q11 6 17 7 Q22 8 22 12 Q18 10 10 13 Z" fill="#2b2118" />

      <line x1="21" y1="25" x2="31" y2="25" stroke="#f2c8a4" strokeWidth="2.4" strokeLinecap="round" />

      <path d="M40 10 Q48 16 46 31 L42 29 Q44 19 37 12 Z" fill="rgba(255,255,255,0.92)" />
      <g className="leg">
        <line x1="35" y1="36" x2="34" y2="46" />
        <line x1="37" y1="36" x2="38" y2="46" />
      </g>
      <path d="M31 20 H41 L46 40 H26 Z" fill="#ffffff" stroke="#e3d8c4" strokeWidth="0.8" />
      <circle cx="36" cy="14" r="6" fill="#f2c8a4" />
      <path d="M29.5 15 Q29 6 36 7 Q43 7 42.5 15 Q41 10 36 10 Q31 10 29.5 15 Z" fill="#5a3726" />
      <circle cx="36" cy="8.5" r="1.6" fill="#e9c46a" />
      <path
        d="M26 4.5c0-1.4 1.8-2.1 2.6-.8.8-1.3 2.6-.6 2.6.8 0 1.6-2.6 3.2-2.6 3.2S26 6.1 26 4.5z"
        fill="#e2607a"
      />
    </svg>
  )
}

function HeartIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden>
      <path
        d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 2.9 4.5 6.7 4.5c2.1 0 3.6 1.2 4.3 2.4.7-1.2 2.2-2.4 4.3-2.4 3.8 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z"
        fill="currentColor"
      />
    </svg>
  )
}

function RollingDigit({ digit }: { digit: number }) {
  const previous = useRef(digit)
  const [pos, setPos] = useState(digit)
  const [animate, setAnimate] = useState(true)

  useEffect(() => {
    const from = previous.current
    if (digit === from) return
    previous.current = digit

    if (from === 0 && digit === 9) {
      setAnimate(false)
      setPos(10)
      const id = window.requestAnimationFrame(() =>
        window.requestAnimationFrame(() => {
          setAnimate(true)
          setPos(9)
        }),
      )
      return () => window.cancelAnimationFrame(id)
    }

    setAnimate(true)
    setPos(digit)
  }, [digit])

  return (
    <span className="roll-window" aria-hidden>
      <span
        className={`roll-strip ${animate ? 'roll-strip-anim' : ''}`}
        style={{ transform: `translateY(calc(${pos} * -1 * var(--roll-h)))` }}
      >
        {['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map((n, index) => (
          <span key={index}>{n}</span>
        ))}
      </span>
    </span>
  )
}
