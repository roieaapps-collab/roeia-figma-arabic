// Roeia Figma Arabic — RTL mirroring on a plain node-tree model (pure).
// mirrorNode returns a NEW tree; the input is never mutated.

const DIRECTIONAL_KEYWORDS = [
  'arrow', 'chevron', 'back', 'next', 'forward', 'undo', 'redo',
  'trending', 'send', 'reply', 'سهم', 'رجوع', 'التالي', 'إرسال', 'رد'
];
const NEVER_MIRROR_KEYWORDS = [
  'play', 'clock', 'logo', 'check', 'heart', 'star', 'search',
  'تشغيل', 'ساعة', 'شعار', 'قلب', 'نجمة', 'بحث'
];

function nameMatches(name, keywords) {
  const n = String(name || '').toLowerCase();
  return keywords.some(k => n.indexOf(k.toLowerCase()) !== -1);
}

function isNeverMirror(name) { return nameMatches(name, NEVER_MIRROR_KEYWORDS); }

function isDirectionalIcon(name) {
  if (isNeverMirror(name)) return false;
  return nameMatches(name, DIRECTIONAL_KEYWORDS);
}

function flipAlign(v) {
  if (v === 'MIN') return 'MAX';
  if (v === 'MAX') return 'MIN';
  return v; // CENTER / SPACE_BETWEEN etc. unchanged
}

function swapRadii(node, out) {
  const pairs = [['topLeftRadius', 'topRightRadius'], ['bottomLeftRadius', 'bottomRightRadius']];
  for (const [a, b] of pairs) {
    const hasA = typeof node[a] === 'number';
    const hasB = typeof node[b] === 'number';
    if (hasA || hasB) {
      out[a] = hasB ? node[b] : 0;
      out[b] = hasA ? node[a] : 0;
    }
  }
  return out;
}

function cloneShallow(node) {
  const out = {};
  for (const k of Object.keys(node)) {
    if (k === 'children') continue;
    out[k] = node[k];
  }
  return out;
}

// Mirror one node (and recursively its subtree) within its parent's width.
// parentWidth is the width of the containing frame; root call passes null
// (the root frame itself does not move, only its contents mirror).
function mirrorNode(node, parentWidth) {
  const out = cloneShallow(node);
  const width = typeof node.width === 'number' ? node.width : 0;

  // Position: flip x inside parent coordinate space.
  if (typeof parentWidth === 'number' && typeof node.x === 'number') {
    out.x = parentWidth - node.x - width;
  }

  // Corner radii swap.
  swapRadii(node, out);

  // Text alignment: LEFT -> RIGHT; RIGHT and CENTER stay.
  if (node.type === 'TEXT' && node.textAlignHorizontal === 'LEFT') {
    out.textAlignHorizontal = 'RIGHT';
  }

  // Directional icons: flag + horizontal flip marker for the adapter.
  if ((node.type === 'VECTOR' || node.type === 'GROUP' || node.type === 'RECTANGLE' || node.type === 'FRAME')
      && isDirectionalIcon(node.name)) {
    out.mirrored = true;
    out.flipX = true;
  }

  // Auto-layout horizontal: swap paddings + flip primary alignment.
  const isHorizontal = node.layoutMode === 'HORIZONTAL';
  if (isHorizontal) {
    const pl = typeof node.paddingLeft === 'number' ? node.paddingLeft : 0;
    const pr = typeof node.paddingRight === 'number' ? node.paddingRight : 0;
    out.paddingLeft = pr;
    out.paddingRight = pl;
    if (node.primaryAxisAlignItems) out.primaryAxisAlignItems = flipAlign(node.primaryAxisAlignItems);
    if (node.counterAxisAlignItems) out.counterAxisAlignItems = node.counterAxisAlignItems;
  }

  // Children: mirror each within this node's width; reverse order for
  // horizontal auto-layout (Figma lays them out by order, not x).
  if (Array.isArray(node.children)) {
    let kids = node.children.map(child => mirrorNode(child, width));
    if (isHorizontal) kids = kids.reverse();
    out.children = kids;
  }

  return out;
}

function mirrorTree(root) {
  if (!root) return root;
  return mirrorNode(root, null);
}

const RoeiaMirror = { mirrorNode, mirrorTree, isDirectionalIcon, isNeverMirror, DIRECTIONAL_KEYWORDS, NEVER_MIRROR_KEYWORDS };
if (typeof module !== 'undefined' && module.exports) module.exports = RoeiaMirror;
