// Roeia Figma Arabic — content fill logic (pure, testable).
// Seeded PRNG (mulberry32) + shuffled-cycle rotation: no repeats until a
// dataset is exhausted, then it reshuffles and continues.

const _fillData = (typeof module !== 'undefined' && typeof require === 'function')
  ? require('./data.js') : RoeiaData;

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled(arr, rng) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}

const CATEGORIES = ['name', 'product', 'price', 'city', 'address', 'phone',
  'order', 'button', 'heading', 'description', 'empty', 'text'];

function createFiller(options) {
  const opts = options || {};
  const seed = typeof opts.seed === 'number' ? opts.seed : 42;
  const locale = opts.locale === 'eg' ? 'eg' : 'sa';
  const rng = mulberry32(seed);
  const decks = {}; // category -> {items, idx}

  function deckFor(key, items) {
    if (!decks[key]) decks[key] = { items: shuffled(items, rng), idx: 0 };
    const d = decks[key];
    if (d.idx >= d.items.length) { d.items = shuffled(items, rng); d.idx = 0; }
    return d.items[d.idx++];
  }

  function productPool() {
    const all = [];
    const cats = _fillData.productNames;
    for (const k of Object.keys(cats)) for (const p of cats[k]) all.push(p);
    return all;
  }

  function priceOf(product) {
    const span = product.max - product.min;
    const v = product.min + Math.floor(rng() * (span + 1));
    return v + ' ' + _fillData.generators.currencies[locale];
  }

  function phone() {
    const prefixes = _fillData.generators.phonePrefixes[locale];
    const prefix = prefixes[Math.floor(rng() * prefixes.length)];
    const need = locale === 'sa' ? 8 : 8; // SA: 05 + 8 digits; EG: 01x + 8 digits
    let rest = '';
    for (let i = 0; i < need; i++) rest += Math.floor(rng() * 10);
    return prefix + rest;
  }

  function orderNumber() {
    const prefixes = _fillData.generators.orderPrefixes[locale];
    const prefix = prefixes[Math.floor(rng() * prefixes.length)];
    const num = 100000 + Math.floor(rng() * 900000);
    return prefix + '-' + num;
  }

  function next(category) {
    switch (category) {
      case 'name': return deckFor('name:' + locale, _fillData.personNames[locale]);
      case 'product': return deckFor('product', productPool()).name;
      case 'price': return priceOf(deckFor('priceProduct', productPool()));
      case 'city': return deckFor('city:' + locale, _fillData.cities[locale]).city;
      case 'address': {
        const c = deckFor('address:' + locale, _fillData.cities[locale]);
        const d = c.districts[Math.floor(rng() * c.districts.length)];
        return c.city + '، حي ' + d;
      }
      case 'phone': return phone();
      case 'order': return orderNumber();
      case 'button': return deckFor('button', _fillData.uiTexts.buttons);
      case 'heading': return deckFor('heading', _fillData.uiTexts.headings);
      case 'description': return deckFor('description', _fillData.uiTexts.descriptions);
      case 'empty': return deckFor('empty', _fillData.uiTexts.emptyStates);
      case 'text':
      default: return deckFor('text', _fillData.uiTexts.descriptions);
    }
  }

  // layers: [{id, name, characters}] -> assignments [{id, category, text}]
  function fillTextLayers(layers, category) {
    const out = [];
    for (const layer of layers || []) {
      const cat = category && category !== 'auto' ? category : inferCategory(layer.name);
      out.push({ id: layer.id, category: cat, text: next(cat) });
    }
    return out;
  }

  return { next, fillTextLayers, locale, seed };
}

// Map a layer name to a content category (Arabic + English keywords).
const INFER_RULES = [
  ['phone', ['phone', 'mobile', 'tel', 'هاتف', 'جوال', 'موبايل', 'رقم التواصل']],
  ['order', ['order', 'طلب', 'رقم الطلب', 'فاتورة']],
  ['price', ['price', 'cost', 'amount', 'سعر', 'الثمن', 'المبلغ']],
  ['description', ['description', 'desc', 'subtitle', 'وصف', 'نبذة', 'paragraph', 'body']],
  ['product', ['product', 'item', 'منتج', 'سلعة']],
  ['address', ['address', 'عنوان', 'الحي', 'district']],
  ['city', ['city', 'مدينة', 'المدينة']],
  ['button', ['button', 'btn', 'cta', 'buy', 'purchase', 'checkout', 'add to cart', 'add-to-cart', 'زر', 'الأزرار', 'شراء', 'اشتر', 'اطلب', 'سلة']],
  ['heading', ['heading', 'title', 'header', 'عنوان رئيسي', 'العنوان', 'headline']],
  ['empty', ['empty', 'no results', 'فارغ', 'لا توجد']],
  ['name', ['name', 'user', 'customer', 'اسم', 'الاسم', 'عميل', 'مستخدم']]
];

function inferCategory(layerName) {
  const n = String(layerName || '').toLowerCase();
  for (const [cat, keys] of INFER_RULES) {
    for (const k of keys) if (n.indexOf(k.toLowerCase()) !== -1) return cat;
  }
  return 'text';
}

const RoeiaFill = { createFiller, inferCategory, mulberry32, CATEGORIES };
if (typeof module !== 'undefined' && module.exports) module.exports = RoeiaFill;
