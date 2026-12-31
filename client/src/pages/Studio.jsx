import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { CodeXml, FilePlus2, Pencil, Printer, Rotate3d, Save } from 'lucide-react';
import EditorSidebar from '../components/EditorSidebar.jsx';
import BusinessCard from '../components/BusinessCard.jsx';
import BoxModelOverlay, { XRayLayers } from '../components/BoxModelOverlay.jsx';
import BoxModelPanel from '../components/BoxModelPanel.jsx';
import { getTemplate } from '../lib/cardData.js';

// Scale the whole preview, including the X-Ray. The actual 24rem box
// remains measurable even on a screen narrower than the card.
function useCanvasScale(stage, m, devMode) {
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const el = stage.current;
    if (!el || !m) return;
    const fit = () => {
      const width = m.renderedW + 2 * m.marginPx;
      const height = m.renderedH + 2 * m.marginPx;
      const gap = el.clientWidth > 600 ? 84 : 16;
      const next = Math.min(devMode ? 1 : 1.65,
        (el.clientWidth - gap) / width,
        (el.clientHeight - 16) / (height + (devMode ? 68 : 0)));
      setScale(Math.max(.1, next));
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    return () => observer.disconnect();
  }, [stage, m, devMode]);
  return scale;
}

export default function Studio({ card, onChange, onNew, devMode, onToggleDevMode, rootPx, onRootPx, onSave, saving }) {
  const [flipped, setFlipped] = useState(false);
  const [measurement, setMeasurement] = useState(null);
  const cardRef = useRef(null);
  const stage = useRef(null);
  const handleMeasure = useCallback(next => {
    setMeasurement(prev => JSON.stringify(prev) === JSON.stringify(next) ? prev : next);
  }, []);
  const scale = useCanvasScale(stage, measurement, devMode);

  return (
    <>
      <main className={`studio${devMode ? ' with-dev' : ''}`}>
        <header className="workspace-header">
          <label className="workspace-title">
            <Pencil size={16} />
            <input className="title-input" aria-label="Design title" placeholder="Untitled card" value={card.title}
              onChange={event => onChange({ ...card, title: event.target.value })} />
          </label>
          <div className="workspace-actions">
            <button type="button" className="btn btn-ghost" onClick={onNew}><FilePlus2 size={16} /> New</button>
            <button type="button" className="btn" onClick={() => window.print()}><Printer size={16} /> Print / PDF</button>
            <button type="button" className="btn btn-primary" onClick={onSave} disabled={saving}><Save size={16} /> {saving ? 'Saving…' : 'Save design'}</button>
          </div>
        </header>
        <section className="canvas-panel" aria-label="Card canvas">
          <div className="canvas-toolbar">
            <div className="canvas-label"><span /> Live preview</div>
            <div role="group" aria-label="Card side" className="side-switch">
              <button type="button" aria-pressed={!flipped} onClick={() => setFlipped(false)}>Front</button>
              <button type="button" aria-pressed={flipped} onClick={() => setFlipped(true)}>Back</button>
            </div>
          </div>
          <div className="canvas-stage" ref={stage}>
            <button type="button" className="card-stage-wrap" style={{ transform: 'scale(' + scale + ')' }}
              aria-label={flipped ? 'Flip to front' : 'Flip to back'} onClick={() => setFlipped(value => !value)}>
              <BusinessCard ref={cardRef} card={card} flipped={flipped} />
              <BoxModelOverlay cardRef={cardRef} onMeasure={handleMeasure} />
              {devMode && <XRayLayers m={measurement} />}
            </button>
          </div>
          <div className="canvas-meta">
            <span>{getTemplate(card.templateId).name} · 3.5 × 2 in</span>
            <span className="canvas-hint">
              {devMode && measurement ? `${measurement.renderedW} × ${measurement.renderedH} px` :
                <><Rotate3d size={16} /> Click card to flip</>}
            </span>
            <button type="button" className="dev-toggle" aria-pressed={devMode}
              title="CSS Box Model X-Ray (Ctrl/Cmd + Shift + B)" onClick={onToggleDevMode}>
              <CodeXml size={17} /> Dev Mode
            </button>
          </div>
        </section>
        <EditorSidebar card={card} onChange={onChange} devMode={devMode} onSide={setFlipped} />
        {devMode && <BoxModelPanel card={card} measurement={measurement} rootPx={rootPx} onRootPx={onRootPx}
          onBoxSizing={boxSizing => onChange({ ...card, style: { ...card.style, boxSizing } })} />}
      </main>
      <div className="print-only" aria-hidden="true">
        <div className="print-sheet">
          {['front','back'].map(face => (
            <div className="print-side" key={face}>
              <span className="print-side-label">{face} · 3.5 × 2 in</span>
              <div className="print-crop"><BusinessCard card={card} face={face} /></div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
