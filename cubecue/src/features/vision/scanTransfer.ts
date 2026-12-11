import type { CubeSnapshot } from '../../api/cube'
import { isSnapshot } from '../../api/cube'

export const scanKey = 'cubecue.guided-scan.v1'
export interface StickerObservation { face: string; index: number; color: string; confidence: number; needs_review: boolean }
export interface ScanTransfer {
  source: 'camera-scan'
  snapshot: CubeSnapshot
  calibration: Record<string, number[]>
  observations: StickerObservation[]
  corrected: number[]
}
export interface ManualEntryTransfer { source: 'manual-entry'; snapshot: CubeSnapshot; reviewed: true }
export type CubeEntryTransfer = ScanTransfer | ManualEntryTransfer

const faces = 'URFDLB'
function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
function finite(value: unknown, maximum: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= maximum
}
function calibration(value: unknown): value is Record<string, number[]> {
  return record(value) && Object.keys(value).length === 6 && [...faces].every(face =>
    Array.isArray(value[face]) && value[face].length === 3 && value[face].every(channel => finite(channel, 255)))
}
function observations(value: unknown): value is StickerObservation[] {
  return Array.isArray(value) && value.length === 54 && value.every((item, index) =>
    record(item) && item.face === faces[Math.floor(index / 9)] && item.index === index % 9 &&
    typeof item.color === 'string' && item.color.length === 1 && faces.includes(item.color) &&
    finite(item.confidence, 1) && typeof item.needs_review === 'boolean')
}

/** Treat session storage as untrusted transport, never as proof of cube legality. */
export function readCubeEntry(): CubeEntryTransfer | undefined {
  try {
    const value: unknown = JSON.parse(sessionStorage.getItem(scanKey) ?? 'null')
    if (!record(value) || !isSnapshot(value.snapshot)) return
    if (value.source === 'manual-entry') {
      // A manual state cannot acquire camera evidence through extra fields.
      if (value.reviewed === true && Object.keys(value).every(key => ['source', 'snapshot', 'reviewed'].includes(key))) {
        return { source: 'manual-entry', snapshot: value.snapshot, reviewed: true }
      }
      return
    }
    // Source-absent v1 camera transfers remain readable after upgrading.
    if (value.source !== undefined && value.source !== 'camera-scan') return
    const legacyEmptyObservations = value.source === undefined && Array.isArray(value.observations) && value.observations.length === 0
    if (calibration(value.calibration) && (observations(value.observations) || legacyEmptyObservations) &&
      Array.isArray(value.corrected) && value.corrected.every(index => Number.isInteger(index) && index >= 0 && index < 54)) {
      return { source: 'camera-scan', snapshot: value.snapshot, calibration: value.calibration, observations: value.observations as StickerObservation[], corrected: value.corrected }
    }
  } catch { /* Missing, malformed or unavailable storage leaves manual entry usable. */ }
}

/** Camera assistance requires camera-source metadata, including for recovery. */
export function readScan(): ScanTransfer | undefined {
  const value = readCubeEntry()
  return value?.source === 'camera-scan' ? value : undefined
}
