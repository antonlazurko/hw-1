import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchAllPokemon, fetchPokemonDetails, fetchPokemonPage } from '../../api/pokeapi'
import { abortError, ARTWORK, jsonResponse, listBody } from '../helpers'

const API = 'https://pokeapi.co/api/v2'
const INVALID = 'PokeAPI повернув некоректну відповідь.'
const NETWORK = 'Не вдалося з’єднатися з PokeAPI. Перевірте підключення до інтернету.'

const fetchMock = vi.fn<typeof fetch>()

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

function calledUrl(call = 0): string {
  return String(fetchMock.mock.calls[call][0])
}

describe('fetchPokemonPage', () => {
  it('requests the page and maps names, IDs and artwork', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        next: 'https://pokeapi.co/api/v2/pokemon?offset=26&limit=2',
        results: [
          { name: 'bulbasaur', url: 'https://pokeapi.co/api/v2/pokemon/1/' },
          { name: 'ivysaur', url: 'https://pokeapi.co/api/v2/pokemon/2' },
        ],
      }),
    )
    const signal = new AbortController().signal

    const page = await fetchPokemonPage(24, 2, signal)

    expect(calledUrl()).toBe(`${API}/pokemon?limit=2&offset=24`)
    expect(fetchMock.mock.calls[0][1]).toEqual({ signal })
    expect(page).toEqual({
      items: [
        { id: 1, name: 'bulbasaur', imageUrl: `${ARTWORK}/1.png` },
        { id: 2, name: 'ivysaur', imageUrl: `${ARTWORK}/2.png` },
      ],
      hasMore: true,
    })
  })

  it('reports no more pages when `next` is null', async () => {
    fetchMock.mockResolvedValue(jsonResponse(listBody([{ id: 1025, name: 'pecharunt' }])))
    const page = await fetchPokemonPage(1024, 24)
    expect(page.hasMore).toBe(false)
  })

  it('fails when an item URL has no Pokémon ID', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ next: null, results: [{ name: 'x', url: 'https://pokeapi.co/api/v2/ability/1/' }] }),
    )
    await expect(fetchPokemonPage(0, 24)).rejects.toThrow(
      'Не вдалося визначити ID покемона з URL: https://pokeapi.co/api/v2/ability/1/',
    )
  })

  it.each([
    ['an empty object', {}],
    ['null', null],
    ['results that are not an array', { next: null, results: {} }],
    ['a result without url', { next: null, results: [{ name: 'a' }] }],
    ['a result that is not an object', { next: null, results: ['a'] }],
    ['a numeric `next`', { next: 1, results: [] }],
  ])('rejects a response with %s', async (_label, body) => {
    fetchMock.mockResolvedValue(jsonResponse(body))
    await expect(fetchPokemonPage(0, 24)).rejects.toThrow(INVALID)
  })

  it('rejects a body that is not JSON', async () => {
    fetchMock.mockResolvedValue(new Response('<html></html>', { status: 200 }))
    await expect(fetchPokemonPage(0, 24)).rejects.toThrow(INVALID)
  })

  it('turns a network failure into a Ukrainian message and keeps the cause', async () => {
    const cause = new TypeError('Failed to fetch')
    fetchMock.mockRejectedValue(cause)

    const error = await fetchPokemonPage(0, 24).catch((e: unknown) => e)

    expect(error).toBeInstanceOf(Error)
    expect((error as Error).message).toBe(NETWORK)
    expect((error as Error).cause).toBe(cause)
  })

  it('rethrows AbortError from fetch untouched', async () => {
    const abort = abortError()
    fetchMock.mockRejectedValue(abort)
    await expect(fetchPokemonPage(0, 24)).rejects.toBe(abort)
  })

  it('rethrows AbortError raised while reading the body', async () => {
    const abort = abortError()
    const response = jsonResponse({})
    vi.spyOn(response, 'json').mockRejectedValue(abort)
    fetchMock.mockResolvedValue(response)
    await expect(fetchPokemonPage(0, 24)).rejects.toBe(abort)
  })

  it('reports the HTTP status and status text', async () => {
    fetchMock.mockResolvedValue(new Response('', { status: 500, statusText: 'Internal Server Error' }))
    await expect(fetchPokemonPage(0, 24)).rejects.toThrow('PokeAPI повернув помилку 500 Internal Server Error')
  })

  it('has no trailing space when the status text is empty', async () => {
    fetchMock.mockResolvedValue(new Response('', { status: 503 }))
    const error = (await fetchPokemonPage(0, 24).catch((e: unknown) => e)) as Error
    expect(error.message).toBe('PokeAPI повернув помилку 503')
  })

  it('treats 404 on the list as a generic HTTP error', async () => {
    fetchMock.mockResolvedValue(new Response('', { status: 404, statusText: 'Not Found' }))
    await expect(fetchPokemonPage(0, 24)).rejects.toThrow('PokeAPI повернув помилку 404 Not Found')
  })
})

describe('fetchAllPokemon', () => {
  it('requests every name in one call', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(listBody([{ id: 25, name: 'pikachu' }, { id: 10080, name: 'pikachu-rock-star' }])),
    )

    const all = await fetchAllPokemon()

    expect(calledUrl()).toBe(`${API}/pokemon?limit=100000`)
    expect(all.map((p) => p.id)).toEqual([25, 10080])
    expect(all[1].imageUrl).toBe(`${ARTWORK}/10080.png`)
  })
})

