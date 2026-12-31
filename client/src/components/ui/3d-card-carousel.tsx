"use client";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import BusinessCard from '@/components/BusinessCard.jsx';
import type { CarouselItem, TemplateId } from '@/lib/card-types';

const clamp = (v: number, min = 0, max = 1) => Math.max(min, Math.min(max, v));
const ease = (t: number) => t * t * (3 - 2 * t);

interface CarouselProps {
  cards: CarouselItem[];
  className?: string;
  onSelect: (id: TemplateId) => void;
}

function Faces({ item }: { item: CarouselItem }) {
  return <>
    <div className="deck-face deck-thickness" style={{ transform: 'translateZ(-1px)' }} />
    <div className="deck-face deck-thickness" style={{ transform: 'translateZ(0px)' }} />
    <div className="deck-face deck-thickness" style={{ transform: 'translateZ(1px)' }} />
    <div className="deck-face deck-front"><BusinessCard card={item.card} /></div>
    <div className="deck-face deck-back"><BusinessCard card={item.card} flipped /></div>
  </>;
}

/**
 * Adapted from the supplied 3D card-carousel rotation, depth, easing and
 * thickness layers. Uses native page scroll (no global preventDefault), an
 * accessible finite sequence, local pointer parallax and real business cards.
 * No videos, WebGL dependency, or unrelated bank card information.
 */
