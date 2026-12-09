import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Loader } from '../../components/Loader'

describe('Loader', () => {
  it('shows the default label in a live status region', () => {
    render(<Loader />)
    const status = screen.getByRole('status')
    expect(status).toHaveAttribute('aria-live', 'polite')
    expect(status).toHaveTextContent('Завантаження…')
  })

  it('shows a custom label', () => {
    render(<Loader label="Шукаємо…" />)
    expect(screen.getByRole('status')).toHaveTextContent('Шукаємо…')
  })
})
