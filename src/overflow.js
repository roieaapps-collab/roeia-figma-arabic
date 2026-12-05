// Roeia Figma Arabic — text overflow estimation (pure heuristic).
//
// Per-character-class width model (fractions of fontSize, i.e. em):
//   Arabic letters        0.55em  (average advance for Arabic UI fonts)
//   Latin lowercase       0.50em
//   Latin uppercase       0.65em
//   Digits (Latin/Arabic) 0.50em
//   Space                 0.28em
//   Punctuation           0.32em
//   Arabic diacritics     0.00em  (zero-width combining marks)
//   Other                 0.50em
// Font-family adjustments: Cairo/Tajawal slightly wider (+3%),
// IBM Plex Sans Arabic baseline (1.00), unknown fonts 1.00.
// This is a documented heuristic for risk flagging, not a layout engine.

const CHAR_WIDTHS = {
  arabic: 0.55, latinLower: 0.50, latinUpper: 0.65, digit: 0.50,
  space: 0.28, punctuation: 0.32, diacritic: 0.0, other: 0.50
};

const FONT_FACTORS = [
  [/cairo/i, 1.03], [/tajawal/i, 1.03], [/plex.*arabic/i, 1.00],
  [/rubik/i, 1.02], [/almarai/i, 1.01]
];

function fontFactor(fontFamily) {
  const f = String(fontFamily || '');
  for (const [re, v] of FONT_FACTORS) if (re.test(f)) return v;
  return 1.0;
}

function charClass(ch) {
  const cp = ch.codePointAt(0);
  if (cp >= 0x064B && cp <= 0x0652) return 'diacritic'; // Arabic harakat
  if (cp === 0x0640) return 'arabic'; // tatweel
  if ((cp >= 0x0620 && cp <= 0x064A) || (cp >= 0x066E && cp <= 0x06D3)) return 'arabic';
  if ((cp >= 0x0660 && cp <= 0x0669) || (cp >= 0x06F0 && cp <= 0x06F9)) return 'digit';
  if (cp >= 0x30 && cp <= 0x39) return 'digit';
  if (cp === 0x20 || cp === 0x00A0) return 'space';
  if (cp >= 0x61 && cp <= 0x7A) return 'latinLower';
  if (cp >= 0x41 && cp <= 0x5A) return 'latinUpper';
  if (/[.,;:!?؟،؛()\[\]{}'"«»\-–—/\\|@#$%^&*+=<>~`]/.test(ch)) return 'punctuation';
  return 'other';
}

function estimateTextWidth(text, fontSize, fontFamily) {
  const size = typeof fontSize === 'number' && fontSize > 0 ? fontSize : 16;
  const factor = fontFactor(fontFamily);
  let em = 0;
  for (const ch of String(text || '')) em += CHAR_WIDTHS[charClass(ch)];
  return Math.round(em * size * factor * 100) / 100;
}

// layers: [{id, name, characters, width, fontSize?, fontFamily?}]
// risk: 'overflow' when estimated > width; 'tight' when within 10% below
// width (estimated >= width * 0.9); otherwise 'ok'.
function checkOverflow(layers) {
  const out = [];
  for (const layer of layers || []) {
    const width = typeof layer.width === 'number' ? layer.width : 0;
    const est = estimateTextWidth(layer.characters || '', layer.fontSize, layer.fontFamily);
    const overflowBy = Math.max(0, Math.round((est - width) * 100) / 100);
    let risk = 'ok';
    if (width > 0 && est > width) risk = 'overflow';
    else if (width > 0 && est >= width * 0.9) risk = 'tight';
    out.push({ id: layer.id, name: layer.name, estimatedWidth: est, width, overflowBy, risk });
  }
  return out;
}

const RoeiaOverflow = { estimateTextWidth, checkOverflow, CHAR_WIDTHS };
if (typeof module !== 'undefined' && module.exports) module.exports = RoeiaOverflow;
