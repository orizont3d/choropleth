// SPDX-FileCopyrightText: 2026 Alexa Cristina (MapTheClouds)
// SPDX-License-Identifier: MIT
// Errors look the same in every tool: a TypeError for the wrong kind, a RangeError for a value not allowed, the package first.
import { describe, expect, it } from 'vitest';
import { checkRamp, classify } from '../src/index.js';

describe('errors', () => {
  it('a value not allowed is a RangeError that names the package', () => {
    expect(() => checkRamp(['#ffffff', 'red'])).toThrow(RangeError);
    expect(() => checkRamp(['#ffffff', 'red'])).toThrow(/^choropleth: checkRamp: /);
  });
  it('a problem in the data comes back with a stable UPPER_SNAKE_CASE code, not thrown', () => {
    expect(classify([], 'equal', 5)).toEqual({ ok: false, code: 'NO_VALUES' });
    expect(classify([1, 2, 3], 'equal', 99)).toMatchObject({ ok: false, code: 'CLASSES_RANGE' });
    expect(classify([1, 2, 3], 'manual', 3, [2, 1])).toMatchObject({ ok: false, code: 'MANUAL_INVALID' });
    expect(classify([1, 2, 3], 'stddev', 3, undefined, { stdStep: 0 })).toMatchObject({ ok: false, code: 'OPTION_INVALID' });
  });
});
