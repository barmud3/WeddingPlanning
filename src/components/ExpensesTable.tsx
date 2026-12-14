import { useMemo, useState } from 'react'
import { formatMoney } from '../lib/format'
import { remainingBalance, type Expense } from '../types/expense'

type Props = {
  expenses: Expense[]
  onAdd: () => void
  onEdit: (expense: Expense) => void
  onDelete: (expense: Expense) => void
  onRestore: (expense: Expense) => void
  onSetDeposit: (expenseId: string, amount: number) => Promise<void>
}

export function ExpensesTable({
  expenses,
  onAdd,
  onEdit,
  onDelete,
  onRestore,
  onSetDeposit,
}: Props) {
  const [search, setSearch] = useState('')
  const [depositId, setDepositId] = useState<string | null>(null)
  const [draft, setDraft] = useState(0)
  const [saving, setSaving] = useState(false)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return expenses
      .filter((e) => {
        if (!q) return true
        return e.name.toLowerCase().includes(q)
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'he'))
  }, [expenses, search])

  function openDeposit(expense: Expense) {
    setDepositId(expense.id)
    setDraft(Number(expense.amount_paid) || 0)
  }

  async function saveDeposit(expense: Expense) {
    const total = Number(expense.final_cost) || 0
    if (draft < 0 || draft > total) return
    setSaving(true)
    try {
      await onSetDeposit(expense.id, draft)
      setDepositId(null)
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="grid gap-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-3xl text-[var(--emerald-deep)]">תקציב</h2>
        <button type="button" onClick={onAdd} className="btn-primary">
          הוספה
        </button>
      </div>

      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="חיפוש לפי שם"
        className="field"
      />

      {filtered.length === 0 ? (
        <div className="empty-box">
          <p className="font-display text-2xl text-[var(--emerald-deep)]">אין הוצאות עדיין</p>
          <button type="button" onClick={onAdd} className="btn-primary mt-4">
            הוספת הוצאה
          </button>
        </div>
      ) : (
        filtered.map((expense) => {
          const total = Number(expense.final_cost) || 0
          const deposit = Number(expense.amount_paid) || 0
          const remaining = remainingBalance(expense)
          const open = depositId === expense.id
          const editing = open ? draft : deposit
          const editingRemaining = Math.max(0, total - editing)
          const tooHigh = open && draft > total
          const ratio = total > 0 ? Math.min(100, (deposit / total) * 100) : 0
          const settled = total > 0 && remaining <= 0

          return (
            <article
              key={expense.id}
              className={`list-card ${expense.archived_at ? 'opacity-55' : ''}`}
            >
              <button type="button" onClick={() => onEdit(expense)} className="w-full text-start">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-lg font-semibold">{expense.name}</h3>
                  <p className="font-display text-2xl tabular-nums text-[var(--emerald-deep)]">
                    {formatMoney(total)}
                  </p>
                </div>
              </button>

              {deposit > 0 && !open && (
                <div className="remain-box mt-3">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="text-sm text-[var(--muted)]">מקדמה {formatMoney(deposit)}</p>
                    <p className="text-sm font-medium text-[var(--ink-soft)]">
                      {settled ? 'שולם במלואו' : 'נותר לתשלום'}
                    </p>
                  </div>
                  <p className="font-display mt-1 text-3xl tabular-nums text-[var(--emerald-deep)]">
                    {formatMoney(remaining)}
                  </p>
                  <div className="pay-track mt-3" aria-hidden>
                    <div className="pay-fill" style={{ width: `${ratio}%` }} />
                  </div>
                </div>
              )}

              {open && (
                <div className="mt-3 grid gap-3 border-t border-[var(--line)] pt-3">
                  <label className="grid gap-1.5 text-sm">
                    <span className="font-medium text-[var(--ink-soft)]">כמה שולם כמקדמה?</span>
                    <input
                      className="field"
                      type="number"
                      min={0}
                      max={total}
                      step="0.01"
                      autoFocus
                      value={draft}
                      onChange={(e) => setDraft(Number(e.target.value))}
                    />
                  </label>
                  {tooHigh ? (
                    <p className="text-sm text-[var(--coral)]">המקדמה לא יכולה להיות גדולה מהסכום</p>
                  ) : (
                    <div className={`remain-box ${editingRemaining <= 0 ? 'remain-box-done' : ''}`}>
                      <p className="text-sm text-[var(--muted)]">
                        {editingRemaining <= 0 ? 'שולם במלואו' : 'נותר לתשלום'}
                      </p>
                      <p className="font-display mt-1 text-3xl tabular-nums text-[var(--emerald-deep)]">
                        {formatMoney(editingRemaining)}
                      </p>
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="btn-primary"
                      disabled={saving || tooHigh || draft < 0}
                      onClick={() => void saveDeposit(expense)}
                    >
                      {saving ? 'שומר…' : 'שמירה'}
                    </button>
                    <button type="button" className="btn-ghost" onClick={() => setDepositId(null)}>
                      ביטול
                    </button>
                  </div>
                </div>
              )}

              <div className="mt-3 flex flex-wrap gap-2">
                {!expense.archived_at && !open && (
                  <button type="button" className="btn-ghost" onClick={() => openDeposit(expense)}>
                    {deposit > 0 ? 'עדכון מקדמה' : 'מקדמה'}
                  </button>
                )}
                {expense.archived_at ? (
                  <button type="button" className="btn-ghost" onClick={() => onRestore(expense)}>
                    שחזור
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn-ghost text-[var(--coral)]"
                    onClick={() => onDelete(expense)}
                  >
                    מחק
                  </button>
                )}
              </div>
            </article>
          )
        })
      )}
    </section>
  )
}
