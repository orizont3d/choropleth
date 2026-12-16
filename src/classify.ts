// SPDX-FileCopyrightText: 2026 Alexa Cristina (MapTheClouds)
// SPDX-License-Identifier: MIT
// Classification of numeric values into 3 to 7 classes (equal interval, quantile, Jenks natural breaks, standard deviation, manual). Every method returns `breaks`: the lower edge of the first class
// (the minimum), the edges between classes, and the upper edge of the last class (the maximum). Class i covers
// [breaks[i], breaks[i+1]); the last class also includes its upper edge. Nulls are never classified: they are "no data".

import { parseNumber, type DecimalConvention } from './numbers.js';

/** A classification method: equal interval, quantile, Jenks natural breaks, standard deviation, or edges given by hand. */
export type Method = 'equal' | 'quantile' | 'jenks' | 'stddev' | 'manual';
/** The fewest and the most classes `classify` accepts, for `k` and for manual edges alike. */
export const MIN_CLASSES = 3, MAX_CLASSES = 7;

/** The class edges of a set of values, and how they were made. */
export interface Classification {
  /** The method used. */
  method: Method;
  /** Edges, ascending, length = classes + 1. */
  breaks: number[];
  /** The number of classes asked for (or implied by the manual edges). */
  requested: number;
  /** Plain notes when the result differs from the request (fewer distinct values, tied edges merged, sampling). */
  notes: string[];
}
/**
 * What `classify` returns. On failure, `code` says why, in the same UPPER_SNAKE_CASE as the other tools' codes:
 * 'CLASSES_RANGE' = `k` (or the manual edges + 1) is not an integer from `MIN_CLASSES` to `MAX_CLASSES`; 'NO_VALUES' =
 * no finite value; 'MANUAL_INVALID' = manual edges that are not finite or not strictly ascending; 'OPTION_INVALID' = an
 * option out of range (a `stdStep` that is not a positive number). `detail` holds the class count or the reason.
 */
export type ClassifyResult = { ok: true; value: Classification } | { ok: false; code: ClassifyCode; detail?: string };
/** Why `classify` failed (see `ClassifyResult`). */
export type ClassifyCode = 'CLASSES_RANGE' | 'NO_VALUES' | 'MANUAL_INVALID' | 'OPTION_INVALID';

const finite = (values: readonly (number | null | undefined)[]) => values.filter((v): v is number => typeof v === 'number' && Number.isFinite(v));

/** Linear-interpolated quantile of a sorted array (the "type 7" definition, as in R, NumPy and spreadsheets). */
export function quantileSorted(s: readonly number[], p: number): number {
  if (s.length === 1) return s[0];
  const h = (s.length - 1) * p, lo = Math.floor(h), hi = Math.ceil(h);
  return s[lo] + (s[hi] - s[lo]) * (h - lo);
}

/** `k` classes of equal width from `min` to `max`: `k + 1` edges, the last exactly `max`. */
export function equalIntervalBreaks(min: number, max: number, k: number): number[] {
  return Array.from({ length: k + 1 }, (_, i) => (i === k ? max : min + ((max - min) * i) / k));
}

/** `k` classes with about as many values each: `k + 1` edges of an ascending, non-empty array (type 7 quantiles), from its minimum to its maximum. */
export function quantileBreaks(sorted: readonly number[], k: number): number[] {
  return Array.from({ length: k + 1 }, (_, i) => (i === 0 ? sorted[0] : i === k ? sorted[sorted.length - 1] : quantileSorted(sorted, i / k)));
}

/**
 * Jenks natural breaks (Fisher's exact optimization of the within-class sum of squared deviations), by dynamic programming.
 * `sorted` is ascending with at least `k` distinct values. O(k n^2) in time, O(k n) in memory.
 */
export function jenksBreaks(sorted: readonly number[], k: number): number[] {
  const n = sorted.length;
  // lower[c][j]: start index (0-based) of the last class in the best split of sorted[0..j] into c+1 classes; cost[c][j]: its SSD.
  const cost: number[][] = Array.from({ length: k }, () => new Array<number>(n).fill(Infinity));
  const start: number[][] = Array.from({ length: k }, () => new Array<number>(n).fill(0));
  // Prefix sums give the SSD of any run in O(1).
  const s1 = new Float64Array(n + 1), s2 = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) { s1[i + 1] = s1[i] + sorted[i]; s2[i + 1] = s2[i] + sorted[i] * sorted[i]; }
  const ssd = (a: number, b: number) => { const m = b - a + 1, sum = s1[b + 1] - s1[a]; return s2[b + 1] - s2[a] - (sum * sum) / m; };
  for (let j = 0; j < n; j++) cost[0][j] = ssd(0, j);
  for (let c = 1; c < k; c++) {
    for (let j = c; j < n; j++) {
      for (let i = c; i <= j; i++) {
        const v = cost[c - 1][i - 1] + ssd(i, j);
        if (v < cost[c][j]) { cost[c][j] = v; start[c][j] = i; }
      }
    }
  }
  const breaks = new Array<number>(k + 1);
  breaks[k] = sorted[n - 1];
  let j = n - 1;
  for (let c = k - 1; c >= 0; c--) { const i = c === 0 ? 0 : start[c][j]; breaks[c] = sorted[i]; j = i - 1; }
  return breaks;
}

