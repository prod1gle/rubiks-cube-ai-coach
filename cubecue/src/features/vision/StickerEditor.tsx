import type { StickerObservation } from './scanTransfer'

const colors: Record<string, string> = { U: '#f0eee5', R: '#d86763', F: '#8fc47c', D: '#edce65', L: '#e59a56', B: '#739ece' }
export interface FaceOrientation { top: string; right: string }

/** A color-entry view only; the backend owns orientation rules and legality. */
export function StickerEditor({ faces, colorNames, facelets, onChange, disabled, observations, corrected = [], orientations, onRescan, rescanDisabled, rescanDescriptionId }: {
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
}) {
  return <div className="scan-review">{faces.map((face, fi) => {
    const orientation = orientations?.[face]
    return <fieldset key={face}><legend>{face} · {colorNames[face]} center</legend>
      {orientation && <p className="analysis-help">Look at this face with the {colorNames[orientation.top]} ({orientation.top}) center above it and the {colorNames[orientation.right]} ({orientation.right}) center to its right.</p>}
      {onRescan && <button disabled={disabled || rescanDisabled} aria-describedby={rescanDescriptionId} onClick={() => onRescan(face)}>Rescan {face} face</button>}
      <div>{Array.from({ length: 9 }, (_, i) => {
        const index = fi * 9 + i, observation = observations?.[index], center = i === 4
        return <label key={i} style={{ background: colors[facelets[index]] ?? '#d8dee8' }}>
          <span>{i + 1}{center ? ' · fixed center' : ''}{observation ? ` · ${(observation.confidence * 100).toFixed(0)}%${observation.needs_review ? ' !' : ''}` : ''}{corrected.includes(index) ? ' edited' : ''}</span>
          <select aria-label={`${face} sticker ${i + 1}`} disabled={center || disabled} value={facelets[index]} onChange={event => onChange(index, event.target.value)}>
            {!observations && <option value="?">Choose color</option>}
            {faces.map(color => <option value={color} key={color}>{colorNames[color]} ({color})</option>)}
          </select>
        </label>
      })}</div>
    </fieldset>
  })}</div>
}
