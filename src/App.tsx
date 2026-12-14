import { lazy, Suspense, useState } from 'react'
import { ConfirmDialog } from './components/ConfirmDialog'
import { ExpenseFormModal } from './components/ExpenseFormModal'
import { ExpensesTable } from './components/ExpensesTable'
import { GuestFormModal } from './components/GuestFormModal'
import { GuestsSummary } from './components/GuestsSummary'
import { GuestsTable } from './components/GuestsTable'
import { HomePage } from './components/HomePage'
import { LoginPage } from './components/LoginPage'
import { SummaryCards } from './components/SummaryCards'
import { AuthProvider, useAuth } from './hooks/useAuth'
import { useExpenses } from './hooks/useExpenses'
import { useGuests } from './hooks/useGuests'
import type { Expense, ExpenseFormValues } from './types/expense'
import { guestFullName, type Guest, type GuestFormValues } from './types/guest'

const RingPage = lazy(() => import('./components/RingPage'))

type Tab = 'home' | 'expenses' | 'guests' | 'ring'

export default function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  )
}

function AppShell() {
  const { user, loading: authLoading, unauthorized, signOut } = useAuth()

  if (authLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 text-[var(--muted)]">
        <div className="h-10 w-10 animate-pulse rounded-2xl bg-[var(--emerald)]/20" />
        <p>טוען…</p>
      </div>
    )
  }

  if (!user || unauthorized) {
    return <LoginPage />
  }

  return <Dashboard userId={user.id} onSignOut={() => void signOut()} />
}

function Dashboard({
  userId,
  onSignOut,
}: {
  userId: string
  onSignOut: () => void
}) {
  const [tab, setTab] = useState<Tab>('home')
  const [showDeleted, setShowDeleted] = useState(false)

  return (
    <div className="mx-auto min-h-screen max-w-xl px-4 pb-28 pt-[calc(1.25rem+env(safe-area-inset-top))] sm:px-6">
      <header className="mb-6 flex items-center justify-between">
        <button type="button" onClick={() => setTab('home')} className="text-start">
          <p className="font-display text-2xl text-[var(--emerald-deep)]">בר & ענבר</p>
        </button>
        <button type="button" onClick={onSignOut} className="text-sm text-[var(--muted)]">
          התנתקות
        </button>
      </header>

      {tab === 'home' && (
        <HomePage
          onOpenBudget={() => setTab('expenses')}
          onOpenGuests={() => setTab('guests')}
          onOpenRing={() => setTab('ring')}
        />
      )}
      {tab === 'expenses' && <ExpensesPage userId={userId} showDeleted={showDeleted} />}
      {tab === 'guests' && <GuestsPage userId={userId} showDeleted={showDeleted} />}
      {tab === 'ring' && (
        <Suspense fallback={<LoadingPanel label="טוען את הטבעת…" />}>
          <RingPage />
        </Suspense>
      )}

      {(tab === 'expenses' || tab === 'guests') && (
        <button
          type="button"
          onClick={() => setShowDeleted((v) => !v)}
          className="mt-6 text-sm text-[var(--muted)] underline-offset-4 hover:underline"
        >
          {showDeleted ? 'הסתר מחוקים' : 'הצג מחוקים'}
        </button>
      )}

      <nav className="app-nav">
        <TabButton active={tab === 'home'} onClick={() => setTab('home')}>
          בית
        </TabButton>
        <TabButton active={tab === 'expenses'} onClick={() => setTab('expenses')}>
          תקציב
        </TabButton>
        <TabButton active={tab === 'guests'} onClick={() => setTab('guests')}>
          אורחים
        </TabButton>
      </nav>
    </div>
  )
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`min-w-20 rounded-full px-4 py-2.5 text-sm font-semibold ${
        active ? 'bg-[var(--emerald)] text-white' : 'text-[var(--ink-soft)]'
      }`}
    >
      {children}
    </button>
  )
}

