// Shared card data: templates, defaults, and the logo icon choices.
// Kept in one place so the editor, gallery, and My Cards all agree.

export const TEMPLATES = [
  { id: 'swiss', name: 'Swiss Minimalist', blurb: 'Crisp white, hairline border, bold alignment.' },
  { id: 'tech', name: 'Modern Tech', blurb: 'Deep slate, electric stripe, monospace metadata.' },
  { id: 'editorial', name: 'Editorial Serif', blurb: 'Warm cream paper with a serif display name.' },
  { id: 'gradient', name: 'Creative Gradient', blurb: 'Vibrant gradient for creators.' },
  { id: 'dark', name: 'Dark Executive', blurb: 'Charcoal with a gold/amber edge.' },
];

export const FONT_OPTIONS = [
  { id: 'sans', label: 'Modern Sans', stack: "Inter, 'Segoe UI', system-ui, -apple-system, sans-serif" },
  { id: 'serif', label: 'Editorial Serif', stack: "Georgia, 'Times New Roman', serif" },
  { id: 'mono', label: 'Developer Mono', stack: "'JetBrains Mono', ui-monospace, 'Cascadia Code', Consolas, monospace" },
  { id: 'geometric', label: 'Geometric', stack: "'Trebuchet MS', 'Segoe UI', system-ui, sans-serif" },
];

export const ACCENT_SWATCHES = ['#22d3ee', '#f59e0b', '#a78bfa', '#34d399', '#fb7185', '#f8fafc', '#111827'];

export const LOGO_ICONS = ['sparkles', 'code', 'zap', 'hexagon', 'feather', 'rocket', 'leaf', 'crown'];

export const DEFAULT_CARD = {
  title: 'Chibuike — Modern Tech',
  templateId: 'tech',
  fields: {
    name: 'Chibuike',
    role: 'Software Developer',
    company: 'Chix.dev',
    phone: '+234 800 000 0000',
    email: 'chixemmy@gmail.com',
    website: 'chix-dev.name.ng',
    logoIcon: 'code',
    logoImage: '', // company-uploaded transparent logo (data URL); overrides logoIcon
  },
  style: {
    fontFamily: 'mono',
    accentColor: '#c7f45c',
    borderRadiusRem: .375,
    paddingRem: 1.5,
    borderWidthPx: 2,
    marginRem: 1.25,
    boxSizing: 'border-box',
  },
};

// A fresh, deep copy so edits never mutate the default object.
export function freshCard(overrides = {}) {
  return {
    ...structuredClone(DEFAULT_CARD),
    ...overrides,
    fields: { ...DEFAULT_CARD.fields, ...(overrides.fields || {}) },
    style: { ...DEFAULT_CARD.style, ...(overrides.style || {}) },
  };
}

export function fontStack(fontId) {
  return (FONT_OPTIONS.find((f) => f.id === fontId) || FONT_OPTIONS[0]).stack;
}

// Every template has a distinct art direction, with compatible existing IDs.
// Applying a template preserves contact data and actual box-model dimensions.
export const TEMPLATE_PRESETS = {
  swiss: { fontFamily: 'sans', accentColor: '#ed4b36' },
  tech: { fontFamily: 'mono', accentColor: '#c7f45c' },
  editorial: { fontFamily: 'serif', accentColor: '#8b3e28' },
  gradient: { fontFamily: 'geometric', accentColor: '#ffd65b' },
  dark: { fontFamily: 'serif', accentColor: '#d4b077' },
};

export function applyTemplate(card, templateId) {
  if (card.templateId === templateId) return card;
  const preset = TEMPLATE_PRESETS[templateId] || {};
  const oldName = TEMPLATES.find(t => t.id === card.templateId)?.name;
  const nextName = TEMPLATES.find(t => t.id === templateId)?.name;
  const autoTitle = card.title === DEFAULT_CARD.title || card.title === 'Chibuike — Tech Card' || card.title === `${card.fields.name || 'Untitled'} — ${oldName}`;
  return { ...card, templateId, ...(autoTitle && nextName ? { title: `${card.fields.name || 'Untitled'} — ${nextName}` } : {}), style: { ...card.style, ...preset } };
}

// Fictional design specimens, not customer records or bank details.
const SPECIMENS = [
  ['swiss','Maya Chen','Brand Strategist','Index & Co.','hexagon','Structured / Minimal'],
  ['tech','Alex Morgan','Product Engineer','Vector Systems','code','Digital / Precise'],
  ['editorial','Evelyn Park','Art Director','North Studio','feather','Refined / Editorial'],
  ['gradient','Riley James','Motion Designer','Prism Works','zap','Expressive / Creative'],
  ['dark','Jordan Clarke','Managing Partner','Clarke & Co.','crown','Timeless / Executive'],
];
export const TEMPLATE_SPECIMENS = SPECIMENS.map(([id,name,role,company,logoIcon,mood]) => {
  const template=TEMPLATES.find(t=>t.id===id);
  return {
    id, name:template.name, description:template.blurb, mood,
    card: freshCard({
      title:template.name, templateId:id,
      fields:{ name,role,company,logoIcon,phone:'+1 202 555 0144',email:'hello@example.com',website:'example.com' },
      style:{...TEMPLATE_PRESETS[id],paddingRem:1.25,borderRadiusRem:id==='gradient'?.65:.2,borderWidthPx:1,marginRem:0}
    })
  };
});
