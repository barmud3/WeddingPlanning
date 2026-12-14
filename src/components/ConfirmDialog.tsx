type Props = {
  open: boolean
  title: string
  message: string
  confirmLabel?: string
  cancelLabel?: string
  danger?: boolean
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'אישור',
  cancelLabel = 'ביטול',
  danger = false,
  onConfirm,
  onCancel,
}: Props) {
  if (!open) return null

  return (
    <div className="animate-fade-in fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-6">
      <button
        type="button"
        aria-label="סגירה"
        className="absolute inset-0 bg-[var(--ink)]/45 backdrop-blur-[3px]"
        onClick={onCancel}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        className="animate-scale-in relative z-10 w-full max-w-md rounded-t-[1.75rem] border border-[var(--line)] bg-[var(--pearl)] p-6 shadow-[var(--shadow)] sm:rounded-[1.75rem]"
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[var(--mist)] sm:hidden" />
        <h2 id="confirm-title" className="font-display text-2xl text-[var(--emerald-deep)]">
          {title}
        </h2>
        <p className="mt-3 text-[var(--ink-soft)]">{message}</p>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onCancel} className="btn-ghost py-2.5">
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={
              danger
                ? 'rounded-full bg-[var(--coral)] px-6 py-2.5 font-semibold text-white shadow-[0_10px_24px_rgba(196,93,85,0.28)] transition hover:brightness-105'
                : 'btn-primary'
            }
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
