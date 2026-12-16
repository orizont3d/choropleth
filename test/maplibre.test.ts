// SPDX-FileCopyrightText: 2026 Alexa Cristina (MapTheClouds)
// SPDX-License-Identifier: MIT
import { describe, expect, it } from 'vitest';
import { buildLegend, classify, colorOf, rampColors, RAMPS } from '../src/index.js';
import { fillExpression, matchExpression, outlineExpression, VALUE_PROP } from '../src/maplibre.js';

const legend = () => {
  const values = [1, 5, 9, 20, 40, null];
  const r = classify(values, 'equal', 3);
  if (!r.ok) throw new Error('classify');
  return buildLegend(values, r.value.breaks, rampColors(RAMPS[0], 3));
};

describe('fillExpression', () => {
  it('is JSON with the no-data color as the fallback', () => {
    const lg = legend(), e = fillExpression(lg) as unknown[];
    expect(JSON.parse(JSON.stringify(e))).toEqual(e);
    expect(e[0]).toBe('case');
    expect(e[1]).toEqual(['==', ['typeof', ['get', VALUE_PROP]], 'number']);
    expect(e[3]).toBe(lg.noData.color);
    const step = e[2] as unknown[];
    expect(step.slice(0, 3)).toEqual(['step', ['get', VALUE_PROP], lg.classes[0].color]);
    expect(step[3]).toBe(lg.classes[1].from);
    expect(step).toHaveLength(3 + 2 * (lg.classes.length - 1));
  });
  it('honors a custom property and a single class', () => {
    const lg = buildLegend([4, 4], [4, 4], ['#084594']);
    expect(fillExpression(lg, 'pop')).toEqual(['case', ['==', ['typeof', ['get', 'pop']], 'number'], '#084594', lg.noData.color]);
  });
  it('agrees with colorOf at every class edge', () => {
    const lg = legend(), e = (fillExpression(lg) as unknown[])[2] as unknown[];
    for (let i = 1; i < lg.classes.length; i++) {
      expect(e[2 * i + 2]).toBe(lg.classes[i].color);
      expect(colorOf(lg, lg.classes[i].from)).toBe(lg.classes[i].color);
    }
  });
});

describe('outlineExpression and matchExpression', () => {
  it('outline mirrors the fill structure', () => {
    const lg = legend(), o = outlineExpression(lg) as unknown[];
    expect(o[0]).toBe('case');
    expect((o[2] as unknown[]).length).toBe((fillExpression(lg) as unknown[][])[2].length);
  });
  it('match sends unknown and missing categories to the no-data color', () => {
    const m = matchExpression([['a', '#111111'], ['b', '#222222']], '#bdbdbd', 'kind');
    expect(m).toEqual(['match', ['to-string', ['coalesce', ['get', 'kind'], '']], 'a', '#111111', 'b', '#222222', '#bdbdbd']);
    expect(matchExpression([], '#bdbdbd')).toBe('#bdbdbd');
  });
});
