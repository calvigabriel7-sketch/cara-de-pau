import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { RELEASES } from '../../src/pwa/changelog';

it('a versão publicada tem novidades escritas, e é a primeira da lista', () => {
  const { version } = JSON.parse(readFileSync('package.json', 'utf8')) as { version: string };
  expect(RELEASES[0]!.version).toBe(version);
  expect(RELEASES[0]!.items.length).toBeGreaterThan(0);
  expect(RELEASES[0]!.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
});
