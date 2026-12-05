const activity = document.querySelector('.activity');
const chart = activity.querySelector('.activity-grid');
const monthScale = activity.querySelector('.activity-months');
const modeButtons = [...activity.querySelectorAll('[data-mode]')];
const { through, daily } = JSON.parse(document.querySelector('#token-data').textContent);

const dayMs = 86_400_000;
const year = Number(through.slice(0, 4));
const firstDay = Date.UTC(year, 0, 1);
const lastDay = Date.parse(through);
const firstMonday = firstDay - ((new Date(firstDay).getUTCDay() + 6) % 7) * dayMs;
const weekCount = Math.ceil((lastDay - firstMonday + dayMs) / (7 * dayMs));
const dateFormat = new Intl.DateTimeFormat('ru', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const monthFormat = new Intl.DateTimeFormat('ru', { month: 'short', timeZone: 'UTC' });
const numberFormat = new Intl.NumberFormat('ru');
const updated = activity.querySelector('time');
updated.dateTime = through;
updated.textContent = new Intl.DateTimeFormat('ru', { dateStyle: 'long', timeZone: 'UTC' }).format(lastDay);

activity.style.setProperty('--week-count', weekCount);

let runningTotal = 0;
const days = Array.from({ length: weekCount * 7 }, (_, index) => {
  const date = firstMonday + index * dayMs;
  if (date < firstDay || date > lastDay) return null;
  const tokens = daily[new Date(date).toISOString().slice(0, 10)] ?? 0;
  runningTotal += tokens;
  return { date, tokens, cumulative: runningTotal };
});

const weeks = Array.from({ length: weekCount }, (_, index) => {
  const period = days.slice(index * 7, index * 7 + 7).filter(Boolean);
  return {
    date: period[0].date,
    end: period[period.length - 1].date,
    tokens: period.reduce((sum, day) => sum + day.tokens, 0)
  };
});

for (let month = 0; month <= new Date(lastDay).getUTCMonth(); month++) {
  const date = Date.UTC(year, month, 1);
  const marker = document.createElement('span');
  marker.textContent = monthFormat.format(date);
  marker.style.gridColumnStart = Math.floor((date - firstMonday) / (7 * dayMs)) + 1;
  monthScale.append(marker);
}

function renderActivity(mode) {
  const weekly = mode === 'weekly';
  const values = (weekly ? weeks : days).map(point => {
    if (!point) return null;
    const tokens = mode === 'cumulative' ? point.cumulative : point.tokens;
    const label = point.end === undefined
      ? dateFormat.format(point.date)
      : dateFormat.formatRange(point.date, point.end);
    return { tokens, label };
  });
  const peak = Math.max(1, ...values.map(point => point?.tokens ?? 0));
  const fragment = document.createDocumentFragment();

  for (const point of values) {
    const cell = document.createElement('span');
    if (point) {
      const intensity = point.tokens ? Math.ceil(5 * Math.sqrt(point.tokens / peak)) : 0;
      cell.dataset.level = intensity;
      cell.title = `${point.label}: ${numberFormat.format(point.tokens)} токенов`;
    }
    fragment.append(cell);
  }

  chart.replaceChildren(fragment);
  chart.dataset.mode = mode;
  const view = modeButtons.find(button => button.dataset.mode === mode).textContent;
  chart.setAttribute('aria-label', `${view}: ${numberFormat.format(runningTotal)} токенов Codex по ${dateFormat.format(lastDay)}.`);
  for (const button of modeButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
  }
}

for (const button of modeButtons) {
  button.addEventListener('click', () => renderActivity(button.dataset.mode));
}
renderActivity('daily');
