# Contributing to JumpForge

## Try it on your phone

Open [JumpForge](https://antman1976.github.io/app/) and try one task. Can you compare two weeks, correct an earlier jump, or export your results without help?

[Open an issue](https://github.com/Antman1976/app/issues/new/choose) if something gets in the way. Tell us what you tried, what you expected, and what happened instead. Include the browser and device. Issues are public, so use fictional numbers and keep names, personal records, team information, and JSON backups out of reports.

## Work on a change

1. Check [existing issues](https://github.com/Antman1976/app/issues) for related work. For a larger change, describe the user problem first so others can weigh in.
2. Work on a branch in your fork. Run the app locally using the [README instructions](README.md#run-locally).
3. Keep changes focused. Preserve the local storage keys and compatibility with existing JSON backups. Keep personal notes out of the CSV.
4. Run `node --test` and include a test for any changed calculations or backup behavior.
5. Open a pull request against `main`. Explain the change, include the checks you ran, and add a screenshot with fictional data if the layout changed.

Useful contributions include checking the tracker with a screen reader, improving keyboard navigation, testing mobile downloads, and reporting unclear labels.

## Quick check for the tracker

Use an empty browser profile or a separate localhost port. The following measurements are examples.

| Week | Standing (in) | Approach (in) |
| --- | ---: | ---: |
| 1 | 24 | 28.5 |
| 2 | | 29 |
| 3 | 25.25 | 28.75 |

- Save the three entries, add a test note, and reload. The note and both records should be present.
- The chart should show a break in the standing series and an uninterrupted approach line. Standing should be up 1.25 inches. The latest approach is 28.75 inches and the best is 29.
- Export CSV and check for exactly three columns. The week 2 standing field should be empty and the note should be absent.
- Export JSON, edit a test value, then import the JSON. Check that the original measurement and note return.
- Try the same flow at a narrow phone width and with the keyboard. Check that the controls remain visible and reachable.

## Reporting actual use

If you rely on JumpForge in a club, class, or another project, describe which part you use and what would break if it changed. A public project link is helpful when you have permission to share it. No athlete records are needed.

## Check Flight Lab

Open [Flight Lab](https://antman1976.github.io/app/flight-lab/) and add the sample. Change the rate to 240 fps and the landing frame to 264, keeping takeoff at 104. The estimate should stay at 21.45 in, with a narrower timing range. Add that second trial and export the log. The CSV should preserve both sets of markers, both rates and both unit systems.

Useful contributions include checking the slider with a screen reader, sharing examples of confusing frame labels in video editors, and testing CSV downloads on mobile. Include the frame numbers and capture rate in a bug report. Please leave out videos and personal records.
