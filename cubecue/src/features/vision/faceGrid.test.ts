import { expect, it } from 'vitest'
import { transformFaceGrid } from './faceGrid'
import type { FaceGridTransform } from './faceGrid'

const input = '012345678' + '?'.repeat(45)

it.each<[FaceGridTransform, string]>([
  ['clockwise', '630741852'],
  ['counterclockwise', '258147036'],
  ['mirror', '210543876'],
])('reorders a row-major input grid %s using independent numbered positions', (operation, expected) => {
  expect(transformFaceGrid(input, 0, operation)).toBe(expected + '?'.repeat(45))
})

it.each([0, 1, 2, 3, 4, 5])('preserves the center, counts, unknowns and all other faces at index %i', faceIndex => {
  const before = 'URFDLB'.split('').map((face, index) => index === faceIndex ? `?RFD${face}LBU?` : face.repeat(9)).join('')
  for (const operation of ['clockwise', 'counterclockwise', 'mirror'] as const) {
    const after = transformFaceGrid(before, faceIndex, operation)
    const offset = faceIndex * 9
    expect(after[offset + 4]).toBe(before[offset + 4])
    expect(after.slice(0, offset)).toBe(before.slice(0, offset))
    expect(after.slice(offset + 9)).toBe(before.slice(offset + 9))
    expect([...after].sort()).toEqual([...before].sort())
  }
})

it('has inverse quarter-turns, four-turn identity and mirror involution', () => {
  expect(transformFaceGrid(transformFaceGrid(input, 0, 'clockwise'), 0, 'counterclockwise')).toBe(input)
  let turned = input
  for (let index = 0; index < 4; index++) turned = transformFaceGrid(turned, 0, 'clockwise')
  expect(turned).toBe(input)
  expect(transformFaceGrid(transformFaceGrid(input, 0, 'mirror'), 0, 'mirror')).toBe(input)
})

it.each([-1, 6, .5, NaN, Infinity])('rejects malformed face selection %s', faceIndex => {
  expect(() => transformFaceGrid(input, faceIndex, 'clockwise')).toThrow('complete nine-position')
})

it('rejects incomplete grids and unknown operations rather than guessing', () => {
  expect(() => transformFaceGrid(input.slice(1), 0, 'clockwise')).toThrow('complete nine-position')
  expect(() => transformFaceGrid(input, 0, 'rotateCube' as FaceGridTransform)).toThrow('complete nine-position')
  expect(() => transformFaceGrid(input, 0, '__proto__' as FaceGridTransform)).toThrow('complete nine-position')
  expect(() => transformFaceGrid(input, 0, 'toString' as FaceGridTransform)).toThrow('complete nine-position')
})
