import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { extractLinks } from './markdown.ts';

export interface Issue {
  file: string;
  line: number;
  target: string;
  reason: string;
}

export interface CheckOptions {
  ignorePrefixes?: string[];
}

export interface CheckResult {
  files: number;
  checked: number;
  skipped: number;
  issues: Issue[];
}

const EXTERNAL_SCHEME = /^[a-zA-Z][a-zA-Z0-9+.-]*:/;

export function isExternal(target: string): boolean {
  return target.startsWith('//') || EXTERNAL_SCHEME.test(target);
}

export function shouldIgnore(target: string, prefixes: string[]): boolean {
  return prefixes.some((prefix) => prefix.length > 0 && target.startsWith(prefix));
}

function stripAnchorAndQuery(target: string): string {
  const hash = target.indexOf('#');
  const query = target.indexOf('?');
  let end = target.length;
  if (hash >= 0 && hash < end) end = hash;
  if (query >= 0 && query < end) end = query;
  return target.slice(0, end);
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export async function collectMarkdownFiles(inputPath: string): Promise<string[]> {
  const resolved = path.resolve(inputPath);
  const info = await stat(resolved);
  if (info.isFile()) {
    return resolved.endsWith('.md') ? [resolved] : [];
  }
  const found: string[] = [];
  async function walk(dir: string): Promise<void> {
    const entries = await readdir(dir, { withFileTypes: true });
    entries.sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      if (entry.name.startsWith('.')) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) await walk(full);
      else if (entry.isFile() && entry.name.endsWith('.md')) found.push(full);
    }
  }
  await walk(resolved);
  return found;
}

export async function checkFiles(files: string[], options: CheckOptions = {}): Promise<CheckResult> {
  const ignorePrefixes = options.ignorePrefixes ?? [];
  const issues: Issue[] = [];
  let checked = 0;
  let skipped = 0;
  for (const file of files) {
    const markdown = await readFile(file, 'utf8');
    for (const link of extractLinks(markdown)) {
      const target = link.target.trim();
      if (target.length === 0 || target.startsWith('#')) {
        skipped += 1;
        continue;
      }
      if (isExternal(target)) {
        skipped += 1;
        continue;
      }
      if (shouldIgnore(target, ignorePrefixes)) {
        skipped += 1;
        continue;
      }
      const rawPath = stripAnchorAndQuery(target);
      if (rawPath.length === 0) {
        skipped += 1;
        continue;
      }
      if (path.isAbsolute(rawPath)) {
        skipped += 1;
        continue;
      }
      const decoded = safeDecode(rawPath);
      const destination = path.resolve(path.dirname(file), decoded);
      checked += 1;
      try {
        await stat(destination);
      } catch {
        issues.push({ file, line: link.line, target, reason: 'missing target' });
      }
    }
  }
  return { files: files.length, checked, skipped, issues };
}
