import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ThemeToggle } from '../../components/ThemeToggle'

describe('ThemeToggle', () => {
  it('offers the dark theme while light is on', () => {
    render(<ThemeToggle theme="light" onToggle={() => {}} />)
    const button = screen.getByRole('button', { name: 'Увімкнути темну тему' })
    expect(button).toHaveAttribute('title', 'Увімкнути темну тему')
  })

  it('offers the light theme while dark is on', () => {
    render(<ThemeToggle theme="dark" onToggle={() => {}} />)
    expect(screen.getByRole('button', { name: 'Увімкнути світлу тему' })).toBeInTheDocument()
  })

  it('calls onToggle on click', async () => {
    const onToggle = vi.fn()
    render(<ThemeToggle theme="light" onToggle={onToggle} />)
    await userEvent.click(screen.getByRole('button'))
    expect(onToggle).toHaveBeenCalledOnce()
  })
})
