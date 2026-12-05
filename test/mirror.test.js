const { test } = require('node:test');
const assert = require('node:assert');
const { mirrorTree, isDirectionalIcon, isNeverMirror } = require('../src/mirror.js');

test('child x flips inside parent width', () => {
  const tree = { id: 'f', type: 'FRAME', name: 'Card', x: 0, y: 0, width: 300, height: 200,
    children: [{ id: 'a', type: 'RECTANGLE', name: 'Box', x: 20, y: 10, width: 80, height: 40 }] };
  const m = mirrorTree(tree);
  assert.strictEqual(m.children[0].x, 200); // 300 - 20 - 80
  assert.strictEqual(m.children[0].y, 10);
});

test('root frame does not move', () => {
  const m = mirrorTree({ id: 'f', type: 'FRAME', name: 'Root', x: 50, y: 60, width: 400, height: 300, children: [] });
  assert.strictEqual(m.x, 50);
});

test('horizontal auto-layout reverses children and swaps padding', () => {
  const tree = { id: 'f', type: 'FRAME', name: 'Row', x: 0, y: 0, width: 300, height: 50,
    layoutMode: 'HORIZONTAL', paddingLeft: 8, paddingRight: 24, itemSpacing: 12, primaryAxisAlignItems: 'MIN',
    children: [
      { id: '1', type: 'TEXT', name: 'First', x: 0, y: 0, width: 50, height: 20, characters: 'أ' },
      { id: '2', type: 'TEXT', name: 'Second', x: 62, y: 0, width: 50, height: 20, characters: 'ب' }
    ] };
  const m = mirrorTree(tree);
  assert.strictEqual(m.children[0].id, '2');
  assert.strictEqual(m.children[1].id, '1');
  assert.strictEqual(m.paddingLeft, 24);
  assert.strictEqual(m.paddingRight, 8);
  assert.strictEqual(m.itemSpacing, 12);
});

test('primaryAxisAlignItems MIN<->MAX, CENTER stays', () => {
  const base = { id: 'f', type: 'FRAME', name: 'R', x: 0, y: 0, width: 100, height: 40, layoutMode: 'HORIZONTAL', children: [] };
  assert.strictEqual(mirrorTree({ ...base, primaryAxisAlignItems: 'MIN' }).primaryAxisAlignItems, 'MAX');
  assert.strictEqual(mirrorTree({ ...base, primaryAxisAlignItems: 'MAX' }).primaryAxisAlignItems, 'MIN');
  assert.strictEqual(mirrorTree({ ...base, primaryAxisAlignItems: 'CENTER' }).primaryAxisAlignItems, 'CENTER');
});

test('vertical layout keeps child order', () => {
  const tree = { id: 'f', type: 'FRAME', name: 'Col', x: 0, y: 0, width: 200, height: 300, layoutMode: 'VERTICAL',
    children: [{ id: '1', type: 'TEXT', name: 'A', x: 0, y: 0, width: 50, height: 20, characters: 'أ' },
               { id: '2', type: 'TEXT', name: 'B', x: 0, y: 30, width: 50, height: 20, characters: 'ب' }] };
  const m = mirrorTree(tree);
  assert.strictEqual(m.children[0].id, '1');
  assert.strictEqual(m.children[1].id, '2');
});

test('corner radii swap left/right', () => {
  const m = mirrorTree({ id: 'r', type: 'RECTANGLE', name: 'Card', x: 0, y: 0, width: 100, height: 60,
    topLeftRadius: 16, topRightRadius: 0, bottomLeftRadius: 4, bottomRightRadius: 12 });
  assert.strictEqual(m.topLeftRadius, 0);
  assert.strictEqual(m.topRightRadius, 16);
  assert.strictEqual(m.bottomLeftRadius, 12);
  assert.strictEqual(m.bottomRightRadius, 4);
});

