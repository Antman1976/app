const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');

// Load the static scripts in page order without starting the browser UI.
const app = vm.createContext({ document: { addEventListener() {} } });
for (const file of ['tracker.js', 'app.js']) {
  vm.runInContext(readFileSync(join(__dirname, '..', file), 'utf8'), app, { filename: file });
}

function backup() {
  return {
    ui: { activeView: 'tracker', activeWeek: 4, activeDay: 2, browseWeek: 1, browseDay: 0 },
    tracker: { 4: { standingVertical: '24.5', approachJump: '', notes: 'Week four' } },
    notes: { '4|2': { note: 'Session A', readiness: '8' } },
    checks: { '4|2|0': true },
    maxes: { backSquat: '215' },
    settings: { startDate: '', autoFollow: true }
  };
}

test('accepts the existing six-part backup and preserves all log fields', () => {
  const original = backup();
  assert.equal(JSON.stringify(app.parseBackup(JSON.stringify(original))), JSON.stringify(original));
});

test('rejects an unrelated file, invalid week, or malformed tracker before import', () => {
  for (const invalid of [
    {}, null, { ...backup(), tracker: [] }, { ...backup(), tracker: { 25: {} } },
    { ...backup(), ui: { ...backup().ui, activeWeek: 0 } },
    { ...backup(), ui: { ...backup().ui, activeView: 'other' } },
    { ...backup(), tracker: { 4: null } }
  ]) assert.throws(() => app.parseBackup(JSON.stringify(invalid)));
  assert.throws(() => app.parseBackup('Week,Standing,Approach'));
});

test('renders a workout, weekly overview and exercise details for every scheduled day', () => {
  for (let w = 1; w <= 24; w++) {
    const week = app.weekObj(w);
    assert.equal(week.week, w);
    assert.equal(week.days.length, 6);
    for (let d = 0; d < week.days.length; d++) {
      vm.runInContext(`state.activeWeek = state.browseWeek = ${w}; state.activeDay = state.browseDay = ${d}`, app);
      const day = app.dayObj(w, d);
      assert.ok(day.exercises.length > 0);
      const today = app.renderToday();
      assert.equal((today.match(/data-check=/g) || []).length, day.exercises.length);
      assert.match(app.renderProgram(), /Program browser/);
      assert.ok(app.renderHome().includes(day.exercises[0].name));
      for (const exercise of day.exercises) assert.ok(app.exerciseMeta(exercise));
    }
  }
});

test('session notes display punctuation as text', () => {
  assert.equal(app.escapeText('Jump < 23 & "notes"'), 'Jump &lt; 23 &amp; &quot;notes&quot;');
});
