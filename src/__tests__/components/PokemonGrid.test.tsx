import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ComponentProps } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { PokemonGrid } from '../../components/PokemonGrid'
import { makePokemon } from '../helpers'

const list = [makePokemon(1, 'bulbasaur'), makePokemon(4, 'charmander')]

function renderGrid(props: Partial<ComponentProps<typeof PokemonGrid>> = {}) {
  const handlers = { onLoadMore: vi.fn(), onSelect: vi.fn() }
  render(<PokemonGrid pokemon={list} status="idle" hasMore {...handlers} {...props} />)
  return handlers
}

describe('PokemonGrid', () => {
  it('renders one card per Pokémon', () => {
    renderGrid()
    const items = within(screen.getByRole('list')).getAllByRole('listitem')
    expect(items).toHaveLength(2)
    expect(screen.getByRole('heading', { name: 'Charmander' })).toBeInTheDocument()
  })

  it('renders no list when there are no Pokémon', () => {
    renderGrid({ pokemon: [] })
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
  })

  it('loads more on click', async () => {
    const { onLoadMore } = renderGrid()
    await userEvent.click(screen.getByRole('button', { name: 'Завантажити ще' }))
    expect(onLoadMore).toHaveBeenCalledOnce()
  })

  it('offers a retry after an error', async () => {
    const { onLoadMore } = renderGrid({ status: 'error' })
    await userEvent.click(screen.getByRole('button', { name: 'Спробувати знову' }))
    expect(onLoadMore).toHaveBeenCalledOnce()
  })

  it('shows a loader instead of the button while loading', () => {
    renderGrid({ status: 'loading' })
    expect(screen.getByRole('status')).toHaveTextContent('Завантажуємо ще…')
    expect(screen.queryByRole('button', { name: /Завантажити ще|Спробувати знову/ })).not.toBeInTheDocument()
  })

  it('hides the button when there is nothing more', () => {
    renderGrid({ hasMore: false })
    expect(screen.queryByRole('button', { name: 'Завантажити ще' })).not.toBeInTheDocument()
  })

  it('passes card clicks to onSelect', async () => {
    const { onSelect } = renderGrid()
    await userEvent.click(screen.getByRole('button', { name: 'Charmander' }))
    expect(onSelect).toHaveBeenCalledExactlyOnceWith(list[1])
  })
})
