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
  title: 'Chibuike — Tech Card',
  templateId: 'tech',
  fields: {
    name: 'Chibuike',
    role: 'Software Developer',
    company: 'Chix.dev',
    phone: '+234 800 000 0000',
    email: 'chixemmy@gmail.com',
    website: 'chix-dev.name.ng',
    logoIcon: 'code',
  },
  style: {
    fontFamily: 'sans',
    accentColor: '#22d3ee',
    borderRadiusRem: 1,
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
