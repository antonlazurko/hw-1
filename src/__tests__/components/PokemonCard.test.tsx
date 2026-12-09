import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { PokemonCard } from '../../components/PokemonCard'
import { makePokemon } from '../helpers'

describe('PokemonCard', () => {
  const squirtle = makePokemon(7, 'squirtle')

  it('shows the artwork, padded number and capitalized name', () => {
    render(<PokemonCard pokemon={squirtle} onSelect={() => {}} />)

    const img = screen.getByRole('img', { name: 'Squirtle' })
    expect(img).toHaveAttribute('src', squirtle.imageUrl)
    expect(img).toHaveAttribute('loading', 'lazy')
    expect(screen.getByText('#007')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Squirtle' })).toBeInTheDocument()
  })

  it('does not pad numbers with three or more digits', () => {
    render(<PokemonCard pokemon={makePokemon(10080, 'pikachu-rock-star')} onSelect={() => {}} />)
    expect(screen.getByText('#10080')).toBeInTheDocument()
  })

  it('calls onSelect with the Pokémon when clicked', async () => {
    const onSelect = vi.fn()
    render(<PokemonCard pokemon={squirtle} onSelect={onSelect} />)

    await userEvent.click(screen.getByRole('button', { name: 'Squirtle' }))

    expect(onSelect).toHaveBeenCalledExactlyOnceWith(squirtle)
  })
})
