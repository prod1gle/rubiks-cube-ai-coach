/** Input-label layout correction only; these permutations are not cube moves. */
export type FaceGridTransform = 'clockwise' | 'counterclockwise' | 'mirror'

const indexes: Record<FaceGridTransform, readonly number[]> = {
  clockwise: [6, 3, 0, 7, 4, 1, 8, 5, 2],
  counterclockwise: [2, 5, 8, 1, 4, 7, 0, 3, 6],
  mirror: [2, 1, 0, 5, 4, 3, 8, 7, 6],
}

export function transformFaceGrid(facelets: string, faceIndex: number, transform: FaceGridTransform): string {
  const permutation = Object.hasOwn(indexes, transform) ? indexes[transform] : undefined
  if (facelets.length !== 54 || !Number.isInteger(faceIndex) || faceIndex < 0 || faceIndex > 5 || !permutation) {
    throw new Error('Choose one complete nine-position input grid to correct.')
  }
  const offset = faceIndex * 9, face = facelets.slice(offset, offset + 9)
  return facelets.slice(0, offset) + permutation.map(index => face[index]).join('') + facelets.slice(offset + 9)
}
