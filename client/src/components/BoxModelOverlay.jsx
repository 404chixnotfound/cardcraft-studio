import { useEffect } from 'react';

/**
 * Dev Mode X-Ray: reads the card's LIVE box values with
 * getComputedStyle() and paints the four Box Model layers over it:
 *   margin (orange) → border (yellow) → padding (green) → content (blue)
 * It re-measures whenever the card resizes (sliders, root font-size,
 * box-sizing toggle, window resize) via ResizeObserver.
 */
export default function BoxModelOverlay({ cardRef, onMeasure }) {
  useEffect(() => {
    const el = cardRef.current;
    if (!el) return undefined;

    const measure = () => {
      const cs = getComputedStyle(el);
      const px = (v) => parseFloat(v) || 0;
      const paddingPx = px(cs.paddingTop);
      const borderPx = px(cs.borderTopWidth);
      const marginPx = px(cs.marginTop);
      const renderedW = el.offsetWidth;
      const renderedH = el.offsetHeight;
      onMeasure({
        // Border-box position inside the stage wrapper, so the layers
        // stay glued to the card wherever centring/margin puts it.
        offsetX: el.offsetLeft,
        offsetY: el.offsetTop,
        renderedW,
        renderedH,
        contentW: Math.max(0, renderedW - 2 * paddingPx - 2 * borderPx),
        contentH: Math.max(0, renderedH - 2 * paddingPx - 2 * borderPx),
        paddingPx,
        borderPx,
        marginPx,
        radiusPx: px(cs.borderTopLeftRadius),
        declaredW: px(cs.width),
        boxSizing: cs.boxSizing,
        rootPx: px(getComputedStyle(document.documentElement).fontSize),
      });
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    window.addEventListener('resize', measure);
    // Style-only changes (e.g. margin) don't always resize the card,
    // so also re-check on the next frame after any mutation of style.
    const mutations = new MutationObserver(() => requestAnimationFrame(measure));
    mutations.observe(el, { attributes: true, attributeFilter: ['style', 'class'] });

    return () => {
      observer.disconnect();
      mutations.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [cardRef, onMeasure]);

  return null; // layers are rendered by Studio, which owns the measurement
}

/** The four translucent layers, positioned from a live measurement. */
export function XRayLayers({ m }) {
  if (!m) return null;
  const layer = (inset, w, h) => ({
    top: `${m.offsetY + inset}px`, left: `${m.offsetX + inset}px`,
    width: `${Math.max(0, w)}px`, height: `${Math.max(0, h)}px`,
  });
  const { marginPx: mg, borderPx: bd, paddingPx: pd, renderedW: w, renderedH: h } = m;

  return (
    <>
      <div className="xray xray-margin" style={layer(-mg, w + 2 * mg, h + 2 * mg)}>
        <span className="xray-label">margin {Math.round(mg)}px</span>
      </div>
      <div className="xray xray-border" style={layer(0, w, h)}>
        <span className="xray-label">border {Math.round(bd)}px</span>
      </div>
      <div className="xray xray-padding" style={layer(bd, w - 2 * bd, h - 2 * bd)}>
        <span className="xray-label">padding {Math.round(pd)}px</span>
      </div>
      <div className="xray xray-content" style={layer(bd + pd, m.contentW, m.contentH)}>
        <span className="xray-label">content {Math.round(m.contentW)}×{Math.round(m.contentH)}</span>
      </div>
    </>
  );
}
