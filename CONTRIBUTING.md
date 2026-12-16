# Contributing

Thanks for helping. Questions and security reports: alexa@maptheclouds.com.

- `npm install`, then `npm run build`, `npm test` and `npx tsc --noEmit` must all pass.
- Keep the core free of any map library; style expressions belong in `src/maplibre.ts` only.
- A missing value is null ("no data"), never 0.
- Tests use synthetic fixtures only.
- Sign off every commit (Developer Certificate of Origin, https://developercertificate.org): `git commit -s` adds `Signed-off-by: Your Name <you@example.com>`.
- Code you contribute is released under the MIT license of this repository.
