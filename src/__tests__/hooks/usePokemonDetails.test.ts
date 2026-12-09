import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchPokemonDetails, type PokemonDetails } from '../../api/pokeapi'
import { usePokemonDetails } from '../../hooks/usePokemonDetails'
import { deferred, makePokemon } from '../helpers'

vi.mock('../../api/pokeapi', () => ({ fetchPokemonDetails: vi.fn() }))
const fetchDetails = vi.mocked(fetchPokemonDetails)

const bulbasaur = makePokemon(1, 'bulbasaur')
const DETAILS: PokemonDetails = {
  ...bulbasaur,
  types: ['grass'],
  stats: [{ name: 'hp', value: 45 }],
  cries: { latest: 'latest.ogg', legacy: null },
}

beforeEach(() => {
  fetchDetails.mockReset()
})

describe('usePokemonDetails', () => {
  it('is idle and does not fetch until a Pokémon is opened', () => {
    const { result } = renderHook(() => usePokemonDetails())

    expect(result.current).toMatchObject({ selected: null, details: null, status: 'idle', error: null })
    expect(fetchDetails).not.toHaveBeenCalled()
  })

  it('opens a Pokémon and loads its details', async () => {
    fetchDetails.mockResolvedValue(DETAILS)
    const { result } = renderHook(() => usePokemonDetails())

    act(() => result.current.open(bulbasaur))

    expect(result.current.selected).toBe(bulbasaur)
    expect(result.current.status).toBe('loading')
    await waitFor(() => expect(result.current.status).toBe('idle'))
    expect(fetchDetails).toHaveBeenCalledWith(1, expect.any(AbortSignal))
    expect(result.current.details).toBe(DETAILS)
  })

  it('fetches again when the same Pokémon is reopened', async () => {
    fetchDetails.mockResolvedValue(DETAILS)
    const { result } = renderHook(() => usePokemonDetails())
    act(() => result.current.open(bulbasaur))
    await waitFor(() => expect(result.current.details).toBe(DETAILS))

    act(() => result.current.close())
    act(() => result.current.open(bulbasaur))

    expect(result.current.details).toBeNull()
    await waitFor(() => expect(result.current.details).toBe(DETAILS))
    expect(fetchDetails).toHaveBeenCalledTimes(2)
  })

  it('stores the error and retries', async () => {
    fetchDetails.mockRejectedValueOnce(new Error('Покемона не знайдено.'))
    fetchDetails.mockResolvedValueOnce(DETAILS)
    const { result } = renderHook(() => usePokemonDetails())

    act(() => result.current.open(bulbasaur))
    await waitFor(() => expect(result.current.status).toBe('error'))
    expect(result.current.error).toBe('Покемона не знайдено.')

    act(() => result.current.retry())
    expect(result.current.error).toBeNull()
    expect(result.current.status).toBe('loading')
    await waitFor(() => expect(result.current.details).toBe(DETAILS))
    expect(fetchDetails).toHaveBeenCalledTimes(2)
  })

  it('uses a generic message for non-Error failures', async () => {
    fetchDetails.mockRejectedValue(null)
    const { result } = renderHook(() => usePokemonDetails())

    act(() => result.current.open(bulbasaur))

    await waitFor(() => expect(result.current.error).toBe('Невідома помилка'))
  })

  it('resets everything and aborts the request on close', async () => {
    const pending = deferred<PokemonDetails>()
    fetchDetails.mockReturnValue(pending.promise)
    const { result } = renderHook(() => usePokemonDetails())
    act(() => result.current.open(bulbasaur))
    const signal = fetchDetails.mock.calls[0][1]!

    act(() => result.current.close())

    expect(signal.aborted).toBe(true)
    expect(result.current).toMatchObject({ selected: null, details: null, status: 'idle', error: null })
    await act(async () => pending.reject(new Error('aborted')))
    expect(result.current.error).toBeNull()
  })
})
