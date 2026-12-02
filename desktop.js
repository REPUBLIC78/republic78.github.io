const folder = document.querySelector('.folder');
const introMedia = folder.querySelector('.intro-media');
const topTileCount = introMedia.children.length;
const mediaTiles = [...introMedia.children, ...folder.querySelectorAll(':scope > .tile')];

for (let index = mediaTiles.length - 1; index > 0; index--) {
  const other = Math.floor(Math.random() * (index + 1));
  [mediaTiles[index], mediaTiles[other]] = [mediaTiles[other], mediaTiles[index]];
}

const mediaCards = mediaTiles.map(tile => {
  const media = tile.querySelector('img, video');
  const label = media.getAttribute('alt') ?? media.getAttribute('aria-label');
  const key = `republic78-like:${media.getAttribute('src')}`;
  const card = document.createElement('div');
  const button = document.createElement('button');
  let liked = false;

  try {
    liked = localStorage.getItem(key) === 'true';
  } catch {}

  function showLike() {
    button.setAttribute('aria-pressed', String(liked));
    button.textContent = liked ? '♥' : '♡';
  }

  button.type = 'button';
  button.className = 'media-like';
  button.setAttribute('aria-label', `Like ${label}`);
  button.addEventListener('click', () => {
    liked = !liked;
    showLike();
    try {
      if (liked) localStorage.setItem(key, 'true');
      else localStorage.removeItem(key);
    } catch {}
  });
  showLike();
  card.className = 'media-card';
  card.append(tile, button);
  return card;
});

introMedia.append(...mediaCards.slice(0, topTileCount));
folder.append(...mediaCards.slice(topTileCount));

const videos = [...document.querySelectorAll('.video-tile video')];

const themeToggle = document.querySelector('#theme-toggle');
const root = document.documentElement;
themeToggle.hidden = false;
themeToggle.setAttribute('aria-pressed', String(root.dataset.theme === 'dark'));

themeToggle.addEventListener('click', () => {
  const dark = root.dataset.theme !== 'dark';
  root.dataset.theme = dark ? 'dark' : 'light';
  themeToggle.setAttribute('aria-pressed', String(dark));
  try {
    localStorage.setItem('republic78-theme', root.dataset.theme);
  } catch {}
});

const discordButton = document.querySelector('#copy-discord');
const discordUsername = discordButton.dataset.username;
const copyStatus = document.querySelector('.copy-status');
discordButton.addEventListener('click', async () => {
  copyStatus.hidden = false;
  try {
    await navigator.clipboard.writeText(discordUsername);
    copyStatus.textContent = 'Discord username copied.';
  } catch {
    copyStatus.textContent = `Copy manually: ${discordUsername}`;
  }
});

const titles = ['OnWine', 'Kedarusa', 'Ø', 'Олег Лейфман'];
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const gifToggle = document.querySelector('#gif-toggle');
const stillImages = document.querySelectorAll('picture source[media="(prefers-reduced-motion: reduce)"]');
const orbit = document.querySelector('.orbit-preview');
const orbitStill = orbit.querySelector('source');
const orbitGif = orbit.querySelector('img');
const orbitToggle = document.querySelector('#orbit-toggle');
const galleryGifs = [...document.querySelectorAll('picture.tile')].map(picture => ({
  gif: picture.querySelector('img').getAttribute('src'),
  still: picture.querySelector('source').getAttribute('srcset')
}));
let playGifs = false;
let orbitIndex = -1;
let rotationPaused = false;
let orbitTimer;

try {
  playGifs = localStorage.getItem('republic78-play-gifs') === 'true';
} catch {}

function updateGifs() {
  gifToggle.hidden = !reducedMotion.matches;
  gifToggle.setAttribute('aria-pressed', String(playGifs));
  for (const source of stillImages) {
    source.media = playGifs ? 'not all' : reducedMotion.media;
  }
  updateRotation();
}

function showAnotherGif() {
  const count = galleryGifs.length;
  if (count < 2) return;
  orbitIndex = orbitIndex < 0
    ? Math.floor(Math.random() * count)
    : (orbitIndex + 1 + Math.floor(Math.random() * (count - 1))) % count;
  const selected = galleryGifs[orbitIndex];
  orbitStill.srcset = selected.still;
  orbitGif.src = selected.gif;
}

function updateRotation() {
  clearInterval(orbitTimer);
  const canRotate = (!reducedMotion.matches || playGifs) && galleryGifs.length > 1;
  orbitToggle.hidden = !canRotate;
  orbitToggle.textContent = rotationPaused ? 'Resume rotation' : 'Pause rotation';
  if (canRotate && !rotationPaused && !document.hidden) {
    orbitTimer = setInterval(showAnotherGif, 6000);
  }
}

orbit.disabled = galleryGifs.length < 2;
orbit.addEventListener('click', () => {
  showAnotherGif();
  updateRotation();
});
orbitToggle.addEventListener('click', () => {
  rotationPaused = !rotationPaused;
  updateRotation();
});
document.addEventListener('visibilitychange', updateRotation);
showAnotherGif();

gifToggle.addEventListener('click', () => {
  playGifs = !playGifs;
  updateGifs();
  try {
    localStorage.setItem('republic78-play-gifs', String(playGifs));
  } catch {}
});

reducedMotion.addEventListener('change', updateGifs);
updateGifs();

let titleTimer;

function animateTitle() {
  clearTimeout(titleTimer);
  document.title = titles[0];
  if (reducedMotion.matches) return;

  let index = 0;
  let length = titles[0].length;
  let erasing = true;

  function step() {
    const name = titles[index];
    const fromRight = index % 2 !== 0;
    length += erasing ? -1 : 1;
    const fragment = fromRight ? name.slice(name.length - length) : name.slice(0, length);
    document.title = fragment || '▌';

    if (erasing && length === 0) {
      index = (index + 1) % titles.length;
      erasing = false;
      titleTimer = setTimeout(step, 160);
    } else if (!erasing && length === name.length) {
      erasing = true;
      titleTimer = setTimeout(step, 2200);
    } else {
      titleTimer = setTimeout(step, erasing ? 75 : 125);
    }
  }

  titleTimer = setTimeout(step, 2200);
}

reducedMotion.addEventListener('change', animateTitle);
animateTitle();

for (const video of videos) {
  const button = video.nextElementSibling;
  video.controls = false;
  button.hidden = false;

  button.addEventListener('click', () => {
    video.controls = true;
    video.focus();
    button.hidden = true;
    video.play().catch(() => {});
  });

  video.addEventListener('play', () => {
    for (const other of videos) {
      if (other !== video) other.pause();
    }
  });
}
