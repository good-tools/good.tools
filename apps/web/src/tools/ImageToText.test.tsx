import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { clearToolState } from '@/hooks/useToolState'
import ImageToText from './ImageToText'

const recognize = vi.fn(async () => ({ data: { text: '  Hello, OCR\n' } }))
const terminate = vi.fn()
vi.mock('@/lib/ocr', () => ({ createOcrWorker: async () => ({ recognize, terminate }) }))

describe('ImageToText', () => {
  beforeEach(() => {
    clearToolState()
    URL.createObjectURL = vi.fn(() => 'blob:x')
    URL.revokeObjectURL = vi.fn()
  })

  it('reads the text of a dropped image and frees the engine', async () => {
    const { container } = render(<ImageToText />)
    const png = new File([new Uint8Array([137, 80, 78, 71])], 'shot.png', { type: 'image/png' })
    await userEvent.upload(container.querySelector<HTMLInputElement>('input[type=file]')!, png)
    await waitFor(() => expect(screen.getByLabelText('Recognised text')).toHaveDisplayValue('Hello, OCR'))
    expect(recognize).toHaveBeenCalledWith(png)
    expect(terminate).toHaveBeenCalled()
  })

  it('reads a pasted screenshot', async () => {
    render(<ImageToText />)
    const png = new File([new Uint8Array([1])], 'image.png', { type: 'image/png' })
    const paste = Object.assign(new Event('paste'), { clipboardData: { files: [png] } })
    window.dispatchEvent(paste)
    await waitFor(() => expect(screen.getByLabelText('Recognised text')).toHaveDisplayValue('Hello, OCR'))
  })
})
