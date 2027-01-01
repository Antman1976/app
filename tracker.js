// The tracker uses the original 24-week, one-record-per-week backup format.
// Keep calculations independent of the DOM so they can be used by other tools.
const JumpTracker = (() => {
  'use strict';

  const metrics = [
    { key: 'standingVertical', label: 'Standing', style: 'standing' },
    { key: 'approachJump', label: 'Approach', style: 'approach' }
  ];

  function height(value) {
    if (typeof value !== 'string' && typeof value !== 'number') return null;
    const n = Number(value);
    return Number.isFinite(n) && n > 0 ? n : null;
  }

  function measurements(tracker) {
    const rows = [];
    for (let week = 1; week <= 24; week++) {
      const entry = tracker[week];
      if (!entry) continue;
      const standing = height(entry.standingVertical);
      const approach = height(entry.approachJump);
      if (standing !== null || approach !== null) rows.push({ week, standing, approach });
    }
    return rows;
  }

  function summarize(rows, field) {
    const points = rows.filter(row => row[field] !== null);
    if (!points.length) return null;
    const first = points[0];
    const last = points[points.length - 1];
    return {
      firstWeek: first.week,
      lastWeek: last.week,
      latest: last[field],
      best: Math.max(...points.map(point => point[field])),
      change: points.length === 1 ? null : Number((last[field] - first[field]).toFixed(2))
    };
  }

  // Use an allowlist. The full backup includes free text and personal data.
  function csv(rows) {
    const lines = rows.map(row => [row.week, row.standing, row.approach].join(','));
    return ['Week,Standing (in),Approach (in)', ...lines, ''].join('\r\n');
  }

  function axis(rows) {
    const values = rows.flatMap(row => [row.standing, row.approach]).filter(n => n !== null);
    const high = Math.max(...values);
    const low = Math.min(...values);
    const rough = Math.max(0.5, (high - low) / 4);
    const unit = 10 ** Math.floor(Math.log10(rough));
    const step = [1, 2, 2.5, 3, 4, 5, 10].find(m => m * unit >= rough) * unit;
    const bottom = Math.max(0, Math.floor(((low + high) / 2) / step) * step - 2 * step);
    const top = Math.max(bottom + 4 * step, Math.ceil(high / step) * step);
    const ticks = Array.from({ length: Math.round((top - bottom) / step) + 1 },
      (_, i) => bottom + step * i);
    return { bottom, top, ticks };
  }

  function chart(rows) {
    const { bottom, top, ticks } = axis(rows);
    const first = rows[0].week;
    const last = rows[rows.length - 1].week;
    const x = w => last === first ? 177 : 28 + 292 * (w - first) / (last - first);
    const y = n => 12 + 112 * (top - n) / (top - bottom);
    const grid = ticks.map(n =>
      `<line x1="28" x2="320" y1="${y(n)}" y2="${y(n)}" class="grid-line"/>
       <text x="21" y="${y(n) + 3}" text-anchor="end">${n}</text>`
    ).join('');
    const intervals = Math.min(last - first, 5);
    const labels = Array.from({ length: intervals + 1 }, (_, i) => {
      const week = first + Math.round(i * (last - first) / (intervals || 1));
      return `<text x="${x(week)}" y="144" text-anchor="middle">W${week}</text>`;
    }).join('');
    const lines = metrics.map(({style, label}) => {
      let previous;
      const marks = rows.map(row => {
        if (row[style] === null) return '';
        const cx = x(row.week);
        const cy = y(row[style]);
        // Break the line across missed measurements rather than inventing a value.
        const segment = previous && previous.week + 1 === row.week
          ? `<line x1="${x(previous.week)}" y1="${y(previous[style])}" x2="${cx}" y2="${cy}"/>`
          : '';
        previous = row;
        const title = `<title>Week ${row.week}, ${label} ${row[style]} in</title>`;
        const marker = style === 'standing'
          ? `<circle cx="${cx}" cy="${cy}" r="3.5">${title}</circle>`
          : `<rect x="${cx - 2.7}" y="${cy - 2.7}" width="5.4" height="5.4"
               transform="rotate(45 ${cx} ${cy})">${title}</rect>`;
        return segment + marker;
      }).join('');
      return `<g class="jump-line ${style}">${marks}</g>`;
    }).join('');
    return `<svg class="jump-chart" viewBox="0 0 340 152" role="img"
               aria-label="Jump heights in inches by week. Exact measurements are in Saved weeks.">
              ${grid}${labels}${lines}</svg>`;
  }

  function summary(rows, metric) {
    const stats = summarize(rows, metric.style);
    const { label, style } = metric;
    let details = '<span class="jump-number">No data</span>';
    if (stats) {
      const { firstWeek, lastWeek, latest, best, change } = stats;
      const delta = change === null ? 'First entry'
        : `${change > 0 ? '+' : ''}${change} in since W${firstWeek}`;
      details = `<span class="jump-number">${latest} <small>in</small></span>
        <span class="jump-delta">${delta}</span>
        <span class="jump-best">Best ${best} in</span>`;
      return `<div class="${style}"><span class="jump-label">${label} · W${lastWeek}</span>${details}</div>`;
    }
    return `<div class="${style}"><span class="jump-label">${label}</span>${details}</div>`;
  }

  function trends(rows) {
    if (!rows.length) {
      return `<section class="panel section trend-panel">
        <h3>Jump progress</h3>
        <p class="muted">Save a standing or approach jump to start your chart. You can record each jump separately.</p>
      </section>`;
    }
    return `<section class="panel section trend-panel">
      <div class="trend-heading">
        <h3>Jump progress</h3>
        <button type="button" id="downloadJumps" aria-label="Export jump heights only as CSV">
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2v10m-4-4 4 4 4-4M3 13v4h14v-4"/></svg>
          Export CSV
        </button>
      </div>
      <div class="jump-summary">${metrics.map(m => summary(rows, m)).join('')}</div>
      ${chart(rows)}
      <p class="chart-note">CSV includes week and jump heights only.</p>
    </section>`;
  }

  function history(tracker) {
    const weeks = Object.keys(tracker).map(Number).filter(w => Number.isInteger(w) && w >= 1 && w <= 24);
    if (!weeks.length) return '';
    const rows = weeks.sort((a,b) => b - a).map(week => {
      const item = tracker[week] || {};
      const cells = metrics.map(m => {
        const n = height(item[m.key]);
        return `<td>${n === null ? '—' : n + ' in'}</td>`;
      }).join('');
      return `<tr><th scope="row">${week}</th>${cells}
        <td><button type="button" data-log-week="${week}" aria-label="Review week ${week}">View</button></td></tr>`;
    }).join('');
    return `<section class="panel section saved-weeks">
      <h3>Saved weeks</h3>
      <table aria-label="Saved weekly jumps"><thead><tr>
        <th>Week</th><th>Standing</th><th>Approach</th><th aria-label="Details"></th>
      </tr></thead><tbody>${rows}</tbody></table>
    </section>`;
  }

  const fields = [
    ['standingVertical', 'trackStanding', 'Standing (in)', 'min="0.01" step="any"'],
    ['approachJump', 'trackApproach', 'Approach (in)', 'min="0.01" step="any"'],
    ['bodyweight', 'trackBodyweight', 'Bodyweight (lb)', 'min="0.01" step="any"'],
    ['sleep', 'trackSleep', 'Sleep (hours)', 'min="0" max="24" step="any"'],
    ['legFeel', 'trackLegFeel', 'Leg feel (1–10)', 'min="1" max="10"'],
    ['readiness', 'trackReadiness', 'Readiness (1–10)', 'min="1" max="10"']
  ];

  function render(tracker, week) {
    const inputs = fields.map(([key, id, label, rules]) =>
      `<label><span>${label}</span><input name="${key}" id="${id}" type="number" inputmode="decimal" ${rules}></label>`
    ).join('');
    return `<div class="tracker-grid">
      ${trends(measurements(tracker))}
      <form id="weeklyLog" class="panel section">
        <h3>Week ${week} log</h3>
        <div class="grid2">${inputs}</div>
        <label class="tracker-notes"><span>Notes</span><textarea name="notes" id="trackNotes"></textarea></label>
        <div class="action-row"><button id="saveTrackerBtn" class="btn primary">Save week ${week}</button>
          ${tracker[week] ? '<button type="button" id="clearTrackerBtn" class="btn ghost">Clear week</button>' : ''}
        </div>
      </form>
      ${history(tracker)}
      <a class="panel section lab-link" href="./flight-lab/" target="_blank" rel="noopener">
        <strong>Flight Lab <span aria-hidden="true">↗</span></strong>
        <span>Estimate jump height from video frames in a new tab.</span>
      </a>
    </div>`;
  }

  function fill(form, entry) {
    if (!entry) return;
    for (const key of [...fields.map(field => field[0]), 'notes']) {
      const value = entry[key];
      form.elements.namedItem(key).value = value == null ? '' : value;
    }
  }

  return { measurements, summarize, csv, axis, chart, render, fill };
})();

if (typeof module !== 'undefined') module.exports = JumpTracker;
