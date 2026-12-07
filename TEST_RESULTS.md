# Theatre BD — Test Results (2026-12-07, run #565)

## Unit tests — `node tests/test.js`

**48/48 PASS** (1 test-side fix during the run: the Aranyak “20 Feb 1972” date lives in `playsEn`, not the note — the test was corrected, no data changed).

Coverage: i18n EN/BN key parity (69 keys); troupes 10, years 1956–2001 sorted, era counts 3/5/2; plays 12, theme counts 1/5/1/4/1, exactly 3 dated plays; reverse consistency (troupe signature plays exist in PLAYS); venues 6 (National Theatre 750 seats, opened 2004; Experimental 300; Studio 225); timeline 12 events, 1795–2018 sorted; visit items 4; quiz 10 questions, 4+4 options, valid answers, ≥3 distinct answer indices; glossary 8 terms; no prices/phone numbers in data; all 55 `$('id')` ids used in app.js exist in index.html; storage key `theatre-bd-v1`; manual calendar date validation.

## Smoke tests — headless Chrome (raw CDP, headless_shell-1187, file://)

**Desktop 1280×900: 25/25 PASS. Mobile 390×844: 25/25 PASS.**

Hand-verified in the browser: 10 troupe cards / 12 play cards / 6 venue cards / 12 timeline items / 8 glossary entries / 4 visit items rendered; first troupe card is Drama Circle (1956); National Theatre shows 750 seats; search “prachyanat” → 1 card, clearing restores 10; era chip post71 → 5 cards; theme chip liberation → 5 cards, first is Nuruldiner Sara Jibon; favourite toggles to Remove; marking Kabor seen updates visit status to 1 / 12 plays seen; show-log entry with a valid date saves and lists 1 entry; quiz starts at 1 / 10, correct answer shows fact, advances to 2 / 10; Bangla toggle translates UI, shows Bangla troupe names and Bengali digits in stats; erase guard requires DELETE.

**0 console errors / exceptions, 0 failed requests, 0 network requests** (both viewports).

Screenshots: `tests/smoke-1280x900.png`, `tests/smoke-390x844.png` (visually checked — dark stage theme, gold accents, no horizontal overflow at 390px).
