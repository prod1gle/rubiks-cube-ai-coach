import { beforeEach, expect, it, vi } from 'vitest'
import { deleteSavedColors, isDraftColors, maxSavedColorsLength, parseSavedColors, readSavedColors, saveColors, savedColorsKey } from './scanDraft'

const partial = [...'URFDLB'].map(face => `????${face}????`).join('')
const solved = [...'URFDLB'].map(face => face.repeat(9)).join('')
const stored = (facelets = partial) => JSON.stringify({ schema_version: 1, facelets })
beforeEach(() => localStorage.clear())

it('stores only the exact version and color labels, allowing incomplete or imbalanced drafts', () => {
  expect(readSavedColors()).toEqual({ kind: 'missing' })
  for (const facelets of [partial, solved, `R${solved.slice(1)}`]) {
    expect(saveColors(facelets)).toEqual({ ok: true })
    expect(JSON.parse(localStorage.getItem(savedColorsKey)!)).toEqual({ schema_version: 1, facelets })
    expect(readSavedColors()).toEqual({ kind: 'saved', facelets })
  }
})

it('bounds input before parsing while accepting the declared inclusive length boundary', () => {
  const raw = stored()
  expect(parseSavedColors(raw.padEnd(maxSavedColorsLength))).toEqual({ kind: 'saved', facelets: partial })
  expect(parseSavedColors(raw.padEnd(maxSavedColorsLength + 1)).kind).toBe('invalid')
})

it.each([
  '{', 'null', '[]', '42', 'true',
  JSON.stringify({ schema_version: 2, facelets: partial }),
  JSON.stringify({ schema_version: '1', facelets: partial }),
  JSON.stringify({ facelets: partial }),
  JSON.stringify({ schema_version: 1 }),
  JSON.stringify({ schema_version: 1, facelets: partial, reviewed: true }),
  JSON.stringify({ schema_version: 1, facelets: partial, calibration: {} }),
  JSON.stringify({ schema_version: 1, facelets: partial, image: 'PRIVATE-IMAGE-MARKER' }),
  JSON.stringify({ schema_version: 1, facelets: partial, deviceId: 'PRIVATE-DEVICE-MARKER' }),
  JSON.stringify({ schema_version: 1, facelets: null }),
  JSON.stringify({ schema_version: 1, facelets: [...partial] }),
  stored(partial.slice(1)), stored(`${partial}?`), stored(partial.toLowerCase()),
  stored('?'.repeat(54)), stored(partial.slice(0, 4) + 'F' + partial.slice(5)),
  stored('💚' + partial.slice(1)), ...['\n', '\r', '\u2028', '\u2029'].map(ending => stored(partial + ending)),
])('rejects malformed, incompatible or metadata-bearing storage without deleting it', raw => {
  localStorage.setItem(savedColorsKey, raw)
  expect(readSavedColors().kind).toBe('invalid')
  expect(localStorage.getItem(savedColorsKey)).toBe(raw)
})

it('does not overwrite a saved draft when the supplied current draft is invalid', () => {
  localStorage.setItem(savedColorsKey, stored())
  expect(isDraftColors('not a draft')).toBe(false)
  expect(saveColors('not a draft').ok).toBe(false)
  expect(localStorage.getItem(savedColorsKey)).toBe(stored())
})

it.each(['\n', '\r', '\u2028', '\u2029'])('requires exactly 54 characters rather than accepting a trailing line terminator', ending => {
  localStorage.setItem(savedColorsKey, stored())
  const value = partial + ending
  expect(isDraftColors(value)).toBe(false)
  expect(saveColors(value).ok).toBe(false)
  expect(localStorage.getItem(savedColorsKey)).toBe(stored())
})

it('handles a blocked storage getter on read, save and delete', () => {
  vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => { throw new DOMException('Blocked', 'SecurityError') })
  expect(readSavedColors().kind).toBe('unavailable')
  expect(saveColors(partial).ok).toBe(false)
  expect(deleteSavedColors().ok).toBe(false)
})

it('reports read and quota failures without deleting or replacing the previous saved draft', () => {
  localStorage.setItem(savedColorsKey, stored())
  const read = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('Unavailable') })
  expect(readSavedColors().kind).toBe('unavailable')
  read.mockRestore()
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('Full', 'QuotaExceededError') })
  expect(saveColors(solved).ok).toBe(false)
  expect(localStorage.getItem(savedColorsKey)).toBe(stored())
})

it('deletes only the dedicated slot and reports failed deletion without changing it', () => {
  localStorage.setItem(savedColorsKey, stored())
  localStorage.setItem('unrelated-entry', 'keep')
  const remove = vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => { throw new Error('Blocked') })
  expect(deleteSavedColors().ok).toBe(false)
  expect(localStorage.getItem(savedColorsKey)).toBe(stored())
  remove.mockRestore()
  expect(deleteSavedColors()).toEqual({ ok: true })
  expect(readSavedColors()).toEqual({ kind: 'missing' })
  expect(localStorage.getItem('unrelated-entry')).toBe('keep')
})
