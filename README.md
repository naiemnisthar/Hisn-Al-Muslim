# Hisn Daily

A calm, minimal habit web app for the daily adhkar of *Hisn al-Muslim* (Fortress of the Muslim), in a soft claymorphism style.

## What it does

- **Today**: four daily routines (waking up, morning, evening, before sleep) plus after-salah adhkar. Each opens in its prayer-time window: morning from Fajr to Dhuhr, evening from Asr to Isha, sleep from Isha or your bedtime.
- **Meaning and benefits**: 92 adhkar, including most of the morning and evening set, open the hadith they come from, with its explanation and benefits from [HadeethEnc.com](https://hadeethenc.com). It works offline.
- **Session**: one dhikr per screen, Arabic with optional English, and a big tap counter for repetitions (3×, 7×, 33×, 100×). The evening session shows the evening wording where it differs.
- **Library**: all 132 chapters, searchable, grouped into daily anchors, daily moments, feelings and needs, and occasions and travel, plus an "Extra duas" group for duas from outside the book (such as the dua for guidance).
- **Progress**: a 7-day grid, a monthly calendar, and gentle counts. There are no punishing streaks.
- **Settings**: location (GPS or manual), calculation method, Asr madhab, bedtime, translation on or off, Arabic size, and light, dark or auto theme. You can also export or reset your data.
- Installable (PWA), works offline, and has no accounts or tracking. Progress stays in the browser.

## Run locally

No build step is needed. Serve the folder with any static server:

```bash
npx http-server -p 8080 -c-1 .
# open http://localhost:8080
```

## Deploy to Vercel

You can deploy in either of these ways:

1. **CLI.** From this folder, run `npx vercel` and accept the defaults (framework: Other, no build command, output: `.`). Then run `npx vercel --prod`.
2. **GitHub.** Push this folder to a repository, then in Vercel choose **Add New → Project → Import**. Set Framework Preset to **Other** and leave Build Command and Output Directory empty.

`vercel.json` makes sure the service worker is never cached stale.

**When you ship an update**, bump `VERSION` in `sw.js` (for example `hisn-daily-v2`) so installed copies pick up the new files.

## Files

| Path | Purpose |
| --- | --- |
| `index.html` | App shell |
| `styles.css` | Claymorphism theme (light and dark) |
| `app.js` | Router, views, prayer windows, progress |
| `data/hisn.json` | 132 chapters and 267 adhkar, Arabic and English, with repeat counts, plus extra duas (`"extra": true`, id 1001+) |
| `vendor/adhan.umd.min.js` | Prayer-time calculation ([adhan-js](https://github.com/batoulapps/adhan-js), MIT) |
| `icons/` | Logo (SVG) and PNG app icons |
| `sw.js`, `manifest.webmanifest` | Offline support and install |

## Content and credits

- The book is *Hisn al-Muslim* by Sa'id ibn Ali ibn Wahf al-Qahtani.
- Arabic and English text come from the [Islamic Pro Azkar API](https://github.com/YousefAsalya/Islamic-Pro-azkar-API) dataset (MIT, see `data/DATASET-LICENSE.txt`), which compiles hisnmuslim.com data.
- Two cleanups were applied. The doubled brackets were removed, and "Hasbiyallah" was set to 7 repetitions, as its own text states.
- Hadith explanations come from [HadeethEnc.com](https://hadeethenc.com), by the IslamHouse.com team. Their terms allow free use if the text stays unchanged and the source is cited. When HadeethEnc publishes an update, download the English SQLite file from their downloads page and run `python3 tools/build_hadeethenc.py en.sqlite`.
- Full hadith references are at [sunnah.com/hisn](https://sunnah.com/hisn).
- Please have the wording reviewed by a trusted scholar before a public launch.

## Not in v1

- Push reminders. These need a small server and, on iPhone, the app installed to the Home Screen.
- Audio recitation.
- Accounts and sync.
- More languages.
