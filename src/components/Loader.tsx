interface LoaderProps {
  label?: string
}

export function Loader({ label = 'Завантаження…' }: LoaderProps) {
  return (
    <div role="status" aria-live="polite" className="flex flex-col items-center gap-3 py-8">
      <span className="h-12 w-12 animate-spin rounded-full border-4 border-red-500 border-t-transparent" />
      <span className="text-sm text-slate-500 dark:text-slate-400">{label}</span>
    </div>
  )
}
