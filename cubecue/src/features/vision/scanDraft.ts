/** Explicit colors-only drafts; never a validated state or camera transfer. */
export const savedColorsKey = 'cubecue.saved-colors.v1'
export const maxSavedColorsLength = 512
const faces = 'URFDLB'

export type SavedColorsRead =
  | { kind: 'missing' }
  | { kind: 'saved'; facelets: string }
  | { kind: 'invalid'; message: string }
  | { kind: 'unavailable'; message: string }
export type SavedColorsWrite = { ok: true } | { ok: false; message: string }

export function isDraftColors(value: unknown): value is string {
  return typeof value === 'string' && value.length === 54 && /^[URFDLB?]{54}$/.test(value) &&
    [...faces].every((face, index) => value[index * 9 + 4] === face)
}

function invalid(): SavedColorsRead {
  return { kind: 'invalid', message: 'The saved colors are malformed or from an unsupported version. Nothing was loaded. Delete the saved colors, or replace them by saving your current entry.' }
}

export function parseSavedColors(raw: string): SavedColorsRead {
  if (raw.length > maxSavedColorsLength) return invalid()
  try {
    const value: unknown = JSON.parse(raw)
    if (value === null || typeof value !== 'object' || Array.isArray(value)) return invalid()
    const draft = value as Record<string, unknown>
    if (Object.keys(draft).length !== 2 || !Object.hasOwn(draft, 'schema_version') ||
      !Object.hasOwn(draft, 'facelets') || draft.schema_version !== 1 || !isDraftColors(draft.facelets)) return invalid()
    return { kind: 'saved', facelets: draft.facelets }
  } catch { return invalid() }
}

export function readSavedColors(): SavedColorsRead {
  try {
    const raw = localStorage.getItem(savedColorsKey)
    return raw === null ? { kind: 'missing' } : parseSavedColors(raw)
  } catch {
    return { kind: 'unavailable', message: 'Saved colors could not be read because browser storage is unavailable. Allow storage and try Resume again. Your current entry is unchanged.' }
  }
}

export function saveColors(facelets: string): SavedColorsWrite {
  if (!isDraftColors(facelets)) return { ok: false, message: 'A 54-position color draft with fixed centers is needed before saving. Your current entry and any saved colors are unchanged.' }
  try {
    localStorage.setItem(savedColorsKey, JSON.stringify({ schema_version: 1, facelets }))
    return { ok: true }
  } catch {
    return { ok: false, message: 'Colors could not be saved. Browser storage may be blocked or full; allow storage or free space and retry. Your current entry is unchanged.' }
  }
}

export function deleteSavedColors(): SavedColorsWrite {
  try {
    localStorage.removeItem(savedColorsKey)
    return { ok: true }
  } catch {
    return { ok: false, message: 'Saved colors could not be deleted because browser storage is unavailable. Allow storage and retry. Your current entry is unchanged.' }
  }
}
