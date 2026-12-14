import { useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import { CoupleBackdrop, CouplePhoto } from './CouplePhoto'
import { WeddingCountdown } from './WeddingCountdown'

export function LoginPage() {
  const { signInWithGoogle, unauthorized, signOut } = useAuth()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSignIn() {
    setBusy(true)
    setError(null)
    try {
      await signInWithGoogle()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ההתחברות נכשלה')
      setBusy(false)
    }
  }

  if (unauthorized) {
    return (
      <main className="relative flex min-h-screen items-center justify-center px-6">
        <CoupleBackdrop />
        <div className="animate-scale-in surface-panel relative z-10 w-full max-w-md rounded-[2rem] p-8 text-center">
          <p className="font-display text-3xl text-[var(--emerald-deep)]">אין גישה</p>
          <p className="mt-3 text-[var(--ink-soft)]">
            החשבון הזה לא מורשה לצפות בתכנון החתונה.
          </p>
          <button type="button" onClick={() => void signOut()} className="btn-primary mt-8">
            התנתקות
          </button>
        </div>
      </main>
    )
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center px-6 py-12">
      <CoupleBackdrop />
      <div className="animate-scale-in surface-panel relative z-10 w-full max-w-md rounded-[2rem] px-8 py-10 text-center sm:px-10">
        <div className="mx-auto mb-5 flex justify-center">
          <CouplePhoto size="lg" />
        </div>
        <p className="font-display text-xl text-[var(--emerald-deep)] sm:text-2xl">בר & ענבר</p>
        <p className="mt-2 text-sm font-semibold tracking-[0.18em] text-[var(--champagne)]">
          פרטי · לשניים בלבד
        </p>
        <h1 className="font-display mt-3 text-4xl leading-tight text-[var(--emerald-deep)] sm:text-5xl">
          החתונה שלנו
        </h1>
        <p className="mx-auto mt-4 max-w-sm text-[var(--ink-soft)]">
          התקציב, האורחים והתכנון — במקום אחד, רק בשבילכם.
        </p>
        <WeddingCountdown compact className="mt-7 text-start" />
        <button
          type="button"
          disabled={busy}
          onClick={() => void handleSignIn()}
          className="btn-primary mt-7 inline-flex w-full items-center justify-center gap-3 sm:w-auto"
        >
          <GoogleIcon />
          {busy ? 'פותח Google…' : 'התחברות עם Google'}
        </button>
        {error && <p className="mt-4 text-sm text-[var(--coral)]">{error}</p>}
      </div>
    </main>
  )
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#FFC107"
        d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34.2 6.1 29.4 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.5-.4-3.5z"
      />
      <path
        fill="#FF3D00"
        d="M6.3 14.7l6.6 4.8C14.7 16.1 19 13 24 13c3 0 5.8 1.1 7.9 3l5.7-5.7C34.2 6.1 29.4 4 24 4 16.3 4 9.6 8.3 6.3 14.7z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.3 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.3 4.2-4.1 5.6l.1.1 6.2 5.2C39.2 36.3 44 31 44 24c0-1.3-.1-2.5-.4-3.5z"
      />
    </svg>
  )
}
