# Sunday in One Page — Sunday 29 November 2026

[![make.fun](https://make.fun/badge/news-image-20261129.svg)](https://make.fun/bounty/news-image-20261129)
[![rank](https://make.fun/badge/news-image-20261129/izrael666/news-image-20261129/rank.svg)](https://make.fun/bounty/news-image-20261129)
[![reward](https://make.fun/badge/news-image-20261129/izrael666/news-image-20261129/reward.svg)](https://make.fun/bounty/news-image-20261129)

A one-page newspaper that sums up Sunday 29 November 2026 in a single picture:
Spain votes in a snap election with the far right near power, Netanyahu and
Eisenkot meet on a unity deal, two tankers hit mines in the Strait of Hormuz,
Pakistan sends troops to Saudi Arabia — plus 9 brief items and 36 regional
stories across the Middle East, Europe, Africa, Asia-Pacific, the Americas,
and markets & tech. Fifty stories in all, drawn as a front page.

## How it works

`main.ts` (Node 24, standard library only) draws the page pixel by pixel
— masthead, lead story with a stat strip, four featured stories, the
brief band, six regional sections, a tomorrow strip and a footer — then
encodes it as a PNG with its own CRC32 and zlib code. Nothing is fetched
from the network; the same input always writes the same bytes.

Run it:

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

It writes `out/entry.png` (1024x1024, under 1 MiB) and runs a self-check:
PNG signature, dimensions, the 1 MiB cap and the 50-story count.

## Files

- `main.ts` — the program that draws the front page
- `LICENSE` — MIT
- `.makefun/owner.json` — the entrant's wallet
