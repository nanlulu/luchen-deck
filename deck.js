const ICON_MAP = [
  'assets/icon-welcome.svg',
  'assets/icon-http.svg',
  'assets/icon-arch.svg',
  'assets/icon-dynamic.svg',
  'assets/icon-thanks.svg',
];

let current = 0;
let slides = [];

async function fetchSVG(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to load SVG: ${url}`);
  return res.text();
}

async function loadSlides() {
  const res = await fetch('./slides.json');
  if (!res.ok) throw new Error('Failed to load slides.json — are you using HTTP hosting?');
  return res.json();
}

function renderSlides(data) {
  const deck = document.getElementById('deck');
  const nav = document.getElementById('nav');

  data.forEach((slide, i) => {
    const el = document.createElement('div');
    el.className = `slide ${i === 0 ? 'active' : ''}`;
    el.style.background = slide.background;
    el.dataset.accent = slide.accent;
    el.innerHTML = `
      <div class="slide-icon" id="icon-${i}"></div>
      <h1>${slide.title}</h1>
      ${slide.subtitle ? `<h2>${slide.subtitle}</h2>` : ''}
      <p>${slide.body}</p>
    `;
    deck.appendChild(el);

    const dot = document.createElement('button');
    dot.className = `dot ${i === 0 ? 'active' : ''}`;
    dot.setAttribute('aria-label', `Go to slide ${i + 1}`);
    dot.addEventListener('click', () => goTo(i));
    nav.appendChild(dot);
  });

  updateProgress();
}

async function loadIcons() {
  for (let i = 0; i < ICON_MAP.length; i++) {
    try {
      const svgText = await fetchSVG(ICON_MAP[i]);
      const container = document.getElementById(`icon-${i}`);
      if (container) container.innerHTML = svgText;
    } catch (e) {
      console.warn(e.message);
    }
  }
}

function updateProgress() {
  const pct = ((current + 1) / slides.length) * 100;
  document.getElementById('progress').style.width = `${pct}%`;

  const accent = document.querySelectorAll('.slide')[current]?.dataset.accent || '#38bdf8';
  document.getElementById('progress').style.background = accent;
  document.documentElement.style.setProperty('--accent', accent);
}

function goTo(index) {
  if (index < 0 || index >= slides.length || index === current) return;

  const allSlides = document.querySelectorAll('.slide');
  const dots = document.querySelectorAll('.dot');

  allSlides[current].classList.remove('active');
  allSlides[current].classList.add('exit');
  dots[current].classList.remove('active');

  setTimeout(() => allSlides[current === index ? current : current].classList.remove('exit'), 500);

  const prev = current;
  current = index;

  allSlides[current].classList.remove('exit');
  allSlides[current].classList.add('active');
  dots[current].classList.add('active');

  setTimeout(() => allSlides[prev].classList.remove('exit'), 500);

  updateProgress();
}

function next() { goTo(current + 1); }
function prev() { goTo(current - 1); }

function handleKeys(e) {
  if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); next(); }
  if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
}

let touchStartX = 0;
function handleTouchStart(e) { touchStartX = e.touches[0].clientX; }
function handleTouchEnd(e) {
  const dx = e.changedTouches[0].clientX - touchStartX;
  if (Math.abs(dx) > 50) dx > 0 ? prev() : next();
}

export async function init() {
  try {
    slides = await loadSlides();
  } catch (err) {
    document.body.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:center;height:100vh;
                  font-family:system-ui;color:#f87171;text-align:center;padding:2rem;">
        <div>
          <h1 style="font-size:2rem;margin-bottom:1rem;">⚠ HTTP Required</h1>
          <p style="opacity:0.8;">${err.message}</p>
          <p style="margin-top:1rem;opacity:0.5;">Run: <code>python3 -m http.server 8000</code></p>
        </div>
      </div>`;
    return;
  }

  renderSlides(slides);
  await loadIcons();

  document.addEventListener('keydown', handleKeys);
  document.addEventListener('touchstart', handleTouchStart);
  document.addEventListener('touchend', handleTouchEnd);
}
