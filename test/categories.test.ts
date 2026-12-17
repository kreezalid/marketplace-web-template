import assert from 'node:assert/strict';
import { test } from 'node:test';
import { categoryTrail } from '../lib/categories.ts';

test('finds a category and its ancestors in the tree', () => {
  const tree = [
    { id: 1, title: 'Home', children: [{ id: 2, title: 'Kitchen', children: [{ id: 3, title: 'Bowls' }] }] },
    { id: 4, title: 'Garden' },
  ];
  assert.deepEqual(categoryTrail(tree, 3).map((category) => category.id), [1, 2, 3]);
  assert.deepEqual(categoryTrail(tree, 4).map((category) => category.id), [4]);
  assert.deepEqual(categoryTrail(tree, 99), []);
});
