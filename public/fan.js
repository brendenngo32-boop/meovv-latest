const { members, backgrounds } = window.fanContent;

const overlay = document.getElementById('member-overlay');
const membersView = document.getElementById('members-view');
const profileView = document.getElementById('profile-view');
const openProfiles = document.querySelector('.hero .button');
const portrait = document.getElementById('portrait');
const watch = document.getElementById('watch');
const carousel = membersView.querySelector('.carousel');
const cards = [...carousel.querySelectorAll('.card')];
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
  if (!member && route !== 'members') {
    if (overlay.open) {
      overlay.close();
      openProfiles.focus({ preventScroll: true });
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
    watch.href = 'https://www.youtube.com/@MEOVV_OFFICIAL/search?query='
      + encodeURIComponent(`MEOVV ${member.name} trailer`);
    watch.textContent = 'Find debut trailer';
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
hero.style.setProperty('--hero-photo', `url("${backgrounds.desktop}")`);
if (backgrounds.mobile) hero.style.setProperty('--hero-photo-mobile', `url("${backgrounds.mobile}")`);
for (const card of cards) {
  const member = members[card.hash.slice(1)];
  card.querySelector('img').src = member.image;
  card.querySelector('span').firstChild.textContent = member.name + ' ';
  card.querySelector('small').textContent = member.korean;
}
selectCard(0);
render();
window.addEventListener('hashchange', () => render(true));
