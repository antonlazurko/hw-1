import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SearchBar } from '../../components/SearchBar'

describe('SearchBar', () => {
  it('submits the typed text with the button and with Enter', async () => {
    const onSearch = vi.fn()
    render(<SearchBar isActive={false} onSearch={onSearch} onClear={() => {}} />)
    const input = screen.getByRole('searchbox', { name: "Пошук покемона за ім'ям або ID" })

    await userEvent.type(input, 'pika')
    await userEvent.click(screen.getByRole('button', { name: 'Знайти' }))
    await userEvent.type(input, 'chu{Enter}')

    expect(onSearch.mock.calls).toEqual([['pika'], ['pikachu']])
  })

  it('shows the reset button only while a search is active', () => {
    const { rerender } = render(<SearchBar isActive={false} onSearch={() => {}} onClear={() => {}} />)
    expect(screen.queryByRole('button', { name: 'Скинути' })).not.toBeInTheDocument()

    rerender(<SearchBar isActive onSearch={() => {}} onClear={() => {}} />)
    expect(screen.getByRole('button', { name: 'Скинути' })).toBeInTheDocument()
  })

  it('clears the input and calls onClear on reset', async () => {
    const onClear = vi.fn()
    const onSearch = vi.fn()
    render(<SearchBar isActive onSearch={onSearch} onClear={onClear} />)
    const input = screen.getByRole('searchbox')
    await userEvent.type(input, 'pika')

    await userEvent.click(screen.getByRole('button', { name: 'Скинути' }))

    expect(input).toHaveValue('')
    expect(onClear).toHaveBeenCalledOnce()
    expect(onSearch).not.toHaveBeenCalled()
  })
})
