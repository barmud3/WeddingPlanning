import couplePhoto from '../assets/couple.jpg'

type Props = {
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

const sizes = {
  sm: 'h-14 w-14',
  md: 'h-24 w-24',
  lg: 'h-36 w-36 sm:h-40 sm:w-40',
}

export function CouplePhoto({ size = 'md', className = '' }: Props) {
  return (
    <div
      className={`relative overflow-hidden rounded-full border-2 border-white shadow-[var(--shadow)] ${sizes[size]} ${className}`}
    >
      <img
        src={couplePhoto}
        alt="בר וענבר"
        className="h-full w-full object-cover"
        style={{ objectPosition: '50% 28%' }}
      />
    </div>
  )
}

export function CoupleBackdrop() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <img
        src={couplePhoto}
        alt=""
        className="absolute inset-0 h-full w-full scale-110 object-cover opacity-[0.18] blur-2xl"
        style={{ objectPosition: '50% 30%' }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#eef4f1]/70 via-[#e4ece8]/85 to-[#dce7e2]" />
      <div className="absolute -top-24 right-[-10%] h-72 w-72 rounded-full bg-[var(--emerald)]/10 blur-3xl" />
      <div className="absolute bottom-[-10%] left-[-10%] h-80 w-80 rounded-full bg-[var(--champagne)]/12 blur-3xl" />
    </div>
  )
}
