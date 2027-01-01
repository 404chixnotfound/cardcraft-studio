import test from 'node:test';
import assert from 'node:assert/strict';
import { applyTemplate, changeDesign, freshCard, newDesign, TEMPLATE_SPECIMENS } from '../src/lib/cardData.js';

test('the editor starts with the exact design shown in the gallery', () => {
  for (const sample of TEMPLATE_SPECIMENS) {
    const design = newDesign(sample.id);
    assert.deepEqual(design, sample.card);
    assert.notEqual(design.fields, sample.card.fields);
    assert.notEqual(design.style, sample.card.style);
  }
});

test('switching templates keeps edits, assets, dimensions and a custom title', () => {
  const original = newDesign('swiss');
  original.fields.logoImage = 'data:image/png;base64,logo';
  original.fields.photoImage = 'data:image/jpeg;base64,photo';
  original.fields.name = 'A. Example';
  original.style.paddingRem = 2.125;
  original.title = 'My print design';
  for (const { id } of TEMPLATE_SPECIMENS) {
    const design = applyTemplate(original, id);
    assert.equal(design.templateId, id);
    assert.deepEqual(design.fields, original.fields);
    assert.equal(design.title, original.title);
    assert.equal(design.style.paddingRem, original.style.paddingRem);
  }
});

test('untouched titles follow name and template changes', () => {
  const original = newDesign('tech');
  const edited = changeDesign(original, { fields: { ...original.fields, name: 'S. Smith' } });
  assert.equal(edited.title, 'S. Smith — Vector');
  assert.equal(applyTemplate(edited, 'minimal').title, 'S. Smith — Outline');
});

test('saved cards keep their identity and never inherit sample contact information', () => {
  for (const templateId of ['swiss', 'editorial', 'dark', 'tech', 'gradient']) {
    const restored = freshCard({
      templateId, id: 'existing-id', fields: { name: 'Original' }, style: { accentColor: '#123456' },
    });
    assert.equal(restored.id, 'existing-id');
    assert.equal(restored.templateId, templateId);
    assert.equal(restored.fields.name, 'Original');
    assert.equal(restored.style.accentColor, '#123456');
    for (const field of ['phone','email','website','company','logoImage','photoImage']) {
      assert.equal(restored.fields[field], '');
    }
  }
});

test('new Outline cards use the default photo while existing plain cards stay plain', () => {
  assert.equal(newDesign('minimal').fields.backgroundImage, '');
  assert.equal(freshCard({templateId:'minimal', fields:{}}).fields.backgroundImage, 'none');
  const card = newDesign('minimal');
  card.fields.backgroundImage = 'data:image/jpeg;base64,crop';
  card.style.shade = 48;
  const restored = freshCard(JSON.parse(JSON.stringify(applyTemplate(card, 'meridian'))));
  assert.deepEqual(applyTemplate(restored, 'minimal'), card);
});
