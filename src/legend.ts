// SPDX-FileCopyrightText: 2026 Alexa Cristina (MapTheClouds)
// SPDX-License-Identifier: MIT
// The legend model: one entry per class with its range as text and its count, and the "no data" entry kept apart.
// Pure and locale-aware; a UI draws it and a table alternative reads the same numbers.
import { classOf } from './classify.js';
import { NO_DATA_FILL } from './ramps.js';

/** One class of a legend. */
export interface LegendClass {
  /** The class index, 0 for the lowest. */
  index: number;
  /** The class color: `colors[index]`, or the last color when there are fewer colors than classes. */
  color: string;
  /** The lower edge, `breaks[index]`. */
  from: number;
  /** The upper edge, `breaks[index + 1]`. */
  to: number;
  /** The values in the class. */
  count: number;
  /** The range as text in the legend's locale (one number when all values are equal). */
  text: string;
  /** True for the last class, which includes its upper edge. */
  lastClass: boolean;
}
/** The "no data" entry of a legend. */
export interface LegendNoData {
  /** Its fill. */
  color: string;
  /** The values that are null, undefined or not finite. */
  count: number;
  /** Its label, `LegendText.noData`. */
  text: string;
}
/** The legend of a classification, made by `buildLegend`. */
export interface Legend {
  /** One entry per class, lowest first. */
  classes: LegendClass[];
  /** Always present, even with a count of 0, and never a class: it is drawn apart and never colored like a value. */
  noData: LegendNoData;
  /** Rows that were counted: classes + no data = total. */
  total: number;
  /** One sentence for a screen reader. */
  summary: string;
}

/** The wording of a legend. Replace any part to localize; `LEGEND_TEXT_RO` is a second preset. */
export interface LegendText {
  /** The label of the "no data" entry. */
  noData: string;
  /** A class that ends below its upper edge (`from` up to, not including, `to`). */
  range: (from: string, to: string) => string;
  /** The last class, which includes its upper edge. */
  rangeLast: (from: string, to: string) => string;
  /** The screen reader sentence, from the number of classes, of values with a value, and of values with none. */
  summary: (classes: number, withValue: number, noData: number) => string;
}
/** The English wording, the default. */
export const LEGEND_TEXT_EN: LegendText = {
  noData: 'No data',
  range: (a, b) => `${a} to under ${b}`,
  rangeLast: (a, b) => `${a} to ${b}`,
  summary: (c, v, n) => `${c} classes, ${v} areas with a value, ${n} with no data.`,
};
/** The Romanian wording. */
export const LEGEND_TEXT_RO: LegendText = {
  noData: 'Fără date',
  range: (a, b) => `de la ${a} până sub ${b}`,
  rangeLast: (a, b) => `de la ${a} la ${b}`,
  summary: (c, v, n) => `${c} clase, ${v} zone cu valoare, ${n} fără date.`,
};
/** Options for `buildLegend`. */
export interface LegendOptions {
  /** BCP 47 tag for number formatting, default `en-US`. */
  locale?: string;
  /** The wording, default `LEGEND_TEXT_EN`. */
  text?: LegendText;
  /** Fill of the "no data" entry, default `NO_DATA_FILL`. */
  noDataColor?: string;
}

/** The fewest decimals (0 to 6) that keep every edge distinct and within 1 % of the narrowest class of what is printed. */
export function decimalsFor(breaks: readonly number[]): number {
  const widths = breaks.slice(1).map((b, i) => b - breaks[i]).filter((w) => w > 0);
  const tol = widths.length ? Math.min(...widths) * 0.01 : 0;
  for (let d = 0; d <= 6; d++) {
    const r = breaks.map((b) => Number(b.toFixed(d)));
    const distinct = breaks.every((b, i) => i === 0 || b <= breaks[i - 1] || r[i] > r[i - 1]);
    if (distinct && breaks.every((b, i) => Math.abs(b - r[i]) <= tol)) return d;
  }
  return 6;
}

/** A number with exactly `decimals` decimals and digit grouping, in `locale` (a BCP 47 tag). */
export function formatNumber(v: number, decimals: number, locale = 'en-US'): string {
  return new Intl.NumberFormat(locale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals, useGrouping: true }).format(v);
}

/** A class range as text: `text.rangeLast` when `last` (the class includes its upper edge), else `text.range`. */
export function rangeText(from: number, to: number, last: boolean, decimals: number, locale = 'en-US', text: LegendText = LEGEND_TEXT_EN): string {
  const a = formatNumber(from, decimals, locale), b = formatNumber(to, decimals, locale);
  return last ? text.rangeLast(a, b) : text.range(a, b);
}

/**
 * The legend of `values` classified by `breaks` and filled with `colors` (one per class, lowest first). Null, undefined
 * and non-finite values are counted as no data; the decimals are those of `decimalsFor(breaks)`.
 */
export function buildLegend(values: readonly (number | null | undefined)[], breaks: readonly number[], colors: readonly string[], options: LegendOptions = {}): Legend {
  const locale = options.locale ?? 'en-US', text = options.text ?? LEGEND_TEXT_EN;
  const k = Math.max(1, breaks.length - 1);
  const counts = new Array<number>(k).fill(0);
  let nulls = 0;
  for (const v of values) { const c = classOf(v, breaks); if (c < 0) nulls++; else counts[Math.min(c, k - 1)]++; }
  const d = decimalsFor(breaks);
  const single = breaks.length === 2 && breaks[0] === breaks[1];
  const classes: LegendClass[] = counts.map((count, i) => ({
    index: i, color: colors[Math.min(i, colors.length - 1)], from: breaks[i], to: breaks[i + 1], count, lastClass: i === k - 1,
    text: single ? formatNumber(breaks[0], d, locale) : rangeText(breaks[i], breaks[i + 1], i === k - 1, d, locale, text),
  }));
  const total = values.length;
  return {
    classes,
    noData: { color: options.noDataColor ?? NO_DATA_FILL, count: nulls, text: text.noData },
    total,
    summary: text.summary(classes.length, total - nulls, nulls),
  };
}

/** The color of one value under a legend: its class color, or the "no data" color for null / undefined / not finite. */
export function colorOf(legend: Legend, value: number | null | undefined): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return legend.noData.color;
  let c = legend.classes[0].color;
  for (let i = 1; i < legend.classes.length; i++) if (value >= legend.classes[i].from) c = legend.classes[i].color;
  return c;
}
