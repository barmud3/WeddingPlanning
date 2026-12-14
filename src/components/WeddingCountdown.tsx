import { useEffect, useRef, useState } from 'react'
import { WEDDING_DATE, WEDDING_DATE_LABEL } from '../config/wedding'

type Unit = {
  key: string
  value: number
  label: string
  digits: number
}

type Props = {
  compact?: boolean
  className?: string
}

const ROLL_MS = 720

function getRemaining(now: Date): { units: Unit[]; done: boolean } {
  const diff = WEDDING_DATE.getTime() - now.getTime()
  if (diff <= 0) {
    return { done: true, units: [] }
  }

  const totalSeconds = Math.floor(diff / 1000)
  return {
    done: false,
    units: [
      { key: 'days', value: Math.floor(totalSeconds / 86400), label: 'ימים', digits: 3 },
      { key: 'hours', value: Math.floor((totalSeconds % 86400) / 3600), label: 'שעות', digits: 2 },
      { key: 'minutes', value: Math.floor((totalSeconds % 3600) / 60), label: 'דקות', digits: 2 },
      { key: 'seconds', value: totalSeconds % 60, label: 'שניות', digits: 2 },
    ],
  }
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

  return (
    <div className={`countdown-shell ${compact ? 'countdown-compact' : ''} ${className}`}>
      <p className="countdown-phrase">עד החתונה זה יעבור</p>
      <p className="countdown-lead">עוד</p>
      <div
        className="roll-row"
        dir="ltr"
        aria-label={units.map((unit) => `${unit.value} ${unit.label}`).join(', ')}
      >
        {units.map((unit) => (
          <div key={unit.key} className="roll-group">
            <div className="roll-card">
              {String(unit.value)
                .padStart(unit.digits, '0')
                .split('')
                .map((digit, index) => (
                  <RollingDigit key={`${unit.key}-${index}`} digit={Number(digit)} />
                ))}
            </div>
            <p className="countdown-label">{unit.label}</p>
          </div>
        ))}
      </div>
    </div>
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

    if (from === 9 && digit === 0) {
      setAnimate(true)
      setPos(10)
      const id = window.setTimeout(() => {
        setAnimate(false)
        setPos(0)
      }, ROLL_MS)
      return () => window.clearTimeout(id)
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
