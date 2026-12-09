import { useState, type FormEvent } from 'react'

interface SearchBarProps {
  isActive: boolean
  onSearch: (query: string) => void
  onClear: () => void
}

export function SearchBar({ isActive, onSearch, onClear }: SearchBarProps) {
  const [text, setText] = useState('')

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    onSearch(text)
  }

  const handleClear = () => {
    setText('')
    onClear()
  }

  return (
    <form role="search" onSubmit={handleSubmit} className="mx-auto mb-8 flex max-w-xl gap-2">
      <input
        type="search"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Пошук за ім'ям або ID"
        aria-label="Пошук покемона за ім'ям або ID"
        className="min-w-0 flex-1 rounded-full bg-white px-5 py-3 shadow-sm ring-1 ring-slate-300 outline-none focus:ring-2 focus:ring-red-500 dark:bg-slate-800 dark:text-slate-100 dark:ring-slate-600 dark:placeholder-slate-400"
      />
      <button
        type="submit"
        className="rounded-full bg-red-500 px-6 py-3 font-semibold text-white shadow hover:bg-red-600"
      >
        Знайти
      </button>
      {isActive && (
        <button
          type="button"
          onClick={handleClear}
          className="rounded-full bg-white px-5 py-3 font-medium text-slate-700 shadow-sm ring-1 ring-slate-300 hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-600 dark:hover:bg-slate-700"
        >
          Скинути
        </button>
      )}
    </form>
  )
}
