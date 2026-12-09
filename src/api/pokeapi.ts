const DEFAULT_API_BASE = 'https://pokeapi.co/api/v2'

const ARTWORK_BASE =
  'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork'

export interface Pokemon {
  id: number
  name: string
  imageUrl: string
}

export interface PokemonPage {
  items: Pokemon[]
  hasMore: boolean
}

export interface PokemonStat {
  name: string
  value: number
}

export interface PokemonDetails extends Pokemon {
  types: string[]
  stats: PokemonStat[]
  cries: { latest: string | null; legacy: string | null }
}

interface NamedApiResource {
  name: string
  url: string
}

interface PokemonListResponse {
  count: number
  next: string | null
  previous: string | null
  results: NamedApiResource[]
}

// Only `id` and `name` are validated up front; the optional fields are checked while
// mapping, so a malformed type, stat or cry is dropped instead of failing the whole modal.
interface PokemonDetailsResponse {
  id: number
  name: string
  types?: unknown
  stats?: unknown
  cries?: unknown
}

// In dev mode, a query param (`?apiBase=<url>`, or `?detailsApiBase=<url>` for the details
// request only) overrides the API root so error states can be tested.
function getApiBase(param: 'apiBase' | 'detailsApiBase' = 'apiBase'): string {
  if (import.meta.env.DEV) {
    const override = new URLSearchParams(window.location.search).get(param)
    if (override) return override.replace(/\/+$/, '')
  }
  return DEFAULT_API_BASE
}

function idFromUrl(url: string): number {
  const match = url.match(/\/pokemon\/(\d+)\/?$/)
  if (!match) throw new Error(`Не вдалося визначити ID покемона з URL: ${url}`)
  return Number(match[1])
}

function artworkUrl(id: number): string {
  return `${ARTWORK_BASE}/${id}.png`
}

function toPokemon({ name, url }: NamedApiResource): Pokemon {
  const id = idFromUrl(url)
  return { id, name, imageUrl: artworkUrl(id) }
}

const INVALID_RESPONSE_MESSAGE = 'PokeAPI повернув некоректну відповідь.'

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

// The body is untrusted until a validator confirms its shape, so a wrong-shaped or
// non-JSON response becomes a Ukrainian error instead of an English TypeError/SyntaxError.
async function requestJson<T>(
  url: string,
  isValid: (data: unknown) => data is T,
  signal?: AbortSignal,
  notFoundMessage?: string,
): Promise<T> {
  let response: Response
  try {
    response = await fetch(url, { signal })
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err
    throw new Error('Не вдалося з’єднатися з PokeAPI. Перевірте підключення до інтернету.', {
      cause: err,
    })
  }

  if (response.status === 404 && notFoundMessage) throw new Error(notFoundMessage)
  if (!response.ok) {
    throw new Error(`PokeAPI повернув помилку ${response.status} ${response.statusText}`.trim())
  }

  let data: unknown
  try {
    data = await response.json()
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err
    throw new Error(INVALID_RESPONSE_MESSAGE, { cause: err })
  }

  if (!isValid(data)) throw new Error(INVALID_RESPONSE_MESSAGE)
  return data
}

function isPokemonListResponse(data: unknown): data is PokemonListResponse {
  return (
    isObject(data) &&
    (data.next === null || typeof data.next === 'string') &&
    Array.isArray(data.results) &&
    data.results.every((r) => isObject(r) && typeof r.name === 'string' && typeof r.url === 'string')
  )
}

function isPokemonDetailsResponse(data: unknown): data is PokemonDetailsResponse {
  return isObject(data) && Number.isInteger(data.id) && typeof data.name === 'string'
}

export async function fetchPokemonPage(
  offset: number,
  limit: number,
  signal?: AbortSignal,
): Promise<PokemonPage> {
  const data = await requestJson(
    `${getApiBase()}/pokemon?limit=${limit}&offset=${offset}`,
    isPokemonListResponse,
    signal,
  )
  return { items: data.results.map(toPokemon), hasMore: data.next !== null }
}

// The list endpoint has no name filter, so search loads every name once and filters on the client.
export async function fetchAllPokemon(signal?: AbortSignal): Promise<Pokemon[]> {
  const data = await requestJson(`${getApiBase()}/pokemon?limit=100000`, isPokemonListResponse, signal)
  return data.results.map(toPokemon)
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : []
}

function nonEmpty(value: unknown): string | null {
  return typeof value === 'string' && value.trim() !== '' ? value : null
}

function toPokemonDetails(data: PokemonDetailsResponse): PokemonDetails {
  const types = asArray(data.types).flatMap((t) => {
    const name = isObject(t) && isObject(t.type) ? nonEmpty(t.type.name) : null
    return name !== null ? [name] : []
  })

  const stats = asArray(data.stats).flatMap((s) => {
    if (!isObject(s)) return []
    const name = isObject(s.stat) ? nonEmpty(s.stat.name) : null
    const value = s.base_stat
    return name !== null && typeof value === 'number' && Number.isFinite(value) ? [{ name, value }] : []
  })

  const cries = isObject(data.cries) ? data.cries : {}

  return {
    id: data.id,
    name: data.name,
    imageUrl: artworkUrl(data.id),
    types,
    stats,
    cries: { latest: nonEmpty(cries.latest), legacy: nonEmpty(cries.legacy) },
  }
}

export async function fetchPokemonDetails(id: number, signal?: AbortSignal): Promise<PokemonDetails> {
  const data = await requestJson(
    `${getApiBase('detailsApiBase')}/pokemon/${id}`,
    isPokemonDetailsResponse,
    signal,
    'Покемона не знайдено.',
  )
  return toPokemonDetails(data)
}
