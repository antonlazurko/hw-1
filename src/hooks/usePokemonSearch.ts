import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { fetchAllPokemon, type Pokemon } from '../api/pokeapi'
import { PAGE_SIZE } from './usePokemonList'

type Status = 'loading' | 'idle' | 'error'

// A query matches by name substring, or by exact ID when it is a number (optionally `#025`).
function matches(pokemon: Pokemon, query: string): boolean {
  if (/^#?\d+$/.test(query) && pokemon.id === Number(query.replace('#', ''))) return true
  return pokemon.name.includes(query)
}

export function usePokemonSearch() {
  const [query, setQuery] = useState('')
  // Full name list, loaded once on the first search and reused afterwards.
  const [index, setIndex] = useState<Pokemon[] | null>(null)
  const [status, setStatus] = useState<Status>('idle')
  const [error, setError] = useState<string | null>(null)
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const controllerRef = useRef<AbortController | null>(null)

  const loadIndex = useCallback(() => {
    controllerRef.current?.abort()
    const controller = new AbortController()
    controllerRef.current = controller
    setStatus('loading')
    setError(null)

    fetchAllPokemon(controller.signal)
      .then((items) => {
        setIndex([...items].sort((a, b) => a.id - b.id))
        setStatus('idle')
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return
        setError(err instanceof Error ? err.message : 'Невідома помилка')
        setStatus('error')
      })
  }, [])

  useEffect(() => () => controllerRef.current?.abort(), [])

  const search = useCallback(
    (raw: string) => {
      const q = raw.trim().toLowerCase()
      setQuery(q)
      setVisibleCount(PAGE_SIZE)
      if (q && index === null && status !== 'loading') loadIndex()
    },
    [index, status, loadIndex],
  )

  const clear = useCallback(() => search(''), [search])

  const results = useMemo(
    () => (index && query ? index.filter((p) => matches(p, query)) : []),
    [index, query],
  )

  const loadMore = useCallback(() => setVisibleCount((n) => n + PAGE_SIZE), [])
  const dismissError = useCallback(() => setError(null), [])

  return {
    query,
    status,
    error,
    isReady: index !== null,
    results: results.slice(0, visibleCount),
    total: results.length,
    // Until the list is loaded, the page button retries loading it.
    hasMore: index === null || visibleCount < results.length,
    search,
    clear,
    loadMore,
    retry: loadIndex,
    dismissError,
  }
}
