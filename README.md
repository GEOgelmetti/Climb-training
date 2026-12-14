# Crux · Climb training

An installable, offline-capable climbing planner for adult recreational climbers. Open the hosted app in Safari on iPhone or Chrome on Android and choose **Add to Home Screen**. Install before creating a plan because browser and standalone storage can differ.

## Getting started

Choose **Create my plan**, select facilities and a comfortable grade, then edit the four suggested benchmarks and enter results. Pick 1–12 calendar months, 1–5 training days and up to 3 optional sessions per week, with seven days total. Preview before replacing a schedule. Completed sessions stay in the logbook.

Choose a date to add an optional workout. Open a session and use **Edit or move** to change its date, exercises, duration or suggested recovery. Desktop users can also drag a session. Warnings indicate short gaps, including when adding extra sessions. Rest counts full intervening calendar days before another training effort. Gentle recovery activities are excluded.

## Method and limitations

The planner uses an original heuristic. The largest weighted gap from six on a 0–5 scale determines the focus. For footwork, tension, reading and endurance respectively, boulder weights are 1, 1.35, 1.15 and 0.8. Rope weights are 1, 0.9, 1.1 and 1.4. Edited tasks retain their original category. Home-only tests are proxies. The weekly volume builds across three weeks with a lighter fourth. Recovery and durations are estimates. Stop for pain and get qualified coaching for unfamiliar activities. This is a self-assessment tool without clinical or performance validation.

Design references include Dave MacLeod’s *9 Out of 10 Climbers Make the Same Mistakes* on identifying weaknesses and refining movement, Martin Mobråten and Stian Christophersen’s *The Climbing Bible: Practical Exercises* on isolating skills and varying practice, the [LatticePlan overview](https://latticetraining.com/latticeplan) on goal and facility intake, and [British Mountaineering Council training guidance](https://services.thebmc.co.uk/climb-skills-how-to-start-training) on spacing efforts. No affiliation or proprietary training model.

## Privacy

The app never sends scores, notes or schedules to a server. Data is in localStorage, accessible to the same browser profile and scripts on the same origin. Use separate device profiles for separate people. Storage is unencrypted, without sync or automatic backups. Clearing site data or using the erase control removes the plan. The web host receives ordinary file requests.

## Run and test

Serve this directory over HTTPS or run `python -m http.server 8765 --bind 127.0.0.1` and open http://127.0.0.1:8765/. No runtime dependencies. GitHub Pages can serve the main branch root. Change the cache version in sw.js with each release.

Run `node --test engine.test.mjs` for scheduling checks. The optional `node smoke.cjs` browser test requires Playwright and Edge. Run `node standalone.cjs` to create a desktop-only single-file preview. Its storage is separate from the hosted app.
