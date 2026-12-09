import type { Pokemon } from '../api/pokeapi'
import { Loader } from './Loader'
import { PokemonCard } from './PokemonCard'

interface PokemonGridProps {
  pokemon: Pokemon[]
  status: 'loading' | 'idle' | 'error'
  hasMore: boolean
  onLoadMore: () => void
  onSelect: (pokemon: Pokemon) => void
}

export function PokemonGrid({ pokemon, status, hasMore, onLoadMore, onSelect }: PokemonGridProps) {
  return (
    <>
      {pokemon.length > 0 && (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {pokemon.map((p) => (
            <li key={p.id}>
              <PokemonCard pokemon={p} onSelect={onSelect} />
            </li>
          ))}
        </ul>
      )}

      <div className="mt-8 flex justify-center">
        {status === 'loading' ? (
          <Loader label="Завантажуємо ще…" />
        ) : (
          hasMore && (
            <button
              type="button"
              onClick={onLoadMore}
              className="rounded-full bg-red-500 px-6 py-3 font-semibold text-white shadow hover:bg-red-600"
            >
              {status === 'error' ? 'Спробувати знову' : 'Завантажити ще'}
            </button>
          )
        )}
      </div>
    </>
  )
}
