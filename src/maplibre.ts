// SPDX-FileCopyrightText: 2026 Alexa Cristina (MapTheClouds)
// SPDX-License-Identifier: MIT
// The MapLibre style expressions of a choropleth (`@orizont3d/choropleth/maplibre`). No import from maplibre-gl: the
// expressions are plain JSON, so this file needs no map and no peer dependency. The numeric value of each polygon travels as a feature property
// (`VALUE_PROP`, absent or null for "no data"), so the style never needs the table: a step over the class edges, behind a
// guard that sends anything that is not a number to the "no data" color. Plain JSON arrays (no map or library needed).
import type { Legend } from './legend.js';
import { outlineFor } from './ramps.js';

/** The default feature property that carries each polygon's value; absent or null means no data. */
export const VALUE_PROP = 'cv';
/** A MapLibre expression: nested arrays of plain values. */
export type Expression = unknown[];

/** A `fill-color` expression: a `step` over the class edges, behind a guard that sends non-numbers to the no-data color. */
export function fillExpression(legend: Legend, prop: string = VALUE_PROP): Expression {
  const cs = legend.classes;
  if (cs.length === 1) return ['case', ['==', ['typeof', ['get', prop]], 'number'], cs[0].color, legend.noData.color];
  const step: Expression = ['step', ['get', prop], cs[0].color];
  for (let i = 1; i < cs.length; i++) step.push(cs[i].from, cs[i].color);
  return ['case', ['==', ['typeof', ['get', prop]], 'number'], step, legend.noData.color];
}

/** The outline: dark on a light fill, white on a dark one, so every fill keeps 3:1 against its line. */
export function outlineExpression(legend: Legend, prop: string = VALUE_PROP): Expression {
  const cs = legend.classes;
  const nd = outlineFor(legend.noData.color).outline;
  const mine = (c: { color: string }) => outlineFor(c.color).outline;
  if (cs.length === 1) return ['case', ['==', ['typeof', ['get', prop]], 'number'], mine(cs[0]), nd];
  const step: Expression = ['step', ['get', prop], mine(cs[0])];
  for (let i = 1; i < cs.length; i++) step.push(cs[i].from, mine(cs[i]));
  return ['case', ['==', ['typeof', ['get', prop]], 'number'], step, nd];
}

/**
 * A `match` expression for categorical data: `[value, color]` pairs on a string property, anything else (including a
 * missing property) gets the no-data color.
 */
export function matchExpression(entries: readonly (readonly [string, string])[], noDataColor: string, prop: string = VALUE_PROP): Expression | string {
  if (!entries.length) return noDataColor;
  const m: Expression = ['match', ['to-string', ['coalesce', ['get', prop], '']]];
  for (const [value, color] of entries) m.push(value, color);
  m.push(noDataColor);
  return m;
}
