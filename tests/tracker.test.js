const { test } = require('node:test');
const assert = require('node:assert/strict');
const { measurements, summarize, csv, axis, chart, render } = require('../tracker.js');

test('an empty log does not show pretend data or an export button', () => {
  assert.deepEqual(measurements({}), []);
  assert.equal(summarize([], 'standing'), null);
  assert.doesNotMatch(render({}, 1), /jump-chart|downloadJumps/);
});

test('older backups use strings, and weeks are ordered numerically', () => {
  const rows = measurements({
    11: { approachJump: '29.5' },
    2: { standingVertical: '24.75', approachJump: 28 },
    1: { notes: 'Skipped both jumps' },
    4: { standingVertical: '', approachJump: null }
  });
  assert.deepEqual(rows, [
    { week: 2, standing: 24.75, approach: 28 },
    { week: 11, standing: null, approach: 29.5 }
  ]);
  assert.match(render({ 1: { notes: 'Day off' } }, 1), /Review week 1/);
});

test('invalid readings and out-of-program weeks are not measurements', () => {
  const rows = measurements({
    0: { standingVertical: 24 },
    1: { standingVertical: 0, approachJump: -1 },
    2: { standingVertical: 'Infinity', approachJump: 'unknown' },
    3: { standingVertical: true, approachJump: ['20'] },
    24: { standingVertical: '22.5' },
    25: { approachJump: 26 }
  });
  assert.deepEqual(rows, [{ week: 24, standing: 22.5, approach: null }]);
});

test('each jump uses its own first, latest and best measurement', () => {
  const rows = measurements({
    1: { standingVertical: 28.1 },
    3: { approachJump: 31, standingVertical: 27.9 },
    7: { approachJump: 32.25 },
    9: { sleep: '7' }
  });
  assert.deepEqual(summarize(rows, 'standing'), {
    firstWeek: 1, lastWeek: 3, latest: 27.9, best: 28.1, change: -0.2
  });
  assert.deepEqual(summarize(rows, 'approach'), {
    firstWeek: 3, lastWeek: 7, latest: 32.25, best: 32.25, change: 1.25
  });
});

test('one reading is a baseline, not zero change', () => {
  const rows = measurements({ 9: { approachJump: '30' } });
  assert.equal(summarize(rows, 'approach').change, null);
  assert.equal(summarize(rows, 'standing'), null);
  assert.doesNotMatch(chart(rows), /NaN|Infinity|undefined/);
  assert.match(chart(rows), /W9</);
});

test('a flat series has a usable scale and a zero change', () => {
  const rows = measurements({ 1: { standingVertical: '24.5' }, 2: { standingVertical: 24.5 } });
  const { bottom, top } = axis(rows);
  assert.ok(bottom < 24.5 && top > 24.5);
  assert.equal(summarize(rows, 'standing').change, 0);
});

test('a skipped week breaks only the affected line', () => {
  const rows = measurements({
    1: { standingVertical: 22, approachJump: 26 },
    2: { approachJump: 27 },
    3: { standingVertical: 24, approachJump: 28 },
    6: { standingVertical: 24, approachJump: 28 }
  });
  const [, standing, approach] = chart(rows).split(/<g class="jump-line [^"]+">/);
  assert.equal((standing.match(/<circle/g) || []).length, 3);
  assert.doesNotMatch(standing, /<line /);
  assert.equal((approach.match(/<line /g) || []).length, 2);
});

test('24 weeks, including decimals, fit the chart axes', () => {
  const tracker = {};
  for (let i = 1; i <= 24; i++) {
    tracker[i] = { standingVertical: 20.1 + 0.25 * i, approachJump: 24.5 + 0.4 * i };
  }
  const rows = measurements(tracker);
  const { top, bottom } = axis(rows);
  assert.ok(rows.every(row => row.standing >= bottom && row.approach <= top));
  const svg = chart(rows);
  assert.match(svg, /W1</);
  assert.match(svg, /W24</);
  assert.doesNotMatch(svg, /NaN|Infinity|undefined/);
});

test('CSV includes only week numbers and heights, leaving gaps blank', () => {
  const rows = measurements({
    1: { standingVertical: '22.50', sleep: 7, bodyweight: 160, notes: 'Private' },
    2: { readiness: 7, notes: 'Off' },
    4: { approachJump: '28.25', legFeel: 6, notes: 'Personal' }
  });
  assert.equal(csv(rows), 'Week,Standing (in),Approach (in)\r\n1,22.5,\r\n4,,28.25\r\n');
});

test('log notes and free text are kept out of generated markup', () => {
  const html = render({ 1: { standingVertical: 'not a number', notes: 'My private text' } }, 1);
  assert.doesNotMatch(html, /My private text|not a number/);
});
