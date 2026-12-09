import type { Pokemon } from '../api/pokeapi'

export const ARTWORK =
  'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork'

export function makePokemon(id: number, name = `pokemon-${id}`): Pokemon {
  return { id, name, imageUrl: `${ARTWORK}/${id}.png` }
}

export function jsonResponse(data: unknown, init: ResponseInit = {}): Response {
  return new Response(JSON.stringify(data), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
    ...init,
  })
}

export function listBody(items: { id: number; name: string }[], next: string | null = null) {
  return {
    count: items.length,
    next,
    previous: null,
    results: items.map(({ id, name }) => ({ name, url: `https://pokeapi.co/api/v2/pokemon/${id}/` })),
  }
}

export function abortError(): DOMException {
  return new DOMException('The operation was aborted.', 'AbortError')
}

// A promise whose settlement the test controls.
export function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}
