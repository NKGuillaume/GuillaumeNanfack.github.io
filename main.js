const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const tiles = [...document.querySelectorAll('.tiles span')];
const route = [...document.querySelectorAll('.route li')];
const words = route.map((li) => li.textContent);

const show = (i, animate) => {
  [...words[i]].forEach((ch, k) => {
    const t = tiles[k];
    if (t.textContent === ch) return t.classList.remove('hit');
    t.classList.add('hit');
    if (!animate) return (t.textContent = ch);
    t.classList.remove('flip');
    void t.offsetWidth; // restart the flip animation
    t.classList.add('flip');
    setTimeout(() => (t.textContent = ch), 190); // swap at the edge-on point
  });
  route.forEach((li, k) => li.classList.toggle('on', k === i));
};

if (still) show(words.length - 1, false);
else {
  show(0, false);
  words.slice(1).forEach((_, k) => setTimeout(() => show(k + 1, true), 900 + k * 850));
}

// Games load only on request: no extra page weight, and Tab never lands inside a game by accident.
document.querySelectorAll('.embed').forEach((box) => {
  const open = box.querySelector('button');
  open.addEventListener('click', () => {
    const name = box.dataset.title.split(',')[0];
    const bar = Object.assign(document.createElement('div'), { className: 'embed-bar' });
    const status = Object.assign(document.createElement('p'), { textContent: `Loading ${name}…` });
    status.setAttribute('role', 'status');
    const close = Object.assign(document.createElement('button'), { type: 'button', className: 'ghost', textContent: 'Close' });
    close.setAttribute('aria-label', `Close ${name}`);
    const f = Object.assign(document.createElement('iframe'), { src: box.dataset.src, title: box.dataset.title });
    f.allow = 'clipboard-write'; // lets the game's share button copy results
    const slow = setTimeout(() => (status.textContent = `Still loading. The link beside ${name}'s title opens it on its own page.`), 8000);
    f.addEventListener('load', () => { clearTimeout(slow); status.textContent = name; }, { once: true });
    close.addEventListener('click', () => {
      clearTimeout(slow);
      box.replaceChildren(open);
      open.focus();
    });
    bar.append(status, close);
    box.replaceChildren(bar, f);
    f.focus({ preventScroll: true });
    box.scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' });
  });
});

// Mark the section being read in the header. The last one counts as soon as the page can't scroll further.
const links = [...document.querySelectorAll('.top nav a')];
const sections = links.map((a) => document.querySelector(a.hash));
let queued = false;
const mark = () => {
  queued = false;
  const end = scrollY > 0 && innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
  const at = end ? sections.length - 1 : sections.findLastIndex((s) => s.getBoundingClientRect().top <= innerHeight * 0.4);
  links.forEach((a, k) => (k === at ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
};
addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(mark); } }, { passive: true });
mark();

// Live "games played" total from the games' shared Supabase project. games_played() returns counts only.
// The publishable key is public by design (it ships in every game). On any failure the line stays hidden.
fetch('https://htisshxirykpxfuybgbk.supabase.co/rest/v1/rpc/games_played', {
  method: 'POST',
  headers: { apikey: 'sb_publishable_6V73-3yDjYRe_wlyGgCh5A_w3bl_REm', 'Content-Type': 'application/json' },
  body: '{}',
}).then((r) => (r.ok ? r.json() : null)).then((counts) => {
  const total = counts && Object.values(counts).reduce((a, b) => a + b, 0);
  if (!total) return;
  document.getElementById('played-n').textContent = total.toLocaleString();
  document.getElementById('played').hidden = false;
}).catch(() => {});
