import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { EmptyState } from '../../components/EmptyState'

describe('EmptyState', () => {
  it('names the query that found nothing', () => {
    render(<EmptyState query="zzz" />)
    expect(screen.getByRole('status')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Нічого не знайдено за запитом «zzz»' })).toBeInTheDocument()
    expect(screen.getByText(/Перевірте ім'я або ID покемона/)).toBeInTheDocument()
  })
})
