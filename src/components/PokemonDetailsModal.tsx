import { useEffect, useRef, useState } from 'react'
import type { Pokemon, PokemonDetails } from '../api/pokeapi'
import { Loader } from './Loader'

// Base stats in the games never exceed 255, so it is the 100% mark of a bar.
const MAX_BASE_STAT = 255

const TYPE_COLORS: Record<string, string> = {
  normal: 'bg-stone-400 text-white',
  fire: 'bg-orange-500 text-white',
  water: 'bg-blue-500 text-white',
  electric: 'bg-yellow-400 text-slate-900',
  grass: 'bg-green-500 text-white',
  ice: 'bg-cyan-300 text-slate-900',
  fighting: 'bg-red-700 text-white',
  poison: 'bg-purple-500 text-white',
  ground: 'bg-amber-600 text-white',
  flying: 'bg-indigo-400 text-white',
  psychic: 'bg-pink-500 text-white',
  bug: 'bg-lime-500 text-slate-900',
  rock: 'bg-yellow-700 text-white',
  ghost: 'bg-violet-700 text-white',
  dragon: 'bg-indigo-700 text-white',
  dark: 'bg-stone-700 text-white',
  steel: 'bg-slate-400 text-slate-900',
  fairy: 'bg-pink-300 text-slate-900',
}
const UNKNOWN_TYPE_COLOR = 'bg-slate-500 text-white'

// `special-attack` → `Special Attack`
function formatName(name: string): string {
  return name
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

interface PokemonDetailsModalProps {
  pokemon: Pokemon
  details: PokemonDetails | null
  onClose: () => void
}

export function PokemonDetailsModal({ pokemon, details, onClose }: PokemonDetailsModalProps) {
  const closeRef = useRef<HTMLButtonElement>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const [cryFailed, setCryFailed] = useState(false)
  const displayName = formatName(pokemon.name)

  useEffect(() => {
    closeRef.current?.focus()
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  // Stop the cry when the modal closes.
  useEffect(() => () => audioRef.current?.pause(), [])

  const playCry = (url: string) => {
    audioRef.current?.pause()
    const audio = new Audio(url)
    audioRef.current = audio
    setCryFailed(false)
    audio.play().catch((err: unknown) => {
      // A newer click replaced this audio; its rejection is not an error.
      if (err instanceof DOMException && err.name === 'AbortError') return
      setCryFailed(true)
    })
  }

  const cries = details
    ? [
        { label: 'Новий крик', url: details.cries.latest },
        { label: 'Класичний крик', url: details.cries.legacy },
      ].filter((c): c is { label: string; url: string } => c.url !== null)
    : []

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pokemon-modal-title"
        className="relative max-h-full w-full max-w-md overflow-y-auto rounded-2xl bg-white p-6 shadow-xl dark:bg-slate-800 dark:ring-1 dark:ring-slate-700"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Закрити"
          title="Закрити"
          className="absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:outline-none dark:text-slate-300 dark:hover:bg-slate-700"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>

        <div className="flex flex-col items-center">
          <div className="aspect-square w-48 rounded-xl bg-slate-50 dark:bg-slate-700/50">
            <img
              src={pokemon.imageUrl}
              alt={displayName}
              width={475}
              height={475}
              className="h-full w-full object-contain p-2"
            />
          </div>
          <span className="mt-3 text-xs font-medium text-slate-400">
            #{String(pokemon.id).padStart(3, '0')}
          </span>
          <h2 id="pokemon-modal-title" className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            {displayName}
          </h2>
        </div>

        {details === null ? (
          <Loader label="Завантажуємо подробиці…" />
        ) : (
          <div className="mt-4 space-y-5">
            {details.types.length > 0 && (
              <section>
                <h3 className="sr-only">Типи</h3>
                <ul className="flex flex-wrap justify-center gap-2">
                  {details.types.map((type) => (
                    <li
                      key={type}
                      className={`rounded-full px-3 py-1 text-sm font-semibold ${TYPE_COLORS[type] ?? UNKNOWN_TYPE_COLOR}`}
                    >
                      {formatName(type)}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {details.stats.length > 0 && (
              <section>
                <h3 className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-200">Характеристики</h3>
                <ul className="space-y-2">
                  {details.stats.map((stat) => {
                    const label = formatName(stat.name)
                    const percent = Math.min(100, (stat.value / MAX_BASE_STAT) * 100)
                    return (
                      <li key={stat.name} className="grid grid-cols-[7.5rem_2.5rem_1fr] items-center gap-2 text-sm">
                        <span className="text-slate-600 dark:text-slate-300">{label}</span>
                        <span className="text-right font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                          {stat.value}
                        </span>
                        <div
                          role="progressbar"
                          aria-label={label}
                          aria-valuenow={stat.value}
                          aria-valuemin={0}
                          aria-valuemax={MAX_BASE_STAT}
                          className="h-2.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700"
                        >
                          <div className="h-full rounded-full bg-red-500" style={{ width: `${percent}%` }} />
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </section>
            )}

            {cries.length > 0 && (
              <section>
                <h3 className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-200">Звуки</h3>
                <div className="flex flex-wrap gap-2">
                  {cries.map((cry) => (
                    <button
                      key={cry.label}
                      type="button"
                      onClick={() => playCry(cry.url)}
                      className="flex items-center gap-2 rounded-full bg-red-500 px-4 py-2 text-sm font-medium text-white hover:bg-red-600"
                    >
                      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
                        <path d="M8 5v14l11-7z" />
                      </svg>
                      {cry.label}
                    </button>
                  ))}
                </div>
                {cryFailed && (
                  <p role="alert" className="mt-2 text-sm text-red-600 dark:text-red-400">
                    Не вдалося відтворити звук
                  </p>
                )}
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
