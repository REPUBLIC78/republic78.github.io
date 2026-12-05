{
  const calendar = document.querySelector('.github-stats');
  const totalLabel = calendar.querySelector('.github-total');
  const chart = calendar.querySelector('.activity-grid');
  const months = calendar.querySelector('.activity-months');
  const dayMs = 86_400_000;
  const dateFormat = new Intl.DateTimeFormat('ru', { dateStyle: 'medium', timeZone: 'UTC' });
  const monthFormat = new Intl.DateTimeFormat('ru', { month: 'short', timeZone: 'UTC' });
  const numberFormat = new Intl.NumberFormat('ru');

  fetch('github-activity.json')
    .then(response => {
      if (!response.ok) throw new Error('GitHub calendar unavailable');
      return response.json();
    })
    .then(({ from, through, active }) => {
      const start = Date.parse(from);
      const end = Date.parse(through);
      const firstSunday = start - new Date(start).getUTCDay() * dayMs;
      const weeks = Math.ceil((end - firstSunday + dayMs) / (7 * dayMs));
      calendar.style.setProperty('--week-count', weeks);

      const cells = document.createDocumentFragment();
      for (let day = firstSunday; day <= end; day += dayMs) {
        const cell = document.createElement('span');
        if (day >= start) {
          const date = new Date(day);
          const [level, count] = active[date.toISOString().slice(0, 10)] ?? [0, 0];
          cell.dataset.level = level;
          cell.title = `${dateFormat.format(date)} · действий: ${numberFormat.format(count)}`;
          const week = Math.floor((day - firstSunday) / (7 * dayMs)) + 1;
          if ((day === start && date.getUTCDate() <= 7) || (date.getUTCDate() === 1 && week <= weeks - 2)) {
            const marker = document.createElement('span');
            marker.style.gridColumnStart = week;
            marker.textContent = monthFormat.format(date);
            months.append(marker);
          }
        }
        cells.append(cell);
      }

      chart.replaceChildren(cells);
      const total = Object.values(active).reduce((sum, [, count]) => sum + count, 0);
      totalLabel.textContent = `За год: ${numberFormat.format(total)}`;
      chart.setAttribute('aria-label', `Активность GitHub за год: ${numberFormat.format(total)} действий по ${dateFormat.format(end)}`);
    })
    .catch(() => {
      totalLabel.textContent = 'Календарь на GitHub доступен по ссылке';
      calendar.querySelector('.github-legend').hidden = true;
    });
}
