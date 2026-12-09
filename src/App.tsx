import { ErrorModal } from './components/ErrorModal'
import { Loader } from './components/Loader'
import { PokemonCard } from './components/PokemonCard'
import { usePokemonList } from './hooks/usePokemonList'

function App() {
  const { pokemon, status, error, hasMore, loadMore, retry, dismissError } = usePokemonList()
  const isInitialLoad = status === 'loading' && pokemon.length === 0

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <header className="bg-red-500 py-6 text-center text-white shadow">
        <h1 className="text-3xl font-bold tracking-tight">Pokédex</h1>
        <p className="mt-1 text-sm text-red-100">Каталог покемонів з PokeAPI</p>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8">
        {isInitialLoad ? (
          <Loader />
        ) : (
          <>
            {pokemon.length > 0 && (
              <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                {pokemon.map((p) => (
                  <li key={p.id}>
                    <PokemonCard pokemon={p} />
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
                    onClick={loadMore}
                    className="rounded-full bg-red-500 px-6 py-3 font-semibold text-white shadow hover:bg-red-600"
                  >
                    {status === 'error' ? 'Спробувати знову' : 'Завантажити ще'}
                  </button>
                )
              )}
            </div>
          </>
        )}
      </main>

      {error && <ErrorModal message={error} onRetry={retry} onClose={dismissError} />}
    </div>
  )
}

export default App
