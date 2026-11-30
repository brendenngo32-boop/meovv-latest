window.renderDiscography = function renderDiscography(block) {
  const releases = window.meovvReleases;
  const platforms = {
    spotify: 'Spotify', apple: 'Apple Music', amazon: 'Amazon Music',
    melon: 'Melon', genie: 'Genie', flo: 'FLO', bugs: 'Bugs'
  };
  const section = document.createElement('section');
  section.className = 'page-block discography';

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  const heading = element('h2', '', block.title || 'Discography');
  heading.id = block.id + '-heading';
  section.setAttribute('aria-labelledby', heading.id);
  const shelf = element('ul', 'release-shelf');
  const details = element('div', 'release-details');
  details.id = block.id + '-details';

  const buttons = releases.map((release, index) => {
    const tile = element('li');
    const button = element('button', 'release-tile');
    button.type = 'button';
    button.setAttribute('aria-controls', details.id);
    const cover = element('img');
    cover.src = release.cover;
    cover.alt = '';
    cover.loading = 'lazy';
    cover.width = cover.height = 180;
    button.append(cover, element('span', '', release.title));
    button.addEventListener('click', () => selectRelease(index));
    tile.append(button);
    shelf.append(tile);
    return button;
  });

  function selectRelease(index) {
    const release = releases[index];
    buttons.forEach((button, buttonIndex) => {
      button.setAttribute('aria-pressed', String(index === buttonIndex));
    });

    const summary = element('div', 'release-summary');
    summary.append(element('p', 'release-year', release.year), element('h3', '', release.title));
    const links = element('div', 'release-links');
    links.setAttribute('aria-label', 'Listen on');
    for (const {site, url} of release.links) {
      const href = window.fanLink(url);
      if (!href || !platforms[site]) continue;
      const link = element('a', '', platforms[site]);
      link.href = href;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      links.append(link);
    }
    summary.append(links);

    const tracks = element('ol', 'release-tracks');
    tracks.setAttribute('aria-label', release.title + ' track list');
    for (const {title, time} of release.tracks) {
      const track = element('li');
      track.append(element('span', 'track-title', title), element('span', 'track-time', time));
      tracks.append(track);
    }
    details.replaceChildren(summary, tracks);
  }

  selectRelease(0);
  section.append(heading, shelf, details);
  return section;
};
