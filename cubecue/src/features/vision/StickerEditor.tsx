import { useRef } from 'react'
import type { StickerObservation } from './scanTransfer'
import type { FaceGridTransform } from './faceGrid'

const colors: Record<string, string> = { U: '#f0eee5', R: '#d86763', F: '#8fc47c', D: '#edce65', L: '#e59a56', B: '#739ece' }
export interface FaceOrientation { top: string; right: string }

export function FaceOrientationGuide({ face, orientation, colorNames }: { face: string; orientation: FaceOrientation; colorNames: Record<string, string> }) {
  return <figure className="scan-orientation" aria-label={`${face} face holding guide`}>
    <span className="scan-orientation-top">↑ Above: {colorNames[orientation.top]} ({orientation.top}) center</span>
    <strong className="scan-orientation-face">Look at {colorNames[face]} ({face}) center</strong>
    <span>→ Right: {colorNames[orientation.right]} ({orientation.right}) center</span>
    <figcaption>Look at this face with the {colorNames[orientation.top]} ({orientation.top}) center above it and the {colorNames[orientation.right]} ({orientation.right}) center to its right. Turn the whole cube to hold it this way; do not twist a face.</figcaption>
  </figure>
}

/** A color-entry view only; the backend owns orientation rules and legality. */
export function StickerEditor({ faces, colorNames, facelets, onChange, disabled, observations, corrected = [], orientations, onRescan, rescanDisabled, rescanDescriptionId, onTransform }: {
  faces: readonly string[]
  colorNames: Record<string, string>
  facelets: string
  onChange: (index: number, color: string) => void
  disabled: boolean
  observations?: readonly StickerObservation[]
  corrected?: readonly number[]
  orientations?: Record<string, FaceOrientation>
  onRescan?: (face: string) => void
  rescanDisabled?: boolean
  rescanDescriptionId?: string
  onTransform?: (face: string, transform: FaceGridTransform) => void
}) {
  const stickerInputs = useRef<(HTMLSelectElement | null)[]>([])
  return <div className="scan-review">{faces.map((face, fi) => {
    const orientation = orientations?.[face]
    const flagged = observations?.flatMap((observation, index) => observation.face === face && observation.needs_review ? [index] : []) ?? []
    const editableFlagged = flagged.filter(index => index % 9 !== 4)
    return <fieldset key={face}><legend>{face} · {colorNames[face]} center</legend>
      {orientation && <FaceOrientationGuide face={face} orientation={orientation} colorNames={colorNames} />}
      {onRescan && <button disabled={disabled || rescanDisabled} aria-describedby={rescanDescriptionId} onClick={() => onRescan(face)}>Rescan {face} face</button>}
      {observations && <>
        <p className="analysis-help">Original capture: {flagged.length} / 9 positions flagged for review. {flagged.length ? `Check positions ${flagged.map(index => index % 9 + 1).join(', ')}.` : 'Review every sticker even when none are flagged.'} Flags do not prove a color is wrong.{flagged.some(index => index % 9 === 4) && ' The center is fixed; recapture this face if its center needs correction.'}</p>
        {!!editableFlagged.length && <button disabled={disabled} onClick={() => stickerInputs.current[editableFlagged[0]]?.focus()}>Review flagged {face} stickers</button>}
      </>}
      {onTransform && <details className="scan-grid-tools"><summary>Correct {face} grid orientation</summary><div className="scan-grid-actions" role="group" aria-label={`${face} input-grid corrections`}>
        <button disabled={disabled} onClick={() => onTransform(face, 'counterclockwise')}>Rotate {face} input left</button>
        <button disabled={disabled} onClick={() => onTransform(face, 'clockwise')}>Rotate {face} input right</button>
        <button disabled={disabled} onClick={() => onTransform(face, 'mirror')}>Mirror {face} input left/right</button>
      </div></details>}
      <div>{Array.from({ length: 9 }, (_, i) => {
        const index = fi * 9 + i, observation = observations?.[index], center = i === 4
        return <label key={i} style={{ background: colors[facelets[index]] ?? '#d8dee8' }}>
          <span>{i + 1}{center ? ' · fixed center' : ''}{observation ? ` · ${(observation.confidence * 100).toFixed(0)}%${observation.needs_review ? ' !' : ''}` : ''}{corrected.includes(index) ? ' edited' : ''}</span>
          <select ref={element => { stickerInputs.current[index] = element }} aria-label={`${face} sticker ${i + 1}`} disabled={center || disabled} value={facelets[index]} onChange={event => onChange(index, event.target.value)}>
            {!observations && <option value="?">Choose color</option>}
            {faces.map(color => <option value={color} key={color}>{colorNames[color]} ({color})</option>)}
          </select>
        </label>
      })}</div>
    </fieldset>
  })}</div>
}
