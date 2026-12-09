interface EmptyStateProps {
  query: string
}

export function EmptyState({ query }: EmptyStateProps) {
  return (
    <div role="status" className="mx-auto max-w-md rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700">
      <p className="text-4xl" aria-hidden="true">
        🔍
      </p>
      <h2 className="mt-3 text-lg font-semibold text-slate-800 dark:text-slate-100">
        Нічого не знайдено за запитом «{query}»
      </h2>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Перевірте ім'я або ID покемона і спробуйте ще раз.</p>
    </div>
  )
}
