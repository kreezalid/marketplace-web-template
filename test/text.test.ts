import assert from 'node:assert/strict';
import { test } from 'node:test';
import { summary, toParagraphs } from '../lib/text.ts';

test('keeps the paragraphs and line breaks of a plain-text description', () => {
  assert.deepEqual(toParagraphs('A deep bowl.\n\nSize: 15 cm\nCare: dishwasher safe.'), ['A deep bowl.', 'Size: 15 cm\nCare: dishwasher safe.']);
});

test('reads HTML from the back office as text, never as markup', () => {
  assert.deepEqual(toParagraphs('<p>Stoneware &amp; glaze</p><p>Line<br>two</p><script>alert(1)</script>'), [
    'Stoneware & glaze',
    'Line\ntwo',
    'alert(1)',
  ]);
  assert.deepEqual(toParagraphs('&lt;b&gt; &#233;t&#xE9;'), ['<b> été']);
  assert.deepEqual(toParagraphs(null), []);
});

test('cuts a summary at a word', () => {
  assert.equal(summary('Short.'), 'Short.');
  const text = 'word '.repeat(60);
  const cut = summary(text, 50);
  assert.ok(cut.length <= 50);
  assert.ok(cut.endsWith('word…'));
});
