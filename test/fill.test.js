const { test } = require('node:test');
const assert = require('node:assert');
const { createFiller, inferCategory, mulberry32 } = require('../src/fill.js');
const data = require('../src/data.js');

test('mulberry32 is deterministic for same seed', () => {
  const a = mulberry32(7), b = mulberry32(7);
  for (let i = 0; i < 10; i++) assert.strictEqual(a(), b());
});

test('seeded filler produces identical sequences', () => {
  const f1 = createFiller({ seed: 123, locale: 'sa' });
  const f2 = createFiller({ seed: 123, locale: 'sa' });
  const s1 = Array.from({ length: 8 }, () => f1.next('name'));
  const s2 = Array.from({ length: 8 }, () => f2.next('name'));
  assert.deepStrictEqual(s1, s2);
});

test('different seeds produce different sequences', () => {
  const f1 = createFiller({ seed: 1, locale: 'sa' });
  const f2 = createFiller({ seed: 999, locale: 'sa' });
  const s1 = Array.from({ length: 8 }, () => f1.next('name'));
  const s2 = Array.from({ length: 8 }, () => f2.next('name'));
  assert.notDeepStrictEqual(s1, s2);
});

test('no repeats until dataset exhausted', () => {
  const f = createFiller({ seed: 5, locale: 'eg' });
  const n = data.personNames.eg.length;
  const seen = new Set(Array.from({ length: n }, () => f.next('name')));
  assert.strictEqual(seen.size, n);
});

test('cycle continues after exhaustion without error', () => {
  const f = createFiller({ seed: 5, locale: 'sa' });
  const n = data.uiTexts.buttons.length;
  const out = Array.from({ length: n + 5 }, () => f.next('button'));
  assert.strictEqual(out.length, n + 5);
  assert.ok(out.every(x => typeof x === 'string' && x.length > 0));
});

test('locale datasets are respected', () => {
  const sa = createFiller({ seed: 3, locale: 'sa' });
  const eg = createFiller({ seed: 3, locale: 'eg' });
  assert.ok(data.personNames.sa.includes(sa.next('name')));
  assert.ok(data.personNames.eg.includes(eg.next('name')));
  const saCity = sa.next('city');
  const egCity = eg.next('city');
  assert.ok(data.cities.sa.some(c => c.city === saCity));
  assert.ok(data.cities.eg.some(c => c.city === egCity));
});

test('price format carries locale currency', () => {
  assert.ok(/ر\.س$/.test(createFiller({ seed: 2, locale: 'sa' }).next('price')));
  assert.ok(/ج\.م$/.test(createFiller({ seed: 2, locale: 'eg' }).next('price')));
});

test('address includes city and district', () => {
  const a = createFiller({ seed: 9, locale: 'sa' }).next('address');
  assert.ok(a.includes('حي'));
  assert.ok(data.cities.sa.some(c => a.startsWith(c.city)));
});

test('fillTextLayers assigns per-layer inferred categories in auto mode', () => {
  const f = createFiller({ seed: 11, locale: 'sa' });
  const layers = [
    { id: '1', name: 'Customer Name', characters: 'x' },
    { id: '2', name: 'Price Label', characters: 'x' },
    { id: '3', name: 'CTA Button', characters: 'x' }
  ];
  const out = f.fillTextLayers(layers, 'auto');
  assert.strictEqual(out.length, 3);
  assert.strictEqual(out[0].category, 'name');
  assert.strictEqual(out[1].category, 'price');
  assert.strictEqual(out[2].category, 'button');
  assert.ok(out.every(o => o.text && o.text.length > 0));
});

test('fillTextLayers with explicit category overrides inference', () => {
  const f = createFiller({ seed: 11, locale: 'eg' });
  const out = f.fillTextLayers([{ id: '1', name: 'Price', characters: 'x' }], 'name');
  assert.strictEqual(out[0].category, 'name');
  assert.ok(data.personNames.eg.includes(out[0].text));
});

test('inferCategory maps English layer names', () => {
  assert.strictEqual(inferCategory('user name'), 'name');
  assert.strictEqual(inferCategory('product title'), 'product');
  assert.strictEqual(inferCategory('phone number'), 'phone');
  assert.strictEqual(inferCategory('order id'), 'order');
  assert.strictEqual(inferCategory('city label'), 'city');
  assert.strictEqual(inferCategory('submit button'), 'button');
  assert.strictEqual(inferCategory('buy-label'), 'button');
  assert.strictEqual(inferCategory('checkout cta'), 'button');
  assert.strictEqual(inferCategory('page heading'), 'heading');
  assert.strictEqual(inferCategory('item description'), 'description');
  assert.strictEqual(inferCategory('random layer'), 'text');
  assert.strictEqual(inferCategory(''), 'text');
});

test('inferCategory maps Arabic layer names', () => {
  assert.strictEqual(inferCategory('اسم العميل'), 'name');
  assert.strictEqual(inferCategory('سعر المنتج'), 'price');
  assert.strictEqual(inferCategory('رقم الجوال'), 'phone');
  assert.strictEqual(inferCategory('المدينة'), 'city');
  assert.strictEqual(inferCategory('زر الشراء'), 'button');
  assert.strictEqual(inferCategory('وصف المنتج'), 'description');
});
