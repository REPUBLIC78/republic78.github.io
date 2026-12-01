const videos = [...document.querySelectorAll('.video-tile video')];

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
