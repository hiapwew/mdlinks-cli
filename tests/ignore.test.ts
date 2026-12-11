import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shouldIgnore } from '../src/checker.ts';

test('empty ignore prefixes do not match every target', () => {
  assert.equal(shouldIgnore('docs/a.md', ['']), false);
  assert.equal(shouldIgnore('docs/a.md', ['docs']), true);
});
