// SPDX-FileCopyrightText: 2026 Alexa Cristina (MapTheClouds)
// SPDX-License-Identifier: MIT
// @orizont3d/choropleth: classification, color ramps, legend model and number parsing for choropleth maps.
// Nothing here knows about a map library. Style expressions for MapLibre live in `@orizont3d/choropleth/maplibre`.
export * from './numbers.js';
export * from './classify.js';
export * from './ramps.js';
export * from './legend.js';
export { fromOklab, oklabRamp } from './ok-ramp.js';
export { contrast, luminance, oklab, okDistance, parseHex, simulateCvd, MACHADO } from './color.js';
export type { RGB, Deficiency } from './color.js';
