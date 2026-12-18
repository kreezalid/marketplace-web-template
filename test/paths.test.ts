import assert from 'node:assert/strict';
import { test } from 'node:test';
import { idFromSegment, keyFromSegment, paths, slugify, switchLocale } from '../lib/paths.ts';

test('slugs drop accents and punctuation', () => {
  assert.equal(slugify('Décoration & Linge de maison'), 'decoration-linge-de-maison');
  assert.equal(slugify('  Tasse – 25 cl  '), 'tasse-25-cl');
  assert.equal(slugify(null), '');
});

test('reads the identifier at the start of a segment', () => {
  assert.equal(idFromSegment('476771-speckled-stoneware-bowl'), 476771);
  assert.equal(idFromSegment('476771'), 476771);
  assert.equal(idFromSegment('bowl-476771'), null);
  assert.equal(idFromSegment('12abc'), null);
});

test('reads the key of a seller at the start of a segment', () => {
  assert.equal(keyFromSegment('a1b2c3d-studio-arca'), 'a1b2c3d');
  assert.equal(keyFromSegment('A1B2C3D'), 'a1b2c3d');
  assert.equal(keyFromSegment('4242-studio-arca'), null, 'a number is not a key');
  assert.equal(keyFromSegment('a1b2c3d4'), null);
});

test('builds paths with a slug made from the title', () => {
  assert.equal(paths.listing('fr', { id: 12, title: 'Bol en grès' }), '/fr/listings/12-bol-en-gres');
  assert.equal(paths.listing('en', { id: 12, title: 'Speckled Bowl' }), '/en/listings/12-speckled-bowl');
  assert.equal(paths.category('de', { id: 5, title: '' }), '/de/categories/5');
  assert.equal(paths.seller('es', { key: 'a1b2c3d', public_name: 'Studio Arca' }), '/es/sellers/a1b2c3d-studio-arca');
});

test('switches the locale of a path', () => {
  assert.equal(switchLocale('/fr/listings/12-bowl', 'de'), '/de/listings/12-bowl');
  assert.equal(switchLocale('/fr', 'es'), '/es');
  assert.equal(switchLocale('/fr/', 'en'), '/en');
});
