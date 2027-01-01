'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { measure, at, summarize, csv } = require('../flight-lab/flight.js');
const example = Object.freeze({ takeoff: 104, landing: 184, fps: 120 });
const close = (a,b) => assert.ok(Math.abs(a-b) < 1e-9, a+' ≠ '+b);

test('a 0.5 second gap has 30 elapsed frame intervals at 60 fps', () => {
  const r = measure({ takeoff: 5, landing: 35, fps: 60 });
  assert.equal(r.frames, 30);
  assert.equal(r.seconds, 0.5);
  close(r.meters, 0.3064578125);
  close(r.inches * 2.54, r.centimeters);
});
test('changing frame origin and capture rate preserves elapsed time', () => {
  const a = measure(example), b = measure({ takeoff: 0, landing: 160, fps: 240 });
  close(a.meters, b.meters);
  assert.ok(b.lowerMeters > a.lowerMeters && b.upperMeters < a.upperMeters);
  close(measure({ takeoff: 0, landing: 60, fps: 59.94 }).seconds, 60/59.94);
});
test('the interval uses one frame on the duration and cannot extend below zero', () => {
  const r = measure(example);
  close(r.lowerMeters, measure({ ...example, takeoff: 105 }).meters);
  close(r.upperMeters, measure({ ...example, landing: 185 }).meters);
  assert.equal(measure({ takeoff: 1, landing: 2, fps: 30 }).lowerMeters, 0);
  assert.ok(r.upperMeters-r.meters > r.meters-r.lowerMeters);
});
test('the trajectory starts and ends at zero with a stationary vertical peak', () => {
  const launch = at(example, 0), end = at(example, 1), peak = at(example, 0.5);
  assert.equal(launch.meters + end.meters, 0);
  close(launch.velocityMps, -end.velocityMps);
  close(peak.meters, measure(example).meters);
  assert.equal(peak.velocityMps, 0);
  close(at(example, 0.2).meters, at(example, 0.8).meters);
  for (const x of [-0.01,1.001,NaN,null]) assert.throws(() => at(example, x), RangeError);
});
test('invalid and missing markers fail before returning a measurement', () => {
  for (const diff of [{takeoff: -1}, {takeoff: null}, {takeoff: 1.5}, {landing:104},
    {landing:0}, {landing:1e21}, {fps:0}, {fps:Infinity}, {fps:NaN}, {fps:'120'}]) {
    assert.throws(() => measure({ ...example, ...diff }), RangeError);
  }
  assert.throws(() => measure(), RangeError);
});
test('the mean uses individual heights, including trials with different capture rates', () => {
  const b = { takeoff: 0, landing: 30, fps: 60 };
  const stats = summarize([example, b]);
  assert.equal(summarize([]), null);
  assert.equal(stats.count, 2);
  close(stats.bestMeters, measure(example).meters);
  close(stats.meanMeters, (measure(example).meters + measure(b).meters)/2);
});
test('CSV includes the inputs, seconds and both units, excluding custom fields', () => {
  const output = csv([{ ...example, notes:'personal', inches:333 }]);
  const [header,row] = output.trim().split('\r\n');
  assert.equal(header.split(',').length,9);
  assert.equal(row.split(',').length,9);
  assert.match(row, /^104,184,120,80,0\.666667,54\.4814,21\.4494,/);
  assert.doesNotMatch(output,/personal|333/);
  assert.throws(() => csv([{ ...example, takeoff:'=1+2' }]), RangeError);
});