export function CardScrollCarousel({ cards, className = '', onSelect }: CarouselProps) {
  const trackRef = useRef<HTMLElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const progress = useRef(0);
  const target = useRef(0);
  const mouse = useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  const [active, setActive] = useState(0);
  const [reduced, setReduced] = useState(false);
  const [metrics, setMetrics] = useState({ w: 320, h: 183 });
  const raf = useRef(0);
  const redrawRef = useRef<() => void>(() => {});
  const last = Math.max(0, cards.length - 1);
  const current = cards[active] || cards[0];
  const reducedActive = reduced ? active : -1;

  const getDistance = useCallback(() => {
    const track = trackRef.current, sticky = stickyRef.current;
    if (!track || !sticky) return { range: 0, start: 0, top: 0 };
    const top = parseFloat(getComputedStyle(sticky).top) || 0;
    const rect = track.getBoundingClientRect();
    return { range: Math.max(0, rect.height - sticky.offsetHeight), start: window.scrollY + rect.top - top, top };
  }, []);

  const move = useCallback((index: number) => {
    const next = clamp(index, 0, last);
    if (reduced) { target.current = next; progress.current = next; setActive(next); redrawRef.current(); return; }
    const { start, range } = getDistance();
    if (range > 0 && last > 0) window.scrollTo({ top: start + next / last * range, behavior: 'smooth' });
    else { target.current = next; progress.current = next; setActive(next); redrawRef.current(); }
  }, [last, reduced, getDistance]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(mq.matches);
    update(); mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    const measure = () => {
      const w = Math.max(150, Math.min(560, scene.clientWidth * (scene.clientWidth < 640 ? .72 : .8), scene.clientHeight * 1.05));
      setMetrics({ w, h: w / 1.75 });
    };
    const ro = new ResizeObserver(measure);
    ro.observe(scene); measure();
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const scene = sceneRef.current, track = trackRef.current;
    if (!scene || !track || !cards.length) return;
    let visible = true;
    let lastActive = -1;
    const readScroll = () => {
      if (reduced) return;
      const { start, range } = getDistance();
      if (range > 0) target.current = clamp((window.scrollY - start) / range) * last;
    };
    const draw = () => {
      raf.current = 0;
      if (!visible) return;
      progress.current += (target.current - progress.current) * (reduced ? 1 : .14);
      const m = mouse.current;
      m.x += (m.tx - m.x) * (reduced ? 1 : .10);
      m.y += (m.ty - m.y) * (reduced ? 1 : .10);
      const idx = Math.round(clamp(progress.current, 0, last));
      if (idx !== lastActive) { lastActive = idx; setActive(idx); }
      const h = scene.clientHeight;
      const D = 1350;
      const centerZ = scene.clientWidth < 640 ? Math.min(110, Math.max(50, scene.clientWidth * .26)) : Math.min(275, Math.max(120, scene.clientWidth * .42));
      const gap = Math.max(15, metrics.h * .14);
      for (let i = 0; i < cards.length; i++) {
        const el = cardRefs.current[i];
        if (!el) continue;
        const offset = i - progress.current, a = Math.abs(offset), sign = Math.sign(offset);
        let y = 0, z = 0, rot = 0;
        if (a <= 1) {
          const t = ease(a);
          y = -sign * t * (metrics.h + gap);
          z = centerZ + t * (100 - centerZ);
          rot = 119 * t;
        } else if (a <= 2) {
          const t = ease(a - 1), endZ = -100, scale = D / (D - endZ);
          const yEnd = (h / 2 + 24) / scale - metrics.h / 2;
          y = -sign * ((metrics.h + gap) + t * (yEnd - metrics.h - gap));
          z = 100 + t * (endZ - 100);
          rot = 119 + t * 55;
        } else {
          const t = ease(clamp(a - 2));
          y = -sign * (h / 2 + metrics.h * .3 + t * metrics.h);
          z = -100 - t * 150;
          rot = 174 + t * 16;
        }
        const center = Math.max(0, 1 - a);
        el.style.visibility = a > 2.4 ? 'hidden' : 'visible';
        el.style.opacity = String(reduced ? (idx === i ? 1 : 0) : clamp(2.4 - a));
        el.style.zIndex = String(Math.round(z + 400));
        el.style.transform = reduced
          ? 'translateZ(0) rotateZ(-3deg)'
          : `translate3d(0,${y.toFixed(1)}px,${z.toFixed(1)}px) rotateX(${(-sign * rot - m.y * 10 * center).toFixed(1)}deg) rotateY(${(m.x * 14 * center).toFixed(1)}deg) rotateZ(-4deg)`;
      }
      if (Math.abs(target.current - progress.current) > .001 || Math.abs(m.tx - m.x) > .002 || Math.abs(m.ty - m.y) > .002) kick();
    };
    function kick() { if (!raf.current && visible) raf.current = requestAnimationFrame(draw); }
    redrawRef.current = kick;
    const scroll = () => { readScroll(); kick(); };
    const pointer = (e: PointerEvent) => {
      if (reduced || e.pointerType === 'touch') return;
      const b = scene.getBoundingClientRect();
      mouse.current.tx = clamp((e.clientX - b.left) / b.width * 2 - 1, -1, 1);
      mouse.current.ty = clamp((e.clientY - b.top) / b.height * 2 - 1, -1, 1);
      kick();
    };
    const leave = () => { mouse.current.tx = 0; mouse.current.ty = 0; kick(); };
    const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) scroll(); });
    io.observe(track); window.addEventListener('scroll', scroll, { passive: true });
    window.addEventListener('resize', scroll);
    scene.addEventListener('pointermove', pointer); scene.addEventListener('pointerleave', leave);
    scroll();
    // Manual selection in reduced motion still updates faces.
    if (reduced) { target.current = active; progress.current = active; kick(); }
    return () => {
      cancelAnimationFrame(raf.current); raf.current = 0; redrawRef.current = () => {}; io.disconnect();
      window.removeEventListener('scroll', scroll); window.removeEventListener('resize', scroll);
      scene.removeEventListener('pointermove', pointer); scene.removeEventListener('pointerleave', leave);
    };
  }, [cards.length, metrics, reduced, last, getDistance, reducedActive]);

  if (!cards.length || !current) return null;
  return (
    <section id="collection" aria-label="Interactive 3D business card collection" ref={trackRef}
      className={`scroll-deck ${className}${reduced ? ' motion-reduced' : ''}`}
      style={{ '--deck-scroll': Math.max(1, last) * 52 + 100 + 'vh' } as CSSProperties}>
      <div className="scroll-deck-sticky" ref={stickyRef}>
        <div className="deck-copy">
          <div className="motion-kicker"><span className="motion-dot" /> Collection / 0{active + 1}—0{cards.length}</div>
          <h2>Find your<br/> own form<span>.</span></h2>
          <div className="deck-details" aria-live="polite">
            <span className="deck-number">0{active + 1} / {current.mood}</span>
            <h3>{current.name}</h3><p>{current.description}</p>
          </div>
          <button type="button" className="motion-button" onClick={() => onSelect(current.id)}>Customize this card <ArrowUpRight size={17} /></button>
          <div className="deck-nav" role="group" aria-label="Select a template">
            <button type="button" aria-label="Previous card" disabled={active === 0} onClick={() => move(active - 1)}><ArrowLeft size={18} /></button>
            <div className="deck-dots">{cards.map((c, i) => <button type="button" key={c.id} aria-label={`Show ${c.name}`} aria-current={i === active ? 'true' : undefined} onClick={() => move(i)} />)}</div>
            <button type="button" aria-label="Next card" disabled={active === last} onClick={() => move(active + 1)}><ArrowRight size={18} /></button>
          </div>
        </div>
        <div className="deck-scene relative select-none" ref={sceneRef} aria-hidden="true">
          <div className="deck-guide"><span>0{active + 1}</span><span>0{cards.length}</span></div>
          <div className="deck-axis" />
          <div className="deck-perspective">
            <div className="deck-stack" style={{ width:metrics.w,height:metrics.h }}>
              {cards.map((c,i) => <div className="deck-card" key={c.id} ref={el => { cardRefs.current[i] = el; }}
                style={{ transform: `translateY(${i * metrics.h}px) rotateX(${-i * 78}deg)` }}>
                <Faces item={c} />
              </div>)}
            </div>
          </div>
          <div className="deck-scene-label"><span>CARDS / 3D VIEW</span><span><ArrowDown size={14} /> Scroll to explore</span></div>
        </div>
      </div>
    </section>
  );
}

