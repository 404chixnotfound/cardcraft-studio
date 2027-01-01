'use client';

import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import BusinessCard from '@/components/BusinessCard.jsx';
import type { CarouselItem } from '@/lib/card-types';
import { cn } from '@/lib/utils';

interface Props {
  cards: CarouselItem[];
  active: number;
  onChange: (index: number) => void;
  className?: string;
}

const perspective = 1350;
const thicknessLayers = [-1.47, -0.73, 0, 0.73, 1.47];
const wrap = (index: number, count: number) => ((index % count) + count) % count;
const nearest = (offset: number, count: number) => offset - Math.round(offset / count) * count;
const clamp = (n: number) => Math.max(-1, Math.min(1, n));

// Interpolate the supplied carousel's depth and pitch stops. The gap scales
// with the actual print aspect ratio so both neighbouring cards stay visible.
function pose(offset: number, height: number, cardH: number) {
  const distance = Math.abs(offset);
  const sign = Math.sign(offset);
  const gap = Math.min(36, cardH * .14);
  const peek = cardH * .44;
  const y1 = cardH + gap;
  const y2 = Math.max(y1 + cardH * .25, (height / 2 + peek) * (perspective + 60) / perspective - cardH / 2);
  const y3 = (height / 2 + 100) * (perspective + 250) / perspective + cardH / 2;
  const stops = [[0, 400, 0], [y1, 220, 132], [y2, -60, 175], [y3, -250, 195]];
  const segment = Math.min(2, Math.floor(distance));
  const t = distance - segment;
  const ease = t * t * (3 - 2 * t);
  const [y, z, pitch] = stops[segment].map((a, k) => a + (stops[segment + 1][k] - a) * ease);
  return { y: -sign * y, z, pitch: -sign * pitch };
}

type Drag = { id: number; x: number; y: number; start: number; axis?: 'x' | 'y' };

