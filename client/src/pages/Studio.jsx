import { useCallback, useRef, useState } from 'react';
import { FlipHorizontal2, Printer, Save, FilePlus2 } from 'lucide-react';
import EditorSidebar from '../components/EditorSidebar.jsx';
import BusinessCard from '../components/BusinessCard.jsx';
import BoxModelOverlay, { XRayLayers } from '../components/BoxModelOverlay.jsx';
import BoxModelPanel from '../components/BoxModelPanel.jsx';

/**
 * Main workspace: editor controls (left), live card canvas (centre),
 * and — only in Dev Mode — the Box Model breakdown drawer (right).
 */
export default function Studio({
  card, onChange, onNew, devMode, rootPx, onRootPx, onSave, saving,
}) {
  const [flipped, setFlipped] = useState(false);
  const [measurement, setMeasurement] = useState(null);
  const cardRef = useRef(null);

  // Keep the last measurement unless something actually changed,
  // so the overlay's ResizeObserver can't loop renders.
  const handleMeasure = useCallback((next) => {
    setMeasurement((prev) =>
      JSON.stringify(prev) === JSON.stringify(next) ? prev : next);
  }, []);

  const zoom = measurement ? Math.round((measurement.renderedW / (24 * rootPx)) * 100) : 100;

  return (
    <main className={`studio${devMode ? ' with-dev' : ''}`}>
      <EditorSidebar card={card} onChange={onChange} />

      <section className="panel canvas-panel" aria-label="Card canvas">
        <div className="canvas-toolbar">
          <input
            className="title-input" aria-label="Design title"
            value={card.title}
            onChange={(e) => onChange({ ...card, title: e.target.value })}
          />
          <button type="button" className="btn btn-ghost" onClick={onNew}>
            <FilePlus2 size={16} aria-hidden="true" /> New
          </button>
          <button
            type="button" className="btn" aria-pressed={flipped}
            onClick={() => setFlipped((f) => !f)}
          >
            <FlipHorizontal2 size={16} aria-hidden="true" />
            {flipped ? 'Show Front' : 'Flip to Back'}
          </button>
          <button type="button" className="btn" onClick={() => window.print()}>
            <Printer size={16} aria-hidden="true" /> Print Card
          </button>
          <button type="button" className="btn btn-primary" onClick={onSave} disabled={saving}>
            <Save size={16} aria-hidden="true" /> {saving ? 'Saving…' : 'Save Design'}
          </button>
        </div>

        <div className="canvas-stage">
          <div className="card-stage-wrap">
            <BusinessCard ref={cardRef} card={card} flipped={flipped} />
            {devMode && (
              <>
                <BoxModelOverlay cardRef={cardRef} onMeasure={handleMeasure} />
                <XRayLayers m={measurement} />
              </>
            )}
          </div>
        </div>

        <div className="canvas-meta">
          <span>side: {flipped ? 'back' : 'front'}</span>
          <span>zoom: {zoom}%</span>
          <span>
            rendered: {measurement ? `${Math.round(measurement.renderedW)}×${Math.round(measurement.renderedH)}px` : '…'}
          </span>
          <span>print size: 3.5in × 2in</span>
          {!devMode && <span>tip: press Ctrl/Cmd + Shift + B for the Box Model X-Ray</span>}
        </div>

      </section>

      {devMode && (
        <BoxModelPanel
          card={card}
          measurement={measurement}
          rootPx={rootPx}
          onRootPx={onRootPx}
          onBoxSizing={(boxSizing) =>
            onChange({ ...card, style: { ...card.style, boxSizing } })}
        />
      )}

      {/* Print stylesheet renders only this clone, at 3.5in × 2in. */}
      <div className="print-only" aria-hidden="true">
        <BusinessCard card={card} flipped={false} />
      </div>
    </main>
  );
}
