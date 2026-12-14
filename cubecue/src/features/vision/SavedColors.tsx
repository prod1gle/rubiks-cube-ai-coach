import { useEffect, useId, useRef, useState } from 'react'
import { deleteSavedColors, isDraftColors, readSavedColors, saveColors } from './scanDraft'
import type { SavedColorsRead } from './scanDraft'

interface Notice { text: string; error: boolean }
interface Replacement { saved: string; current: string | undefined; revision: object | undefined }

/** The caller resets review/validation and opens resumed colors as manual input. */
export function SavedColors({ facelets, entryRevision, busy, onResume }: {
  facelets?: string
  entryRevision?: object
  busy: boolean
  onResume: (facelets: string) => void
}) {
  const [stored, setStored] = useState<SavedColorsRead>(readSavedColors)
  const [notice, setNotice] = useState<Notice>()
  const [replacement, setReplacement] = useState<Replacement>()
  const confirmation = useRef<HTMLButtonElement>(null), heading = useRef<HTMLHeadingElement>(null)
  const replacementHelpId = useId()
  const currentChanged = !!replacement && (replacement.current !== facelets || replacement.revision !== entryRevision)
  const problem = notice ?? (stored.kind === 'invalid' || stored.kind === 'unavailable'
    ? { text: stored.message, error: true } : undefined)
  useEffect(() => { if (replacement && !busy && !currentChanged) confirmation.current?.focus() }, [replacement, busy, currentChanged])

  const save = () => {
    if (busy || replacement || !isDraftColors(facelets)) return
    const result = saveColors(facelets)
    if (result.ok) {
      setStored({ kind: 'saved', facelets })
      setNotice({ text: 'Colors saved on this browser. Saving again replaces this saved draft.', error: false })
    } else setNotice({ text: result.message, error: true })
  }
  const read = () => {
    const result = readSavedColors()
    setStored(result)
    setNotice(result.kind === 'invalid' || result.kind === 'unavailable'
      ? { text: result.message, error: true }
      : result.kind === 'missing' ? { text: 'No saved colors are available. Your current entry is unchanged.', error: false } : undefined)
    return result
  }
  const requestResume = () => {
    if (busy) return
    const result = read()
    setReplacement(result.kind === 'saved' ? { saved: result.facelets, current: facelets, revision: entryRevision } : undefined)
  }
  const confirmResume = () => {
    if (busy || !replacement || currentChanged) return
    const result = read()
    setReplacement(undefined)
    heading.current?.focus()
    if (result.kind !== 'saved') return
    if (result.facelets !== replacement.saved) {
      setNotice({ text: 'The saved colors changed while confirmation was open. Choose Resume saved colors again to review the replacement. Your current entry is unchanged.', error: false })
      return
    }
    setNotice({ text: 'Saved colors opened as manual entry. Review every face and validate the cube before loading Explorer.', error: false })
    onResume(result.facelets)
  }
  const remove = () => {
    if (busy || replacement) return
    const result = deleteSavedColors()
    if (result.ok) {
      setStored({ kind: 'missing' })
      setNotice({ text: 'Saved colors deleted. Your current entry is unchanged.', error: false })
    } else setNotice({ text: result.message, error: true })
  }
  const cancel = () => { setReplacement(undefined); heading.current?.focus() }

  return <section className="panel library-panel" aria-label="Saved colors">
    <h2 ref={heading} tabIndex={-1}>Saved colors</h2>
    <p>Save color labels on this browser to continue later. Saving replaces the previous saved draft. No photos, camera identity, calibration, confidence or verified state are saved.</p>
    <p className="analysis-help">Camera-derived colors resume as manual entry. All resumed colors require fresh review and validation. Partial camera captures cannot be resumed; calibrate captured faces to get a color draft, or enter colors manually before saving.</p>
    {stored.kind === 'saved' && <p role="status">Saved color draft available · {[...stored.facelets].filter(color => color === '?').length} stickers still need a color.</p>}
    {stored.kind === 'missing' && <p role="status">No saved colors on this browser.</p>}
    <div className="hint-actions">
      <button disabled={busy || !!replacement || !isDraftColors(facelets)} onClick={save}>Save colors</button>
      <button disabled={busy} onClick={requestResume}>Resume saved colors</button>
      <button disabled={busy || !!replacement || stored.kind === 'missing'} onClick={remove}>Delete saved colors</button>
    </div>
    {!isDraftColors(facelets) && <p className="analysis-help">Save is available once a color draft is ready. Unfilled manual stickers may stay blank.</p>}
    {replacement && <div role="group" aria-label="Confirm replacing current entries">
      <p id={replacementHelpId}>Replace the current entries with the saved colors? Current unsaved colors, captured faces and edit history will be replaced. The saved draft stays available until you delete or overwrite it.</p>
      {currentChanged && <p role="alert">Your current entry changed after Resume was requested. Cancel or choose Resume saved colors again before replacing it.</p>}
      <button ref={confirmation} aria-describedby={replacementHelpId} disabled={busy || currentChanged} onClick={confirmResume}>Replace current entries with saved colors</button>
      <button onClick={cancel}>Cancel resume</button>
    </div>}
    {problem && <p role={problem.error ? 'alert' : 'status'}>{problem.text}</p>}
  </section>
}
