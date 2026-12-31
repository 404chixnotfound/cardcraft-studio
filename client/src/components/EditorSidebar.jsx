import { useEffect, useState } from 'react';
import { TEMPLATES, FONT_OPTIONS, ACCENT_SWATCHES, LOGO_ICONS, applyTemplate } from '../lib/cardData.js';
import { LogoIcon } from './BusinessCard.jsx';

const TEXT_FIELDS = [
  { key: 'name', label: 'Full Name', autoComplete: 'name' },
  { key: 'role', label: 'Role / Title', autoComplete: 'organization-title' },
  { key: 'company', label: 'Company', autoComplete: 'organization' },
  { key: 'phone', label: 'Phone', autoComplete: 'tel', type: 'tel' },
  { key: 'email', label: 'Email', autoComplete: 'email', type: 'email' },
  { key: 'website', label: 'Website', autoComplete: 'url' },
];

function Slider({ label, value, min, max, step, unit, onChange }) {
  return (
    <div className="slider-field">
      <div className="slider-head">
        <label>{label}</label>
        <output>{value}{unit}</output>
      </div>
      <input
        type="range" min={min} max={max} step={step} value={value}
        aria-label={label}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}

export default function EditorSidebar({ card, onChange, devMode }) {
  const [section, setSection] = useState('content');
  const [logoError, setLogoError] = useState('');

  // Read the logo, downscale to <=512px on a transparent canvas (so the
  // alpha channel survives), and store it as a data URL on the card.
  const handleLogoFile = (file) => {
    setLogoError('');
    if (!file) return;
    if (!file.type.startsWith('image/')) { setLogoError('That file is not an image.'); return; }
    if (file.size > 8 * 1024 * 1024) { setLogoError('Logo is over 8 MB — please use a smaller file.'); return; }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const iw = img.naturalWidth || 512, ih = img.naturalHeight || 512;
      const scale = Math.min(1, 512 / Math.max(iw, ih));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(iw * scale));
      canvas.height = Math.max(1, Math.round(ih * scale));
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      setField('logoImage', canvas.toDataURL('image/png'));
    };
    img.onerror = () => { URL.revokeObjectURL(url); setLogoError('Could not read that image — try a PNG or SVG.'); };
    img.src = url;
  };
  useEffect(() => { if (devMode) setSection('layout'); }, [devMode]);
  const setField = (key, value) =>
    onChange({ ...card, fields: { ...card.fields, [key]: value } });
  const setStyle = (key, value) =>
    onChange({ ...card, style: { ...card.style, [key]: value } });

  return (
    <aside className="panel editor-panel" aria-label="Card editor controls">
      <div className="inspector-heading"><div className="eyebrow">Inspector</div><h2>Make it yours.</h2></div>
      <div className="inspector-tabs" role="group" aria-label="Editor controls">
        {['content', 'style', 'layout'].map((tab) => <button key={tab} type="button" aria-pressed={section === tab} onClick={() => setSection(tab)}>{tab}</button>)}
      </div>
      <div hidden={section !== 'style'}>
      <h3>Template</h3>
      <div className="template-grid">
        {TEMPLATES.map((t) => (
          <button
            key={t.id} type="button" className="template-thumb"
            aria-pressed={card.templateId === t.id}
            onClick={() => onChange(applyTemplate(card, t.id))}
          >
            <span className={`thumb-card thumb-${t.id}`} />
            {t.name}
          </button>
        ))}
      </div>

      </div>
      <div hidden={section !== 'content'}>
      <h3>Card details</h3>
      {TEXT_FIELDS.map(({ key, label, type = 'text', autoComplete }) => (
        <div className="field" key={key}>
          <label htmlFor={`field-${key}`}>{label}</label>
          <input
            id={`field-${key}`} type={type} autoComplete={autoComplete}
            value={card.fields[key]}
            onChange={(e) => setField(key, e.target.value)}
          />
        </div>
      ))}

      </div>
      <div hidden={section !== 'style'}>
      <h3>Company logo</h3>
      <div className="logo-upload">
        <label className="logo-drop">
          <input type="file" accept="image/png,image/svg+xml,image/webp,image/jpeg"
            aria-label="Upload your company logo"
            onChange={(e) => { handleLogoFile(e.target.files?.[0]); e.target.value = ''; }} />
          <span className="logo-preview">
            {card.fields.logoImage
              ? <img src={card.fields.logoImage} alt="Your uploaded logo" />
              : <LogoIcon name={card.fields.logoIcon} size={26} />}
          </span>
          <span className="logo-drop-text">
            <strong>{card.fields.logoImage ? 'Replace logo' : 'Upload your logo'}</strong>
            <small>Transparent PNG or SVG works best — it sits on the card with no box around it. Big files are shrunk automatically.</small>
          </span>
        </label>
        {logoError && <p className="form-error" role="alert">{logoError}</p>}
        {card.fields.logoImage && (
          <button type="button" className="btn btn-ghost logo-remove"
            onClick={() => setField('logoImage', '')}>
            Remove logo, use an icon instead
          </button>
        )}
      </div>
      <h3>Or pick a logo icon</h3>
      <div className="icon-row">
        {LOGO_ICONS.map((icon) => (
          <button
            key={icon} type="button" className="icon-pick"
            aria-pressed={card.fields.logoIcon === icon}
            aria-label={`Logo icon: ${icon}`}
            onClick={() => setField('logoIcon', icon)}
          >
            <LogoIcon name={icon} size={18} />
          </button>
        ))}
      </div>

      <h3>Typography</h3>
      <div className="field">
        <label htmlFor="field-font">Font family</label>
        <select
          id="field-font" value={card.style.fontFamily}
          onChange={(e) => setStyle('fontFamily', e.target.value)}
        >
          {FONT_OPTIONS.map((f) => (
            <option key={f.id} value={f.id}>{f.label}</option>
          ))}
        </select>
      </div>

      <h3>Accent Colour</h3>
      <div className="swatch-row">
        {ACCENT_SWATCHES.map((hex) => (
          <button
            key={hex} type="button" className="swatch"
            aria-pressed={card.style.accentColor.toLowerCase() === hex}
            aria-label={`Accent colour ${hex}`}
            onClick={() => setStyle('accentColor', hex)}
          >
            <span style={{ background: hex }} />
          </button>
        ))}
        <input
          type="color" className="color-input" aria-label="Custom accent colour"
          value={card.style.accentColor}
          onChange={(e) => setStyle('accentColor', e.target.value)}
        />
      </div>

      </div>
      <div hidden={section !== 'layout'}>
      <h3>Box model spacing</h3>
      <p className="inspector-note">Adjust the physical dimensions of the card. Switch on Dev Mode to examine every layer.</p>
      <Slider label="Padding" unit="rem" min={0.5} max={2.5} step={0.125}
        value={card.style.paddingRem} onChange={(v) => setStyle('paddingRem', v)} />
      <Slider label="Border width" unit="px" min={0} max={8} step={1}
        value={card.style.borderWidthPx} onChange={(v) => setStyle('borderWidthPx', v)} />
      <Slider label="Border radius" unit="rem" min={0} max={2} step={0.125}
        value={card.style.borderRadiusRem} onChange={(v) => setStyle('borderRadiusRem', v)} />
      <Slider label="Margin" unit="rem" min={0} max={2.5} step={0.125}
        value={card.style.marginRem} onChange={(v) => setStyle('marginRem', v)} />
      </div>
    </aside>
  );
}
