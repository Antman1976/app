(() => {
  'use strict';
  const el = id => document.getElementById(id);
  const trials = [];
  const rates = document.querySelectorAll('[data-rate]');
  const switches = document.querySelectorAll('[data-unit]');
  let unit = 'in';
  let current = null;
  const format = meters => (meters / (unit === 'in' ? 0.0254 : 0.01)).toFixed(2);
  const length = meters => format(meters) + ' ' + unit;

  function inspect() {
    if (!current) return;
    const t = el('scrub').valueAsNumber / 100;
    const point = FlightLab.at(current, t);
    const x = 20 + 420*t, y = 135 - 480*t*(1-t);
    el('dot').setAttribute('transform', 'translate(' + x + ' ' + y + ')');
    el('guide').setAttribute('d', 'M' + x + ' ' + y + 'V135');
    el('when').textContent = point.seconds.toFixed(3) + ' s';
    el('rise').textContent = length(point.meters);
    el('speed').textContent = point.velocityMps.toFixed(2) + ' m/s';
    el('scrub').setAttribute('aria-valuetext', ['when','rise','speed'].map(id => el(id).textContent).join(', '));
  }

  function read() {
    const fps = el('fps').valueAsNumber;
    const takeoff = el('takeoff').valueAsNumber;
    const landing = el('landing').valueAsNumber;
    rates.forEach(b => b.setAttribute('aria-pressed', Number(b.dataset.rate) === fps));
    switches.forEach(b => b.setAttribute('aria-pressed', b.dataset.unit === unit));
    el('unit').textContent = unit;
    el('mode').hidden = !(fps === 120 && takeoff === 104 && landing === 184);
    let error = '';
    try {
      current = FlightLab.measure({ takeoff, landing, fps });
      if (current.seconds > 2) {
        error = 'More than two seconds in the air. Check the frame numbers and original recording rate.';
        current = null;
      }
    } catch (e) {
      current = null;
      error = e.message;
    }
    el('error').textContent = error;
    el('error').hidden = !error;
    el('add').disabled = !current;
    el('height').textContent = current ? format(current.meters) : '—';
    el('interval').textContent = current
      ? current.frames + (current.frames === 1 ? ' interval' : ' intervals') + ' · ' +
        current.seconds.toFixed(3) + ' s in the air' : '';
    el('empty').hidden = !!current;
    el('trace').hidden = !current;
    el('rangeNote').hidden = !current;
    if (!current) return;
    el('rangeNote').innerHTML = '<strong>One frame either way</strong> gives ' +
      length(current.lowerMeters) + ' to ' + length(current.upperMeters) +
      '. This assumes equal body center-of-mass height at takeoff and landing. Posture can shift the estimate beyond this range.';
    inspect();
  }

  function log() {
    const stats = FlightLab.summarize(trials);
    el('results').hidden = !stats;
    el('export').disabled = !stats;
    el('stats').textContent = stats
      ? stats.count + (stats.count === 1 ? ' trial' : ' trials') + ' · Mean ' +
        length(stats.meanMeters) + ' · Best ' + length(stats.bestMeters)
      : 'Add a trial to compare jumps.';
    el('entries').textContent = '';
    trials.forEach((trial, index) => {
      const row = el('entries').insertRow();
      const values = [trial.takeoff + ' → ' + trial.landing, trial.fps,
        trial.seconds.toFixed(3) + ' s', length(trial.meters)];
      for (const value of values) row.insertCell().textContent = value;
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.textContent = '×';
      remove.setAttribute('aria-label', 'Remove trial ' + (index+1));
      remove.onclick = () => {
        trials.splice(index, 1);
        log();
        const buttons = el('entries').querySelectorAll('button');
        (buttons[Math.min(index, buttons.length-1)] || el('takeoff')).focus();
      };
      row.insertCell().appendChild(remove);
    });
  }

  el('markers').oninput = read;
  el('markers').onsubmit = event => {
    event.preventDefault();
    read();
    if (!current) return;
    trials.push(current);
    log();
    el('results').scrollIntoView({ block:'nearest' });
  };
  el('scrub').oninput = inspect;
  el('example').onclick = () => {
    el('markers').reset();
    el('scrub').value = 50;
    read();
  };
  rates.forEach(b => b.onclick = () => {
    el('fps').value = b.dataset.rate;
    read();
  });
  switches.forEach(b => b.onclick = () => {
    unit = b.dataset.unit;
    read();
    log();
  });
  el('export').onclick = () => {
    if (!trials.length) return;
    const file = new Blob([FlightLab.csv(trials)], { type: 'text/csv;charset=utf-8' });
    const link = document.createElement('a');
    link.download = 'flight-lab-trials.csv';
    link.href = URL.createObjectURL(file);
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  };
  read();
  log();
})();
