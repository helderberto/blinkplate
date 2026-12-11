# Brand assets

blinkplate's mark is called Overlap. Two plates, the baseline and the new version, lie on top of each other. Where they overlap is the diff, in its own colour.

Each asset has a light and a dark version. Light is the plain name, dark adds `-dark`: `logo-16.png`, `logo-dark-16.png`.

| Use | File |
|---|---|
| App icon (tile), vector | `logo/logo.svg`, `logo/logo-dark.svg` |
| App icon (tile), PNG | `logo/logo-{16,32,48,64,128,256,512,1024}.png`, `logo/logo-dark-*.png` |
| Bare mark, vector | `logo/mark.svg`, `logo/mark-dark.svg` |
| Favicon | `favicon/favicon.svg` follows the viewer's colour scheme; `favicon/favicon.ico` and `favicon/favicon-dark.ico` hold 16, 32 and 48 px |
| Favicon PNG | `favicon/favicon-{16,32,48}.png`, `favicon/favicon-dark-*.png` |
| App icon | `favicon/icon-{192,512}.png`, `favicon/icon-dark-*.png` |
| Apple touch icon | `favicon/apple-touch-icon.png`, `favicon/apple-touch-icon-dark.png`: square, since iOS rounds it |
| README banner | `banner/banner.png`, `banner/banner-dark.png`, and `@2x` of each |
| Social images | `social/github-social-preview.png` (1280×640) and `social/og-image.png` (1200×630), each with `-dark` and `@2x` |

## The mark

On a 100 unit grid: two 50 unit squares with corner radius 10, the first at 12,12 and the second at 38,38. The overlap is the 24 unit square between them. On the tile, the mark is scaled to 72% and centred, and the tile has corner radius 22. Tiles up to 48 px scale the mark to 84% so 16 px stays legible.

Keep the blue plate top left and the coral plate bottom right. Never recolour the overlap to blue or coral: it is the diff.

## Colours

| Token | Light | Dark | Use |
|---|---|---|---|
| ground | `#F6F5F1` | `#0B0E24` | Page |
| tile | `#ECEBF4` | `#101433` | Icon tile, cards |
| line | `#E4E2DC` | `#1F2448` | Dividers, grid |
| ink | `#101433` | `#F6F5F1` | Text, the overlap |
| muted | `#5A5E78` | `#A3A8C7` | Secondary text |
| blue | `#3A55E8` | `#5B74FF` | Baseline plate, links, the main button |
| coral | `#FF6A4D` | `#FF7A5C` | New plate. A fill only, never text on light |

## Type

| Role | Face |
|---|---|
| Wordmark and headings | Space Grotesk 600, letter spacing -0.035em |
| Body | Inter 400 and 500 |
| Code and labels | JetBrains Mono 500 |
