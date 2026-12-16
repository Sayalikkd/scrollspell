# Scrollspell

A daily word game in a feed that ends.

Five lanes of letter tiles scroll up past a wire. Tap letters while they touch the wire to spell words, and keep five words before the feed runs out. The feed only goes down, tall tiles stay reachable longer, and a word scores its length squared. Everyone gets the same feed each day.

The bulb gives a hint: the next letter of the longest everyday word still reachable. Each feed has three hints, and the shared result says how many were used. The menu button returns to the rules, the daily feed and practice feeds without losing your place.

One scroll moves one line, however hard the swipe: the feed stops at the next point where a new letter reaches the wire, so no tile can pass unseen. The arrow button does the same and lights up on every scroll.

For each word a player can go back one line and put back two dropped letters. If someone scrolls about two tiles' height without catching anything, the feed stops and asks whether to go back or keep scrolling, so an absent-minded swipe can't run to the bottom.

## Run it

The game is static: no build step, no server, no accounts, no tracking.

    npx serve site

Netlify publishes the `site` folder (see `netlify.toml`), so every push to `main` deploys.

## Install it as an app

The site is an installable web app. In Chrome on Android, use **Install the app** on the start screen, or the browser menu. It opens full screen and works offline after the first visit.

## Files

- `site/manifest.webmanifest`, `site/icon-*.png`, `site/screen-*.png`: app name, icons and install screenshots
- `site/sw.js`: offline support. Raise the version in `CACHE` if you ever need to clear players' cached files
- `site/index.html`: the whole game
- `site/feeds.json`: 400 daily feeds, then 30 practice feeds. Each record has the five lanes (`letter` + `height`), the solver's best score, and its words
- `site/words.txt`: words the game accepts
- `site/hints.txt`: the everyday words hints may point to
- `tools/build-feeds.js`: generates and solves the feeds

## Make more feeds

Daily feeds start on 16 December 2026 and repeat after 400 days. To regenerate:

    cd tools && npm install && node build-feeds.js 400 30

If you change the number of daily feeds, update `DAILY` in `site/index.html`.
Regenerating replaces existing feeds, so append new records if players are mid-season.

## Credits

Word lists: `an-array-of-english-words` (MIT) and `wordlist-english` (SCOWL). Fonts: Lilita One and Figtree (SIL Open Font License).
