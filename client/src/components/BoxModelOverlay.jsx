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

/**
 * The Box Model showcase: NO colour wash over the card. Each layer is
 * drawn as its own animated dotted/dashed outline (marching ants) with
 * corner ticks, dimension arrows showing the actual thickness of the
 * margin and padding bands, and a label chip parked on a different
 * edge per layer so nothing stacks or covers the cardholder's name.
 *   margin  → orange dotted outline outside the card
 *   border  → yellow dashed outline on the card edge (real radius)
 *   padding → green dotted outline inside the border
 *   content → blue dash-dot outline around the content box
 */
export function XRayLayers({ m }) {
  if (!m) return null;
  const { marginPx: mg, borderPx: bd, paddingPx: pd, renderedW: w, renderedH: h, radiusPx: r } = m;
  const x0 = m.offsetX, y0 = m.offsetY; // border-box top-left in stage coords
  const pad = 46; // breathing room for labels/arrows outside the margin box
  const W = w + 2 * mg + 2 * pad, H = h + 2 * mg + 2 * pad;
  const ox = x0 - mg - pad, oy = y0 - mg - pad; // svg origin in stage coords
  // Layer rects in svg coords
  const margin = { x: pad, y: pad, w: w + 2 * mg, h: h + 2 * mg, rx: r + mg };
  const border = { x: pad + mg, y: pad + mg, w, h, rx: r };
  const padding = { x: pad + mg + bd, y: pad + mg + bd, w: w - 2 * bd, h: h - 2 * bd, rx: Math.max(0, r - bd) };
  const content = { x: pad + mg + bd + pd, y: pad + mg + bd + pd, w: m.contentW, h: m.contentH, rx: 2 };
  const midY = pad + mg + h / 2;

  const ticks = (rect, color) => {
    const t = 9, pts = [
      [rect.x, rect.y, 1, 1], [rect.x + rect.w, rect.y, -1, 1],
      [rect.x, rect.y + rect.h, 1, -1], [rect.x + rect.w, rect.y + rect.h, -1, -1],
    ];
    return pts.map(([cx, cy, sx, sy], i) => (
      <path key={i} d={`M ${cx + sx * t} ${cy} L ${cx} ${cy} L ${cx} ${cy + sy * t}`}
        fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" />
    ));
  };
  const outline = ({ x, y, w, h, rx }, layer) => (
    <rect x={x} y={y} width={w} height={h} rx={rx} className={'xray-line xray-line-' + layer} />
  );
  const chip = (x, y, anchor, color, text) => (
    <g className="xray-chip" transform={`translate(${x} ${y})`}>
      <rect x={anchor === 'end' ? -text.length * 7.2 - 14 : anchor === 'middle' ? -(text.length * 7.2 + 14) / 2 : 0}
        y="-11" width={text.length * 7.2 + 14} height="22" rx="11" fill="#171917" stroke={color} strokeWidth="1.5" />
      <text x={anchor === 'end' ? -7 : anchor === 'middle' ? 0 : 7} y="4" textAnchor={anchor === 'middle' ? 'middle' : anchor}
        fill="#f5f7ef" fontSize="10.5" fontWeight="700" fontFamily="ui-monospace, Consolas, monospace" letterSpacing="0.06em">
        {text}
      </text>
    </g>
  );
  const dimH = (x1, x2, y, color) => (
    <g stroke={color} strokeWidth="1.5">
      <line x1={x1} y1={y} x2={x2} y2={y} />
      <path d={`M ${x1} ${y} l 6 -3 v 6 z`} fill={color} stroke="none" />
      <path d={`M ${x2} ${y} l -6 -3 v 6 z`} fill={color} stroke="none" />
    </g>
  );

  return (
    <svg className="xray-svg" width={W} height={H} viewBox={`0 0 ${W} ${H}`}
      style={{ left: `${ox}px`, top: `${oy}px` }} aria-hidden="true">
      {/* margin band dimension (left) + padding band dimension (right) */}
      {mg >= 8 && dimH(margin.x, border.x, midY, '#fb923c')}
      {pd >= 8 && dimH(padding.x + padding.w - pd, padding.x + padding.w, midY, '#4ade80')}
      {outline(margin, 'margin')}
      {outline(border, 'border')}
      {outline(padding, 'padding')}
      {outline(content, 'content')}
      {ticks(margin, '#fb923c')}
      {ticks(content, '#60a5fa')}
      {chip(margin.x, margin.y - 16, 'start', '#fb923c', `MARGIN ${Math.round(mg)}PX`)}
      {chip(margin.x + margin.w, margin.y - 16, 'end', '#facc15', `BORDER ${Math.round(bd)}PX`)}
      {chip(margin.x, margin.y + margin.h + 17, 'start', '#4ade80', `PADDING ${Math.round(pd)}PX`)}
      {chip(margin.x + margin.w, margin.y + margin.h + 17, 'end', '#60a5fa',
        `CONTENT ${Math.round(m.contentW)}×${Math.round(m.contentH)}`)}
    </svg>
  );
}
