# JumpForge

JumpForge is a browser app for athletes who want to compare their standing vertical and approach jump across a 24-week training program. Check off a session at the gym, record a weekly measurement, and see which jump is improving.

[Open JumpForge](https://antman1976.github.io/app/) · [Share feedback](https://github.com/Antman1976/app/issues/new/choose) · [Contribute](CONTRIBUTING.md)

<p align="center">
  <img src="docs/workout.png" width="42%" alt="JumpForge home screen with Tuesday's workout, completed exercises, and personal bests">
  &nbsp;
  <img src="docs/jump-progress.png" width="42%" alt="Eight sample weeks of standing and approach jumps plotted in inches, above the weekly log">
</p>

*Both screenshots use fictional training data.*

## Try the tracker

1. Open **Tracker** and choose **Week 1**. Enter a standing vertical, an approach jump, or both in inches. Tap **Save week 1**.
2. Choose another week and record your next measurement. Each jump has its own starting point, latest result, and personal best.
3. Use **Saved weeks → View** to check or correct an earlier entry. The chart leaves a gap wherever a measurement is missing.
4. Choose **Export CSV** for a spreadsheet with just the week number and jump heights. Only weeks with a measured jump are included.

For example, if you log a 24-inch standing jump in week 1 and a 26-inch jump in week 3, the change is **+2 inches**. Week 2 stays blank. Your approach jump can start in a different week.

## Estimate a jump from video frames

Open [Flight Lab](https://antman1976.github.io/app/flight-lab/) from the tracker or use the [standalone JavaScript module](flight-lab/README.md). Enter the original capture rate and two frame numbers from your own video player. Move the time slider to inspect the modeled flight, compare attempts, then export the trial log. The video stays on your device.

The example uses frames 104 and 184 at 120 fps. The estimated rise is 21.45 inches. Changing the duration by one frame either way gives 20.92 to 21.99 inches. The model assumes the same center-of-mass height at takeoff and landing. It measures a different quantity than a jump-touch test, so Flight Lab keeps the trial log separate from your weekly records.

## Workouts and backups

- **Home** shows today's session, completion counts, and both jump records.
- **Program** lets you browse six training blocks without changing the week you're logging.
- **Today** has exercise details, checkboxes, and a place for session notes.
- **Settings** has the calendar, training maxes, and full JSON backup controls.

JumpForge stores your entries in this browser's local storage. It has no account system, analytics, or server for workout records. Clearing site data or switching devices can leave you without access to those records.

**Keep the JSON backup private.** It includes notes, recovery fields, bodyweight, workouts, and settings. Export it before switching browsers or devices. Importing a backup replaces the local records after confirmation. A CSV contains jump measurements only and cannot restore the app.

## Run locally

Use Python 3 from the repository root. There is no build step or package install.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [localhost:8000](http://localhost:8000/). Local testing uses separate browser storage from the hosted app.

## Development

Run the tests with Node.js 20 or newer.

```sh
node --test
```

The workout schedule and browser controls live in [app.js](app.js). The measurement calculations, graph, and CSV export live in [tracker.js](tracker.js). See [Contributing](CONTRIBUTING.md) for a short manual test and ways to help.

## Use the jump calculations in another project

The measurement and summary functions in `tracker.js` run in Node.js without a browser or third-party packages. Use week numbers from 1 to 24 as keys and heights in inches. Leave a field out when a jump was not measured.

```js
const { measurements, summarize, csv } = require('./tracker.js');

const rows = measurements({
  1: { standingVertical: 24, approachJump: 28.5 },
  2: { approachJump: 29 },
  3: { standingVertical: 25.25, approachJump: 28.75 }
});

console.log(summarize(rows, 'standing').change); // 1.25
console.log(summarize(rows, 'approach').best);   // 29
console.log(csv(rows));                          // Week 2 has an empty standing field
```

A summary is `null` when no height is available for that jump. With one measurement, the summary has a best value and a `null` change. If you adapt these functions for another tool, [share your use case](https://github.com/Antman1976/app/issues/new/choose) so future changes can take it into account.

## License

JumpForge is available under the [MIT License](LICENSE). If you reuse the software, keep the copyright and permission notice with it.
