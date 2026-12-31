'use client';
import { useRef, useState, type PointerEvent } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import BusinessCard from '@/components/BusinessCard.jsx';
import type { CarouselItem } from '@/lib/card-types';

interface Props {
  cards: CarouselItem[];
  active: number;
  onChange: (index: number) => void;
}

// Each piece of paper is a real card face. Keep page scrolling native and
// only handle horizontal swipes inside the preview.
export function CardCarousel({ cards, active, onChange }: Props) {
  const [reversed, setReversed] = useState(false);
  const start = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  const item = cards[active];

  function select(index: number) {
    setReversed(false);
    onChange((index + cards.length) % cards.length);
  }

  function tilt(e: PointerEvent<HTMLButtonElement>) {
    if (e.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = e.currentTarget;
    const bounds = el.getBoundingClientRect();
    el.style.setProperty('--tilt-y', ((e.clientX - bounds.left) / bounds.width - .5) * 12 + 'deg');
    el.style.setProperty('--tilt-x', (.5 - (e.clientY - bounds.top) / bounds.height) * 12 + 'deg');
  }

  function release(e: PointerEvent<HTMLButtonElement>) {
    if (!start.current) return;
    const dx = e.clientX - start.current.x;
    const dy = e.clientY - start.current.y;
    start.current = null;
    if (Math.abs(dx) > 38 && Math.abs(dx) > Math.abs(dy)) {
      swiped.current = true;
      select(active + (dx < 0 ? 1 : -1));
    }
  }

  return (
    <section className="showcase" aria-label="Featured business cards" aria-roledescription="carousel"
      onKeyDown={event => {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault();
          select(active + (event.key === 'ArrowLeft' ? -1 : 1));
        }
      }}>
      <button className="showcase-stage" type="button"
        aria-label={`Flip ${item.name} card to show the ${reversed ? 'front' : 'back'}`}
        onPointerDown={event => {
          swiped.current = false;
          start.current = { x: event.clientX, y: event.clientY };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerUp={release}
        onPointerCancel={() => { start.current = null; }}
        onPointerMove={tilt}
        onPointerLeave={({currentTarget}) => {
          currentTarget.style.removeProperty('--tilt-y');
          currentTarget.style.removeProperty('--tilt-x');
        }}
        onClick={event => { if (!swiped.current || event.detail === 0) setReversed(value => !value); }}>
        <div key={item.id} className="paper-pair" aria-hidden="true">
          {(['back', 'front'] as const).map(side => (
            <div key={side} className={`sheet ${(side === 'front') !== reversed ? 'top-sheet' : 'bottom-sheet'}`}>
              <BusinessCard preview card={item.card} face={side} />
            </div>
          ))}
        </div>
      </button>
      <div className="showcase-controls">
        <button type="button" className="circle-control" aria-label="Previous template" onClick={() => select(active - 1)}>
          <ArrowLeft size={17} />
        </button>
        <div className="showcase-dots">
          {cards.map((card, i) => (
            <button type="button" key={card.id} aria-label={'Show ' + card.name}
              aria-current={i === active} onClick={() => select(i)} />
          ))}
        </div>
        <button type="button" className="circle-control" aria-label="Next template" onClick={() => select(active + 1)}>
          <ArrowRight size={17} />
        </button>
      </div>
      <span className="sr-only" aria-live="polite">{item.name}, {active + 1} of {cards.length}. {reversed ? 'Back' : 'Front'}.</span>
    </section>
  );
}
