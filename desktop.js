const desktop = document.querySelector('.desktop');
const windows = [...document.querySelectorAll('.primary')];
const links = [...document.querySelectorAll('[data-open]')];
const startMenu = document.querySelector('.start');
const viewer = document.querySelector('.viewer');
const gifImage = viewer.querySelector('img');
const player = document.querySelector('video');
const playerStatus = document.querySelector('.player-status');
const playlist = [...document.querySelectorAll('.playlist a')];

function activeWindow() {
  const name = location.hash.slice(1);
  if (name === 'desktop') return null;
  return windows.find(window => window.id === name) ?? windows[0];
}

function updateDesktop() {
  const active = activeWindow();
  windows.forEach(window => { window.hidden = window !== active; });
  links.forEach(link => {
    if (link.dataset.open === active?.id) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
  if (active?.id !== 'videos') player.pause();
  desktop.classList.toggle('is-expanded', active?.dataset.expanded === 'true');
}

desktop.addEventListener('click', event => {
  const button = event.target.closest('.window-actions button');
  if (!button) return;
  const window = button.closest('.primary');
  if (button.hasAttribute('data-expand')) {
    const expanded = window.dataset.expanded !== 'true';
    window.dataset.expanded = String(expanded);
    button.setAttribute('aria-pressed', String(expanded));
    updateDesktop();
  } else {
    location.hash = 'desktop';
    document.querySelector('.shortcuts a').focus();
  }
});

startMenu.addEventListener('click', event => {
  if (event.target.closest('[data-open]')) startMenu.open = false;
});

document.addEventListener('click', event => {
  const link = event.target.closest('[data-gif]');
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  const label = link.textContent.trim() || link.querySelector('img').alt;
  viewer.querySelector('h2').textContent = label;
  gifImage.alt = label;
  gifImage.src = link.href;
  viewer.showModal();
});

viewer.addEventListener('close', () => gifImage.removeAttribute('src'));

playlist.forEach(link => {
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    playlist.forEach(item => item.removeAttribute('aria-current'));
    link.setAttribute('aria-current', 'true');
    player.src = link.href;
    playerStatus.textContent = link.textContent;
    player.play().catch(() => {});
  });
});

player.addEventListener('error', () => {
  playerStatus.textContent = 'Не удалось воспроизвести ролик. Открой файл из списка в новой вкладке.';
});

const clock = document.querySelector('.clock');
const timeFormat = new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' });
function updateClock() {
  clock.textContent = timeFormat.format(new Date());
}
updateClock();
setInterval(updateClock, 1000);

window.addEventListener('hashchange', updateDesktop);
updateDesktop();
