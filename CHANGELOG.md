# Changelog

All notable changes to this project are documented in this file.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-12-25

First public release.

### Added

- Classification: equal interval, quantile, Jenks natural breaks, standard deviation, manual edges. Missing values are "no data", never 0.
- Color ramps: five ColorBrewer schemes resampled in OKLab, with checks for neighbor distance, color-blind distance, lightness order, outline contrast and distance from the "no data" gray.
- Legend as data: classes, formatted labels, counts, a separate "no data" entry, a one-sentence summary.
- Number parsing with a stated decimal convention, never guessed.
- `@orizont3d/choropleth/maplibre`: `step` / `case` / `match` expressions as plain JSON.

[0.1.0]: https://github.com/orizont3d/choropleth/releases/tag/v0.1.0