test('text align LEFT->RIGHT, RIGHT and CENTER stay', () => {
  const mk = a => ({ id: 't', type: 'TEXT', name: 'T', x: 0, y: 0, width: 100, height: 20, characters: 'نص', textAlignHorizontal: a });
  assert.strictEqual(mirrorTree(mk('LEFT')).textAlignHorizontal, 'RIGHT');
  assert.strictEqual(mirrorTree(mk('RIGHT')).textAlignHorizontal, 'RIGHT');
  assert.strictEqual(mirrorTree(mk('CENTER')).textAlignHorizontal, 'CENTER');
});

test('directional icons flagged, never-mirror untouched', () => {
  assert.strictEqual(isDirectionalIcon('icon/arrow-right'), true);
  assert.strictEqual(isDirectionalIcon('Chevron Left'), true);
  assert.strictEqual(isDirectionalIcon('btn-back'), true);
  assert.strictEqual(isDirectionalIcon('سهم الرجوع'), true);
  assert.strictEqual(isDirectionalIcon('التالي'), true);
  assert.strictEqual(isDirectionalIcon('icon/play'), false);
  assert.strictEqual(isDirectionalIcon('logo-main'), false);
  assert.strictEqual(isNeverMirror('icon/search'), true);
  assert.strictEqual(isNeverMirror('heart-filled'), true);
  assert.strictEqual(isDirectionalIcon('random-shape'), false);
});

test('mirrored flag + flipX set on directional icon nodes only', () => {
  const tree = { id: 'f', type: 'FRAME', name: 'F', x: 0, y: 0, width: 200, height: 100, children: [
    { id: 'i1', type: 'VECTOR', name: 'arrow-next', x: 10, y: 10, width: 24, height: 24 },
    { id: 'i2', type: 'VECTOR', name: 'play-icon', x: 50, y: 10, width: 24, height: 24 }
  ] };
  const m = mirrorTree(tree);
  assert.strictEqual(m.children[0].mirrored, true);
  assert.strictEqual(m.children[0].flipX, true);
  assert.strictEqual(m.children[1].mirrored, undefined);
  assert.strictEqual(m.children[1].flipX, undefined);
});

test('nested frames mirror in their own coordinate spaces', () => {
  const tree = { id: 'outer', type: 'FRAME', name: 'Outer', x: 0, y: 0, width: 400, height: 300, children: [
    { id: 'inner', type: 'FRAME', name: 'Inner', x: 40, y: 20, width: 200, height: 100, children: [
      { id: 'leaf', type: 'RECTANGLE', name: 'Leaf', x: 10, y: 5, width: 50, height: 30 }
    ] }
  ] };
  const m = mirrorTree(tree);
  assert.strictEqual(m.children[0].x, 160); // 400-40-200
  assert.strictEqual(m.children[0].children[0].x, 140); // 200-10-50
});

test('mirror is immutable: input tree unchanged', () => {
  const tree = { id: 'f', type: 'FRAME', name: 'F', x: 0, y: 0, width: 300, height: 100,
    layoutMode: 'HORIZONTAL', paddingLeft: 4, paddingRight: 9,
    children: [{ id: 'c', type: 'TEXT', name: 'T', x: 10, y: 0, width: 60, height: 20, characters: 'نص', textAlignHorizontal: 'LEFT' }] };
  const snapshot = JSON.stringify(tree);
  mirrorTree(tree);
  assert.strictEqual(JSON.stringify(tree), snapshot);
});

test('double mirror returns original positions', () => {
  const tree = { id: 'f', type: 'FRAME', name: 'F', x: 0, y: 0, width: 300, height: 100, children: [
    { id: 'c', type: 'RECTANGLE', name: 'B', x: 33, y: 7, width: 71, height: 22, topLeftRadius: 9, topRightRadius: 2 }
  ] };
  const twice = mirrorTree(mirrorTree(tree));
  assert.strictEqual(twice.children[0].x, 33);
  assert.strictEqual(twice.children[0].topLeftRadius, 9);
});

test('empty/missing children handled', () => {
  assert.strictEqual(mirrorTree({ id: 'x', type: 'RECTANGLE', name: 'R', x: 0, y: 0, width: 10, height: 10 }).id, 'x');
  assert.strictEqual(mirrorTree(null), null);
});
