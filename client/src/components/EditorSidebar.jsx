import { useEffect, useState } from 'react';
import { Check, ImagePlus, LayoutTemplate, SlidersHorizontal, UserRound } from 'lucide-react';
import BusinessCard from './BusinessCard.jsx';
import { ACCENT_SWATCHES, DEFAULT_PHOTO, FONT_OPTIONS, TEMPLATE_SPECIMENS, applyTemplate, changeDesign } from '../lib/cardData.js';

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

// Decode locally. Keep logos transparent and both data URLs within the
// schema limits, including high-entropy PNGs and camera photos.
async function encodeImage(file, photo) {
  if (!file.type.startsWith('image/')) throw new Error('Choose an image file.');
  if (file.size > 8 * 1024 * 1024) throw new Error('Choose an image smaller than 8 MB.');
  const image = new Image();
  const url = URL.createObjectURL(file);
  image.src = url;
  try {
    await image.decode();
    const w = image.naturalWidth, h = image.naturalHeight;
    if (!w || !h) throw new Error();
    const canvas = document.createElement('canvas');
    let scale = Math.min(1, (photo ? 1120 : 512) / Math.max(w, h));
    for (let i = 0; i < 6; i++) {
      canvas.width = Math.max(1, Math.round(w * scale));
      canvas.height = Math.max(1, Math.round(h * scale));
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
      const data = canvas.toDataURL(photo ? 'image/jpeg' : 'image/png', .86);
      if (data.length <= (photo ? 600000 : 900000)) return data;
      scale *= .75;
    }
    throw new Error();
  } catch {
    throw new Error('Could not load this image. Try a smaller PNG or JPEG.');
  } finally {
    URL.revokeObjectURL(url);
  }
}

function ImageControl({ photo = false, value, onChange }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const label = photo ? 'photo' : 'logo';
  const source = value === 'none' ? '' : value || (photo ? DEFAULT_PHOTO : '');
  const upload = async event => {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    setError('');
    setBusy(true);
    try {
      onChange(await encodeImage(file, photo));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="image-control">
      <label className="upload">
        <input type="file" className="sr-only" accept="image/png,image/svg+xml,image/webp,image/jpeg"
          aria-label={'Upload ' + label} disabled={busy} onChange={upload} />
        <span>{source ? <img alt="" src={source} /> : <ImagePlus size={21} />}</span>
        <span>{busy ? 'Loading…' : (source ? 'Replace ' : 'Upload ') + label}
          <small>{photo ? 'Portrait photos fit best' : 'PNG, SVG, WebP or JPEG'}</small>
        </span>
      </label>
      {error && <p className="field-error" role="alert">{error}</p>}
      <div className="image-links">
        {source && <button type="button" onClick={() => onChange(photo ? 'none' : '')}>Remove {label}</button>}
        {photo && value && <button type="button" onClick={() => onChange('')}>Restore original</button>}
      </div>
    </div>
  );
}

export default function EditorSidebar({ card, onChange, devMode, onSide }) {
  const [section, setSection] = useState(devMode ? 'Layout' : 'Details');
  useEffect(() => { if (devMode) setSection('Layout'); }, [devMode]);

  const setField = (key, value) => onChange(current =>
    changeDesign(current, { fields: { ...current.fields, [key]: value } }));
  const setStyle = (key, value) => onChange(current =>
    ({ ...current, style: { ...current.style, [key]: value } }));

  return (
    <aside className="panel editor-panel" aria-label="Card editor controls">
      <div className="inspector-tabs" role="group" aria-label="Editor controls">
        {[['Details', UserRound], ['Style', LayoutTemplate], ['Layout', SlidersHorizontal]].map(([name,Icon]) => (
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
      <div className="inspector-body images" hidden={section === 'Layout'}>
        <h2>Brand assets</h2>
        <ImageControl value={card.fields.logoImage} onChange={value => setField('logoImage', value)} />
        {!card.fields.logoImage && card.templateId !== 'editorial' &&
          <label className="mark-option">
            <input type="checkbox" checked={card.fields.logoIcon === 'template'}
              onChange={event => setField('logoIcon', event.target.checked ? 'template' : '')} />
            Show template mark
          </label>}
        {card.templateId === 'swiss' && (
          <ImageControl photo value={card.fields.photoImage} onChange={value => { setField('photoImage', value); onSide(false); }} />
        )}
      </div>
    </aside>
  );
}
