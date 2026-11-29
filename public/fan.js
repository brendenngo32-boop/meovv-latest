const members = {
  sooin: {
    name: 'Sooin', korean: '수인', full: 'Kim Sooin', birthday: 'April 12, 2005', birthplace: 'South Korea',
    bio: 'Sooin was introduced in August 2024 through her own debut trailer.'
  },
  gawon: {
    name: 'Gawon', korean: '가원', full: 'Lee Gawon', birthday: 'April 27, 2005', birthplace: 'United States',
    bio: 'Gawon has contributed lyrics to MEOVV’s music, with credits on “BURNING UP” and “GO HARD.”'
  },
  anna: {
    name: 'Anna', korean: '안나', full: 'Anna Tanaka', birthday: 'November 17, 2005', birthplace: 'Japan',
    bio: 'Anna has vocal credits on “GO HARD,” released in October 2026.'
  },
  narin: {
    name: 'Narin', korean: '나린', full: 'Na Rin', birthday: 'August 15, 2007', birthplace: 'South Korea',
    bio: 'Narin has both vocal and songwriting credits on “GO HARD.” She also contributed lyrics to “BURNING UP.”'
  },
  ella: {
    name: 'Ella', korean: '엘라', full: 'Ella McKenzie Gross', birthday: 'December 1, 2008', birthplace: 'United States',
    bio: 'Ella worked as a model and actor before becoming the first member announced for MEOVV in August 2024. She is the youngest member.'
  }
};

const panel = document.getElementById('member-panel');
const membersView = document.getElementById('members-view');
const profileView = document.getElementById('profile-view');
const openProfiles = document.querySelector('.hero .button');
const portrait = document.getElementById('portrait');
const watch = document.getElementById('watch');
let activeView;
let selectedMember;

function render(moveFocus = false) {
  const route = location.hash.slice(1);
  const member = Object.hasOwn(members, route) ? members[route] : null;
  const nextView = member ? profileView : membersView;
  if (!member && route !== 'members') {
    if (panel.open) {
      panel.close();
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
    portrait.src = `fan-assets/${route}.jpg`;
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

  membersView.hidden = nextView !== membersView;
  profileView.hidden = nextView !== profileView;
  const heading = nextView.querySelector('h1');
  panel.setAttribute('aria-labelledby', heading.id);
  document.title = member ? `${member.name} | MEOVV` : 'Meet MEOVV';

  const opening = !panel.open;
  if (opening) panel.showModal();
  if (opening || moveFocus) {
    panel.scrollTop = 0;
    (returnCard || heading).focus({ preventScroll: true });
    if (returnCard) returnCard.scrollIntoView({ block: 'nearest' });
  }
  if (!opening && (activeView !== nextView || selectedMember !== (member ? route : null))
      && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    nextView.animate(
      [{ opacity: 0, transform: 'translateX(28px)' }, { opacity: 1, transform: 'none' }],
      { duration: 280, easing: 'ease-out' }
    );
  }
  activeView = nextView;
  selectedMember = member ? route : null;
}

function closeProfiles() {
  location.hash = '';
}

panel.querySelector('.close-panel').addEventListener('click', closeProfiles);
panel.addEventListener('cancel', event => {
  event.preventDefault();
  closeProfiles();
});
panel.addEventListener('click', event => {
  if (event.target === panel && event.clientX < panel.getBoundingClientRect().left) closeProfiles();
});
render();
window.addEventListener('hashchange', () => render(true));
