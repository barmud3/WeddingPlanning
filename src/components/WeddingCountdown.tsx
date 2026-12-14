import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { SONG, SONG_LYRICS, WEDDING_DATE, WEDDING_DATE_LABEL } from '../config/wedding'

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

const PROPOSAL_MS = 4200
const HEARTS_DELAY_MS = 1200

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

export function WeddingCountdown({ compact = false, className = '' }: Props) {
  const [now, setNow] = useState(() => new Date())

  const audio = useRef<HTMLAudioElement | null>(null)
  const [playing, setPlaying] = useState(false)
  const [songTime, setSongTime] = useState(0)

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000)
    return () => {
      window.clearInterval(id)
      audio.current?.pause()
    }
  }, [])

  function toggleSong() {
    let clip = audio.current
    if (!clip) {
      clip = new Audio(SONG.src)
      const el = clip
      el.ontimeupdate = () => setSongTime(el.currentTime)
      el.onended = () => setPlaying(false)
      audio.current = el
    }
    if (playing) {
      clip.pause()
      setPlaying(false)
      return
    }
    clip.currentTime = 0
    setSongTime(0)
    setPlaying(true)
    clip.play().catch(() => setPlaying(false))
  }

  const { units, done } = getRemaining(now)
  const lyric = [...SONG_LYRICS].reverse().find((line) => line.at <= songTime)

  if (done) {
    return (
      <div className={`countdown-shell ${className}`}>
        <p className="countdown-phrase">היום הגדול הגיע</p>
        <p className="mt-1 text-center text-sm text-[var(--muted)]">{WEDDING_DATE_LABEL}</p>
      </div>
    )
  }

  return (
    <div className={`countdown-shell ${compact ? 'countdown-compact' : ''} ${className}`}>
      <p className="countdown-phrase">עד החתונה זה יעבור</p>

      <WeddingCake units={units} onTap={toggleSong} />

      {playing ? (
        <div className="cake-song">
          <p className="cake-song-title">
            <span className="cake-eq" aria-hidden>
              <i />
              <i />
              <i />
            </span>
            {SONG.title} · {SONG.artist}
          </p>
          {lyric && (
            <p key={lyric.at} className="cake-lyric">
              <span className="cake-note" aria-hidden>
                ♪
              </span>
              {lyric.text}
              <span className="cake-note" aria-hidden>
                ♫
              </span>
            </p>
          )}
        </div>
      ) : (
        !compact && <p className="cake-hint">הקישו על העוגה להפתעה</p>
      )}
    </div>
  )
}

