/** Flight Lab | MIT license, see ../LICENSE. No DOM or storage dependencies. */
const FlightLab = (() => {
  'use strict';

  const gravity = 9.80665; // Standard gravity, m/s²
  const height = seconds => gravity * seconds * seconds / 8;

  // Use the first frame after each event. Each event lags the real instant
  // by 0..1 frame, so the difference can be off by up to one frame total.
  function measure({ takeoff, landing, fps } = {}) {
    if (!Number.isSafeInteger(takeoff) || !Number.isSafeInteger(landing) ||
        takeoff < 0 || landing < 0) {
      throw new RangeError('Enter two whole frame numbers starting at zero or higher.');
    }
    if (landing <= takeoff) {
      throw new RangeError('The landing frame must come after takeoff.');
    }
    if (!Number.isFinite(fps) || fps < 1 || fps > 1000000) {
      throw new RangeError('Enter a capture rate between 1 and 1,000,000 fps.');
    }

    const frames = landing - takeoff;
    const seconds = frames / fps;
    const meters = height(seconds);
    return {
      takeoff, landing, fps, frames, seconds, meters,
      inches: meters / 0.0254,
      centimeters: meters * 100,
      lowerMeters: height((frames - 1) / fps),
      upperMeters: height((frames + 1) / fps)
    };
  }

  // Fraction of the interval, from 0 (takeoff) to 1 (landing).
  function at(input, fraction) {
    if (!Number.isFinite(fraction) || fraction < 0 || fraction > 1) {
      throw new RangeError('Use a fraction from 0 to 1.');
    }
    const { seconds, meters } = measure(input);
    return {
      seconds: fraction * seconds,
      meters: 4 * meters * fraction * (1 - fraction),
      velocityMps: gravity * seconds * (0.5 - fraction)
    };
  }

  function summarize(trials) {
    if (!trials.length) return null;
    let sum = 0, best = 0;
    for (const input of trials) {
      const { meters } = measure(input);
      sum += meters;
      best = Math.max(best, meters);
    }
    return { count: trials.length, meanMeters: sum / trials.length, bestMeters: best };
  }

  function csv(trials) {
    const header = 'takeoff_frame,landing_frame,capture_fps,elapsed_frames,seconds,height_cm,height_in,lower_cm,upper_cm';
    const lines = trials.map(input => {
      // Recalculate from numeric inputs. Ignore any extra properties or stale outputs.
      const r = measure(input);
      return [r.takeoff, r.landing, r.fps, r.frames, r.seconds.toFixed(6),
        r.centimeters.toFixed(4), r.inches.toFixed(4),
        (r.lowerMeters * 100).toFixed(4), (r.upperMeters * 100).toFixed(4)].join(',');
    });
    return [header, ...lines].join('\r\n') + '\r\n';
  }

  return Object.freeze({ measure, at, summarize, csv, gravity });
})();

if (typeof module !== 'undefined') module.exports = FlightLab;
