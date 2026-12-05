import { render } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { DropZone, handOffFiles, matchesAccept } from './drop-zone'

const file = (name: string, type = '') => new File(['x'], name, { type })

describe('matchesAccept', () => {
  it('matches extensions, wildcards, exact types and any file', () => {
    expect(matchesAccept(file('A.PDF'), 'application/pdf,.pdf')).toBe(true)
    expect(matchesAccept(file('a.bin', 'application/pdf'), 'application/pdf,.pdf')).toBe(true)
    expect(matchesAccept(file('p.heic'), 'image/*,.heic')).toBe(true)
    expect(matchesAccept(file('p.jpg', 'image/jpeg'), 'image/*')).toBe(true)
    expect(matchesAccept(file('v.mp4', 'video/mp4'), 'image/*,.pdf')).toBe(false)
    expect(matchesAccept(file('x.zzz'), '*')).toBe(true)
    expect(matchesAccept(file('x'), '')).toBe(false)
  })
})

describe('handOffFiles', () => {
  it('opens handed-off files in the DropZone on that page, once', () => {
    const f = file('a.pdf', 'application/pdf')
    handOffFiles(location.pathname, [f, file('b.pdf')])
    const onFiles = vi.fn()
    const { rerender } = render(<DropZone onFiles={onFiles} />)
    rerender(<DropZone onFiles={onFiles} />)
    expect(onFiles).toHaveBeenCalledTimes(1)
    expect(onFiles).toHaveBeenCalledWith([f])
  })

  it('leaves files for another page alone', () => {
    handOffFiles('/elsewhere', [file('a.pdf')])
    const onFiles = vi.fn()
    render(<DropZone onFiles={onFiles} />)
    expect(onFiles).not.toHaveBeenCalled()
  })
})
