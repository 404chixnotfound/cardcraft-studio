import ImageControl from './ImageControl.jsx';
import { useEffect, useState } from 'react';
import { Check, Images, LayoutTemplate, SlidersHorizontal, UserRound } from 'lucide-react';
import BusinessCard from './BusinessCard.jsx';
import { ACCENT_SWATCHES, DEFAULT_BACKGROUND, DEFAULT_PHOTO, FONT_OPTIONS, TEMPLATE_SPECIMENS, applyTemplate, changeDesign } from '../lib/cardData.js';

const FIELDS = [
  ['name', 'Full name', 'name'],
  ['role', 'Job title', 'organization-title'],
  ['company', 'Company', 'organization'],
  ['phone', 'Phone number', 'tel', 'tel'],
  ['email', 'Email address', 'email', 'email'],
  ['website', 'Website', 'url'],
];

function Slider({ label, value, min, max, step, unit, onChange }) {
  return (
    <label className="slider-field">
      <span className="slider-head">{label}<output>{value}{unit}</output></span>
      <input type="range" min={min} max={max} step={step} value={value} aria-label={label}
        onChange={event => onChange(Number(event.target.value))} />
    </label>
  );
}

const TABS = [['Details', UserRound], ['Style', LayoutTemplate], ['Images', Images], ['Layout', SlidersHorizontal]];

export default function EditorSidebar({ card, onChange, devMode, onSide }) {
  const [{ index, direction }, setTab] = useState({ index: devMode ? 3 : 0, direction: 1 });
  const section = TABS[index][0];
  function setSection(name) {
    const next = TABS.findIndex(([label]) => label === name);
    setTab(prev => ({ index: next, direction: next < prev.index ? -1 : 1 }));
  }
  useEffect(() => { if (devMode) setSection('Layout'); }, [devMode]);

  const setField = (key, value) => onChange(current =>
    changeDesign(current, { fields: { ...current.fields, [key]: value } }));
  const setStyle = (key, value) => onChange(current =>
    ({ ...current, style: { ...current.style, [key]: value } }));

  return (
    <aside className="panel editor-panel" aria-label="Card editor controls" style={{ "--tab-index": index, "--direction": direction }}>
      <div className="inspector-tabs" role="group" aria-label="Editor controls">
        {TABS.map(([name,Icon]) => (
          <button key={name} type="button" aria-pressed={section === name} onClick={() => setSection(name)}>
            <Icon size={16} /> {name}
          </button>
        ))}
      </div>
      <div className="inspector-body" hidden={section !== 'Details'}>
        <h2>Card details</h2>
        {FIELDS.map(([key, label, autoComplete, type = 'text'], i) => (
          <div className="field" key={key}>
            <label htmlFor={'field-' + key}>{label}</label>
            <input id={'field-' + key} type={type} autoComplete={autoComplete} value={card.fields[key]}
              placeholder={label} onFocus={() => onSide(i >= 3)}
              onChange={event => setField(key, event.target.value)} />
          </div>
        ))}
      </div>

      <div className="inspector-body" hidden={section !== 'Style'}>
        <h2>Template</h2>
        <div className="template-grid">
          {TEMPLATE_SPECIMENS.map(item => (
            <button key={item.id} type="button" className="template-thumb" aria-label={item.name}
              aria-pressed={card.templateId === item.id} onClick={() => { onChange(applyTemplate(card, item.id)); onSide(false); }}>
              <BusinessCard preview card={item.card} face="front" />
              {item.name}
            </button>
          ))}
        </div>
        <div className="field">
          <label htmlFor="field-font">Font family</label>
          <select id="field-font" value={card.style.fontFamily}
            onChange={event => setStyle('fontFamily', event.target.value)}>
            {FONT_OPTIONS.map(font => <option key={font.id} value={font.id}>{font.label}</option>)}
          </select>
        </div>
        <h3>Accent colour</h3>
        <div className="swatch-row">
          {ACCENT_SWATCHES.map(hex => (
            <button key={hex} type="button" className="swatch" style={{ backgroundColor: hex }}
              aria-pressed={card.style.accentColor.toLowerCase() === hex} aria-label={'Accent colour ' + hex}
              onClick={() => setStyle('accentColor', hex)}>
              {card.style.accentColor.toLowerCase() === hex && <Check size={15} />}
            </button>
          ))}
          <input type="color" className="color-input" aria-label="Custom accent colour"
            value={card.style.accentColor} onChange={event => setStyle('accentColor', event.target.value)} />
        </div>
      </div>

      <div className="inspector-body" hidden={section !== 'Layout'}>
        <h2>Spacing & edges</h2>
        <p className="inspector-note">{devMode ? 'Adjust each layer and watch its measurements change on the card.' : 'Switch on Dev Mode to see how each setting changes the CSS box model.'}</p>
        <Slider label="Padding" unit="rem" min={0.5} max={2.5} step={0.125}
          value={card.style.paddingRem} onChange={v => setStyle('paddingRem', v)} />
        <Slider label="Border width" unit="px" min={0} max={8} step={1}
          value={card.style.borderWidthPx} onChange={v => setStyle('borderWidthPx', v)} />
        <Slider label="Border radius" unit="rem" min={0} max={2} step={0.125}
          value={card.style.borderRadiusRem} onChange={v => setStyle('borderRadiusRem', v)} />
        <Slider label="Margin" unit="rem" min={0} max={2.5} step={0.125}
          value={card.style.marginRem} onChange={v => setStyle('marginRem', v)} />
      </div>
      <div className="inspector-body images" hidden={section !== 'Images'}>
        {card.templateId === 'minimal' && <>
          <h2>Background</h2>
          <ImageControl kind="background" value={card.fields.backgroundImage} fallback={DEFAULT_BACKGROUND}
            onChange={value => { setField('backgroundImage', value); onSide(false); }} />
          {card.fields.backgroundImage !== 'none' &&
            <Slider label="Darken image" unit="%" min={0} max={85} step={1}
              value={card.style.shade ?? 24} onChange={value => { setStyle('shade', value); onSide(false); }} />}
        </>}
        {card.templateId === 'swiss' && <>
          <h2>Project photo</h2>
          <ImageControl kind="photo" value={card.fields.photoImage} fallback={DEFAULT_PHOTO}
            onChange={value => { setField('photoImage', value); onSide(false); }} />
        </>}
        <h2>Company logo</h2>
        <ImageControl kind="logo" value={card.fields.logoImage} onChange={value => setField('logoImage', value)} />
        {!card.fields.logoImage && card.templateId !== 'editorial' &&
          <label className="mark-option">
            <input type="checkbox" checked={card.fields.logoIcon === 'template'}
              onChange={event => setField('logoIcon', event.target.checked ? 'template' : '')} />
            Show template mark
          </label>}
        {card.templateId !== 'minimal' && <button type="button" className="outline-shortcut"
          onClick={() => { onChange(applyTemplate(card, 'minimal')); onSide(false); }}>
          <img src={DEFAULT_BACKGROUND} alt=""/>
          <span>Switch to Outline<small>Use a full-card background photo</small></span>
        </button>}
      </div>
    </aside>
  );
}