/** Original CardCraft hero: a fan of real templates suspended in perspective. */
export function CardHero({ cards }: { cards: CarouselItem[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const group = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el=ref.current, art=group.current;
    if (!el || !art) return;
    const mq=window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame=0; let x=0,y=0,tx=0,ty=0,visible=true;
    const draw=() => {
      frame=0;if(!visible)return;
      x+=(tx-x)*.12;y+=(ty-y)*.12;
      art.style.setProperty('--hero-x', y.toFixed(2)+'deg');
      art.style.setProperty('--hero-y', x.toFixed(2)+'deg');
      if (Math.abs(tx-x)>.05 || Math.abs(ty-y)>.05) kick();
    };
    function kick(){if(!frame&&visible&&!mq.matches)frame=requestAnimationFrame(draw);}
    const pointer=(e:PointerEvent)=>{if(e.pointerType==='touch'||mq.matches)return;const r=el.getBoundingClientRect();tx=clamp((e.clientX-r.left)/r.width*2-1,-1,1)*10;ty=-clamp((e.clientY-r.top)/r.height*2-1,-1,1)*9;kick();};
    const leave=()=>{tx=0;ty=0;kick();};
    const io=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)kick();});io.observe(el);
    el.addEventListener('pointermove',pointer);el.addEventListener('pointerleave',leave);
    return ()=>{cancelAnimationFrame(frame);io.disconnect();el.removeEventListener('pointermove',pointer);el.removeEventListener('pointerleave',leave);};
  },[]);
  const order=[0,3,1,4,2];
  return <div className="hero-space" ref={ref} aria-hidden="true">
    <div className="hero-space-number">001 — 005</div><div className="hero-space-caption">IDENTITY IN THREE DIMENSIONS</div>
    <div className="hero-orbit" ref={group}>
      {order.map((index,i)=>cards[index] && <div key={cards[index].id} className={`hero-fan-card fan-${i}`}><BusinessCard card={cards[index].card}/></div>)}
    </div>
    <div className="hero-space-bottom"><span>REAL BUSINESS CARD FORMATS</span><span>3.5 × 2 IN.</span></div>
  </div>;
}

export default CardScrollCarousel;