function ExpensesPage({
  userId,
  showDeleted,
}: {
  userId: string
  showDeleted: boolean
}) {
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Expense | null>(null)
  const [pendingDelete, setPendingDelete] = useState<Expense | null>(null)

  const {
    expenses,
    loading,
    error,
    createExpense,
    updateExpense,
    setDeposit,
    archiveExpense,
    restoreExpense,
  } = useExpenses(showDeleted)

  async function handleSubmit(values: ExpenseFormValues) {
    if (editing) {
      await updateExpense(editing.id, values, userId)
    } else {
      await createExpense(values, userId)
    }
  }

  return (
    <>
      <div className="grid gap-5 sm:gap-6">
        <SummaryCards expenses={expenses} />

        {error && (
          <div className="animate-fade-in rounded-2xl border border-[var(--coral)]/30 bg-[#f8ebe7] px-4 py-3 text-[var(--coral)]">
            שגיאה בטעינת ההוצאות: {error}
          </div>
        )}

        {loading ? (
          <LoadingPanel label="טוען הוצאות…" />
        ) : (
          <ExpensesTable
            expenses={expenses}
            onAdd={() => {
              setEditing(null)
              setModalOpen(true)
            }}
            onEdit={(expense) => {
              setEditing(expense)
              setModalOpen(true)
            }}
            onDelete={(expense) => setPendingDelete(expense)}
            onRestore={(expense) => {
              void restoreExpense(expense.id, userId)
            }}
            onSetDeposit={async (expenseId, amount) => {
              await setDeposit(expenseId, amount, userId)
            }}
          />
        )}
      </div>

      <ExpenseFormModal
        open={modalOpen}
        initial={editing}
        onClose={() => {
          setModalOpen(false)
          setEditing(null)
        }}
        onSubmit={handleSubmit}
      />

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="מחיקת הוצאה"
        message={
          pendingDelete
            ? `למחוק את "${pendingDelete.name}"? אפשר יהיה לשחזר דרך "הצג מחוקים".`
            : ''
        }
        confirmLabel="מחק"
        cancelLabel="ביטול"
        danger
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (!pendingDelete) return
          const id = pendingDelete.id
          setPendingDelete(null)
          void archiveExpense(id, userId)
        }}
      />
    </>
  )
}

function GuestsPage({ userId, showDeleted }: { userId: string; showDeleted: boolean }) {
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Guest | null>(null)
  const [pendingDelete, setPendingDelete] = useState<Guest | null>(null)

  const {
    guests,
    loading,
    error,
    createGuest,
    updateGuest,
    deleteGuest,
    restoreGuest,
  } = useGuests(showDeleted)

  async function handleSubmit(values: GuestFormValues) {
    if (editing) {
      await updateGuest(editing.id, values, userId)
    } else {
      await createGuest(values, userId)
    }
  }

  return (
    <>
      <div className="grid gap-5 sm:gap-6">
        <GuestsSummary guests={guests} />

        {error && (
          <div className="animate-fade-in rounded-2xl border border-[var(--coral)]/30 bg-[#f8ebe7] px-4 py-3 text-[var(--coral)]">
            שגיאה בטעינת האורחים: {error}
            {error.toLowerCase().includes('relation') || error.toLowerCase().includes('does not exist')
              ? ' — הריצו את supabase/guests.sql ב־Supabase SQL Editor.'
              : ''}
          </div>
        )}

        {loading ? (
          <LoadingPanel label="טוען אורחים…" />
        ) : (
          <GuestsTable
            guests={guests}
            onAdd={() => {
              setEditing(null)
              setModalOpen(true)
            }}
            onEdit={(guest) => {
              setEditing(guest)
              setModalOpen(true)
            }}
            onDelete={(guest) => setPendingDelete(guest)}
            onRestore={(guest) => {
              void restoreGuest(guest.id, userId)
            }}
          />
        )}
      </div>

      <GuestFormModal
        open={modalOpen}
        initial={editing}
        onClose={() => {
          setModalOpen(false)
          setEditing(null)
        }}
        onSubmit={handleSubmit}
      />

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="מחיקת אורח"
        message={
          pendingDelete
            ? `למחוק את "${guestFullName(pendingDelete)}"? אפשר יהיה לשחזר דרך "הצג מחוקים".`
            : ''
        }
        confirmLabel="מחק"
        cancelLabel="ביטול"
        danger
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (!pendingDelete) return
          const id = pendingDelete.id
          setPendingDelete(null)
          void deleteGuest(id, userId)
        }}
      />
    </>
  )
}

function LoadingPanel({ label }: { label: string }) {
  return (
    <div className="surface-panel rounded-[1.75rem] px-6 py-16 text-center text-[var(--muted)]">
      <div className="mx-auto mb-3 h-8 w-8 animate-pulse rounded-xl bg-[var(--emerald)]/20" />
      {label}
    </div>
  )
}
