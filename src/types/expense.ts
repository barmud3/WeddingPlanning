export interface ExpenseItem {
  id: string
  expense_id: string
  name: string
  amount: number
  amount_paid: number
  sort_order: number
  created_at: string
}

export interface Expense {
  id: string
  name: string
  category: string
  supplier: string
  estimated_cost: number
  final_cost: number
  amount_paid: number
  due_date: string | null
  status: string
  notes: string
  created_by: string | null
  updated_by: string | null
  created_at: string
  updated_at: string
  archived_at: string | null
  expense_items?: ExpenseItem[]
}

export type ExpenseFormValues = {
  name: string
  final_cost: number
  notes: string
}

export function remainingBalance(expense: Pick<Expense, 'final_cost' | 'amount_paid'>): number {
  return Math.max(0, Number(expense.final_cost) - Number(expense.amount_paid))
}
