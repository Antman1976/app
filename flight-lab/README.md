# Flight Lab

[Open the calculator](https://antman1976.github.io/app/flight-lab/) · [Read the source](flight.js) · [Run the tests](../tests/flight.test.js) · [MIT license](../LICENSE)

Flight Lab turns two frame numbers and a fixed capture rate into an estimate of vertical jump height. Use it for a video analysis exercise or reuse the small calculation module in another JavaScript tool. It has no runtime dependencies and does not read video files.

## Use it in Node.js

From the repository root, run this example with Node.js. In a browser, load `flight.js` as a classic script before your own script and call `FlightLab.measure` directly.

```js
const { measure, at, summarize, csv } = require('./flight-lab/flight.js');
const slow = { takeoff: 104, landing: 184, fps: 120 };
const fast = { takeoff: 104, landing: 264, fps: 240 };

console.log(measure(slow).inches.toFixed(2));        // 21.45
console.log(at(slow, 0.5).velocityMps);             // 0
console.log(summarize([slow, fast]).count);         // 2
console.log(csv([slow, fast]));                     // Header and two results
```

Both examples represent the same duration. Compare their bounds in the last two CSV columns. Doubling the capture rate halves the time represented by one frame. Run `node --test tests/flight.test.js` to check the calculations.

## Mark the frames

1. Use a constant-rate clip with its original frames. Check the recording rate, especially if a player shows slow-motion playback at a different speed.
2. Record the first frame with both feet off the ground and the first frame with ground contact again. Use the same frame numbering convention for both.
3. Enter the two markers and frame rate. Inspect the curve, select **Add trial** and export your log before closing or reloading the tab. The calculator keeps no persistent records.

## JavaScript interface

Each input is an object with nonnegative safe integer frame numbers `takeoff` and `landing`, and a numeric `fps` from 1 through 1,000,000. Fractional rates are valid. Landing must follow takeoff. The calculator flags jumps longer than two seconds to catch input mistakes. The independent module supports longer intervals.

| Function | Returned values |
| --- | --- |
| `measure(input)` | Input markers and rate, elapsed `frames`, `seconds`, rise in `meters`, `inches` and `centimeters`, plus `lowerMeters` and `upperMeters` for one frame either way. |
| `at(input, fraction)` | Elapsed `seconds`, displacement in `meters` and vertical `velocityMps` at a fraction from 0 to 1. Positive velocity points up. |
| `summarize(inputs)` | `count`, `meanMeters` and `bestMeters`, or `null` for an empty array. |
| `csv(inputs)` | A CSV string with headers, original markers, timing, both height units and timing bounds in centimeters. Extra properties are excluded. |

## Model and limitations

Let T be the difference in frame numbers divided by the capture rate. Assuming constant gravity and equal center-of-mass heights at takeoff and landing, initial vertical speed is gT/2. The peak occurs halfway through the flight, so rise above takeoff is gT²/8.

The two markers each follow their event by less than one frame interval. Subtracting these delays changes the measured duration by at most one frame. The bounds evaluate the equation at the two endpoints. They describe frame resolution alone. They do not account for different posture at landing, incorrectly marked frames, dropped frames or variable-rate recording.

The model estimates center-of-mass rise from takeoff. Keep the results separate from reach-based measurements. The software has numerical tests, and has not been validated against a force plate.

- [Review of jump height equations in Sports Medicine](https://doi.org/10.1007/s40279-024-02098-x)
- [NIST standard acceleration of gravity](https://physics.nist.gov/cgi-bin/cuu/Value?gn=)

To reuse the module, keep the [MIT copyright and permission notice](../LICENSE). If you run into a problem, [report it](https://github.com/Antman1976/app/issues/new/choose) with fictional markers and your expected result.
