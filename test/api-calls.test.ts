import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

// `/setup` checks the configuration, for the developer: it is not a page of the store.
const WITHOUT_CALLS = ['app/[locale]/setup/page.tsx'];

test('every page of the store shows the API calls behind it', () => {
  const root = new URL('..', import.meta.url).pathname;
  const pages = globSync('app/**/page.tsx', { cwd: root }).filter((page) => !WITHOUT_CALLS.includes(page));
  assert.ok(pages.length > 10);
  // SearchView carries the calls of the search and category pages.
  const silent = pages.filter((page) => !/<(ApiCall|SearchView)\b/.test(readFileSync(`${root}/${page}`, 'utf8')));
  assert.deepEqual(silent, []);
});
