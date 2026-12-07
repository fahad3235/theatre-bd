# Theatre BD

[![Offline](https://img.shields.io/badge/offline-yes-brightgreen)](#) [![Language](https://img.shields.io/badge/EN-%E0%A6%AC%E0%A6%BE%E0%A6%82%E0%A6%B2%E0%A6%BE-gold)](#) [![Tests](https://img.shields.io/badge/tests-48%2F48-green)](#)

An offline, bilingual (English / বাংলা) guide to theatre in Bangladesh — the troupes that built the modern stage, the landmark plays, the halls where they happen, the history, and a quiz.

Live site: **https://fahad3235.github.io/theatre-bd/**

## The problem

Bangladeshi theatre has a rich, well-documented history — from *Kabor*, written in a prison cell in 1953, to the National Theatre Hall — but there is no single pocket guide to it in English and Bangla. Newcomers do not know which troupes exist, which plays matter, or where to go.

## Features

1. **Troupes** — 10 groups (Drama Circle 1956 → Swapnadal 2001) with founding year, founder, base city, signature plays and a note. Search in English or Bangla, filter by era (before 1971 / 1972–1981 / 1997 onwards), save favourites.
2. **Landmark plays** — 12 plays (*Kabor*, *Raktakarabi*, *Nuruldiner Sara Jibon*, *Payer Awaj Pawa Jay*, *Kittonkhola*, *Tringsha Shatabdi*…) with playwright, theme filter (Language Movement / Liberation War / Folk & rural / Social / Classics), first-staging note, and a “Seen it” toggle.
3. **Venues** — 6 stages: National Theatre Hall (750 seats), Experimental Theatre Hall (~300), Studio Theatre Hall (~225), Mahila Samity, Guide House, and the Suhrawardy Udyan amphitheatre.
4. **Timeline** — 12 events, 1795 → 2018, from Lebedeff’s first Natyagosthi to Nagorik’s Golden Jubilee.
5. **Plan a theatre night** — a 4-step pre-visit checklist plus a log of shows you have seen (date validated, notes, delete).
6. **Quiz & words** — 10 questions with a fact after every answer and a persisted best score; 8 theatre terms (*Jatra*, *Pala*, *Mukto Natok*, *Proscenium*…) with definitions.
7. **Your data** — EN/বাংলা toggle (persisted, with Bengali digits), JSON export / strict import, typed-DELETE erase. Zero network requests; everything is localStorage.

## Stack

Plain HTML + CSS + JavaScript. No framework, no build step, no backend, no dependencies.

## Prerequisites

Any modern browser. To run the tests: Node.js 18+ and the headless Chromium shell used by the smoke test (see `tests/smoke.js`).

## Install & run

```bash
git clone https://github.com/fahad3235/theatre-bd.git
cd theatre-bd
# open index.html in a browser, or serve it:
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Testing

```bash
node tests/test.js        # 48 unit tests (data consistency, i18n parity, quiz, app wiring)
node tests/smoke.js 1280 900   # headless-Chrome smoke test, desktop
node tests/smoke.js 390 844    # headless-Chrome smoke test, mobile
```

Results (2026-12-07): **48/48 unit tests pass; 25/25 desktop smoke checks pass; 25/25 mobile smoke checks pass; 0 console/page errors; 0 failed requests; 0 network requests.** See `TEST_RESULTS.md`.

## Deployment

Static site — GitHub Pages, `main` branch, root. No build step.

## Limitations

- **No live show listings.** The app carries no schedules, ticket prices or booking links; check the troupe or venue before travelling.
- **Seat counts are approximate where sources differ** — the Experimental hall is ~300 in the original project plan and ~350 in some later sources; the app says so.
- **One recorded date discrepancy:** Banglapedia’s theatre-groups table lists Aranyak Natyadal as 1971, but the troupe’s own 40th anniversary was February 2012. The app uses 1972.
- Years are shown only where verified; undated plays show “Year not listed” rather than a guessed year.

## Sources

Banglapedia (Theatre Groups); Wikipedia — Nagorik Natya Sampraday, Prachyanat; The Daily Star — “Kabar at 70”, “Twenty Plays”, “When the Liberation War walked onto the stage”, Nagorik Golden Jubilee, Aranyak 40th anniversary, Loko Natyadal, National Theatre Hall reopening; New Age — “Theatre loses lustre”, Swapnadal anniversary. Full notes in the app’s “Sources & notes” section.

## Status

Factory run #565 (16:00 slot, 2026-12-07). Complete and published.
