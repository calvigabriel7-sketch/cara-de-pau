import raw from '../../CHANGELOG.md?raw';

export const VERSION = __APP_VERSION__;

export interface Release {
  version: string;
  date: string;
  items: string[];
}

/** Lê o CHANGELOG.md, a única fonte das novidades mostradas no app. */
export function parseChangelog(md: string): Release[] {
  return md.split(/^## /m).slice(1).map((block) => {
    const [head = '', ...rest] = block.split('\n');
    const [, version = head.trim(), date = ''] = /\[?([\d.]+)\]?(?:\s*-\s*(\S+))?/.exec(head) ?? [];
    return { version, date, items: rest.filter((l) => l.startsWith('- ')).map((l) => l.slice(2).trim()) };
  });
}

export const RELEASES = parseChangelog(raw);
