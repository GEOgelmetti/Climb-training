# Crux · Climb training

[**Open the climbing app**](https://geogelmetti.github.io/Climb-training/)

Use this link on your phone or computer. You can start training without installing any developer tools.

[Set up the shared app with individual Strava accounts](STRAVA.md) · [Single-owner watch service](SYNC.md)

For a group, deploy the repository root to Cloudflare once. Share the resulting workers.dev address. Each athlete signs in with their own Strava account. The GitHub Pages link above remains a separate local planner.

An installable, offline-capable climbing planner for adult recreational climbers. Open the hosted app in Safari on iPhone or Chrome on Android and choose **Add to Home Screen**. Install before creating a plan because browser and standalone storage can differ.

## Custom plans

1. Select **+ New plan → Custom**, enter a name, start date and length in days, then divide the time between named blocks. Select a block above the calendar to jump to its dates.
2. Select a calendar date and choose **New session** or **New test**. A day can hold several entries. Rename, remove or reorder the default Warm-up, Main and Cool-down sections. Each exercise has a description, sets, reps per set, and separate rest periods between reps and sets. Choose weight, seconds per rep, French grade or reps only.
3. **Save & schedule** saves independent copies of the exercises, sections and session or test to your Library. You can also save to the Library alone. Tests and sessions share exercises and sections. Use **My plans** to switch schedules or **Reuse plan** to copy a plan to new dates without carrying over the results.
4. Open an entry and select **Copy**, then choose a date and **Paste**. For a series choose **Repeat**, the interval, last date, percentage and sections to change. Select **Volume** to adjust either sets or reps per set, or **Intensity** to adjust weight, time per rep or French grade. Check the preview and recovery warnings before adding the dates. Each copy can be changed independently.
5. Open today's session and choose **Play**. Start each section and exercise. Timed repetitions and recovery count down automatically. For untimed work, tap **Start recovery** when ready. Check the target on the left and enter what you did on the right. You can pause and resume.

## Completed calendar

Open a planned session and choose **Edit sets, reps & intensity** to define targets. Use **Register as done** or complete an exercise in the player to review individual reps. Each row starts at its target. Untick missed reps or change a single weight, time or French grade. The completion percentage updates when you tick or untick a rep. You can also enter your own success score. Use **Edit actuals** to make corrections later.

In **Logbook**, select a date or choose **Add unplanned session**. Pick **Saved session** for a copy or **New session** to start from scratch. Unplanned entries stay out of shared schedules.

Volume rounds to whole sets or reps with a minimum of one. For example, increasing four sets of eight reps at 20 kg by 50% gives six sets of eight, four sets of twelve, or four sets of eight at 30 kg, depending on your selection. Each repeat is calculated from the original values before rounding.

Weight and time use the initial value multiplied by (1 + percentage / 100) raised to the repeat number, rounded to two decimals. A negative percentage reduces intensity. French grades are ordinal. The adjustable default moves one grade step per five accumulated percentage points, so two +3% repeats take 6a to 6a+. This is a planning convention. Review targets yourself before training. Recovery is unchanged.

## Managing and sharing plans

Open **My plans** to manage the active schedule or any saved plan.

- **Recreate** makes a fresh, editable custom copy on a new start date. **Delete** permanently removes the selected plan, its results and linked recordings after confirmation. The shared exercise library remains.
- **Share / export** previews the schedule before downloading a Crux JSON file or using the device share sheet when available. It includes names, locations, dates, instructions and training targets. Check free text for personal information. Logs, assessment profiles, heart rates and results are excluded. Entries outside the plan dates are omitted.
- **Import plan** validates the JSON and lets you choose a new title and start date. Imported plans are custom schedules. No account or upload is needed. The file is for sharing a program, not backing up your logbook.

## Watches and Strava

Open **Logbook → Automatic sync** to pair your [personal sync service](SYNC.md). Once configured, it imports recent activity summaries. Crux links clear matches to completed workouts and lets you choose between ambiguous matches. You can also use local files and compatible Bluetooth heart rate broadcasts.

- Start a session and select **Connect heart rate** in a browser with Web Bluetooth support. Enable Bluetooth heart rate broadcasting on your watch. Support varies by device and browser. Keep the screen on. Use Save & pause or advance an exercise to save readings. A recording with two or more readings can be downloaded from session details as TCX. Duration spans the first and last reading, including gaps. Distance and calorie values are zero placeholders.
- Import a single recorded activity from an unzipped FIT, TCX or timestamped GPX file up to 25 MB. Attach its summary to a matching day or save a separate entry. Crux keeps summary metrics locally and discards GPS tracks. GPX duration is elapsed time. TCX uses lap duration where available.
- **Watch workout** in session details exports a generic Garmin FIT workout for compatible devices. Timed reps become timed steps. Other sets advance manually with details in the step notes. The exporter limits files to 50 steps. Support for generic workouts and notes varies. For Suunto, [create a structured workout in Suunto App](https://www.suunto.com/Support/faq-articles/suunto-app/how-can-i-create-structured-workouts-with-suunto-app/) from the displayed steps.
- Upload actual recordings at [Strava file upload](https://www.strava.com/upload/select) or set up [Garmin to Strava](https://support.strava.com/en-us/articles/15401903-garmin-and-strava) or [Suunto to Strava](https://support.strava.com/en-us/articles/15401781-suunto-app-and-strava) using those services. Avoid duplicate uploads.

## Assessment-based plans

Choose **+ New plan → Automatic** and select your goal, experience, grade, wall access and equipment. For a hangboard assessment select **Hangboard / fingerboard** and confirm readiness if applicable. Choose **Save test for later** between tests and **Continue test** to resume. Use recent results or test when fresh. Pick 1–12 calendar months, 1–5 training days and up to 3 optional sessions per week, with seven days total. Preview before replacing a schedule. Completed sessions stay in the logbook.

Choose a date to add an optional workout. Open a session and use **Edit or move** to change its date, exercises, duration or suggested recovery. Desktop users can also drag a session. Warnings indicate short gaps, including when adding extra sessions. Rest counts full intervening calendar days before another training effort. Gentle recovery activities are excluded.

## Method and limitations

### Hangboard assessment

The app is intended for adults. Specific hangboard work requires a familiar, pain-free adult who selected Regular or Experienced. Use the same two-handed grip, edge, support and warm-up when comparing results. This is a submaximal field check. Avoid maximal attempts and stop with a margin. If injured, pause and consult a qualified professional.

1. Record a controlled hold up to 10 seconds, with estimated seconds remaining. Total measured load equals body mass plus added weight or minus assistance. The app displays it relative to body mass. Feet-supported results retain the setup without inventing a force. A prior weighted result never causes automatic added weight.
2. On another rested day record up to six clean 7-second hangs separated by 3 seconds, with more foot assistance. Record support and foot position. Stop with one repetition left. Differences in assistance can change the count, so compare only matched setups.
3. Check transfer to the wall with tension and endurance tasks specific to the discipline. Climbers without hangboard access or readiness get four movement and climbing checks if a surface is available. Home-only plans skip wall testing.
4. Use **Plan → Edit test** to repeat the checks. Starting a replacement plan keeps completed sessions and archives prior hangboard baselines by plan start date.

### Decisions and progression

These are conservative programming choices, without validated grade predictions or laboratory force estimates.

- Less than seven controlled seconds or less than two seconds spare pauses hangboard programming. Shorter-than-target holds or fewer than three clean repeats favour short controlled holds. Three to four repeats prioritise repeat capacity. Higher counts allow the goal and wall results to guide emphasis. No external load is added automatically.
- The planner uses recorded edge, grip, support, duration and repeat count. Sets and moves vary with experience, test performance and week. The second week switches emphasis when appropriate. For climbers with both boards and a wall, the third week emphasises transfer. Light weeks omit dedicated hangs. Reassess when fresh and use the same test conditions.
- Board work uses a selected board and angle, feet on, with fixed benchmarks and fresh sequences. Bouldering favours short problems and long rests. Rope goals favour linked moves, planned rests and actual rope climbing when available. Skills are integrated into laps, strength work or circuits. Optional sessions exclude dedicated hangs.
- Wall checks weight the gap from six for footwork, tension, reading and endurance by 1, 1.35, 1.15 and 0.8 for bouldering or 1, 0.9, 1.1 and 1.4 for ropes. These scores select movement cues, not a population ranking.

### Reading behind the design

- Dave MacLeod, *9 Out of 10 Climbers Make the Same Mistakes*, sections on fingerboarding, system boards, endurance activities and recovery. This informed keeping finger work complementary to climbing, changing styles and rotating between familiar and unfamiliar movements.
- Martin Mobråten and Stian Christophersen, *The Climbing Bible: Practical Exercises*, “Strong Feet” and the deadhang, unloading and repeater sections (pp. 34 and 121–125). These informed toe tension drills, recording assistance and maintaining a time reserve. The app uses shorter, non-failure versions.
- [Finger test validity in 307 climbers](https://pubmed.ncbi.nlm.nih.gov/39754511/) motivated separating strength and intermittent capacity. A sustained hang alone can reflect strength strongly.
- [Devise et al., 2022](https://doi.org/10.3389/fspor.2022.862782) compared different force-controlled training intensities in experienced climbers. The results support separating the aims of short and intermittent work. Percent body weight in this app is distinct from percent maximal finger force.
- [Systematic review and meta-analysis](https://pubmed.ncbi.nlm.nih.gov/36636194/) and [10-week hangboard study](https://pubmed.ncbi.nlm.nih.gov/35571743/) informed the combination of climbing, interval work and resistance exercises. Test improvements may not transfer directly to harder climbs.
- [Five-week randomized climbing study](https://pmc.ncbi.nlm.nih.gov/articles/PMC11230541/) included a Kilter Board progression using repeated problems and new challenges. Its design informed the board rotation. The exact calendar here has not been evaluated in a trial.
- [LatticePlan overview](https://latticetraining.com/latticeplan) and [British Mountaineering Council guidance](https://services.thebmc.co.uk/climb-skills-how-to-start-training) informed onboarding and recovery reminders. No affiliation.

## Privacy

Scores, notes and schedules stay in localStorage, accessible to the same browser profile and scripts on the same origin. Use separate device profiles for separate people. Storage is unencrypted, without automatic backups. Clearing site data removes the plan. The web host receives ordinary file requests. Optional watch sync keeps provider credentials and recent summaries in your personal Cloudflare service. The browser stores its pairing key. See [sync and disconnection instructions](SYNC.md).

## Local development and tests

For local development, run `python -m http.server 8765 --bind 127.0.0.1` from this directory. Keep the terminal open and visit `http://127.0.0.1:8765/` on that same computer. On another device, use the [live app](https://geogelmetti.github.io/Climb-training/). Local and hosted versions store plans separately.

GitHub Pages serves the main branch root. Change the cache version in sw.js with each app release.

Run `node --test engine.test.mjs backend/worker.test.mjs` for scheduling and sync checks. The optional `node smoke.cjs` browser test requires Playwright and Edge. Run `node standalone.cjs` to create a desktop-only single-file preview. Its storage is separate from the hosted app.
