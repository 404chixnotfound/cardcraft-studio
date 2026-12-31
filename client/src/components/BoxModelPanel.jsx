import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { fontStack } from '../lib/cardData.js';

const LAYERS = [
  { key: 'content', name: 'Content', color: '#60a5fa', fn: 'Innermost area holding the card’s text, logo and contact details.' },
  { key: 'padding', name: 'Padding', color: '#4ade80', fn: 'Transparent inner space separating content from the border; shows the card background.' },
  { key: 'border', name: 'Border', color: '#facc15', fn: 'Perimeter frame wrapping padding + content; gives the card its visible edge and rounded corners.' },
  { key: 'margin', name: 'Margin', color: '#fb923c', fn: 'Transparent outer space separating the card’s border from neighbouring elements.' },
];

const round = (n) => Math.round(n * 10) / 10;

/**
 * Companion "Box Model Breakdown" drawer: concentric diagram,
 * live px/rem readouts, layer functions, the border-box vs
 * content-box math, a root font-size (rem) slider, and copyable CSS.
 */
export default function BoxModelPanel({ card, measurement: m, rootPx, onRootPx, onBoxSizing }) {
  const [copied, setCopied] = useState(false);
  const s = card.style;

  const generatedCss = `.business-card {
  box-sizing: ${s.boxSizing};
  inline-size: min(100%, 24rem);
  aspect-ratio: 3.5 / 2;
  padding-block: ${s.paddingRem}rem;
  padding-inline: ${s.paddingRem}rem;
  border: ${s.borderWidthPx}px solid;
  border-radius: ${s.borderRadiusRem}rem;
  margin-block: ${s.marginRem}rem;
  margin-inline: ${s.marginRem}rem;
  font-family: ${fontStack(s.fontFamily)};
  --card-accent: ${s.accentColor};
}`;

  const copyCss = async () => {
    try {
      await navigator.clipboard.writeText(generatedCss);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* clipboard unavailable — the code is still selectable */ }
  };

  const declaredRem = 24;
  const declaredPx = declaredRem * rootPx;
  const padPx = s.paddingRem * rootPx;
  const extra = 2 * padPx + 2 * s.borderWidthPx;
  const values = m ? {
    content: `${round(m.contentW)} × ${round(m.contentH)}px`,
    padding: `${s.paddingRem}rem (${round(m.paddingPx)}px)`,
    border: `${s.borderWidthPx}px · radius ${s.borderRadiusRem}rem`,
    margin: `${s.marginRem}rem (${round(m.marginPx)}px)`,
  } : {};

  return (
    <aside className="panel dev-panel" aria-label="CSS Box Model breakdown">
      <h2>{'</>'} Box Model Breakdown</h2>

      {/* Concentric diagram, outside → in: margin, border, padding, content */}
      <div className="layer-diagram" aria-hidden="true">
        <div className="layer layer-margin"><span>margin</span><span>{values.margin || '…'}</span></div>
        <div className="layer layer-border"><span>border</span><span>{values.border || '…'}</span></div>
        <div className="layer layer-padding"><span>padding</span><span>{values.padding || '…'}</span></div>
        <div className="layer layer-content">content<br />{values.content || '…'}</div>
      </div>

      <table className="layer-table">
        <thead><tr><th>Layer</th><th>Live value</th><th>Function</th></tr></thead>
        <tbody>
          {LAYERS.map((layer) => (
            <tr key={layer.key}>
              <td><span className="swatch-dot" style={{ background: layer.color }} /><strong>{layer.name}</strong></td>
              <td>{values[layer.key] || '…'}</td>
              <td>{layer.fn}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h3>box-sizing: the width math</h3>
      <div className="segmented" role="group" aria-label="box-sizing mode">
        {['border-box', 'content-box'].map((mode) => (
          <button
            key={mode} type="button"
            aria-pressed={s.boxSizing === mode}
            onClick={() => onBoxSizing(mode)}
          >
            {mode}
          </button>
        ))}
      </div>
      <div className="math-readout">
        {s.boxSizing === 'border-box'
          ? `declared width  = min(100%, ${declaredRem}rem) = up to ${declaredPx}px\nrendered width  = ${m ? round(m.renderedW) : declaredPx}px (locked)\ncontent width   = ${m ? round(m.renderedW) : declaredPx} − 2×${round(padPx)} padding − 2×${s.borderWidthPx} border\n                = ${m ? round(m.contentW) : declaredPx - extra}px\n→ padding/border eat INTO the box.`
          : `declared width  = min(100%, ${declaredRem}rem), content only\ncontent width   = ${m ? round(m.contentW) : declaredPx}px\nrendered width  = ${m ? round(m.contentW) : declaredPx} + 2×${round(padPx)} padding + 2×${s.borderWidthPx} border\n                = ${m ? round(m.renderedW) : declaredPx + extra}px\n→ padding/border ADD ON TOP. Watch the card grow!`}
      </div>

      <h3>Root font-size: why rem scales</h3>
      <div className="slider-field">
        <div className="slider-head">
          <label htmlFor="root-font-slider">html {'{'} font-size {'}'}</label>
          <output>{rootPx}px</output>
        </div>
        <input
          id="root-font-slider" type="range" min={14} max={20} step={1} value={rootPx}
          onChange={(e) => onRootPx(Number(e.target.value))}
        />
      </div>
      <p style={{ color: 'var(--muted)', fontSize: '0.8125rem', marginBlockStart: 0 }}>
        1rem = {rootPx}px right now, so the card’s {s.paddingRem}rem padding is {round(padPx)}px.
        Users who raise their browser font-size for accessibility get proportionally
        larger spacing and type — px values would stay frozen.
      </p>

      <h3>Live generated CSS</h3>
      <div className="code-block">
        <button type="button" className="btn btn-ghost copy-btn" onClick={copyCss} aria-label="Copy generated CSS">
          {copied ? <Check size={15} /> : <Copy size={15} />} {copied ? 'Copied' : 'Copy'}
        </button>
        <pre>{generatedCss}</pre>
      </div>
    </aside>
  );
}
