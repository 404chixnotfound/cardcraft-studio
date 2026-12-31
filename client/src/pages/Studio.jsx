import { useCallback, useRef, useState } from 'react';
import { FlipHorizontal2, Printer, Save, FilePlus2, ScanLine } from 'lucide-react';
import EditorSidebar from '../components/EditorSidebar.jsx';
import BusinessCard from '../components/BusinessCard.jsx';
import BoxModelOverlay, { XRayLayers } from '../components/BoxModelOverlay.jsx';
import BoxModelPanel from '../components/BoxModelPanel.jsx';

export default function Studio({ card, onChange, onNew, devMode, rootPx, onRootPx, onSave, saving }) {
  const [flipped, setFlipped] = useState(false);
  const [measurement, setMeasurement] = useState(null);
  const cardRef = useRef(null);
  const handleMeasure = useCallback((next) => {
    setMeasurement((prev) => JSON.stringify(prev) === JSON.stringify(next) ? prev : next);
  }, []);
  const zoom = measurement ? Math.round((measurement.renderedW / (24 * rootPx)) * 100) : 100;
  return (
    <>
      <main className={`studio${devMode ? ' with-dev' : ''}`}>
        <header className="workspace-header">
          <div className="workspace-title">
            <div className="eyebrow">Your workspace / Business card</div>
            <input className="title-input" aria-label="Design title" value={card.title} onChange={(e) => onChange({ ...card, title: e.target.value })} />
          </div>
          <div className="workspace-actions">
            <button type="button" className="btn btn-ghost" onClick={onNew}><FilePlus2 size={17} /> New</button>
            <button type="button" className="btn" onClick={() => window.print()}><Printer size={17} /> Print / PDF</button>
            <button type="button" className="btn btn-primary" onClick={onSave} disabled={saving}><Save size={17} /> {saving ? 'Saving…' : 'Save design'}</button>
          </div>
        </header>
        <EditorSidebar card={card} onChange={onChange} devMode={devMode} />
        <section className="canvas-panel" aria-label="Card canvas">
          <div className="canvas-toolbar">
            <div className="canvas-label"><span className="status-mark" /> Live canvas <span className="canvas-secondary">/ 3.5 × 2 in</span></div>
            <div role="group" aria-label="Card side" className="side-switch">
              <button type="button" aria-pressed={!flipped} onClick={() => setFlipped(false)}>Front</button>
              <button type="button" aria-pressed={flipped} onClick={() => setFlipped(true)}>Back</button>
            </div>
          </div>
          <div className="canvas-stage">
            <span className="canvas-corner">ARTBOARD 01</span>
            <div className="card-stage-wrap">
              <BusinessCard ref={cardRef} card={card} flipped={flipped} />
              <BoxModelOverlay cardRef={cardRef} onMeasure={handleMeasure} />
              {devMode && <XRayLayers m={measurement} />}
            </div>
            <span className="canvas-corner bottom-corner">CARDCRAFT / PREVIEW</span>
          </div>
          <div className="canvas-meta">
            <span><FlipHorizontal2 size={14} /> {flipped ? 'Back side' : 'Front side'}</span>
            <span>{measurement ? `${Math.round(measurement.renderedW)}×${Math.round(measurement.renderedH)} px` : 'Measuring…'}</span>
            <span>{zoom}%</span>
            {devMode && <span className="xray-active"><ScanLine size={14} /> X-Ray active</span>}
            {!devMode && <span className="canvas-hint">Dev Mode reveals the CSS box model.</span>}
          </div>
        </section>
        {devMode && <BoxModelPanel card={card} measurement={measurement} rootPx={rootPx} onRootPx={onRootPx} onBoxSizing={(boxSizing) => onChange({ ...card, style: { ...card.style, boxSizing } })} />}
      </main>
      {/* Print sheet: front AND back at true 3.5×2in with crop marks,
          exact colours, no flip transform — print or save as PDF. */}
      <div className="print-only" aria-hidden="true">
        <div className="print-sheet">
          <div className="print-side">
            <span className="print-side-label">Front · 3.5 × 2 in</span>
            <div className="print-crop"><BusinessCard card={card} face="front" /></div>
          </div>
          <div className="print-side">
            <span className="print-side-label">Back · 3.5 × 2 in</span>
            <div className="print-crop"><BusinessCard card={card} face="back" /></div>
          </div>
        </div>
      </div>
    </>
  );
}
