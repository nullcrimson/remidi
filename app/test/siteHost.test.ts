import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';

const HERE = dirname(fileURLToPath(import.meta.url));
const CREDIT = readFileSync(join(HERE, '..', '..', 'midiremap-core', 'src', 'files', 'credit.rs'), 'utf8');
const VITE_CONFIG = readFileSync(join(HERE, '..', 'vite.config.ts'), 'utf8');

it('counts visits on the host the site generator links its pages to', () => {
  const domain = /const SITE_DOMAIN: &str = "([^"]+)";/.exec(CREDIT)?.[1];
  const counted = /'data-domains': '([^']+)'/.exec(VITE_CONFIG)?.[1];
  expect(domain).toBeDefined();
  expect(counted).toBe(domain);
});
