import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ComponentProps } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { ErrorModal } from '../../components/ErrorModal'

function renderModal(props: Partial<ComponentProps<typeof ErrorModal>> = {}) {
  const handlers = { onRetry: vi.fn(), onClose: vi.fn() }
  const view = render(<ErrorModal message="Немає з'єднання" {...handlers} {...props} />)
  return { ...handlers, ...view }
}

describe('ErrorModal', () => {
  it('is a labelled dialog with the default title and the message', () => {
    renderModal()
    const dialog = screen.getByRole('dialog', { name: 'Не вдалося завантажити покемонів' })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(dialog).toHaveAccessibleDescription("Немає з'єднання")
  })

  it('shows a custom title', () => {
    renderModal({ title: 'Не вдалося завантажити покемона' })
    expect(screen.getByRole('dialog', { name: 'Не вдалося завантажити покемона' })).toBeInTheDocument()
  })

  it('focuses the retry button', () => {
    renderModal()
    expect(screen.getByRole('button', { name: 'Повторити' })).toHaveFocus()
  })

  it('retries and closes from its buttons', async () => {
    const { onRetry, onClose } = renderModal()

    await userEvent.click(screen.getByRole('button', { name: 'Повторити' }))
    expect(onRetry).toHaveBeenCalledOnce()
    expect(onClose).not.toHaveBeenCalled()

    await userEvent.click(screen.getByRole('button', { name: 'Закрити' }))
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('closes on Escape and ignores other keys', async () => {
    const { onClose } = renderModal()

    await userEvent.keyboard('{Enter}a')
    expect(onClose).not.toHaveBeenCalled()

    await userEvent.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('closes on a backdrop click but not on a click inside the dialog', async () => {
    const { onClose } = renderModal()
    const dialog = screen.getByRole('dialog')

    await userEvent.click(screen.getByText("Немає з'єднання"))
    expect(onClose).not.toHaveBeenCalled()

    await userEvent.click(dialog.parentElement!)
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('stops listening for Escape after unmount', () => {
    const { onClose, unmount } = renderModal()
    unmount()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(onClose).not.toHaveBeenCalled()
  })
})
