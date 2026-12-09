import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchAllPokemon, type Pokemon } from '../../api/pokeapi'
import { PAGE_SIZE } from '../../hooks/usePokemonList'
import { usePokemonSearch } from '../../hooks/usePokemonSearch'
import { deferred, makePokemon } from '../helpers'

vi.mock('../../api/pokeapi', () => ({ fetchAllPokemon: vi.fn() }))
const fetchAll = vi.mocked(fetchAllPokemon)

const INDEX = [
  makePokemon(25, 'pikachu'),
  makePokemon(1, 'bulbasaur'),
  makePokemon(10080, 'pikachu-rock-star'),
  makePokemon(26, 'raichu'),
]

beforeEach(() => {
  fetchAll.mockReset()
})

async function renderReady(index: Pokemon[] = INDEX, query = 'pika') {
  fetchAll.mockResolvedValue(index)
  const hook = renderHook(() => usePokemonSearch())
  act(() => hook.result.current.search(query))
  await waitFor(() => expect(hook.result.current.isReady).toBe(true))
  return hook
}

describe('usePokemonSearch', () => {
  it('starts idle and does not load the index for an empty query', () => {
    const { result } = renderHook(() => usePokemonSearch())

    act(() => result.current.search('   '))

    expect(fetchAll).not.toHaveBeenCalled()
    expect(result.current).toMatchObject({
      query: '',
      status: 'idle',
      error: null,
      isReady: false,
      results: [],
      total: 0,
      hasMore: true,
    })
  })

  it('loads the index on the first search, sorted by ID', async () => {
    fetchAll.mockResolvedValue(INDEX)
    const { result } = renderHook(() => usePokemonSearch())

    act(() => result.current.search('  PIKA '))

    expect(result.current.query).toBe('pika')
    expect(result.current.status).toBe('loading')
    await waitFor(() => expect(result.current.status).toBe('idle'))
    expect(result.current.results.map((p) => p.id)).toEqual([25, 10080])
    expect(result.current.total).toBe(2)
    expect(result.current.hasMore).toBe(false)
  })

  it('reuses the loaded index for later searches', async () => {
    const { result } = await renderReady()

    act(() => result.current.search('chu'))

    expect(fetchAll).toHaveBeenCalledTimes(1)
    expect(result.current.results.map((p) => p.name)).toEqual(['pikachu', 'raichu', 'pikachu-rock-star'])
  })

  it.each([
    ['25', [25]],
    ['#025', [25]],
    // `1` is the exact ID of Bulbasaur and a substring of `porygon1`'s name, not of ID 10080.
    ['1', [1, 137]],
  ])('matches %s by exact ID or by name', async (query, ids) => {
    const { result } = await renderReady([...INDEX, makePokemon(137, 'porygon1')])

    act(() => result.current.search(query))

    expect(result.current.results.map((p) => p.id)).toEqual(ids)
  })

  it('pages through results with loadMore', async () => {
    const many = Array.from({ length: PAGE_SIZE * 2 + 5 }, (_, i) => makePokemon(i + 1, `mon-${i + 1}`))
    const { result } = await renderReady(many, 'mon')

    expect(result.current.results).toHaveLength(PAGE_SIZE)
    expect(result.current.total).toBe(many.length)
    expect(result.current.hasMore).toBe(true)

    act(() => result.current.loadMore())
    expect(result.current.results).toHaveLength(PAGE_SIZE * 2)

    act(() => result.current.loadMore())
    expect(result.current.results).toHaveLength(many.length)
    expect(result.current.hasMore).toBe(false)

    // A new search starts from the first page again.
    act(() => result.current.search('mon'))
    expect(result.current.results).toHaveLength(PAGE_SIZE)
  })

  it('clears the query', async () => {
    const { result } = await renderReady()

    act(() => result.current.clear())

    expect(result.current.query).toBe('')
    expect(result.current.results).toEqual([])
    expect(result.current.isReady).toBe(true)
  })

  it('does not start a second load while the index is loading', () => {
    fetchAll.mockReturnValue(new Promise(() => {}))
    const { result } = renderHook(() => usePokemonSearch())

    act(() => result.current.search('pika'))
    act(() => result.current.search('bulba'))

    expect(fetchAll).toHaveBeenCalledTimes(1)
  })

  it('reports an error, dismisses it and retries', async () => {
    fetchAll.mockRejectedValueOnce(new Error('Немає мережі'))
    fetchAll.mockResolvedValueOnce(INDEX)
    const { result } = renderHook(() => usePokemonSearch())

    act(() => result.current.search('pika'))
    await waitFor(() => expect(result.current.status).toBe('error'))
    expect(result.current.error).toBe('Немає мережі')
    expect(result.current.hasMore).toBe(true)

    act(() => result.current.dismissError())
    expect(result.current.error).toBeNull()

    act(() => result.current.retry())
    await waitFor(() => expect(result.current.isReady).toBe(true))
    expect(result.current.results.map((p) => p.id)).toEqual([25, 10080])
  })

  it('uses a generic message for non-Error failures', async () => {
    fetchAll.mockRejectedValue(42)
    const { result } = renderHook(() => usePokemonSearch())

    act(() => result.current.search('pika'))

    await waitFor(() => expect(result.current.error).toBe('Невідома помилка'))
  })

  it('aborts the previous load on retry and on unmount', async () => {
    const first = deferred<Pokemon[]>()
    fetchAll.mockReturnValueOnce(first.promise)
    fetchAll.mockReturnValueOnce(new Promise(() => {}))
    const { result, unmount } = renderHook(() => usePokemonSearch())

    act(() => result.current.search('pika'))
    const firstSignal = fetchAll.mock.calls[0][0]!
    act(() => result.current.retry())
    expect(firstSignal.aborted).toBe(true)

    await act(async () => first.reject(new Error('aborted')))
    expect(result.current.error).toBeNull()
    expect(result.current.status).toBe('loading')

    const secondSignal = fetchAll.mock.calls[1][0]!
    unmount()
    expect(secondSignal.aborted).toBe(true)
  })
})