export function CardCarousel({ cards, active, onChange, className }: Props) {
  const count = cards.length;
  const stage = useRef<HTMLDivElement>(null);
  const layers = useRef<(HTMLDivElement | null)[]>([]);
  const drag = useRef<Drag | null>(null);
  const moving = useRef({ progress: active, target: active, x: 0, y: 0, targetX: 0, targetY: 0 });
  const wake = useRef<() => void>(() => {});
  const [reversed, setReversed] = useState(false);
  const suppressClick = useRef(false);
  const current = cards[active];

  function select(index: number) {
    const m = moving.current;
    m.target = index;
    setReversed(false);
    onChange(wrap(index, count));
    wake.current();
  }

  useLayoutEffect(() => {
    const node = stage.current;
    if (!node || !count) return;
    const m = moving.current;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let last = 0;
    let height = 0;
    let cardH = 0;
    let snapAt = 0;

    function tick(now: number) {
      frame = 0;
      // Keep inertia consistent across 60 Hz and high refresh rate displays.
      const dt = last ? Math.min(4, (now - last) * .06) : 1;
      last = now;
      if (snapAt && !drag.current && now >= snapAt) {
        snapAt = 0;
        m.target = Math.round(m.target);
      }
      let pending = false;
      function approach(value: number, goal: number, rate: number) {
        if (media.matches || Math.abs(goal - value) < .0005) return goal;
        pending = true;
        return goal + (value - goal) * Math.pow(1 - rate, dt);
      }
      m.progress = approach(m.progress, media.matches ? Math.round(m.target) : m.target, drag.current ? .28 : .1);
      m.x = approach(m.x, m.targetX, .08);
      m.y = approach(m.y, m.targetY, .08);
      for (let i = 0; i < count; i++) {
        const card = layers.current[i];
        if (!card) continue;
        const offset = nearest(m.progress - i, count);
        const distance = Math.abs(offset);
        card.style.visibility = distance >= 3 ? 'hidden' : 'visible';
        if (distance >= 3) continue;
        const { y, z, pitch } = pose(offset, height, cardH);
        const center = media.matches ? 0 : Math.max(0, 1 - distance);
        const rx = pitch - m.y * 12 * center;
        const ry = m.x * 15 * center;
        card.style.setProperty('--shade-stock', String(Math.min(.55, distance * .23)));
        card.style.zIndex = String(Math.round(z + 250));
        card.style.transform = `translateY(${y}px) translateZ(${z}px) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(-3deg)`;
      }
      if (pending || (snapAt && !drag.current)) frame = requestAnimationFrame(tick);
      else last = 0;
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(tick);
    }
    wake.current = schedule;
    function resize() {
      if (!node) return;
      height = node.clientHeight;
      const width = Math.round(Math.min(node.clientWidth * .625, height * .59, 410));
      cardH = width / 1.75;
      node.style.setProperty('--sheet-width', width + 'px');
      schedule();
    }

    // The gallery and the surrounding copy retain native scrolling and zoom.
    function wheel(event: WheelEvent) {
      if (event.ctrlKey || event.metaKey || drag.current || count < 2) return;
      let delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      if (event.deltaMode === 1) delta *= 32;
      if (event.deltaMode === 2) delta *= height;
      if (!delta) return;
      event.preventDefault();
      m.target += clamp(delta / 145);
      snapAt = performance.now() + 180;
      const index = wrap(Math.round(m.target), count);
      setReversed(false);
      onChange(index);
      schedule();
    }
    const observer = new ResizeObserver(resize);
    observer.observe(node);
    resize();
    media.addEventListener('change', schedule);
    node.addEventListener('wheel', wheel, { passive: false });
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      media.removeEventListener('change', schedule);
      node.removeEventListener('wheel', wheel);
    };
  }, [count, onChange]);

  function move(event: PointerEvent<HTMLDivElement>) {
    const m = moving.current;
    const d = drag.current;
    const bounds = event.currentTarget.getBoundingClientRect();
    if (!d) {
      if (event.pointerType === 'mouse') {
        m.targetX = clamp((event.clientX - bounds.left) * 2 / bounds.width - 1);
        m.targetY = clamp((event.clientY - bounds.top) * 2 / bounds.height - 1);
        wake.current();
      }
      return;
    }
    if (event.pointerId !== d.id) return;
    const dx = event.clientX - d.x;
    const dy = event.clientY - d.y;
    if (!d.axis) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 6) return;
      d.axis = Math.abs(dy) > Math.abs(dx) ? 'y' : 'x';
    }
    suppressClick.current = true;
    m.target = d.start - (d.axis === 'y' ? dy : dx) / (bounds.height * .33);
    wake.current();
  }

  function release(event: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d || d.id !== event.pointerId) return;
    drag.current = null;
    if (!d.axis) {
      wake.current();
      return;
    }
    const delta = moving.current.target - d.start;
    const steps = Math.abs(delta) < .24 || event.type === 'pointercancel' ? 0 :
      Math.sign(delta) * Math.max(1, Math.round(Math.abs(delta)));
    select(Math.round(d.start) + steps);
  }

  if (!current) return null;
  const step = (by: number) => select(Math.round(moving.current.target) + by);
  return (
    <section className={cn('showcase', className)} aria-label="Featured business cards" aria-roledescription="carousel"
      onKeyDown={event => {
        if (event.metaKey || event.ctrlKey || event.altKey) return;
        if (['ArrowUp','PageUp','ArrowLeft'].includes(event.key)) step(-1);
        else if (['ArrowDown','PageDown','ArrowRight'].includes(event.key)) step(1);
        else return;
        event.preventDefault();
      }}>
      <div ref={stage} className="showcase-stage relative flex items-center justify-center select-none"
        onPointerMove={move} onPointerUp={release} onPointerCancel={release}
        onPointerLeave={() => {
          moving.current.targetX = moving.current.targetY = 0;
          wake.current();
        }}>
        <div className="reel absolute inset-0 flex items-center justify-center pointer-events-none"
          style={{ perspective }} aria-hidden="true">
          {cards.map((item, i) => (
            <div className="reel-card" key={item.id} ref={el => { layers.current[i] = el; }}>
              <div className={cn('reel-stock', reversed && i === active && 'turned')}>
                {thicknessLayers.map((depth, layer) => {
                  const side = layer === 0 ? 'back' : layer === thicknessLayers.length - 1 ? 'front' : null;
                  return <div key={depth} className={side ? 'reel-face' : 'reel-edge'}
                    style={{ transform: 'translateZ(' + depth + 'px)' + (side === 'back' ? ' rotateX(180deg)' : '') }}>
                    {side && <BusinessCard preview card={item.card} face={side} />}
                  </div>;
                })}
              </div>
            </div>
          ))}
        </div>
        <button className="reel-hit" type="button" title={current.name + " · Click to flip"} aria-describedby="reel-help"
          aria-label={'Flip ' + current.name + ' card to show the ' + (reversed ? 'front' : 'back')}
          onPointerDown={e => {
            if (!e.isPrimary || e.button !== 0) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            suppressClick.current = false;
            const m = moving.current;
            m.targetX = m.targetY = 0;
            drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, start: m.target };
          }}
          onClick={event => {
            if (!suppressClick.current || event.detail === 0) setReversed(value => !value);
          }} />
      </div>
      <div className="showcase-controls">
        <button type="button" className="circle-control" aria-label="Previous template" onClick={() => step(-1)}>
          <ArrowUp size={18} />
        </button>
        <div className="showcase-dots">
          {cards.map((item, i) => (
            <button type="button" key={item.id} aria-label={'Show ' + item.name} aria-current={i === active}
              onClick={() => step(nearest(i - active, count))} />
          ))}
        </div>
        <button type="button" className="circle-control" aria-label="Next template" onClick={() => step(1)}>
          <ArrowDown size={18} />
        </button>
      </div>
      <span className="sr-only" id="reel-help">Scroll or drag to browse. Tap to flip. Use the arrow keys to switch cards.</span>
      <span className="sr-only" aria-live="polite">{current.name}, {active + 1} of {count}. {reversed ? 'Back' : 'Front'}.</span>
    </section>
  );
}
