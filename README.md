# Uau! / וואו!

Fun-fact cards for children, in Hebrew (with or without nikud) and European Portuguese, read aloud.
New cards arrive every morning, made by the filters in `config/filters.json`.

## How it works

- **The app** (`site/`): a web page you add to the tablet's home screen. Each child picks their name; age 5–7 and 8–10 get different cards. Stars, seen cards and profiles stay on the tablet. Works offline.
- **Every morning** (`.github/workflows/daily.yml`, 05:17 UTC) GitHub runs `pipeline/run.mjs`:
  1. Draws topics by weight, boosted per age (football for the older one, gymnastics and animals for the younger one).
  2. Gemini proposes facts, each tied to an English Wikipedia article.
  3. The article is fetched; Gemini checks the fact against it and writes the card in Hebrew, Hebrew with nikud and Portuguese (Portugal).
  4. Code then checks: the quoted sentence is really in the article, the "wow" score clears the bar, nothing unsuitable for small children, no Brazilian Portuguese, no repeats, nikud is the same text.
  5. The article's picture is added (never a photo of a person).
  6. Gemini's voice records the Hebrew of the newest cards (free allowance: about 10 a day); the rest use the tablet's own voice until recorded.
  7. Everything is saved to the repository and the app is published on GitHub Pages.
- **Cost**: free. Gemini's free allowance; GitHub Actions and Pages are free for a public repository.

## Changing the filters

Edit `config/filters.json` on GitHub (pencil icon) and commit. The next morning's run follows it:
`cardsPerRun`, `minWow`, `topics` (weights, angles), `ages.*.boost`, `avoid`, `audio` (`"he": "gemini"`, `"pt": "device"` or `"gemini"`).

To make cards now: Actions → Daily cards → Run workflow (optionally a number per age).

## Tests

`npm test` — checks plus a complete fake run (needs ffmpeg).
