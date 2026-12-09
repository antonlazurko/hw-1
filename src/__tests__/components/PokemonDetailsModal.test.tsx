import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { PokemonDetails } from '../../api/pokeapi'
import { PokemonDetailsModal } from '../../components/PokemonDetailsModal'
import { abortError, makePokemon } from '../helpers'

class FakeAudio {
  static instances: FakeAudio[] = []
  static nextPlay: () => Promise<void> = () => Promise.resolve()
  play = vi.fn(() => FakeAudio.nextPlay())
  pause = vi.fn()
  src: string
  constructor(src: string) {
    this.src = src
    FakeAudio.instances.push(this)
  }
}

beforeEach(() => {
  FakeAudio.instances = []
  FakeAudio.nextPlay = () => Promise.resolve()
  vi.stubGlobal('Audio', FakeAudio)
})

const charizard = makePokemon(6, 'charizard')
const DETAILS: PokemonDetails = {
  ...charizard,
  types: ['fire', 'flying', 'stellar'],
  stats: [
    { name: 'hp', value: 78 },
    { name: 'special-attack', value: 109 },
    { name: 'defense', value: 300 },
  ],
  cries: { latest: 'latest/6.ogg', legacy: 'legacy/6.ogg' },
}

function renderModal(details: PokemonDetails | null = DETAILS) {
  const onClose = vi.fn()
  const view = render(<PokemonDetailsModal pokemon={charizard} details={details} onClose={onClose} />)
  return { onClose, ...view }
}

describe('PokemonDetailsModal', () => {
  it('shows the card data and a loader while details are loading', () => {
    renderModal(null)

    expect(screen.getByRole('dialog', { name: 'Charizard' })).toHaveAttribute('aria-modal', 'true')
    expect(screen.getByRole('img', { name: 'Charizard' })).toHaveAttribute('src', charizard.imageUrl)
    expect(screen.getByText('#006')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Завантажуємо подробиці…')
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
  })

  it('focuses the close button', () => {
    renderModal()
    expect(screen.getByRole('button', { name: 'Закрити' })).toHaveFocus()
  })

  it('shows type badges with known and fallback colors', () => {
    renderModal()
    const badges = within(screen.getAllByRole('list')[0]).getAllByRole('listitem')

    expect(badges.map((b) => b.textContent)).toEqual(['Fire', 'Flying', 'Stellar'])
    expect(badges[0]).toHaveClass('bg-orange-500')
    expect(badges[2]).toHaveClass('bg-slate-500')
  })

  it('shows a progress bar per stat, capped at 100%', () => {
    renderModal()

    const spAtk = screen.getByRole('progressbar', { name: 'Special Attack' })
    expect(spAtk).toHaveAttribute('aria-valuenow', '109')
    expect(spAtk).toHaveAttribute('aria-valuemin', '0')
    expect(spAtk).toHaveAttribute('aria-valuemax', '255')
    expect(screen.getByText('109')).toBeInTheDocument()

    const hpWidth = parseFloat((screen.getByRole('progressbar', { name: 'Hp' }).firstChild as HTMLElement).style.width)
    expect(hpWidth).toBeCloseTo((78 / 255) * 100)
    const defense = screen.getByRole('progressbar', { name: 'Defense' }).firstChild as HTMLElement
    expect(defense.style.width).toBe('100%')
  })

  it('omits sections that have no data', () => {
    renderModal({ ...DETAILS, types: [], stats: [], cries: { latest: null, legacy: null } })

    expect(screen.queryByRole('list')).not.toBeInTheDocument()
    expect(screen.queryByText('Характеристики')).not.toBeInTheDocument()
    expect(screen.queryByText('Звуки')).not.toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(screen.getByRole('dialog').textContent).not.toMatch(/undefined|null|NaN/)
  })

  it('shows a cry button only for available cries', () => {
    renderModal({ ...DETAILS, cries: { latest: 'latest/6.ogg', legacy: null } })
    expect(screen.getByRole('button', { name: 'Новий крик' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Класичний крик' })).not.toBeInTheDocument()
  })

  it('plays a cry and pauses the previous one', async () => {
    renderModal()

    await userEvent.click(screen.getByRole('button', { name: 'Новий крик' }))
    await userEvent.click(screen.getByRole('button', { name: 'Класичний крик' }))

    const [latest, legacy] = FakeAudio.instances
    expect(latest.src).toBe('latest/6.ogg')
    expect(latest.play).toHaveBeenCalledOnce()
    expect(latest.pause).toHaveBeenCalledOnce()
    expect(legacy.src).toBe('legacy/6.ogg')
    expect(legacy.play).toHaveBeenCalledOnce()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('reports a cry that cannot be played and clears it on the next try', async () => {
    FakeAudio.nextPlay = () => Promise.reject(new DOMException('no codec', 'NotSupportedError'))
    renderModal()

    await userEvent.click(screen.getByRole('button', { name: 'Новий крик' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Не вдалося відтворити звук')

    FakeAudio.nextPlay = () => Promise.resolve()
    await userEvent.click(screen.getByRole('button', { name: 'Класичний крик' }))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('does not report an AbortError from a replaced cry', async () => {
    FakeAudio.nextPlay = () => Promise.reject(abortError())
    renderModal()

    await userEvent.click(screen.getByRole('button', { name: 'Новий крик' }))
    await act(async () => {})

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('pauses the cry when the modal unmounts', async () => {
    const { unmount } = renderModal()
    await userEvent.click(screen.getByRole('button', { name: 'Новий крик' }))

    unmount()

    expect(FakeAudio.instances[0].pause).toHaveBeenCalledOnce()
  })

  it('closes with the close button, Escape and a backdrop click', async () => {
    const { onClose } = renderModal()

    await userEvent.click(screen.getByRole('heading', { name: 'Charizard' }))
    await userEvent.keyboard('a')
    expect(onClose).not.toHaveBeenCalled()

    await userEvent.click(screen.getByRole('button', { name: 'Закрити' }))
    await userEvent.keyboard('{Escape}')
    await userEvent.click(screen.getByRole('dialog').parentElement!)
    expect(onClose).toHaveBeenCalledTimes(3)
  })

  it('stops listening for Escape after unmount', () => {
    const { onClose, unmount } = renderModal(null)
    unmount()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(onClose).not.toHaveBeenCalled()
  })
})
