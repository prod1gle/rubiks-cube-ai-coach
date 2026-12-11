import { afterEach, expect, it, vi } from 'vitest'
import { snapshots } from '../../test/cube-data'
import camera from '../../test/camera-session.json'
import { readCubeEntry, readScan, scanKey } from './scanTransfer'

const manual = { source: 'manual-entry', snapshot: snapshots.moved, reviewed: true }
const observed = [...snapshots.moved.facelets].map((color, index) => ({
  face: 'URFDLB'[Math.floor(index / 9)], index: index % 9, color, confidence: .8, needs_review: false,
}))
const captured = { source: 'camera-scan', snapshot: snapshots.moved, calibration: camera.calibration, observations: observed, corrected: [0] }
afterEach(() => sessionStorage.clear())

it('reads reviewed manual entry without creating camera metadata or eligibility', () => {
  sessionStorage.setItem(scanKey, JSON.stringify(manual))
  expect(readCubeEntry()).toEqual(manual)
  expect(readScan()).toBeUndefined()
})
it('preserves camera evidence and reads valid source-absent legacy camera transfers', () => {
  sessionStorage.setItem(scanKey, JSON.stringify(captured))
  expect(readCubeEntry()).toEqual(captured)
  expect(readScan()).toEqual(captured)
  const legacy = { ...captured, source: undefined }
  sessionStorage.setItem(scanKey, JSON.stringify(legacy))
  expect(readScan()).toEqual(captured)
  // Older camera consumers allowed absent observation details; preserve that
  // boundary only for source-absent transfers with a complete finite calibration.
  sessionStorage.setItem(scanKey, JSON.stringify({ ...legacy, observations: [] }))
  expect(readScan()?.observations).toEqual([])
})
it.each([
  { ...manual, calibration: camera.calibration },
  { ...manual, observations: observed },
  { ...manual, confidence: 1 },
  { ...manual, reviewed: false },
  { ...manual, source: 'unknown' },
  { ...captured, source: 'manual-entry', reviewed: true },
])('rejects forged or unsupported manual provenance', value => {
  sessionStorage.setItem(scanKey, JSON.stringify(value))
  expect(readCubeEntry()).toBeUndefined()
  expect(readScan()).toBeUndefined()
})
it.each([
  { ...captured, calibration: {} },
  { ...captured, calibration: { ...camera.calibration, U: [1, 2] } },
  { ...captured, calibration: { ...camera.calibration, U: [1, 2, null] } },
  { ...captured, calibration: { ...camera.calibration, U: [1, 2, 256] } },
  { ...captured, observations: [] },
  { ...captured, observations: observed.slice(1) },
  { ...captured, observations: [{ ...observed[0], confidence: 2 }, ...observed.slice(1)] },
  { ...captured, observations: [{ ...observed[0], index: 1 }, ...observed.slice(1)] },
  { ...captured, corrected: [-1] },
  { ...captured, corrected: [54] },
  { ...captured, snapshot: {} },
])('rejects malformed camera transport metadata', value => {
  sessionStorage.setItem(scanKey, JSON.stringify(value))
  expect(readCubeEntry()).toBeUndefined()
  expect(readScan()).toBeUndefined()
})
it('handles missing, malformed and unavailable browser storage without a fake state', () => {
  expect(readCubeEntry()).toBeUndefined()
  sessionStorage.setItem(scanKey, '{')
  expect(readCubeEntry()).toBeUndefined()
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('Storage unavailable') })
  expect(readCubeEntry()).toBeUndefined()
})
