import { forwardRef } from 'react';
import {
  Sparkles, Code2, Zap, Hexagon, Feather, Rocket, Leaf, Crown,
  Phone, Mail, Globe,
} from 'lucide-react';
import { fontStack } from '../lib/cardData.js';

const ICONS = {
  sparkles: Sparkles, code: Code2, zap: Zap, hexagon: Hexagon,
  feather: Feather, rocket: Rocket, leaf: Leaf, crown: Crown,
};

export function LogoIcon({ name, size = 22 }) {
  const Icon = ICONS[name] || Sparkles;
  return <Icon size={size} strokeWidth={2.2} aria-hidden="true" />;
}

/**
 * The flippable business card.
 * The outer .business-card node is forwarded as `ref` so Dev Mode
 * can measure it with getComputedStyle() (see BoxModelOverlay.jsx).
 * Editor-driven box values are applied inline on purpose: the
 * X-Ray overlay then reads the exact live padding/border/margin.
 */
/** @type {import("react").ForwardRefExoticComponent<{ card: import("../lib/card-types").BusinessCardDesign; flipped?: boolean } & import("react").RefAttributes<HTMLElement>>} */
/** Company logo: an uploaded transparent image wins over the icon set. */
export function CardLogo({ fields, size = 22 }) {
  if (fields.logoImage) {
    return (
      <span className="card-logo has-image">
        <img src={fields.logoImage} alt={`${fields.company || 'Company'} logo`} />
      </span>
    );
  }
  return <span className="card-logo"><LogoIcon name={fields.logoIcon} size={size} /></span>;
}

const BusinessCard = forwardRef(function BusinessCard({ card, flipped = false, face = null }, ref) {
  const { templateId, fields, style } = card;

  const boxStyle = {
    '--card-accent': style.accentColor,
    '--card-radius': `${style.borderRadiusRem}rem`,
    fontFamily: fontStack(style.fontFamily),
    paddingBlock: `${style.paddingRem}rem`,
    paddingInline: `${style.paddingRem}rem`,
    borderWidth: `${style.borderWidthPx}px`,
    borderRadius: `${style.borderRadiusRem}rem`,
    marginBlock: `${style.marginRem}rem`,
    marginInline: `${style.marginRem}rem`,
    boxSizing: style.boxSizing,
  };

  return (
    <article
      ref={ref}
      className={`business-card template-${templateId}${flipped && !face ? ' is-flipped' : ''}${face ? ` face-${face}` : ''}`}
      style={boxStyle}
      aria-label={`Business card for ${fields.name}, ${flipped ? 'back' : 'front'} side`}
    >
      <div className="card-flip">
        {/* Front: identity */}
        <div className="card-face card-front" aria-hidden={flipped}>
          <div className="card-ornament" aria-hidden="true" />
          <div className="card-top">
            <CardLogo fields={fields} />
            <span className="card-company">{fields.company}</span>
          </div>
          <div className="card-identity">
            <div className="card-rule" />
            <h3 className="card-name">{fields.name || 'Your Name'}</h3>
            <p className="card-role">{fields.role || 'Your role'}</p>
          </div>
        </div>

        {/* Back: contact summary */}
        <div className="card-face card-back" aria-hidden={!flipped}>
          <div className="card-ornament" aria-hidden="true" />
          <div className="card-top">
            <div>
              <h3 className="card-name">{fields.name || 'Your Name'}</h3>
              <p className="card-role">{fields.role} · {fields.company}</p>
            </div>
            <CardLogo fields={fields} size={20} />
          </div>
          <div className="card-contact">
            {fields.phone && <span><Phone size={14} /> {fields.phone}</span>}
            {fields.email && <span><Mail size={14} /> {fields.email}</span>}
            {fields.website && <span><Globe size={14} /> {fields.website}</span>}
          </div>
        </div>
      </div>
    </article>
  );
});

export default BusinessCard;
