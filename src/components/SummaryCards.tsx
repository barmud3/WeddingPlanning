import { formatMoney } from '../lib/format'
import type { Expense } from '../types/expense'

type Props = {
  expenses: Expense[]
}

export function SummaryCards({ expenses }: Props) {
  const active = expenses.filter((e) => !e.archived_at)
  const total = active.reduce((acc, expense) => acc + Number(expense.final_cost || 0), 0)
  const deposits = active.reduce((acc, expense) => acc + Number(expense.amount_paid || 0), 0)
  const remaining = Math.max(0, total - deposits)

  return (
    <section className="hero-balance">
      <p className="text-sm text-white/80">סה״כ הוצאות</p>
      <p className="font-display mt-1 text-4xl tabular-nums sm:text-5xl">{formatMoney(total)}</p>
      {deposits > 0 && (
        <div className="mt-4 grid grid-cols-2 gap-3 border-t border-white/20 pt-4 text-sm">
          <div>
            <p className="text-white/75">מקדמות</p>
            <p className="mt-0.5 text-lg font-semibold tabular-nums">{formatMoney(deposits)}</p>
          </div>
          <div>
            <p className="text-white/75">נותר לתשלום</p>
            <p className="mt-0.5 text-lg font-semibold tabular-nums">{formatMoney(remaining)}</p>
          </div>
        </div>
      )}
    </section>
  )
}
