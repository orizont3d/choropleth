// SPDX-FileCopyrightText: 2026 Alexa Cristina (MapTheClouds)
// SPDX-License-Identifier: MIT
import { describe, expect, it } from 'vitest';
import { checkRamp, classify, classOf, colorOf, buildLegend, rampColors, RAMPS, MIN_OUTLINE_CONTRAST, outlineFor, jenksBreaks, stdDevBreaks, contrast, LEGEND_TEXT_RO } from '../src/index.js';

const ok = (r: ReturnType<typeof classify>) => { if (!r.ok) throw new Error(r.code); return r.value; };

describe('Jenks on a known set', () => {
  // Three tight clusters around 5, 50 and 500: the optimal 3-class split is the clusters.
  const data = [4, 5, 5, 6, 48, 50, 51, 52, 490, 500, 510];
  it('puts the edges at the cluster starts', () => { expect(jenksBreaks(data, 3)).toEqual([4, 48, 490, 510]); });
  it('gives each cluster its own class through classOf', () => {
    const b = ok(classify(data, 'jenks', 3)).breaks;
    expect(data.map((x) => classOf(x, b))).toEqual([0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2]);
  });
});

describe('quantiles with duplicates', () => {
  it('keeps edges strictly ascending and reports the merge', () => {
    const v = ok(classify([0, 0, 0, 0, 0, 0, 0, 1, 2, 3], 'quantile', 5));
    expect(v.breaks.every((b, i) => i === 0 || b > v.breaks[i - 1])).toBe(true);
    expect(v.notes.join(' ')).toContain('Tied edges were merged');
  });
});

describe('degenerate inputs', () => {
  it('all values equal: one class for every method, no zero invented', () => {
    for (const m of ['equal', 'quantile', 'jenks', 'stddev'] as const) {
      const v = ok(classify([7, 7, 7, 7], m, 4));
      expect(v.breaks).toEqual([7, 7]);
      const lg = buildLegend([7, 7, null], v.breaks, ['#084594']);
      expect(lg.classes).toHaveLength(1);
      expect(lg.classes[0].count).toBe(2);
      expect(lg.noData.count).toBe(1);
    }
  });
  it('only missing values: no classes', () => {
    for (const m of ['equal', 'quantile', 'jenks', 'stddev'] as const) expect(classify([null, undefined, NaN, Infinity], m, 4)).toMatchObject({ ok: false, code: 'NO_VALUES' });
    expect(classify([], 'equal', 4)).toMatchObject({ ok: false, code: 'NO_VALUES' });
  });
  it('a missing value is never class 0 and never counted in a class', () => {
    const b = ok(classify([0, 10, 20, 30], 'equal', 3)).breaks;
    const lg = buildLegend([0, 10, 20, 30, null, undefined, NaN], b, ['#eff3ff', '#6baed6', '#084594']);
    expect(lg.noData.count).toBe(3);
    expect(lg.classes.map((c) => c.count)).toEqual([1, 1, 2]);
    expect(lg.classes.reduce((s, c) => s + c.count, 0) + lg.noData.count).toBe(lg.total);
    expect(colorOf(lg, null)).toBe(lg.noData.color);
    expect(colorOf(lg, 0)).toBe('#eff3ff');
  });
});

describe('standard deviation', () => {
  it('centers a class on the mean for odd k and an edge on it for even k', () => {
    const data = Array.from({ length: 101 }, (_, i) => i);
    const odd = stdDevBreaks(data, 3, 1), even = stdDevBreaks(data, 4, 1);
    expect(odd[1]).toBeCloseTo(50 - 29.155 / 2, 1);
    expect(odd[2]).toBeCloseTo(50 + 29.155 / 2, 1);
    expect(even).toContain(50);
  });
  it('drops edges outside the range and says so', () => {
    const v = ok(classify([1, 2, 3, 4, 5], 'stddev', 7, undefined, { stdStep: 1 }));
    expect(v.breaks.length - 1).toBeLessThan(7);
    expect(v.notes.join(' ')).toContain('dropped');
    expect(v.breaks.every((b, i) => i === 0 || b > v.breaks[i - 1])).toBe(true);
  });
  it('refuses a non-positive step', () => { expect(classify([1, 2, 3], 'stddev', 3, undefined, { stdStep: 0 })).toMatchObject({ ok: false }); });
});

describe('minimum contrast between classes and outlines', () => {
  for (const def of RAMPS) for (const n of [3, 5, 7]) {
    it(`${def.id} x ${n}: neighbors differ, every fill keeps ${MIN_OUTLINE_CONTRAST}:1 with its outline`, () => {
      const colors = rampColors(def, n);
      expect(checkRamp(colors, def.kind).minStep).toBeGreaterThan(0.04);
      for (const c of colors) expect(contrast(c, outlineFor(c).outline)).toBeGreaterThanOrEqual(MIN_OUTLINE_CONTRAST);
    });
  }
  it('a ramp with a color-blind collision is rejected', () => {
    expect(checkRamp(['#d73027', '#4d9221'], 'sequential').ok).toBe(false);
  });
});

describe('legend text', () => {
  it('formats with the locale and the text preset', () => {
    const lg = buildLegend([1000, 2500, 4000], [1000, 2000, 3000, 4000], ['#a', '#b', '#c'], { locale: 'ro-RO', text: LEGEND_TEXT_RO });
    expect(lg.noData.text).toBe('Fără date');
    expect(lg.classes[0].text).toContain('până sub');
    const en = buildLegend([1000, 2500, 4000], [1000, 2000, 3000, 4000], ['#a', '#b', '#c']);
    expect(en.classes[0].text).toBe('1,000 to under 2,000');
    expect(en.classes[2].text).toBe('3,000 to 4,000');
    expect(en.noData.text).toBe('No data');
  });
});
