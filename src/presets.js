// Roeia Figma Arabic — Arabic type presets (pure).
// Arabic text needs a taller line height than Latin: 1.7 ratio default.

const TYPE_SCALE = {
  display: { fontSize: 32, lineHeight: 40 },
  heading: { fontSize: 24, lineHeight: 34 },
  subheading: { fontSize: 18, lineHeight: 27 },
  body: { fontSize: 16, lineHeight: 27 },
  ui: { fontSize: 13, lineHeight: 20 },
  caption: { fontSize: 12, lineHeight: 18 }
};

const ARABIC_LINE_HEIGHT_RATIO = 1.7;
const RECOMMENDED_FONT = 'IBM Plex Sans Arabic';
const ARABIC_FONTS = ['IBM Plex Sans Arabic', 'Cairo', 'Tajawal', 'Almarai', 'Rubik', 'Noto Sans Arabic', 'Noto Kufi Arabic'];

// Role inference from layer name (AR/EN), falling back to current size.
function inferRole(layer) {
  const n = String((layer && layer.name) || '').toLowerCase();
  if (/(display|hero|رئيسي كبير)/.test(n)) return 'display';
  if (/(heading|title|header|headline|عنوان)/.test(n)) return 'heading';
  if (/(subheading|subtitle|فرعي)/.test(n)) return 'subheading';
  if (/(button|btn|ui|nav|menu|زر|قائمة)/.test(n)) return 'ui';
  if (/(caption|meta|تسمية|ملاحظة)/.test(n)) return 'caption';
  if (/(body|paragraph|description|desc|نص|وصف)/.test(n)) return 'body';
  const s = layer && typeof layer.fontSize === 'number' ? layer.fontSize : 16;
  if (s >= 28) return 'display';
  if (s >= 20) return 'heading';
  if (s >= 17) return 'subheading';
  if (s >= 14) return 'body';
  if (s >= 13) return 'ui';
  return 'caption';
}

// presetName: 'standard' (full scale) or a single role name to force.
function applyTypePreset(layers, presetName) {
  const forceRole = TYPE_SCALE[presetName] ? presetName : null;
  return (layers || []).map(layer => {
    const role = forceRole || inferRole(layer);
    const spec = TYPE_SCALE[role];
    return {
      id: layer.id,
      role,
      fontSize: spec.fontSize,
      lineHeight: spec.lineHeight,
      lineHeightRatio: Math.round((spec.lineHeight / spec.fontSize) * 100) / 100,
      fontFamily: suggestFont(layer.fontFamily)
    };
  });
}

function suggestFont(currentFont) {
  const f = String(currentFont || '');
  const isArabic = ARABIC_FONTS.some(a => f.toLowerCase().indexOf(a.toLowerCase()) !== -1)
    || /arabic|arab/i.test(f);
  if (isArabic) return f; // keep a good Arabic font
  return RECOMMENDED_FONT;
}

const RoeiaPresets = { applyTypePreset, suggestFont, inferRole, TYPE_SCALE, RECOMMENDED_FONT, ARABIC_FONTS, ARABIC_LINE_HEIGHT_RATIO };
if (typeof module !== 'undefined' && module.exports) module.exports = RoeiaPresets;
