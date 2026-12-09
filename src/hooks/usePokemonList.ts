import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchPokemonPage, type Pokemon } from '../api/pokeapi'

export const PAGE_SIZE = 24

type Status = 'loading' | 'idle' | 'error'

export function usePokemonList() {
  const [pokemon, setPokemon] = useState<Pokemon[]>([])
  const [status, setStatus] = useState<Status>('loading')
  const [error, setError] = useState<string | null>(null)
  const [hasMore, setHasMore] = useState(true)
  // Offset of the next page to request; bumping `requestKey` re-runs the effect for it.
  const [offset, setOffset] = useState(0)
  const [requestKey, setRequestKey] = useState(0)
  const nextOffsetRef = useRef(0)

  useEffect(() => {
    const controller = new AbortController()

    fetchPokemonPage(offset, PAGE_SIZE, controller.signal)
      .then((page) => {
        setPokemon((prev) => (offset === 0 ? page.items : [...prev, ...page.items]))
        setHasMore(page.hasMore)
        nextOffsetRef.current = offset + page.items.length
        setStatus('idle')
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return
        setError(err instanceof Error ? err.message : 'Невідома помилка')
        setStatus('error')
      })

    return () => controller.abort()
  }, [offset, requestKey])

  const startLoading = () => {
    setStatus('loading')
    setError(null)
  }

  const loadMore = useCallback(() => {
    startLoading()
    if (nextOffsetRef.current === offset) {
      // Same offset as the last (failed) request: force a re-run.
      setRequestKey((k) => k + 1)
    } else {
      setOffset(nextOffsetRef.current)
    }
  }, [offset])

  const retry = useCallback(() => {
    startLoading()
    setRequestKey((k) => k + 1)
  }, [])

  const dismissError = useCallback(() => setError(null), [])

  return { pokemon, status, error, hasMore, loadMore, retry, dismissError }
}
