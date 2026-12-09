import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchPokemonPage, type PokemonPage } from '../../api/pokeapi'
import { PAGE_SIZE, usePokemonList } from '../../hooks/usePokemonList'
import { deferred, makePokemon } from '../helpers'

vi.mock('../../api/pokeapi', () => ({ fetchPokemonPage: vi.fn() }))
const fetchPage = vi.mocked(fetchPokemonPage)

function page(from: number, count: number, hasMore = true): PokemonPage {
  return { items: Array.from({ length: count }, (_, i) => makePokemon(from + i)), hasMore }
}

beforeEach(() => {
  fetchPage.mockReset()
})

describe('usePokemonList', () => {
  it('loads the first page on mount', async () => {
    fetchPage.mockResolvedValue(page(1, PAGE_SIZE))

    const { result } = renderHook(() => usePokemonList())

    expect(result.current.status).toBe('loading')
    await waitFor(() => expect(result.current.status).toBe('idle'))
    expect(fetchPage).toHaveBeenCalledWith(0, PAGE_SIZE, expect.any(AbortSignal))
    expect(result.current.pokemon).toHaveLength(PAGE_SIZE)
    expect(result.current.hasMore).toBe(true)
    expect(result.current.error).toBeNull()
  })

  it('appends the next page on loadMore', async () => {
    fetchPage.mockResolvedValueOnce(page(1, PAGE_SIZE))
    fetchPage.mockResolvedValueOnce(page(PAGE_SIZE + 1, 3, false))
    const { result } = renderHook(() => usePokemonList())
    await waitFor(() => expect(result.current.status).toBe('idle'))

    act(() => result.current.loadMore())

    expect(result.current.status).toBe('loading')
    await waitFor(() => expect(result.current.status).toBe('idle'))
    expect(fetchPage).toHaveBeenLastCalledWith(PAGE_SIZE, PAGE_SIZE, expect.any(AbortSignal))
    expect(result.current.pokemon.map((p) => p.id)).toEqual(
      Array.from({ length: PAGE_SIZE + 3 }, (_, i) => i + 1),
    )
    expect(result.current.hasMore).toBe(false)
  })

  it('stores the error and retries the same offset from loadMore', async () => {
    fetchPage.mockResolvedValueOnce(page(1, PAGE_SIZE))
    fetchPage.mockRejectedValueOnce(new Error('Помилка мережі'))
    fetchPage.mockResolvedValueOnce(page(PAGE_SIZE + 1, PAGE_SIZE))
    const { result } = renderHook(() => usePokemonList())
    await waitFor(() => expect(result.current.status).toBe('idle'))

    act(() => result.current.loadMore())
    await waitFor(() => expect(result.current.status).toBe('error'))
    expect(result.current.error).toBe('Помилка мережі')
    expect(result.current.pokemon).toHaveLength(PAGE_SIZE)

    act(() => result.current.loadMore())
    expect(result.current.error).toBeNull()
    await waitFor(() => expect(result.current.status).toBe('idle'))
    expect(fetchPage.mock.calls.map((c) => c[0])).toEqual([0, PAGE_SIZE, PAGE_SIZE])
    expect(result.current.pokemon).toHaveLength(PAGE_SIZE * 2)
  })

  it('retries the first page and replaces the list', async () => {
    fetchPage.mockRejectedValueOnce('boom')
    fetchPage.mockResolvedValueOnce(page(1, 2))
    const { result } = renderHook(() => usePokemonList())

    await waitFor(() => expect(result.current.status).toBe('error'))
    expect(result.current.error).toBe('Невідома помилка')

    act(() => result.current.retry())
    expect(result.current.status).toBe('loading')
    await waitFor(() => expect(result.current.status).toBe('idle'))
    expect(fetchPage.mock.calls.map((c) => c[0])).toEqual([0, 0])
    expect(result.current.pokemon.map((p) => p.id)).toEqual([1, 2])
  })

  it('dismisses the error but keeps the error status', async () => {
    fetchPage.mockRejectedValue(new Error('Помилка'))
    const { result } = renderHook(() => usePokemonList())
    await waitFor(() => expect(result.current.error).toBe('Помилка'))

    act(() => result.current.dismissError())

    expect(result.current.error).toBeNull()
    expect(result.current.status).toBe('error')
  })

  it('aborts the request on unmount and ignores its failure', async () => {
    const pending = deferred<PokemonPage>()
    fetchPage.mockReturnValue(pending.promise)
    const { result, unmount } = renderHook(() => usePokemonList())
    const signal = fetchPage.mock.calls[0][2]!

    unmount()
    expect(signal.aborted).toBe(true)
    await act(async () => pending.reject(new Error('aborted')))
    expect(result.current.error).toBeNull()
  })
})
