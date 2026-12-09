import { useCallback, useEffect, useState } from 'react'
import { fetchPokemonDetails, type Pokemon, type PokemonDetails } from '../api/pokeapi'

type Status = 'loading' | 'idle' | 'error'

export function usePokemonDetails() {
  // The clicked card; its name and artwork are shown while details are loading.
  const [selected, setSelected] = useState<Pokemon | null>(null)
  const [details, setDetails] = useState<PokemonDetails | null>(null)
  const [status, setStatus] = useState<Status>('idle')
  const [error, setError] = useState<string | null>(null)
  // Bumping `requestKey` re-runs the effect for the same Pokémon (retry).
  const [requestKey, setRequestKey] = useState(0)

  const selectedId = selected?.id

  useEffect(() => {
    if (selectedId === undefined) return
    const controller = new AbortController()

    fetchPokemonDetails(selectedId, controller.signal)
      .then((data) => {
        setDetails(data)
        setStatus('idle')
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return
        setError(err instanceof Error ? err.message : 'Невідома помилка')
        setStatus('error')
      })

    return () => controller.abort()
  }, [selectedId, requestKey])

  const startLoading = () => {
    setDetails(null)
    setError(null)
    setStatus('loading')
  }

  const open = useCallback((pokemon: Pokemon) => {
    startLoading()
    setSelected(pokemon)
    // Re-opening the same Pokémon after closing must still trigger a request.
    setRequestKey((k) => k + 1)
  }, [])

  const retry = useCallback(() => {
    startLoading()
    setRequestKey((k) => k + 1)
  }, [])

  const close = useCallback(() => {
    setSelected(null)
    setDetails(null)
    setError(null)
    setStatus('idle')
  }, [])

  return { selected, details, status, error, open, retry, close }
}
