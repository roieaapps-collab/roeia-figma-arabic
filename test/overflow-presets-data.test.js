const { test } = require('node:test');
const assert = require('node:assert');
const { estimateTextWidth, checkOverflow } = require('../src/overflow.js');
const { applyTypePreset, suggestFont, TYPE_SCALE } = require('../src/presets.js');
const { createFiller } = require('../src/fill.js');
const data = require('../src/data.js');

// --- Overflow ---
test('short Arabic text passes', () => {
  const [r] = checkOverflow([{ id: '1', name: 'T', characters: 'مرحبا', width: 200, fontSize: 16 }]);
  assert.strictEqual(r.risk, 'ok');
  assert.strictEqual(r.overflowBy, 0);
});

test('long Arabic text flagged as overflow', () => {
  const long = 'هذا نص عربي طويل جداً يتجاوز عرض الطبقة المتاح بشكل واضح وكبير';
  const [r] = checkOverflow([{ id: '1', name: 'T', characters: long, width: 120, fontSize: 16 }]);
  assert.strictEqual(r.risk, 'overflow');
  assert.ok(r.overflowBy > 0);
  assert.ok(r.estimatedWidth > 120);
});

test('tight band: within 10% below width', () => {
  // 'مرحبا بكم هنا' ≈ 105.8px at 16px font; width 110 -> tight (>= 99, <= 110)
  const [r] = checkOverflow([{ id: '1', name: 'T', characters: 'مرحبا بكم هنا', width: 110, fontSize: 16 }]);
  assert.strictEqual(r.risk, 'tight');
});

test('estimate scales with font size', () => {
  const a = estimateTextWidth('مرحبا بالعالم', 16);
  const b = estimateTextWidth('مرحبا بالعالم', 32);
  assert.ok(Math.abs(b - a * 2) < 0.5);
});

test('diacritics add no width', () => {
  const plain = estimateTextWidth('مرحبا', 16);
  const vocal = estimateTextWidth('مَرْحَبًا', 16);
  assert.ok(Math.abs(vocal - plain) < 9); // only the extra alef counts
});

test('digits narrower than Arabic letters', () => {
  assert.ok(estimateTextWidth('12345', 16) < estimateTextWidth('مرحبا', 16));
});

test('empty layer list returns empty', () => {
  assert.deepStrictEqual(checkOverflow([]), []);
  assert.deepStrictEqual(checkOverflow(null), []);
});

// --- Presets ---
test('standard preset maps roles to the Arabic scale', () => {
  const out = applyTypePreset([
    { id: '1', name: 'Hero Display', fontSize: 40 },
    { id: '2', name: 'Section Heading', fontSize: 20 },
    { id: '3', name: 'Body Text', fontSize: 14 },
    { id: '4', name: 'Button Label', fontSize: 12 },
    { id: '5', name: 'Caption Meta', fontSize: 10 }
  ], 'standard');
  assert.strictEqual(out[0].fontSize, TYPE_SCALE.display.fontSize);
  assert.strictEqual(out[1].fontSize, TYPE_SCALE.heading.fontSize);
  assert.strictEqual(out[2].fontSize, TYPE_SCALE.body.fontSize);
  assert.strictEqual(out[3].fontSize, TYPE_SCALE.ui.fontSize);
  assert.strictEqual(out[4].fontSize, TYPE_SCALE.caption.fontSize);
});

test('display line height is 40 and body ratio ≈1.7', () => {
  const [d] = applyTypePreset([{ id: '1', name: 'Display', fontSize: 32 }], 'display');
  assert.strictEqual(d.lineHeight, 40);
  const [b] = applyTypePreset([{ id: '2', name: 'Body', fontSize: 16 }], 'body');
  assert.ok(Math.abs(b.lineHeightRatio - 1.69) < 0.05);
});

test('forced preset applies one role to all layers', () => {
  const out = applyTypePreset([{ id: '1', name: 'Anything', fontSize: 20 }, { id: '2', name: 'Other', fontSize: 10 }], 'ui');
  assert.ok(out.every(o => o.role === 'ui' && o.fontSize === 13));
});

test('suggestFont recommends IBM Plex Sans Arabic for Latin fonts', () => {
  assert.strictEqual(suggestFont('Inter'), 'IBM Plex Sans Arabic');
  assert.strictEqual(suggestFont('Roboto'), 'IBM Plex Sans Arabic');
  assert.strictEqual(suggestFont(''), 'IBM Plex Sans Arabic');
  assert.strictEqual(suggestFont(undefined), 'IBM Plex Sans Arabic');
});

test('suggestFont keeps existing Arabic fonts', () => {
  assert.strictEqual(suggestFont('Cairo'), 'Cairo');
  assert.strictEqual(suggestFont('Tajawal'), 'Tajawal');
  assert.strictEqual(suggestFont('IBM Plex Sans Arabic'), 'IBM Plex Sans Arabic');
});

// --- Data sanity ---
test('person name datasets have 30+ entries each, unique', () => {
  assert.ok(data.personNames.sa.length >= 30);
  assert.ok(data.personNames.eg.length >= 30);
  assert.strictEqual(new Set(data.personNames.sa).size, data.personNames.sa.length);
  assert.strictEqual(new Set(data.personNames.eg).size, data.personNames.eg.length);
});

test('product categories each have 12+ items with valid price ranges', () => {
  for (const cat of ['إلكترونيات', 'أزياء', 'أغذية', 'منازل']) {
    assert.ok(data.productNames[cat].length >= 12, cat);
    for (const p of data.productNames[cat]) {
      assert.ok(p.min > 0 && p.max > p.min, p.name);
      assert.ok(p.name.length > 2);
    }
  }
});

test('cities include required SA and EG cities with districts', () => {
  const sa = data.cities.sa.map(c => c.city);
  for (const c of ['الرياض', 'جدة', 'الدمام', 'مكة المكرمة', 'المدينة المنورة']) assert.ok(sa.includes(c), c);
  const eg = data.cities.eg.map(c => c.city);
  for (const c of ['القاهرة', 'الجيزة', 'الإسكندرية', 'المنصورة']) assert.ok(eg.includes(c), c);
  for (const c of [...data.cities.sa, ...data.cities.eg]) assert.ok(c.districts.length >= 5);
});

test('uiTexts groups are populated', () => {
  for (const k of ['buttons', 'headings', 'descriptions', 'emptyStates']) {
    assert.ok(data.uiTexts[k].length >= 10, k);
    assert.ok(data.uiTexts[k].every(t => t.length > 2));
  }
});

test('generated SA phones match ^05\\d{8}$', () => {
  const f = createFiller({ seed: 77, locale: 'sa' });
  for (let i = 0; i < 30; i++) assert.ok(/^05\d{8}$/.test(f.next('phone')));
});

test('generated EG phones match ^01[0125]\\d{8}$', () => {
  const f = createFiller({ seed: 77, locale: 'eg' });
  for (let i = 0; i < 30; i++) assert.ok(/^01[0125]\d{8}$/.test(f.next('phone')));
});

test('order numbers are well-formed', () => {
  const f = createFiller({ seed: 4, locale: 'sa' });
  for (let i = 0; i < 10; i++) assert.ok(/^(SA|ORD)-\d{6}$/.test(f.next('order')));
});
