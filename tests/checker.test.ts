import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { checkFiles, collectMarkdownFiles, isExternal, shouldIgnore } from '../src/checker.ts';
import { extractLinks } from '../src/markdown.ts';

test('extractLinks reports line numbers for inline links and images', () => {
  const markdown = '# Title\n\n[ok](target.md)\n![img](assets/pic.png)\n';
  const links = extractLinks(markdown);
  assert.equal(links.length, 2);
  assert.deepEqual(links[0], { target: 'target.md', text: 'ok', line: 3 });
  assert.deepEqual(links[1], { target: 'assets/pic.png', text: 'img', line: 4 });
});

test('external and ignored targets are classified', () => {
  assert.equal(isExternal('https://invalid.test'), true);
  assert.equal(isExternal('ftp://files.invalid'), true);
  assert.equal(isExternal('./local.md'), false);
  assert.equal(shouldIgnore('assets/logo.png', ['assets']), true);
  assert.equal(shouldIgnore('docs/a.md', ['assets']), false);
});

test('checkFiles reports only missing relative targets', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'mdlinks-'));
  try {
    await mkdir(path.join(root, 'docs'));
    await writeFile(path.join(root, 'docs', 'present.md'), '# Present\n');
    await writeFile(path.join(root, 'docs', 'index.md'), [
      '[present](present.md)',
      '[missing](missing.md)',
      '[external](https://invalid.test)',
      '[ignored](assets/logo.png)',
      '[anchor](#section)',
    ].join('\n'));
    const files = await collectMarkdownFiles(root);
    const result = await checkFiles(files, { ignorePrefixes: ['assets'] });
    assert.equal(result.files, 2);
    assert.equal(result.checked, 2);
    assert.equal(result.skipped, 3);
    assert.equal(result.issues.length, 1);
    assert.equal(result.issues[0].target, 'missing.md');
    assert.equal(result.issues[0].reason, 'missing target');
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('collectMarkdownFiles walks nested directories and skips dot dirs', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'mdlinks-'));
  try {
    await mkdir(path.join(root, 'a', 'b'), { recursive: true });
    await mkdir(path.join(root, '.hidden'));
    await writeFile(path.join(root, 'a', 'b', 'deep.md'), '# Deep\n');
    await writeFile(path.join(root, '.hidden', 'skip.md'), '# Skip\n');
    const files = await collectMarkdownFiles(root);
    assert.equal(files.length, 1);
    assert.equal(path.basename(files[0]), 'deep.md');
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
