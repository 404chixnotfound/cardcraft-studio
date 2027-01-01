// Template IDs are persisted in existing collections. Artwork and presets
// can evolve independently of the content someone has saved.
export const TEMPLATES = [
  { id: 'swiss', name: 'Forma', category: 'Minimal', industry: 'Architecture', font: 'sans', accent: '#b56943' },
  { id: 'editorial', name: 'Botanica', category: 'Classic', industry: 'Floral design', font: 'serif', accent: '#f1d6a1' },
  { id: 'tech', name: 'Vector', category: 'Bold', industry: 'Technology', font: 'sans', accent: '#2456e8' },
  { id: 'gradient', name: 'Muse', category: 'Bold', industry: 'Creative studio', font: 'geometric', accent: '#fa643c' },
  { id: 'dark', name: 'Sterling', category: 'Classic', industry: 'Legal services', font: 'serif', accent: '#d8b986' },
  { id: 'minimal', name: 'Outline', category: 'Minimal', industry: 'Photography', font: 'sans', accent: '#3c584e' },
  { id: 'meridian', name: 'Meridian', category: 'Classic', industry: 'Wealth advisory', font: 'serif', accent: '#adcbd9' },
];

export const FONT_OPTIONS = [
  { id: 'sans', label: 'DM Sans', stack: "'DM Sans Variable', Arial, sans-serif" },
  { id: 'serif', label: 'Instrument Serif', stack: "'Instrument Serif', Georgia, serif" },
  { id: 'mono', label: 'Monospace', stack: "ui-monospace, 'Courier New', monospace" },
  { id: 'geometric', label: 'Geometric', stack: "'Trebuchet MS', 'DM Sans Variable', sans-serif" },
];

export const ACCENT_SWATCHES = TEMPLATES.map(t => t.accent);
export const DEFAULT_BACKGROUND = '/images/ridge.webp';
export const DEFAULT_PHOTO = '/images/villa.webp';

// Example identities are only used to start a new document.
const EXAMPLES = {
  meridian: ['Ada Martins', 'Wealth Advisor', 'Harbour Capital', 'ada', 'harbour'],
  swiss: ['Amara Okafor', 'Principal Architect', 'Forma Studio', 'amara', 'forma'],
  editorial: ['Olivia Bell', 'Floral Designer', 'Bloom & Co.', 'olivia', 'bloomandco'],
  tech: ['Tomi Adeyemi', 'Software Engineer', 'Vertex', 'tomi', 'vertex'],
  gradient: ['Nina Park', 'Creative Director', 'Studio Muse', 'nina', 'studiomuse'],
  dark: ['Daniel Cole', 'Managing Partner', 'Cole & Finch', 'daniel', 'colefinch'],
  minimal: ['Evan Brooks', 'Landscape Photographer', 'Fieldwork', 'evan', 'fieldwork'],
};

export const getTemplate = id => TEMPLATES.find(t => t.id === id) || TEMPLATES[0];

export function fontStack(fontId) {
  return (FONT_OPTIONS.find(f => f.id === fontId) || FONT_OPTIONS[0]).stack;
}

function preset(template) {
  return { fontFamily: template.font, accentColor: template.accent };
}

export function newDesign(id = 'swiss') {
  const template = getTemplate(id);
  const [name, role, company, handle, domain] = EXAMPLES[template.id];
  return {
    title: name + ' — ' + template.name,
    templateId: template.id,
    fields: {
      name, role, company, phone: '+234 800 555 0142',
      email: handle + '@' + domain + '.example', website: domain + '.example',
      logoIcon: 'template', logoImage: '', photoImage: '', backgroundImage: '',
    },
    style: {
      ...preset(template), shade: 24, borderRadiusRem: .2, paddingRem: 1.5,
      borderWidthPx: 0, marginRem: 1.25, boxSizing: 'border-box',
    },
  };
}

// Older cards may be missing an image or spacing option. Never populate
// missing contacts on a saved design with someone else's sample details.
export function freshCard(raw) {
  const base = newDesign(raw.templateId);
  return {
    ...base, ...raw,
    fields: {
      name: '', role: '', company: '', phone: '', email: '', website: '',
      logoIcon: '', logoImage: '', photoImage: '', backgroundImage: raw.templateId === 'minimal' ? 'none' : '', ...raw.fields,
    },
    style: { ...base.style, ...raw.style },
  };
}

export function changeDesign(card, changes) {
  const next = { ...card, ...changes };
  const autoTitle = (doc) => (doc.fields.name || 'Untitled') + ' — ' + getTemplate(doc.templateId).name;
  if (card.title === autoTitle(card)) next.title = autoTitle(next);
  return next;
}

export function applyTemplate(card, templateId) {
  if (card.templateId === templateId) return card;
  return changeDesign(card, {
    templateId,
    style: { ...card.style, ...preset(getTemplate(templateId)) },
  });
}

export const TEMPLATE_SPECIMENS = TEMPLATES.map(template => ({
  ...template, card: newDesign(template.id),
}));
