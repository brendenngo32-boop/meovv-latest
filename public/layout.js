window.defaultFanLayout = () => [
  { id: 'hero', type: 'hero', button: 'Get To Know MEOVV' },
  { id: 'discography', type: 'discography', title: 'Discography' },
  { id: 'footer', type: 'footer', text: 'Unofficial MEOVV fan site' }
];

window.defaultCarousel = () => ({
  title: 'Meet MEOVV',
  intro: 'MEOVV debuted with “MEOW” on September 6, 2024.',
  order: ['sooin', 'gawon', 'anna', 'narin', 'ella']
});

window.fanLink = value => {
  if (/^#[a-z]*$/i.test(value)) return value;
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' || url.protocol === 'http:') return url.href;
  } catch {}
  return '';
};

window.fanVideo = value => {
  const link = window.fanLink(value);
  if (!link || link.startsWith('#')) return '';
  const url = new URL(link);
  const id = url.hostname === 'youtu.be' ? url.pathname.slice(1)
    : ['www.youtube.com', 'youtube.com', 'm.youtube.com'].includes(url.hostname)
      ? url.searchParams.get('v') || /^\/(?:shorts|embed)\/([^/]+)$/.exec(url.pathname)?.[1]
      : '';
  return /^[\w-]{11}$/.test(id || '') ? 'https://www.youtube-nocookie.com/embed/' + id : '';
};