/** Interior edges typed by the person ("10; 25; 50"), read with the stated decimal convention. Returns the numbers or the first text that is not one. */
export function parseBreakList(text: string, convention: DecimalConvention | null): { edges: number[]; bad: string | null } {
  const parts = text.split(/;|,\s+|\s+/).map((p) => p.trim()).filter(Boolean);
  const edges: number[] = [];
  for (const p of parts) {
    const c = parseNumber(p, convention);
    if (c.value === null) return { edges: [], bad: p };
    edges.push(c.value);
  }
  return { edges, bad: null };
}

const JENKS_CAP = 3000;

/** Options for `classify`. */
export interface ClassifyOptions {
  /** Class width in standard deviations for `stddev`, default 1 (0.5 and 0.25 are the other usual choices). */
  stdStep?: number;
}

/**
 * Standard deviation breaks: edges at the mean plus a whole or half number of steps of the (population) standard deviation,
 * with an edge on the mean when `k` is even and a class centered on it when `k` is odd. Edges outside the data range are
 * dropped, so a heavy-tailed set gets fewer classes (said in the notes).
 */
export function stdDevBreaks(sorted: readonly number[], k: number, step = 1): number[] {
  const n = sorted.length, mean = sorted.reduce((a, b) => a + b, 0) / n;
  const sd = Math.sqrt(sorted.reduce((a, b) => a + (b - mean) ** 2, 0) / n);
  const min = sorted[0], max = sorted[n - 1];
  const inner: number[] = [];
  for (let i = 1; i < k; i++) {
    const e = mean + (i - k / 2) * sd * step;
    if (e > min && e < max) inner.push(e);
  }
  return [min, ...inner, max];
}

/**
 * Classifies the finite numbers of `values` (null, undefined and non-finite values are left out) into `k` classes. For
 * 'manual', `manual` holds the interior edges and `k` is not used. Natural breaks run on at most 3000 values spread
 * evenly through the sorted ones. Other than for 'manual', interior edges that tie are merged. A problem comes back as
 * `{ ok: false }`.
 */
export function classify(values: readonly (number | null | undefined)[], method: Method, k: number, manual?: readonly number[], options: ClassifyOptions = {}): ClassifyResult {
  const v = finite(values).sort((a, b) => a - b);
  if (!v.length) return { ok: false, code: 'NO_VALUES' };
  const min = v[0], max = v[v.length - 1];
  const notes: string[] = [];
  if (method === 'manual') {
    const e = [...(manual ?? [])];
    if (e.length + 1 < MIN_CLASSES || e.length + 1 > MAX_CLASSES) return { ok: false, code: 'CLASSES_RANGE', detail: `${e.length + 1}` };
    for (let i = 0; i < e.length; i++) if (!Number.isFinite(e[i]) || (i > 0 && e[i] <= e[i - 1])) return { ok: false, code: 'MANUAL_INVALID', detail: 'edges must be numbers in ascending order, without repeats' };
    if (e[0] <= min) notes.push('The first edge is not above the smallest value, so the first class is empty.');
    if (e[e.length - 1] > max) notes.push('The last edge is above the largest value, so the last class is empty.');
    return { ok: true, value: { method, breaks: [Math.min(min, e[0]), ...e, Math.max(max, e[e.length - 1])], requested: e.length + 1, notes } };
  }
  if (!Number.isInteger(k) || k < MIN_CLASSES || k > MAX_CLASSES) return { ok: false, code: 'CLASSES_RANGE', detail: String(k) };
  const distinct = new Set(v).size;
  let breaks: number[];
  if (min === max) {
    breaks = [min, max];
    notes.push('All values are equal, so there is a single class.');
  } else if (method === 'equal') {
    breaks = equalIntervalBreaks(min, max, k);
  } else if (method === 'quantile') {
    breaks = quantileBreaks(v, k);
  } else if (method === 'stddev') {
    const step = options.stdStep ?? 1;
    if (!(step > 0) || !Number.isFinite(step)) return { ok: false, code: 'OPTION_INVALID', detail: 'stdStep must be a positive number' };
    breaks = stdDevBreaks(v, k, step);
    if (breaks.length - 1 < k) notes.push(`Standard deviation edges outside the data range were dropped: ${breaks.length - 1} classes instead of ${k}.`);
  } else {
    const kk = Math.min(k, distinct);
    if (kk < k) notes.push(`Only ${distinct} distinct values, so ${kk} classes.`);
    let sample: number[] = v;
    if (v.length > JENKS_CAP) {
      sample = Array.from({ length: JENKS_CAP }, (_, i) => v[Math.round((i * (v.length - 1)) / (JENKS_CAP - 1))]);
      notes.push(`Natural breaks were computed on ${JENKS_CAP} values spread evenly through the ${v.length} sorted values.`);
    }
    breaks = jenksBreaks(sample, kk);
  }
  // Interior edges that repeat an earlier edge are merged; the upper edge stays (a last class may be a single value).
  const merged = [breaks[0]];
  for (let i = 1; i < breaks.length - 1; i++) if (breaks[i] > merged[merged.length - 1]) merged.push(breaks[i]);
  merged.push(breaks[breaks.length - 1]);
  if (merged.length < breaks.length && min !== max && (method === 'quantile' || method === 'equal')) notes.push(`Tied edges were merged: ${merged.length - 1} classes instead of ${k}.`);
  return { ok: true, value: { method, breaks: merged, requested: k, notes } };
}

/** The class index of a value, or -1 for null / not finite ("no data"). */
export function classOf(value: number | null | undefined, breaks: readonly number[]): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return -1;
  const last = breaks.length - 2;
  if (last < 0) return 0;
  if (value < breaks[0]) return 0;
  for (let i = last; i >= 0; i--) if (value >= breaks[i]) return i;
  return 0;
}
