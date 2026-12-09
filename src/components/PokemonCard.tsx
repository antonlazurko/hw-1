import type { Pokemon } from '../api/pokeapi'

interface PokemonCardProps {
  pokemon: Pokemon
  onSelect: (pokemon: Pokemon) => void
}

export function PokemonCard({ pokemon, onSelect }: PokemonCardProps) {
  const displayName = pokemon.name.charAt(0).toUpperCase() + pokemon.name.slice(1)

  return (
    <article className="relative flex cursor-pointer flex-col items-center rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 transition dark:bg-slate-800 dark:ring-slate-700 hover:-translate-y-1 hover:shadow-md has-focus-visible:ring-2 has-focus-visible:ring-red-500">
      <div className="aspect-square w-full rounded-xl bg-slate-50 dark:bg-slate-700/50">
        <img
          src={pokemon.imageUrl}
          alt={displayName}
          loading="lazy"
          width={475}
          height={475}
          className="h-full w-full object-contain p-2"
        />
      </div>
      <span className="mt-3 text-xs font-medium text-slate-400">
        #{String(pokemon.id).padStart(3, '0')}
      </span>
      <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100">
        {/* The ::after overlay stretches the button over the whole card, keeping it clickable. */}
        <button
          type="button"
          onClick={() => onSelect(pokemon)}
          className="cursor-pointer outline-none after:absolute after:inset-0 after:rounded-2xl"
        >
          {displayName}
        </button>
      </h2>
    </article>
  )
}
