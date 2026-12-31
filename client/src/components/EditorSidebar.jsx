import { TEMPLATES, FONT_OPTIONS, ACCENT_SWATCHES, LOGO_ICONS } from '../lib/cardData.js';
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

export default function EditorSidebar({ card, onChange }) {
  const setField = (key, value) =>
    onChange({ ...card, fields: { ...card.fields, [key]: value } });
  const setStyle = (key, value) =>
    onChange({ ...card, style: { ...card.style, [key]: value } });

  return (
    <aside className="panel" aria-label="Card editor controls">
      <h2>Design</h2>

      <h3>Template</h3>
      <div className="template-grid">
        {TEMPLATES.map((t) => (
          <button
            key={t.id} type="button" className="template-thumb"
            aria-pressed={card.templateId === t.id}
            onClick={() => onChange({ ...card, templateId: t.id })}
          >
            <span className={`thumb-card thumb-${t.id}`} />
            {t.name}
          </button>
        ))}
      </div>

      <h3>Card Details</h3>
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

      <h3>Logo Icon</h3>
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

      <h3>Box Model Spacing</h3>
      <Slider label="Padding" unit="rem" min={0.5} max={2.5} step={0.125}
        value={card.style.paddingRem} onChange={(v) => setStyle('paddingRem', v)} />
      <Slider label="Border width" unit="px" min={0} max={8} step={1}
        value={card.style.borderWidthPx} onChange={(v) => setStyle('borderWidthPx', v)} />
      <Slider label="Border radius" unit="rem" min={0} max={2} step={0.125}
        value={card.style.borderRadiusRem} onChange={(v) => setStyle('borderRadiusRem', v)} />
      <Slider label="Margin" unit="rem" min={0} max={2.5} step={0.125}
        value={card.style.marginRem} onChange={(v) => setStyle('marginRem', v)} />
    </aside>
  );
}
