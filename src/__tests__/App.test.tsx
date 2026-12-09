import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { PAGE_SIZE } from '../hooks/usePokemonList'
import { jsonResponse, listBody } from './helpers'

const NETWORK = 'Не вдалося з’єднатися з PokeAPI. Перевірте підключення до інтернету.'

const NAMES = ['bulbasaur', 'ivysaur', 'venusaur', 'charmander', 'charmeleon', 'charizard', 'squirtle']
const ALL = Array.from({ length: PAGE_SIZE + 5 }, (_, i) => ({ id: i + 1, name: NAMES[i] ?? `mon-${i + 1}` }))

type Route = (url: URL) => Response | Promise<Response> | undefined

// Answers PokeAPI requests from the fixtures above; `override` can fail or delay a request.
function installFetch(override: Route = () => undefined) {
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = new URL(String(input))
    const custom = await override(url)
    if (custom) return custom

    const detailsMatch = url.pathname.match(/\/pokemon\/(\d+)$/)
    if (detailsMatch) {
      const id = Number(detailsMatch[1])
      const name = ALL.find((p) => p.id === id)?.name ?? 'unknown'
      return jsonResponse({
        id,
        name,
        types: [{ type: { name: 'grass' } }],
        stats: [{ base_stat: 45, stat: { name: 'hp' } }],
        cries: { latest: `latest/${id}.ogg`, legacy: null },
      })
    }

    const limit = Number(url.searchParams.get('limit'))
    const offset = Number(url.searchParams.get('offset') ?? 0)
    const slice = ALL.slice(offset, offset + limit)
    return jsonResponse(listBody(slice, offset + limit < ALL.length ? 'next' : null))
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

const isPage = (url: URL, offset: number) =>
  url.searchParams.get('limit') === String(PAGE_SIZE) && url.searchParams.get('offset') === String(offset)

function cards() {
  return within(screen.getByRole('list')).getAllByRole('listitem')
}

describe('App', () => {
  beforeEach(() => {
    installFetch()
  })

  it('shows a loader, then the first page of cards', async () => {
    render(<App />)

    expect(screen.getByRole('heading', { name: 'Pokédex' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Завантаження…')
    expect(await screen.findByRole('heading', { name: 'Bulbasaur' })).toBeInTheDocument()
    expect(cards()).toHaveLength(PAGE_SIZE)
  })

  it('loads the next page and hides the button at the end', async () => {
    render(<App />)
    await screen.findByRole('heading', { name: 'Bulbasaur' })

    await userEvent.click(screen.getByRole('button', { name: 'Завантажити ще' }))

    await waitFor(() => expect(cards()).toHaveLength(ALL.length))
    expect(screen.queryByRole('button', { name: 'Завантажити ще' })).not.toBeInTheDocument()
  })

  it('searches by name and resets back to the catalog', async () => {
    render(<App />)
    await screen.findByRole('heading', { name: 'Bulbasaur' })

    await userEvent.type(screen.getByRole('searchbox'), 'char{Enter}')

    await waitFor(() => expect(cards()).toHaveLength(3))
    expect(screen.getByRole('heading', { name: 'Charizard' })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Скинути' }))
    expect(cards()).toHaveLength(PAGE_SIZE)
  })

  it('shows the empty state when the search finds nothing', async () => {
    render(<App />)
    await screen.findByRole('heading', { name: 'Bulbasaur' })

    await userEvent.type(screen.getByRole('searchbox'), 'mewtwo{Enter}')

    expect(await screen.findByText('Нічого не знайдено за запитом «mewtwo»')).toBeInTheDocument()
  })

  it('reports a search index error and retries it from the page button', async () => {
    let failIndex = true
    installFetch((url) => {
      if (url.searchParams.get('limit') !== '100000') return undefined
      if (failIndex) return Promise.reject(new TypeError('Failed to fetch'))
      return undefined
    })
    render(<App />)
    await screen.findByRole('heading', { name: 'Bulbasaur' })

    await userEvent.type(screen.getByRole('searchbox'), 'squirtle{Enter}')
    const modal = await screen.findByRole('dialog', { name: 'Не вдалося завантажити покемонів' })
    expect(modal).toHaveTextContent(NETWORK)

    await userEvent.click(screen.getByRole('button', { name: 'Закрити' }))
    failIndex = false
    await userEvent.click(screen.getByRole('button', { name: 'Спробувати знову' }))

    expect(await screen.findByRole('heading', { name: 'Squirtle' })).toBeInTheDocument()
  })

  it('opens the details modal from a card and closes it', async () => {
    render(<App />)
    await userEvent.click(await screen.findByRole('button', { name: 'Charmander' }))

    const dialog = screen.getByRole('dialog', { name: 'Charmander' })
    expect(await within(dialog).findByRole('progressbar', { name: 'Hp' })).toBeInTheDocument()
    expect(within(dialog).getByText('Grass')).toBeInTheDocument()

    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('replaces the details modal with an error modal and retries', async () => {
    let failDetails = true
    const fetchMock = installFetch((url) =>
      failDetails && url.pathname.endsWith('/pokemon/4')
        ? new Response('', { status: 404, statusText: 'Not Found' })
        : undefined,
    )
    render(<App />)
    await userEvent.click(await screen.findByRole('button', { name: 'Charmander' }))

    const error = await screen.findByRole('dialog', { name: 'Не вдалося завантажити покемона' })
    expect(error).toHaveTextContent('Покемона не знайдено.')
    expect(screen.getAllByRole('dialog')).toHaveLength(1)

    failDetails = false
    await userEvent.click(screen.getByRole('button', { name: 'Повторити' }))

    expect(await screen.findByRole('progressbar', { name: 'Hp' })).toBeInTheDocument()
    expect(fetchMock.mock.calls.filter(([u]) => String(u).endsWith('/pokemon/4'))).toHaveLength(2)
  })

  it('shows a catalog error and offers a retry after closing it', async () => {
    let failPage = true
    installFetch((url) => (failPage && isPage(url, PAGE_SIZE) ? new Response('', { status: 500 }) : undefined))
    render(<App />)
    await screen.findByRole('heading', { name: 'Bulbasaur' })

    await userEvent.click(screen.getByRole('button', { name: 'Завантажити ще' }))
    const modal = await screen.findByRole('dialog', { name: 'Не вдалося завантажити покемонів' })
    expect(modal).toHaveTextContent('PokeAPI повернув помилку 500')

    await userEvent.click(screen.getByRole('button', { name: 'Закрити' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    failPage = false
    await userEvent.click(screen.getByRole('button', { name: 'Спробувати знову' }))
    await waitFor(() => expect(cards()).toHaveLength(ALL.length))
  })

  it('retries the catalog from the error modal', async () => {
    let failFirst = true
    installFetch((url) => {
      if (failFirst && isPage(url, 0)) {
        failFirst = false
        return Promise.reject(new TypeError('Failed to fetch'))
      }
      return undefined
    })
    render(<App />)

    await screen.findByRole('dialog', { name: 'Не вдалося завантажити покемонів' })
    await userEvent.click(screen.getByRole('button', { name: 'Повторити' }))

    expect(await screen.findByRole('heading', { name: 'Bulbasaur' })).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('holds a catalog error until the details modal closes', async () => {
    let rejectPage!: (reason: unknown) => void
    installFetch((url) =>
      isPage(url, PAGE_SIZE)
        ? new Promise<Response>((_, reject) => {
            rejectPage = reject
          })
        : undefined,
    )
    render(<App />)
    await screen.findByRole('heading', { name: 'Bulbasaur' })

    await userEvent.click(screen.getByRole('button', { name: 'Завантажити ще' }))
    await userEvent.click(screen.getByRole('button', { name: 'Bulbasaur' }))
    rejectPage(new TypeError('Failed to fetch'))

    expect(await screen.findByRole('button', { name: 'Спробувати знову' })).toBeInTheDocument()
    expect(screen.getAllByRole('dialog')).toHaveLength(1)
    expect(screen.getByRole('dialog', { name: 'Bulbasaur' })).toBeInTheDocument()

    await userEvent.keyboard('{Escape}')
    expect(screen.getByRole('dialog', { name: 'Не вдалося завантажити покемонів' })).toHaveTextContent(NETWORK)
  })

  it('toggles the theme', async () => {
    render(<App />)

    await userEvent.click(screen.getByRole('button', { name: 'Увімкнути темну тему' }))

    expect(document.documentElement).toHaveClass('dark')
    expect(screen.getByRole('button', { name: 'Увімкнути світлу тему' })).toBeInTheDocument()
    await screen.findByRole('heading', { name: 'Bulbasaur' })
  })
})