describe('fetchPokemonDetails', () => {
  const fullBody = {
    id: 1,
    name: 'bulbasaur',
    types: [{ type: { name: 'grass' } }, { type: { name: 'poison' } }],
    stats: [
      { base_stat: 45, stat: { name: 'hp' } },
      { base_stat: 65, stat: { name: 'special-attack' } },
    ],
    cries: { latest: 'https://cries/latest/1.ogg', legacy: 'https://cries/legacy/1.ogg' },
  }

  it('requests one Pokémon and maps its details', async () => {
    fetchMock.mockResolvedValue(jsonResponse(fullBody))

    const details = await fetchPokemonDetails(1)

    expect(calledUrl()).toBe(`${API}/pokemon/1`)
    expect(details).toEqual({
      id: 1,
      name: 'bulbasaur',
      imageUrl: `${ARTWORK}/1.png`,
      types: ['grass', 'poison'],
      stats: [
        { name: 'hp', value: 45 },
        { name: 'special-attack', value: 65 },
      ],
      cries: { latest: 'https://cries/latest/1.ogg', legacy: 'https://cries/legacy/1.ogg' },
    })
  })

  it('drops malformed types, stats and cries', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        id: 7,
        name: 'squirtle',
        types: [{ type: { name: 'water' } }, { type: { name: '  ' } }, { type: null }, 'fire', { slot: 1 }],
        stats: [
          { base_stat: 44, stat: { name: 'hp' } },
          { base_stat: '48', stat: { name: 'attack' } },
          { base_stat: null, stat: { name: 'defense' } },
          { base_stat: 50, stat: { name: '' } },
          { base_stat: 50, stat: null },
          null,
        ],
        cries: { latest: '', legacy: null },
      }),
    )

    const details = await fetchPokemonDetails(7)

    expect(details.types).toEqual(['water'])
    expect(details.stats).toEqual([{ name: 'hp', value: 44 }])
    expect(details.cries).toEqual({ latest: null, legacy: null })
  })

  it('drops non-finite stat values', async () => {
    const response = jsonResponse({})
    vi.spyOn(response, 'json').mockResolvedValue({
      id: 7,
      name: 'squirtle',
      stats: [
        { base_stat: Number.NaN, stat: { name: 'hp' } },
        { base_stat: Number.POSITIVE_INFINITY, stat: { name: 'speed' } },
      ],
    })
    fetchMock.mockResolvedValue(response)

    const details = await fetchPokemonDetails(7)

    expect(details.stats).toEqual([])
  })

  it('returns empty collections when optional fields are missing or of the wrong type', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ id: 10080, name: 'pikachu-rock-star' }))
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ id: 25, name: 'pikachu', types: 'electric', stats: {}, cries: 'loud' }),
    )

    for (const id of [10080, 25]) {
      const details = await fetchPokemonDetails(id)
      expect(details.types).toEqual([])
      expect(details.stats).toEqual([])
      expect(details.cries).toEqual({ latest: null, legacy: null })
    }
  })

  it('shows a dedicated message for 404', async () => {
    fetchMock.mockResolvedValue(new Response('Not Found', { status: 404, statusText: 'Not Found' }))
    await expect(fetchPokemonDetails(99999)).rejects.toThrow('Покемона не знайдено.')
  })

  it.each([
    ['no id', { name: 'bulbasaur' }],
    ['a fractional id', { id: 1.5, name: 'bulbasaur' }],
    ['no name', { id: 1 }],
    ['null', null],
  ])('rejects details with %s', async (_label, body) => {
    fetchMock.mockResolvedValue(jsonResponse(body))
    await expect(fetchPokemonDetails(1)).rejects.toThrow(INVALID)
  })
})

describe('dev-only API base override', () => {
  it('uses ?apiBase= for every request and trims trailing slashes', async () => {
    window.history.replaceState(null, '', '/?apiBase=http://localhost:1/api//')
    fetchMock.mockResolvedValueOnce(jsonResponse(listBody([])))
    fetchMock.mockResolvedValueOnce(jsonResponse({ id: 1, name: 'bulbasaur' }))

    await fetchPokemonPage(0, 24)
    await fetchPokemonDetails(1)

    expect(calledUrl(0)).toBe('http://localhost:1/api/pokemon?limit=24&offset=0')
    expect(calledUrl(1)).toBe(`${API}/pokemon/1`)
  })

  it('uses ?detailsApiBase= only for the details request', async () => {
    window.history.replaceState(null, '', '/?detailsApiBase=http://localhost:2/api')
    fetchMock.mockResolvedValueOnce(jsonResponse(listBody([])))
    fetchMock.mockResolvedValueOnce(jsonResponse({ id: 1, name: 'bulbasaur' }))

    await fetchPokemonPage(0, 24)
    await fetchPokemonDetails(1)

    expect(calledUrl(0)).toBe(`${API}/pokemon?limit=24&offset=0`)
    expect(calledUrl(1)).toBe('http://localhost:2/api/pokemon/1')
  })
})
