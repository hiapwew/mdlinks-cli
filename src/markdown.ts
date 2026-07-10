export interface LinkReference {
  target: string;
  text: string;
  line: number;
}

const INLINE_LINK = /!?\[([^\]]*)\]\(([^)\s]+)\)/g;

function lineAt(source: string, index: number): number {
  let line = 1;
  for (let i = 0; i < index; i += 1) {
    if (source.charCodeAt(i) === 10) line += 1;
  }
  return line;
}

export function extractLinks(markdown: string): LinkReference[] {
  const links: LinkReference[] = [];
  let match: RegExpExecArray | null;
  INLINE_LINK.lastIndex = 0;
  while ((match = INLINE_LINK.exec(markdown)) !== null) {
    const target = match[2].trim();
    if (target.length === 0) continue;
    links.push({ target, text: match[1], line: lineAt(markdown, match.index) });
  }
  return links;
}
