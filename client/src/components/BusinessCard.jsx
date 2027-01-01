import { forwardRef } from 'react';
import { Globe, Landmark, Mail, Phone, Sun } from 'lucide-react';
import { DEFAULT_BACKGROUND, DEFAULT_PHOTO, fontStack } from '../lib/cardData.js';

// Marks are optional parts of each design. Uploading a logo replaces the
// mark on both faces. Older cards without a mark stay unbranded.
function Mark({ fields, template }) {
  if (fields.logoImage) return <img className="card-logo" src={fields.logoImage} alt="" />;
  if (fields.logoIcon !== 'template') return null;
  if (template === 'dark') return <Landmark className="card-symbol" strokeWidth={1.2} />;
  if (template === 'gradient') return <Sun className="card-symbol" strokeWidth={2.5} />;
  if (template === 'meridian') return (
    <svg className="card-symbol" viewBox="0 0 100 104" fill="currentColor" aria-hidden="true">
      <path d="M53 3C51 29 40 53 12 72L53 65Z M58 16L59 65L86 72Q66 51 58 16Z" />
      <path d="M6 77Q48 72 94 75L83 82H17Z" />
      <path d="M6 88Q19 84 34 88T64 88T94 88M19 94Q28 92 39 94T62 94T82 94M35 99Q50 103 66 99"
        stroke="currentColor" strokeWidth="2" fill="none" />
    </svg>
  );
  const shapes = {
    swiss: 'M1 11 16 2v30H1zm18-9 14 8v22h-5V13l-4-2v21h-5z',
    tech: 'M0 4h9l8 16L25 4h9L20 31h-6zm13 0h8l-4 9z',
    minimal: 'M1 3h32v6H1zm0 10h22v6H1zm0 10h12v6H1z',
  };
  return shapes[template] ? (
    <svg viewBox="0 0 34 34" className="card-symbol" aria-hidden="true">
      <path d={shapes[template]} fill="currentColor" />
    </svg>
  ) : null;
}

function Tides() {
  return <svg className="tides" viewBox="0 0 400 150" preserveAspectRatio="none" fill="none" aria-hidden="true">
    {Array.from({ length: 27 }, (_, i) => (
      <path key={i} d={`M-5 ${128 + 2*i} C135 ${108 + 5*i} 220 ${225 - 5*i} 405 ${8 + 5*i}`} />
    ))}
  </svg>;
}

function Elevation() {
  return (
    <svg className="elevation" viewBox="0 0 220 220" fill="none" stroke="currentColor" strokeWidth=".85" aria-hidden="true">
      <path d="M10 223V124L138 52l92 43M138 52v176m-128-92 118-66v158M10 185l118-64M23 180v-39l97-54v38m-87 49v-28l87-48m-58 60v-27m31 11v-29M0 218l85-46 140 59M85 172v53m53-106 90 43m-90-92 92 44m-83-39v37l84 39m-94 2 91 44M82 83V46L176 0l55 26M176 0v69m-78 5V54l69-36v48M82 57l94-47 56 27"/>
      {Array.from({length: 12}, (_, i) => <path key={i} d={`M${154 + 6*i} ${82 + 2.9*i}v33`} />)}
    </svg>
  );
}

function Brand({ fields, template }) {
  return (
    <div className="card-brand">
      <Mark fields={fields} template={template} />
      <span className="card-company" style={fit(fields.company, 13)}>{fields.company}</span>
    </div>
  );
}

// Keep the visual hierarchy for long names without truncating the data.
function fit(text = '', typical) {
  return { '--fit': Math.min(1, Math.max(.48, typical / Math.max(1, text.length))) };
}

function Identity({ fields }) {
  return (
    <div className="card-identity">
      <span className="card-rule" />
      <div className="card-name" style={fit(fields.name, 14)}>{fields.name || 'Your name'}</div>
      {fields.role && <div className="card-role" style={fit(fields.role, 22)}>{fields.role}</div>}
    </div>
  );
}

function Contacts({ fields, template }) {
  const length = { swiss: 22, dark: 26, editorial: 29 }[template] || 38;
  return (
    <div className="card-contact">
      {[[Phone, fields.phone], [Mail, fields.email], [Globe, fields.website]].map(([Icon, value], i) =>
        value && <div key={i} style={fit(value, length)}><Icon aria-hidden="true" /><span>{value}</span></div>
      )}
    </div>
  );
}

/**
 * Keep a real, measurable box around the rotating faces. The print sheet
 * and the hero can request a single flat face without a 3D transform.
 * @type {import('react').ForwardRefExoticComponent<{
 *   card: import('../lib/card-types').BusinessCardDesign,
 *   flipped?: boolean, face?: 'front' | 'back', preview?: boolean
 * } & import('react').RefAttributes<HTMLElement>>}
 */
const BusinessCard = forwardRef(function BusinessCard({ card, flipped = false, face, preview = false }, ref) {
  const { templateId, fields, style } = card;
  const back = face ? face === 'back' : flipped;
  const withPhoto = templateId === 'swiss' && fields.photoImage !== 'none';
  const withBackground = templateId === 'minimal' && fields.backgroundImage !== 'none';
  const boxStyle = {
    '--shade': (style.shade ?? 24) / 100,
    '--card-accent': style.accentColor,
    '--card-padding': preview || face ? style.paddingRem / 24 * 100 + '%' : style.paddingRem + 'rem',
    '--card-radius': style.borderRadiusRem + 'rem',
    fontFamily: fontStack(style.fontFamily),
    borderWidth: style.borderWidthPx + 'px',
    margin: preview || face ? 0 : style.marginRem + 'rem',
    boxSizing: preview || face ? 'border-box' : style.boxSizing,
  };
  const classes = [
    'business-card', 'template-' + templateId, 'font-' + style.fontFamily,
    preview && 'card-sample', face && 'single-face', flipped && !face && 'is-flipped',
    withPhoto && 'with-photo', withBackground && 'with-background',
  ].filter(Boolean).join(' ');

  return (
    <article ref={ref} className={classes} style={boxStyle}
      aria-label={`Business card for ${fields.name}, ${back ? 'back' : 'front'} side`}>
      <div className="card-flip">
        {face !== 'back' && (
          <div className="card-face card-front" aria-hidden={back}>
            {templateId === 'meridian' && <Tides />}
            {withBackground && <div className="cover-photo"><img alt="" src={fields.backgroundImage || DEFAULT_BACKGROUND} /></div>}
            {withPhoto && <img className="card-photo" alt="" src={fields.photoImage || DEFAULT_PHOTO} />}
            <div className="card-layout">
              <Brand fields={fields} template={templateId} />
              <Identity fields={fields} />
            </div>
          </div>
        )}
        {face !== 'front' && (
          <div className="card-face card-back" aria-hidden={!back}>
            {templateId === 'swiss' && <Elevation />}
            <div className="card-layout">
              <div className="card-back-top">
                <Identity fields={fields} />
                <Brand fields={fields} template={templateId} />
              </div>
              <Contacts fields={fields} template={templateId} />
            </div>
          </div>
        )}
      </div>
    </article>
  );
});

export default BusinessCard;
