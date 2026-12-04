let members = window.fanContent.members;

const overlay = document.getElementById('member-overlay');
const membersView = document.getElementById('members-view');
const profileView = document.getElementById('profile-view');
const openProfiles = document.querySelector('.hero .button');
const portrait = document.getElementById('portrait');
const watch = document.getElementById('watch');
const trailer = document.getElementById('trailer');
const trailerFrame = document.getElementById('trailer-frame');
const trailerLink = document.getElementById('trailer-link');
const trailerPlaylist = 'PLPDPogdkFOSGyy0pAxyG1eGNiNmy5OlP0';
const trailerIds = {
  sooin: 'o6hHVLVnsIc',
  gawon: 'RY7iY1AFHpY',
  anna: 'vFPlz1XJ024',
  narin: 'pnF6mEULZBg',
  ella: 'mHEaODi8uR4'
};
const carousel = membersView.querySelector('.carousel');
const cardsById = new Map([...carousel.querySelectorAll('.card')].map(card => [card.hash.slice(1), card]));
let cards = [...cardsById.values()];
const position = carousel.querySelector('.carousel-position');
let current = 0;
let touchStart;
let activeView;
let selectedMember;
let viewAnimations = [];

function selectCard(index, moveFocus = false) {
  current = (index + cards.length) % cards.length;
  for (const [cardIndex, card] of cards.entries()) {
    let offset = (cardIndex - current + cards.length) % cards.length;
    if (offset > Math.floor(cards.length / 2)) offset -= cards.length;
    card.dataset.offset = offset;
    card.tabIndex = offset === 0 ? 0 : -1;
    card.inert = Math.abs(offset) > 1;
  }
  const name = members[cards[current].hash.slice(1)].name;
  position.textContent = `${name} · ${current + 1} of ${cards.length}`;
  if (moveFocus) cards[current].focus({ preventScroll: true });
}

function render(moveFocus = false) {
  for (const animation of viewAnimations) animation.cancel();
  viewAnimations = [];
  const route = location.hash.slice(1);
  const member = Object.hasOwn(members, route) ? members[route] : null;
  const nextView = member ? profileView : membersView;
  if (route !== selectedMember) closeTrailer();
  if (!member && route !== 'members') {
    if (overlay.open) {
      overlay.close();
      if (openProfiles.isConnected && !openProfiles.hidden) openProfiles.focus({ preventScroll: true });
    }
    document.title = 'MEOVV | Fan Site';
    activeView = null;
    selectedMember = null;
    return;
  }

  const returnCard = nextView === membersView && selectedMember
    ? nextView.querySelector(`[href="#${selectedMember}"]`)
    : null;

  if (member) {
    selectCard(cards.findIndex(card => card.hash === location.hash));
    portrait.src = member.image;
    portrait.alt = `Portrait of ${member.name}`;
    const fields = {
      'profile-title': member.name, 'stage-name': member.korean,
      'full-name': member.full, birthday: member.birthday,
      birthplace: member.birthplace, bio: member.bio
    };
    for (const [id, value] of Object.entries(fields)) {
      document.getElementById(id).textContent = value;
    }
  }

  const opening = !overlay.open;
  const animate = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const outgoing = animate && !opening && activeView !== nextView ? activeView : null;
  for (const view of [membersView, profileView]) {
    view.hidden = view !== nextView && view !== outgoing;
    view.inert = view !== nextView;
  }
  const heading = nextView.querySelector('h1');
  overlay.setAttribute('aria-labelledby', heading.id);
  document.title = member ? `${member.name} | MEOVV` : 'Meet MEOVV';

  if (opening) overlay.showModal();
  if (opening || moveFocus) {
    overlay.scrollTop = 0;
    (returnCard || heading).focus({ preventScroll: true });
  }
  if (outgoing) {
    const fadeOut = outgoing.animate(
      [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.98)' }],
      { duration: 260, easing: 'ease-out', fill: 'forwards' }
    );
    fadeOut.onfinish = () => {
      outgoing.hidden = true;
      fadeOut.cancel();
    };
    viewAnimations.push(fadeOut);
  }

  if (animate && (opening || outgoing || selectedMember !== (member ? route : null))) {
    const entrance = opening ? 'translateX(85vw)' : 'translateY(12px) scale(.985)';
    viewAnimations.push(nextView.animate(
      [{ opacity: 0, transform: entrance }, { opacity: 1, transform: 'none' }],
      { duration: 480, easing: 'cubic-bezier(.22, .61, .36, 1)' }
    ));
  }
  activeView = nextView;
  selectedMember = member ? route : null;
}

function closeTrailer() {
  watch.setAttribute('aria-expanded', 'false');
  watch.textContent = 'Watch trailer';
  trailer.inert = true;
  trailer.classList.remove('expanded');
  trailerFrame.replaceChildren();
}

function revealTrailer() {
  if (!trailer.inert) trailerFrame.scrollIntoView({ block: 'nearest' });
}

trailer.addEventListener('transitionend', event => {
  if (event.target === trailer && event.propertyName === 'grid-template-rows') revealTrailer();
});

