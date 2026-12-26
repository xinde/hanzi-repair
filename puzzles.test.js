import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { puzzles, initial, swap, solved, suggest } from './puzzles.js';

function* permutations(a) {
  if (!a.length) yield [];
  for (const x of a) {
    for (const tail of permutations(a.filter(y => y !== x))) yield [x, ...tail];
  }
}

test('48 关的词条和初始布局完整', () => {
  assert.equal(puzzles.length, 48);
  puzzles.forEach((rows, i) => {
    const n = rows.length;
    assert.equal(n, i < 36 ? 3 : 4);
    for (const attr of ['char', 'radical', 'word']) {
      assert.equal(new Set(rows.map(r => r[attr])).size, n);
    }
    for (const { char, word, index, clue } of rows) {
      assert.equal(word.length, 2);
      assert.equal(word[index], char);
      assert.ok(clue.length >= 3);
    }
    const order = initial(i);
    assert.deepEqual([...order].sort(), rows.map((_, j) => j));
    assert.ok(order.every((x, j) => x !== j));
    for (let a = 0; a < n; a++) {
      for (let b = a + 1; b < n; b++) {
        assert.equal(solved(swap(order, a, b)), false, '不能一次交换通关');
      }
    }
  });
});

test('遍历每关所有排列，逐步提示能还原且不会动已修好的词', () => {
  for (const rows of puzzles) {
    for (const start of permutations(rows.map((_, i) => i))) {
      let order = start;
      for (let k = 0; k < rows.length - 1 && !solved(order); k++) {
        const [a, b] = suggest(order);
        assert.notEqual(order[a], a);
        assert.notEqual(order[b], b);
        const next = swap(order, a, b);
        assert.equal(next[a], a);
        assert.deepEqual(swap(next, a, b), order);
        order = next;
      }
      assert.ok(solved(order));
      assert.equal(suggest(order), null);
    }
  }
});
test('离线缓存与安装图标都存在', () => {
  const file = path => readFileSync(new URL(path, import.meta.url));
  const sw = file('sw.js').toString('utf8');
  for (const [, path] of sw.matchAll(/'(\.\/[^']+)'/g)) assert.ok(file(path).length);
  for (const {src,sizes} of JSON.parse(file('manifest.webmanifest')).icons) {
    const png = file(src);
    assert.equal(png.readUInt32BE(16) + 'x' + png.readUInt32BE(20), sizes);
    assert.ok(sw.includes(src));
  }
});
