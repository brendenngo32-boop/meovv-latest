const members = {
  sooin: {
    name: 'Sooin', korean: '수인', full: 'Kim Sooin', birthday: 'April 12, 2005', birthplace: 'South Korea',
    bio: 'Sooin was introduced in August 2024 through her own MEOVV debut trailer, ahead of her first release with the group, “MEOW.”'
  },
  gawon: {
    name: 'Gawon', korean: '가원', full: 'Lee Gawon', birthday: 'April 27, 2005', birthplace: 'United States',
    bio: 'Gawon has contributed lyrics to MEOVV’s music, with credits on “BURNING UP” and “GO HARD.”'
  },
  anna: {
    name: 'Anna', korean: '안나', full: 'Anna Tanaka', birthday: 'November 17, 2005', birthplace: 'Japan',
    bio: 'Anna is from Japan and performs with MEOVV on tracks including the group’s debut single “MEOW” and its 2026 single “GO HARD.”'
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

const views = ['home', 'members', 'profile'].map(id => document.getElementById(id));
const portrait = document.getElementById('portrait');
const watch = document.getElementById('watch');
let activeView;
let selectedMember;

function render(moveFocus = false) {
  const route = location.hash.slice(1);
  const member = Object.hasOwn(members, route) ? members[route] : null;
  const nextView = views[member ? 2 : route === 'members' ? 1 : 0];
  const returnCard = nextView === views[1] && selectedMember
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
    watch.textContent = `Find ${member.name}’s debut trailer`;
  }

  for (const view of views) view.hidden = view !== nextView;
  const heading = nextView.querySelector('h1');
  document.title = member ? `${member.name} | MEOVV` : nextView === views[1] ? 'Meet MEOVV' : 'MEOVV | Fan Site';
  if (moveFocus) {
    window.scrollTo(0, 0);
    (returnCard || heading).focus({ preventScroll: true });
  }
  if ((activeView !== nextView || selectedMember !== (member ? route : null))
      && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    nextView.animate(
      [{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }],
      { duration: 320, easing: 'ease-out' }
    );
  }
  activeView = nextView;
  selectedMember = member ? route : null;
}

render();
window.addEventListener('hashchange', () => render(true));
