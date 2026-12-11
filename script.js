const root = document.documentElement;
const themeControl = document.querySelector('#theme');
const siteHeader = document.querySelector('.site-header');
const menuButton = document.querySelector('.menu-button');
const navigation = document.querySelector('#site-navigation');
const desktopNavigation = window.matchMedia('(min-width: 62rem)');
const navigationSections = Array.from(navigation.querySelectorAll('a'), link => ({
  link,
  section: document.getElementById(link.hash.slice(1)),
}));
let sectionFrame;

const deviceTheme = window.matchMedia('(prefers-color-scheme: dark)');

function isDarkTheme() {
  return root.dataset.theme ? root.dataset.theme === 'dark' : deviceTheme.matches;
}

function updateThemeButton() {
  themeControl.setAttribute('aria-checked', String(isDarkTheme()));
}

updateThemeButton();
themeControl.disabled = false;
deviceTheme.addEventListener('change', updateThemeButton);

themeControl.addEventListener('click', () => {
  const theme = isDarkTheme() ? 'light' : 'dark';
  root.dataset.theme = theme;
  updateThemeButton();

  try {
    localStorage.setItem('portfolio-theme', theme);
  } catch {
    // The in-page setting still works when storage is unavailable.
  }
});

function updateCurrentSection() {
  sectionFrame = undefined;
  const threshold = siteHeader.getBoundingClientRect().bottom + 24;
  const atPageEnd = window.scrollY + window.innerHeight >= root.scrollHeight - 2;
  const active = atPageEnd
    ? navigationSections[navigationSections.length - 1]
    : navigationSections.findLast(({ section }) => section.getBoundingClientRect().top <= threshold) ?? navigationSections[0];

  for (const item of navigationSections) {
    if (item === active) item.link.setAttribute('aria-current', 'location');
    else item.link.removeAttribute('aria-current');
  }
}

function scheduleCurrentSection() {
  if (sectionFrame === undefined) sectionFrame = requestAnimationFrame(updateCurrentSection);
}

function updateHeaderHeight() {
  const height = siteHeader.getBoundingClientRect().height;
  root.style.setProperty('--header-height', `${Math.ceil(height)}px`);
  scheduleCurrentSection();
}

function setMenu(open) {
  const isDesktop = desktopNavigation.matches;
  const wasFocused = navigation.contains(document.activeElement);
  menuButton.hidden = isDesktop;
  navigation.hidden = !isDesktop && !open;
  menuButton.setAttribute('aria-expanded', String(!isDesktop && open));

  if (navigation.hidden && wasFocused) {
    menuButton.focus({ preventScroll: true });
  }

  updateHeaderHeight();
}

menuButton.addEventListener('click', () => {
  setMenu(menuButton.getAttribute('aria-expanded') !== 'true');
});

navigation.addEventListener('click', (event) => {
  if (event.target.closest('a') && !desktopNavigation.matches) {
    setMenu(false);
  }
});

siteHeader.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menuButton.focus();
  }
});

desktopNavigation.addEventListener('change', () => setMenu(false));
window.addEventListener('scroll', scheduleCurrentSection, { passive: true });
setMenu(false);
new ResizeObserver(updateHeaderHeight).observe(siteHeader);

const projectCarousel = document.querySelector('.project-carousel');
const projectStage = projectCarousel.querySelector('.project-stage');
const projectSelectors = [...projectCarousel.querySelectorAll('.project-selectors button')];
const projectCards = [...projectStage.querySelectorAll('.project-card')];
const projectStatus = projectCarousel.querySelector('[data-project-status]');
const projectCounter = projectCarousel.querySelector('[data-project-current]');
let centeredProject = 0;
let swipeStart;
let suppressProjectClick = false;

function centerProject(index, announce = true) {
  const count = projectCards.length;
  const previous = centeredProject;
  centeredProject = (index + count) % count;

  projectCards.forEach((card, cardIndex) => {
    const middle = Math.floor(count / 2);
    const position = (cardIndex - centeredProject + count + middle) % count - middle;
    const slide = card.closest('.project-slide');
    slide.dataset.position = position;
    slide.inert = Math.abs(position) > 1;
    projectSelectors[cardIndex].setAttribute('aria-pressed', String(position === 0));
  });

  projectCounter.textContent = centeredProject + 1;
  if (announce && centeredProject !== previous) {
    const title = projectCards[centeredProject].querySelector('.project-card-title').textContent;
    projectStatus.textContent = `${centeredProject + 1} of ${count}. ${title}`;
  }
}

projectSelectors.forEach((selector, index) => {
  selector.addEventListener('click', () => centerProject(index));
});

projectCarousel.querySelectorAll('[data-project-step]').forEach(button => {
  button.addEventListener('click', () => centerProject(centeredProject + Number(button.dataset.projectStep)));
});

projectCards.forEach(card => {
  const dialog = document.getElementById(card.getAttribute('aria-controls'));
  card.addEventListener('click', () => {
    dialog.showModal();
    dialog.scrollTop = 0;
  });
  dialog.addEventListener('close', () => card.focus({ preventScroll: true }));
});

projectCarousel.addEventListener('keydown', event => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  centerProject(centeredProject + (event.key === 'ArrowLeft' ? -1 : 1));
  if (event.target.closest('.project-card')) {
    projectCards[centeredProject].focus({ preventScroll: true });
  } else if (event.target.closest('.project-selectors')) {
    projectSelectors[centeredProject].focus({ preventScroll: true });
  }
});

projectStage.addEventListener('pointerdown', event => {
  suppressProjectClick = false;
  if (event.pointerType === 'touch' && event.isPrimary) {
    swipeStart = { id: event.pointerId, x: event.clientX, y: event.clientY };
  }
});

projectStage.addEventListener('pointerup', event => {
  if (event.pointerId !== swipeStart?.id) return;
  const x = event.clientX - swipeStart.x;
  const y = event.clientY - swipeStart.y;
  swipeStart = undefined;
  if (Math.abs(x) < 44 || Math.abs(x) < 1.3 * Math.abs(y)) return;

  suppressProjectClick = true;
  centerProject(centeredProject + (x < 0 ? 1 : -1));
});

projectStage.addEventListener('pointercancel', () => { swipeStart = undefined; });
projectStage.addEventListener('click', event => {
  if (suppressProjectClick && event.detail > 0) {
    suppressProjectClick = false;
    event.stopPropagation();
  }
}, { capture: true });

function matchProjectAnchor() {
  const index = projectCards.findIndex(card => `#${card.closest('.project-slide').id}` === location.hash);
  if (index !== -1) centerProject(index, false);
}

centerProject(0, false);
matchProjectAnchor();
window.addEventListener('hashchange', () => {
  matchProjectAnchor();
  scheduleCurrentSection();
});