watch.addEventListener('click', () => {
  if (!trailer.inert) {
    closeTrailer();
    return;
  }

  const id = trailerIds[selectedMember];
  if (!id) return;
  const frame = document.createElement('iframe');
  frame.title = members[selectedMember].name + ' debut trailer';
  frame.src = `https://www.youtube.com/embed/${id}?playsinline=1&rel=0`;
  frame.referrerPolicy = 'strict-origin-when-cross-origin';
  frame.allow = 'encrypted-media; picture-in-picture; fullscreen';
  frame.allowFullscreen = true;
  trailerFrame.replaceChildren(frame);
  trailerLink.href = `https://www.youtube.com/watch?v=${id}&list=${trailerPlaylist}`;
  watch.setAttribute('aria-expanded', 'true');
  watch.textContent = 'Hide trailer';
  trailer.inert = false;
  trailer.classList.add('expanded');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) requestAnimationFrame(revealTrailer);
});

function closeProfiles() {
  location.hash = '';
}

overlay.querySelector('.close-panel').addEventListener('click', closeProfiles);
overlay.addEventListener('cancel', event => {
  event.preventDefault();
  closeProfiles();
});
overlay.addEventListener('click', event => {
  if (event.target === overlay) closeProfiles();
});
carousel.querySelector('.previous').addEventListener('click', () => selectCard(current - 1));
carousel.querySelector('.next').addEventListener('click', () => selectCard(current + 1));
carousel.addEventListener('keydown', event => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  selectCard(current + (event.key === 'ArrowRight' ? 1 : -1), true);
});
carousel.addEventListener('touchstart', event => {
  const touch = event.changedTouches[0];
  touchStart = { x: touch.clientX, y: touch.clientY };
}, { passive: true });
carousel.addEventListener('touchcancel', () => { touchStart = null; });
carousel.addEventListener('touchend', event => {
  if (!touchStart) return;
  const touch = event.changedTouches[0];
  const dx = touch.clientX - touchStart.x;
  const dy = touch.clientY - touchStart.y;
  touchStart = null;
  if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
    if (event.cancelable) event.preventDefault();
    selectCard(current + (dx < 0 ? 1 : -1));
  }
});
const hero = document.getElementById('home');
const page = document.getElementById('page-layout');
const footer = page.querySelector('footer');
const preview = new URLSearchParams(location.search).has('builder') && parent !== window;

function customBlock(block) {
  const section = document.createElement('section');
  section.className = 'page-block';
  const title = document.createElement('h2');
  title.textContent = block.title;
  title.hidden = !block.title;
  section.append(title);
  let element;
  if (block.type === 'text') {
    element = document.createElement('p');
    element.textContent = block.text;
  } else if (block.type === 'image' && block.image) {
    element = document.createElement('img');
    element.src = block.image;
    element.alt = block.alt || '';
    element.loading = 'lazy';
  } else if (block.type === 'button' && window.fanLink(block.url)) {
    element = document.createElement('a');
    element.className = 'button';
    element.href = window.fanLink(block.url);
    element.textContent = block.text;
  } else if (block.type === 'video' && window.fanVideo(block.url)) {
    element = document.createElement('iframe');
    element.src = window.fanVideo(block.url);
    element.title = block.title || 'YouTube video';
    element.loading = 'lazy';
    element.allowFullscreen = true;
  }
  if (element) section.append(element);
  return section;
}

function applyContent(config, selected = '') {
  members = config.members;
  const { backgrounds } = config;
  const activeId = cards[current]?.hash.slice(1);
  const carouselConfig = config.carousel || window.defaultCarousel();
  cards = carouselConfig.order.map(id => cardsById.get(id));
  for (const card of cards) {
    const member = members[card.hash.slice(1)];
    if (card.querySelector('img').getAttribute('src') !== member.image) card.querySelector('img').src = member.image;
    card.querySelector('span').firstChild.textContent = member.name + ' ';
    card.querySelector('small').textContent = member.korean;
    carousel.querySelector('.cards').append(card);
  }
  document.getElementById('members-title').textContent = carouselConfig.title || 'Members';
  const intro = document.getElementById('members-intro');
  intro.textContent = carouselConfig.intro;
  intro.hidden = !carouselConfig.intro;
  hero.style.setProperty('--hero-photo', `url("${backgrounds.desktop}")`);
  if (backgrounds.mobile) hero.style.setProperty('--hero-photo-mobile', `url("${backgrounds.mobile}")`);
  else hero.style.removeProperty('--hero-photo-mobile');

  const layout = config.layout || window.defaultFanLayout();
  const visible = layout.filter(block => !block.hidden).map(block => {
    let section;
    if (block.type === 'hero') {
      section = hero;
      openProfiles.textContent = block.button;
      openProfiles.hidden = !block.button;
    } else if (block.type === 'footer') {
      section = footer;
      section.querySelector('span').textContent = block.text;
    } else {
      section = block.type === 'discography' ? window.renderDiscography(block) : customBlock(block);
    }
    section.dataset.block = block.id;
    section.classList.toggle('builder-selected', preview && selected === block.id);
    return section;
  });
  page.replaceChildren(...visible);
  selectCard(Math.max(0, cards.findIndex(card => card.hash.slice(1) === activeId)));
  if (!preview || overlay.open || location.hash) render();
}

applyContent(window.fanContent);
if (preview) {
  window.addEventListener('message', event => {
    if (event.origin !== location.origin || event.source !== parent || event.data?.type !== 'fan-preview') return;
    applyContent(event.data.config, event.data.selected);
  });
  page.addEventListener('click', event => {
    const block = event.target.closest('[data-block]');
    if (block && !event.target.closest('.release-tile')) parent.postMessage({ type: 'fan-select', id: block.dataset.block }, location.origin);
    const link = event.target.closest('a');
    if (link && !/^#[a-z]*$/i.test(link.getAttribute('href') || '')) event.preventDefault();
  });
}
window.addEventListener('hashchange', () => render(true));
