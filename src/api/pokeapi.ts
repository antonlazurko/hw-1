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

// In dev mode, `?apiBase=<url>` overrides the API root so the error state can be tested.
function getApiBase(): string {
  if (import.meta.env.DEV) {
    const override = new URLSearchParams(window.location.search).get('apiBase')
    if (override) return override.replace(/\/+$/, '')
  }
  return DEFAULT_API_BASE
}

function idFromUrl(url: string): number {
  const match = url.match(/\/pokemon\/(\d+)\/?$/)
  if (!match) throw new Error(`Не вдалося визначити ID покемона з URL: ${url}`)
  return Number(match[1])
}

export async function fetchPokemonPage(
  offset: number,
  limit: number,
  signal?: AbortSignal,
): Promise<PokemonPage> {
  const url = `${getApiBase()}/pokemon?limit=${limit}&offset=${offset}`

  let response: Response
  try {
    response = await fetch(url, { signal })
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err
    throw new Error('Не вдалося з’єднатися з PokeAPI. Перевірте підключення до інтернету.', {
      cause: err,
    })
  }

  if (!response.ok) {
    throw new Error(`PokeAPI повернув помилку ${response.status} ${response.statusText}`.trim())
  }

  const data = (await response.json()) as PokemonListResponse

  return {
    items: data.results.map(({ name, url }) => {
      const id = idFromUrl(url)
      return { id, name, imageUrl: `${ARTWORK_BASE}/${id}.png` }
    }),
    hasMore: data.next !== null,
  }
}
