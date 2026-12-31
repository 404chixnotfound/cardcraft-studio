import { useState } from 'react';
import { ArrowDown, ArrowUpRight, ArrowRight, Layers3, PenLine, Printer, Check } from 'lucide-react';
import BusinessCard from '../components/BusinessCard.jsx';
import { TEMPLATE_SPECIMENS } from '../lib/cardData.js';
import { CardScrollCarousel } from '@/components/ui/3d-card-carousel';

export default function Templates({ onUseTemplate }) {
  const [accent,setAccent]=useState('#c7f45c');
  const demo=TEMPLATE_SPECIMENS[1].card;
  return (
    <main className="motion-landing">
      <section className="motion-hero">
        <div className="motion-hero-type">
          <div><div className="motion-kicker"><span className="motion-dot"/> CardCraft / Business identity studio</div><h1>Make a name<br />for yourself<span>.</span></h1></div>
          <div className="motion-hero-intro"><p>From a first hello to a lasting impression. Create a business card that actually feels like you.</p>
            <button type="button" className="motion-button" onClick={() => onUseTemplate('editorial')}>Start designing <ArrowUpRight size={18}/></button>
            <span className="motion-micro">Free to create · No account required</span>
          </div>
        </div>
      </section>
      {/* The 3D scroll deck IS the hero: scrolling flips through the
          collection in three dimensions, premotio-style. The app
          itself stays behind the landing until you enter. */}
      <div className="hero-deck-note"><span>CARDCRAFT / DESIGN COLLECTION 01</span><span>SCROLL — THE CARDS TURN IN 3D <ArrowDown size={14}/></span><span>DESIGN. PRINT. CONNECT.</span></div>
      <CardScrollCarousel cards={TEMPLATE_SPECIMENS} onSelect={onUseTemplate} />
      <section className="motion-gallery" id="all-templates">
        <div className="motion-section-top"><div><div className="motion-kicker"><span className="motion-dot"/> The entire collection</div><h2>Five ways to<br/>be remembered<span>.</span></h2></div><p>Distinct art directions, one flexible editor. Choose any starting point and make every detail yours.</p></div>
        <div className="gallery-grid motion-gallery-grid">
          {TEMPLATE_SPECIMENS.map((item,index)=><article className="gallery-item" key={item.id}>
            <div className={'template-preview preview-'+item.id}><span className="preview-index">0{index+1} / {item.mood.toUpperCase()}</span>
              <div className="preview-card"><BusinessCard card={item.card}/></div>
              <button className="preview-expand" type="button" aria-label={'Customize '+item.name} onClick={()=>onUseTemplate(item.id)}><ArrowUpRight size={19}/></button>
            </div>
            <div className="gallery-info"><div><h3>{item.name}</h3><p>{item.description}</p></div><button type="button" className="gallery-link" aria-label={'Use '+item.name} onClick={()=>onUseTemplate(item.id)}><ArrowRight size={20}/></button></div>
          </article>)}
        </div>
      </section>
      <section className="motion-feature"><div className="feature-text"><div className="motion-kicker"><span className="motion-dot"/> The editor / Live by design</div><h2>No two people.<br/>No two cards<span>.</span></h2><p>Make changes in real time. Explore colors, typography, logos and spacing, flip the card over, then print it or save your work.</p><button type="button" className="motion-button" onClick={()=>onUseTemplate('tech')}>Open the editor <ArrowUpRight size={17}/></button></div>
        <div className="feature-stage"><div className="feature-stage-top"><span><span className="motion-dot"/> LIVE PREVIEW</span><span>COLOR / 01</span></div><div className="feature-preview"><BusinessCard card={{...demo,style:{...demo.style,accentColor:accent}}}/></div><div className="feature-palette"><span>Try an accent</span>{['#c7f45c','#ff9b72','#76c3ff','#fff5dc'].map(c=><button key={c} type="button" className="feature-color" style={{background:c}} aria-label={'Try accent '+c} aria-pressed={accent===c} onClick={()=>setAccent(c)}>{accent===c && <Check size={16}/>}</button>)}</div></div>
      </section>
      <section className="motion-process"><div><div className="motion-kicker">From idea to introduction</div><h2>It's all in<br/>the details<span>.</span></h2></div>
        <div className="workflow-step"><Layers3 size={25}/><span>01</span><h3>Pick a template.</h3><p>Five fully editable design systems.</p></div>
        <div className="workflow-step"><PenLine size={25}/><span>02</span><h3>Make it yours.</h3><p>Style every detail and preview every change.</p></div>
        <div className="workflow-step"><Printer size={25}/><span>03</span><h3>Save or print.</h3><p>Keep it digital or print at business-card size.</p></div>
      </section>
      <section className="motion-final"><div className="motion-kicker">Your next introduction starts here.</div><h2>Make it<br/>unmistakably yours<span>.</span></h2><button className="motion-button" type="button" onClick={()=>onUseTemplate('swiss')}>Create a card <ArrowUpRight size={18}/></button></section>
    </main>
  );
}