function WeddingCake({ units, onTap }: { units: Unit[]; onTap: () => void }) {
  const [hearts, setHearts] = useState<{ id: number; dx: number }[]>([])
  const [proposing, setProposing] = useState(false)
  const timers = useRef<number[]>([])

  useEffect(() => () => timers.current.forEach((id) => window.clearTimeout(id)), [])

  function propose() {
    onTap()
    if (proposing) return
    setProposing(true)
    timers.current = [
      window.setTimeout(burstHearts, HEARTS_DELAY_MS),
      window.setTimeout(() => setProposing(false), PROPOSAL_MS),
    ]
  }

  function burstHearts() {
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
      onClick={propose}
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
        <CoupleTopper proposing={proposing} />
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

/** Bride and groom; when `proposing`, he kneels with a ring box and she gasps. */
function CoupleTopper({ proposing }: { proposing: boolean }) {
  return (
    <svg viewBox="0 0 56 48" className={proposing ? 'is-proposing' : ''}>
      <g className="leg groom-stand-legs">
        <line x1="15" y1="34" x2="14" y2="46" />
        <line x1="17" y1="34" x2="18" y2="46" />
      </g>
      <g className="leg groom-kneel-legs">
        <polyline points="14.5,40 13,46 8,46" />
        <polyline points="17.5,40 24,40.5 24,46" />
      </g>
      <g className="groom-upper">
        <rect x="11" y="20" width="10" height="15" rx="3" fill="#22313f" />
        <polygon points="14,20 18,20 16,25" fill="#ffffff" />
        <circle cx="16" cy="14" r="6" fill="#f2c8a4" />
        <path d="M10 13 Q11 6 17 7 Q22 8 22 12 Q18 10 10 13 Z" fill="#2b2118" />
        <circle cx="15" cy="14.6" r="0.6" fill="#2b2118" />
        <circle cx="18.4" cy="14.6" r="0.6" fill="#2b2118" />
        <path d="M15.6 17 Q16.9 18 18.2 17" fill="none" stroke="#8a4b3a" strokeWidth="0.6" strokeLinecap="round" />
      </g>

      <line
        className="groom-hand-arm"
        x1="21"
        y1="25"
        x2="31"
        y2="25"
        stroke="#f2c8a4"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <g className="groom-ring-arm">
        <line x1="21.5" y1="31" x2="25.5" y2="27.5" stroke="#f2c8a4" strokeWidth="2.4" strokeLinecap="round" />
        <rect x="24" y="25.3" width="4.6" height="2.8" rx="0.6" fill="#8e2448" />
        <path d="M24 25.3 L24.9 22.4 L29.5 22.4 L28.6 25.3 Z" fill="#b13a62" />
        <circle cx="26.3" cy="25.2" r="1.15" fill="none" stroke="#e9c46a" strokeWidth="0.6" />
        <path className="ring-sparkle" d="M26.3 21.2 L26.9 23 L26.3 24.1 L25.7 23 Z" fill="#ffffff" />
      </g>

      <g className="bride">
        <path d="M40 10 Q48 16 46 31 L42 29 Q44 19 37 12 Z" fill="rgba(255,255,255,0.92)" />
        <g className="leg">
          <line x1="35" y1="36" x2="34" y2="46" />
          <line x1="37" y1="36" x2="38" y2="46" />
        </g>
        <path d="M31 20 H41 L46 40 H26 Z" fill="#ffffff" stroke="#e3d8c4" strokeWidth="0.8" />
        <circle cx="36" cy="14" r="6" fill="#f2c8a4" />
        <path d="M29.5 15 Q29 6 36 7 Q43 7 42.5 15 Q41 10 36 10 Q31 10 29.5 15 Z" fill="#5a3726" />
        <circle cx="36" cy="8.5" r="1.6" fill="#e9c46a" />

        <g className="bride-calm">
          <circle cx="34.3" cy="14.6" r="0.6" fill="#2b2118" />
          <circle cx="37.7" cy="14.6" r="0.6" fill="#2b2118" />
          <path d="M34.8 17 Q36 18 37.2 17" fill="none" stroke="#b5524f" strokeWidth="0.6" strokeLinecap="round" />
        </g>
        <g className="bride-surprised">
          <path d="M33.2 12.2 Q34.3 11.3 35.3 12" fill="none" stroke="#5a3726" strokeWidth="0.5" strokeLinecap="round" />
          <path d="M36.7 12 Q37.7 11.3 38.8 12.2" fill="none" stroke="#5a3726" strokeWidth="0.5" strokeLinecap="round" />
          <circle cx="34.3" cy="14.4" r="0.95" fill="#2b2118" />
          <circle cx="37.7" cy="14.4" r="0.95" fill="#2b2118" />
          <circle cx="34.6" cy="14.1" r="0.3" fill="#ffffff" />
          <circle cx="38" cy="14.1" r="0.3" fill="#ffffff" />
          <ellipse cx="36" cy="17.6" rx="0.75" ry="1.05" fill="#8a2c33" />
          <circle cx="32.6" cy="16.4" r="0.9" fill="#f29aa3" opacity="0.6" />
          <circle cx="39.4" cy="16.4" r="0.9" fill="#f29aa3" opacity="0.6" />
          <line x1="31.5" y1="22" x2="31" y2="17.6" stroke="#f2c8a4" strokeWidth="2" strokeLinecap="round" />
          <line x1="40.5" y1="22" x2="41" y2="17.6" stroke="#f2c8a4" strokeWidth="2" strokeLinecap="round" />
        </g>
      </g>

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
