// SPDX-FileCopyrightText: 2026 Alexa Cristina (MapTheClouds)
// SPDX-License-Identifier: MIT
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const dir = new URL('../src/', import.meta.url);
const files = readdirSync(dir).filter((f) => f.endsWith('.ts'));
const importsOf = (src: string) => [...src.matchAll(/(?:from|import)\s+['"]([^'"]+)['"]/g)].map((m) => m[1]);
const read = (f: string) => readFileSync(new URL(f, dir), 'utf8');

describe('package boundary', () => {
  it('every src file imports only siblings (no runtime dependencies)', () => {
    for (const f of files) for (const spec of importsOf(read(f))) expect(spec, `${f} -> ${spec}`).toMatch(/^\.\/[a-z-]+\.js$/);
  });
  it('the core never imports the maplibre subpath', () => {
    for (const f of files.filter((x) => x !== 'maplibre.ts')) expect(importsOf(read(f)).join(' ')).not.toContain('maplibre');
  });
});
