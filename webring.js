async function showWebringNeighbor(direction, key) {
  const link = document.querySelector('.webring a[rel="' + direction + '"]');
  const label = link?.querySelector('[data-neighbor]');
  if (!label) return;

  try {
    const response = await fetch(link.href + '/data', { credentials: 'omit' });
    if (!response.ok) return;

    const data = await response.json();
    const name = data?.[key]?.name;
    if (typeof name !== 'string' || !name.trim()) return;

    label.textContent = '· ' + name.trim();
    label.hidden = false;
  } catch {
    // The existing navigation links also work without neighbor metadata.
  }
}

showWebringNeighbor('prev', 'previous');
showWebringNeighbor('next', 'next');
