# @orizont3d/choropleth

Correct, accessible choropleth data: classification, perceptual color ramps with contrast and color-blind checks, a legend as data and number parsing, independent of any map library.

Missing values are "no data", a class of their own. They are never 0.

## Install

```sh
npm install @orizont3d/choropleth
```

## Example

```ts
import { classify, rampColors, rampById, checkRamp, buildLegend } from '@orizont3d/choropleth';

const values = [12, 40, null, 95, 7, 61, 33]; // null = no data
const result = classify(values, 'jenks', 4);
if (!result.ok) throw new Error(result.code);

const ramp = rampById('ylgnbu')!;
const colors = rampColors(ramp, 4);
console.log(checkRamp(colors, ramp.kind).problems); // []

const legend = buildLegend(values, result.value.breaks, colors);
// legend.classes: [{ text: '7 to under 33', color, count, ... }, ...]
// legend.noData:  { text: 'No data', count: 1, color: '#bdbdbd' }
```

With MapLibre, through the subpath (no `maplibre-gl` import; the expressions are JSON):

```ts
import { fillExpression, outlineExpression } from '@orizont3d/choropleth/maplibre';

// each feature carries its number in the property "cv" (absent or null = no data)
map.setPaintProperty('areas-fill', 'fill-color', fillExpression(legend));
map.setPaintProperty('areas-line', 'line-color', outlineExpression(legend));
```

Works with MapLibre GL JS. Not affiliated with or endorsed by the MapLibre project.

## API

Core, `@orizont3d/choropleth`:

- `classify(values, method, k, manualEdges?, { stdStep? })` returns `{ ok, value: { breaks, notes, requested } }` or `{ ok: false, code, detail? }` (`code`: `CLASSES_RANGE`, `NO_VALUES`, `MANUAL_INVALID` or `OPTION_INVALID`). Methods: `equal`, `quantile`, `jenks`, `stddev`, `manual`. 3 to 7 classes. `notes` says plainly when the result differs from the request (tied edges merged, fewer distinct values, sampling above 3000 values for Jenks, std dev edges outside the range dropped). `classOf(value, breaks)` gives the class index, or -1 for no data.
- `RAMPS`, `rampById`, `rampColors(def, n)`, `checkRamp(colors, kind)`: five ColorBrewer schemes resampled in OKLab. The check reports neighbor distance (also under protanopia, deuteranopia and tritanopia), lightness order, outline contrast (3:1) and distance from the "no data" gray. It returns `problems` as text.
- `buildLegend(values, breaks, colors, { locale, text, noDataColor })`: classes with formatted labels and counts, a separate `noData` entry, a one-sentence `summary`. `LEGEND_TEXT_EN` (default) and `LEGEND_TEXT_RO` are wording presets; pass your own `LegendText` to localize. `colorOf(legend, value)` evaluates the legend for one value.
- `parseNumber`, `parseColumn`, `hintConvention`: reads numbers from text with a stated decimal convention (`dot` or `comma`), never guessed. Empty markers become null.
- Color helpers: `contrast`, `luminance`, `parseHex`, `oklab`, `okDistance`, `simulateCvd`, `oklabRamp`.

Subpath, `@orizont3d/choropleth/maplibre`: `fillExpression(legend, prop = 'cv')` and `outlineExpression(legend, prop)` (a `step` behind a number guard, `case` to the no-data color), `matchExpression(entries, noDataColor, prop)` for categories.

## Accessibility

The legend is data, so a UI can render it as swatches and as a table or list for screen readers (`Legend.summary` is one sentence for that). "No data" is never a class color. Every fill has an outline (dark or white) that keeps 3:1 contrast. Ramps are checked, not assumed: use `checkRamp` on any palette you bring.

Errors: a wrong argument throws at once, a `TypeError` for the wrong kind (a missing id, not a number, not a place) and a `RangeError` for a value not allowed (out of range, an unknown name). Every message starts with `choropleth:`. `classify` does not throw for a problem in the data: it returns `{ ok: false, code }`.

## Limits

- 3 to 7 classes.
- Jenks is exact up to 3000 values and runs on an evenly spaced sample above that (said in `notes`).
- ColorBrewer schemes carry the Apache License 2.0 attribution in `THIRD_PARTY.md`; keep it if you redistribute the colors.
- Color-blind checks use a full-severity simulation; they are a guide, not a replacement for testing with people.

## Browser support

Any browser with ES2022 modules and `Intl` (recent Chrome, Edge, Firefox and Safari, desktop and mobile), and Node 20 or newer. The core needs no DOM, no WebGL and no network; `Intl.NumberFormat` formats the legend's numbers in the reader's language.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for the setup, the checks a change must pass and the sign-off. Please follow the [code of conduct](CODE_OF_CONDUCT.md), and report security issues privately as in [SECURITY.md](SECURITY.md).

## License

MIT. See `LICENSE` and `THIRD_PARTY.md`. Extracted from the Orizont engine (https://github.com/orizont3d/orizont). Part of the Orizont family, the open engine behind MapTheClouds Map Stories, by MapTheClouds.
