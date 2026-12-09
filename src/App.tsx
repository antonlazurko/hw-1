import { EmptyState } from './components/EmptyState'
import { ErrorModal } from './components/ErrorModal'
import { Loader } from './components/Loader'
import { PokemonDetailsModal } from './components/PokemonDetailsModal'
import { PokemonGrid } from './components/PokemonGrid'
import { SearchBar } from './components/SearchBar'
import { ThemeToggle } from './components/ThemeToggle'
import { usePokemonDetails } from './hooks/usePokemonDetails'
import { usePokemonList } from './hooks/usePokemonList'
import { usePokemonSearch } from './hooks/usePokemonSearch'
import { useTheme } from './hooks/useTheme'

function App() {
  const catalog = usePokemonList()
  const search = usePokemonSearch()
  const details = usePokemonDetails()
  const { theme, toggleTheme } = useTheme()
  const isSearching = search.query !== ''

  const renderCatalog = () =>
    catalog.status === 'loading' && catalog.pokemon.length === 0 ? (
      <Loader />
    ) : (
      <PokemonGrid
        pokemon={catalog.pokemon}
        status={catalog.status}
        hasMore={catalog.hasMore}
        onLoadMore={catalog.loadMore}
        onSelect={details.open}
      />
    )

  const renderSearch = () => {
    if (search.status === 'loading') return <Loader label="Шукаємо…" />
    if (search.isReady && search.total === 0) return <EmptyState query={search.query} />
    return (
      <PokemonGrid
        pokemon={search.results}
        status={search.status}
        hasMore={search.hasMore}
        onLoadMore={search.isReady ? search.loadMore : search.retry}
        onSelect={details.open}
      />
    )
  }

  const active = isSearching ? search : catalog

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="relative bg-red-500 py-6 text-center text-white shadow dark:bg-red-900">
        <div className="absolute top-4 right-4">
          <ThemeToggle theme={theme} onToggle={toggleTheme} />
        </div>
        <h1 className="text-3xl font-bold tracking-tight">Pokédex</h1>
        <p className="mt-1 text-sm text-red-100 dark:text-red-200">Каталог покемонів з PokeAPI</p>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8">
        <SearchBar isActive={isSearching} onSearch={search.search} onClear={search.clear} />
        {isSearching ? renderSearch() : renderCatalog()}
      </main>

      {details.selected && !details.error && (
        <PokemonDetailsModal pokemon={details.selected} details={details.details} onClose={details.close} />
      )}

      {/* One modal at a time: a list error waits (it stays in state) until the details modal
          closes, and a details error replaces the details modal. */}
      {details.error ? (
        <ErrorModal
          title="Не вдалося завантажити покемона"
          message={details.error}
          onRetry={details.retry}
          onClose={details.close}
        />
      ) : (
        !details.selected &&
        active.error && (
          <ErrorModal message={active.error} onRetry={active.retry} onClose={active.dismissError} />
        )
      )}
    </div>
  )
}

export default App
