# Maze Mind

A phone maze chase game that runs in the browser. Open `site/index.html` to play. There is no build step.

You are a fox gathering moonberries in a hedge maze. The hounds learn how you turn and run to where they expect you. Build a habit, break it when they are sure, and they get lost.

## Files
- `site/engine.js`: rules, mazes and the pack's learning. No drawing.
- `site/art.js`: every picture, drawn in code
- `site/sound.js`: every sound, made in code
- `site/game.js`, `site/style.css`, `site/index.html`: screens and controls
- `tools/sim.js`: four kinds of simulated player play many runs, to check learning and balance
- `tools/test.js`: plays the real page in phone, small phone, tablet and sideways browsers (needs Playwright)

## How the pack learns
Five observers watch each turn: favourite direction, repeating pattern, what you did at this spot before, going for the nearest berry, and running from the nearest hound. An observer that predicts you well gets a louder vote. At 62% or more the pack commits, and that is when it can be fooled.

## How it gets harder
Night 2: fox holes. Night 4: Guard joins. Night 5: only the next bet is shown. Night 7: Hunch joins. Night 8: only how sure they are. Hounds also get a little faster each night.

## The iPhone app
- `capacitor.config.json`: the app's name and bundle id. Change them here and nowhere else. The version comes from `package.json`
- `site/native.js`: saved progress and haptics on the phone
- `tools/build-app.js`: makes `www/`, the copy of the game inside the app, with its fonts bundled
- `tools/make-icon.js`: draws the icon and launch screen
- `tools/build-ios.sh`: builds, signs and uploads. Needs a Mac, so GitHub runs it
- `.github/workflows/iphone.yml`: tests every change, and sends each push to `main` to TestFlight

Run `npm install`, then `npm test`. The tests need Chrome; set `CHROME` to its path if it isn't at `/usr/bin/google-chrome`.

## Turn on TestFlight
Until these are done, the pipeline makes a test build and sends nothing.

1. Register the bundle id in [Identifiers](https://developer.apple.com/account/resources/identifiers/list).
2. Add the app with that bundle id in [App Store Connect](https://appstoreconnect.apple.com/apps). The name must be unique on the App Store.
3. In this repository's Settings, under Environments, prod (or Secrets and variables, Actions), add the secrets `ASC_KEY_P8` (full text of the key file), `ASC_KEY_ID` and `ASC_ISSUER_ID`, and the variable `APPLE_TEAM_ID`. The key needs Admin access, which Apple requires for signing without a Mac.
4. In App Store Connect, under TestFlight, create an internal group and add yourself.

Never put the key file in this repository. There are no ads or purchases, and the app collects no data.
