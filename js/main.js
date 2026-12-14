/* Orchestrates the three stages: boot → warp → notes. */

/* Prevent browser scroll-restoration from jumping mid-page on load */
if ('scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
}
window.scrollTo(0, 0);

import { runBoot } from './boot.js';
import { playWarp, preloadWarp } from './warp.js';
import { createPortal } from './portal.js';
import { initSections } from './sections.js';

window.__kvReady = true;

const root = document.documentElement;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(pointer: fine)').matches;

const ORDER = ['home', 'about', 'corp', 'rag', 'dwh', 'patient', 'fake', 'dsa', 'medi', 'experience', 'skills', 'contact'];
const NOTES = ORDER.slice(1);
const views = Object.fromEntries(ORDER.map(id => [id, document.getElementById(id)]));
const site = $('#site');
const folio = $('#folio');
const portal = createPortal($('#portalCanvas'));

let current = null;
let busy = false;

/* ---------------- toast ---------------- */
const toastEl = $('#toast');
let toastTimer;
function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2400);
}

const sections = initSections({ go, toast, reduce });

/* ---------------- headings split into words ---------------- */
$$('.dim-title.split').forEach(h => {
    const words = h.textContent.trim().split(/\s+/);
    h.setAttribute('aria-label', h.textContent.trim());
    h.textContent = '';
    words.forEach((w, i) => {
        const outer = document.createElement('span');
        outer.className = 'w';
        outer.setAttribute('aria-hidden', 'true');
        const inner = document.createElement('span');
        inner.textContent = w;
        inner.style.transitionDelay = (80 + i * 55) + 'ms';
        outer.appendChild(inner);
        h.appendChild(outer);
        if (i < words.length - 1) h.appendChild(document.createTextNode(' '));
    });
});

/* ---------------- reveal on scroll, per view ---------------- */
const observers = new Map();
function reveal(view) {
    const scroller = view.querySelector('.view-scroll');
    const items = $$('.rv', view);
    if (reduce || !('IntersectionObserver' in window)) { items.forEach(el => el.classList.add('in')); return; }
    observers.get(view)?.disconnect();
    items.forEach(el => { el.classList.remove('in'); el.style.transitionDelay = ''; });
    const io = new IntersectionObserver((entries) => {
        let n = 0;
        entries.forEach(en => {
            if (!en.isIntersecting) return;
            en.target.style.transitionDelay = Math.min(n++, 6) * 70 + 'ms';
            en.target.classList.add('in');
            io.unobserve(en.target);
        });
    }, { root: scroller, threshold: .12, rootMargin: '0px 0px -6% 0px' });
    items.forEach(el => io.observe(el));
    observers.set(view, io);
}

/* ---------------- activating a view ---------------- */
function setActive(id) {
    const prev = current;
    current = id;
    ORDER.forEach(vid => {
        const v = views[vid];
        const on = vid === id;
        v.classList.toggle('is-active', on);
        if (on) v.removeAttribute('inert'); else v.setAttribute('inert', '');
    });
    const v = views[id];
    const acc = v.dataset.acc;
    if (acc) v.style.setProperty('--acc', acc);
    v.querySelector('.view-scroll').scrollTop = 0;

    const idx = NOTES.indexOf(id);
    site.classList.toggle('in-dim', idx > -1);
    if (idx > -1) {
        folio.textContent = String(idx).padStart(2, '0') + ' / ' + v.dataset.label;
        $('#prevLbl').textContent = views[NOTES[(idx - 1 + NOTES.length) % NOTES.length]].dataset.label;
        $('#nextLbl').textContent = views[NOTES[(idx + 1) % NOTES.length]].dataset.label;
        document.title = v.dataset.label + ' — Katula Vaishnavi';
    } else {
        folio.textContent = '';
        document.title = 'Katula Vaishnavi — Systems that hold up';
    }
    if (prev !== id) reveal(v);
    sections.show(v);
}

function originFrom(opts) {
    const e = opts.event;
    if (e && e.clientX) return { x: e.clientX, y: e.clientY };
    const el = opts.source;
    if (el) {
        const r = el.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    }
    return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
}

async function go(id, opts = {}) {
    if (!views[id] || busy) return;
    if (id === current) return;
    busy = true;
    const from = current ? views[current] : null;
    const to = views[id];
    if (opts.push !== false) {
        const url = id === 'home' ? location.pathname + location.search : '#' + id;
        history.pushState({ id }, '', url);
    }
    opts.source?.classList.add('glow');
    try {
        await portal.run({
            from, to,
            origin: originFrom(opts),
            style: to.dataset.portal || 'home',
            color: to.dataset.acc || '#FF3B1F',
            reduce,
            onSwap: () => setActive(id)
        });
    } catch (err) {
        setActive(id);
    }
    opts.source?.classList.remove('glow');
    busy = false;
    const focusTarget = to.querySelector('[tabindex="-1"]');
    if (focusTarget && opts.focus !== false) focusTarget.focus({ preventScroll: true });
}

/* ---------------- wiring ---------------- */
document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-go]');
    if (!el) return;
    e.preventDefault();
    go(el.dataset.go, { event: e, source: el.closest('.contents button, .dim-nav button') || null });
});
$('#prevNote').addEventListener('click', (e) => {
    const i = NOTES.indexOf(current);
    go(NOTES[(i - 1 + NOTES.length) % NOTES.length], { event: e, source: e.currentTarget });
});
$('#nextNote').addEventListener('click', (e) => {
    const i = NOTES.indexOf(current);
    go(NOTES[(i + 1) % NOTES.length], { event: e, source: e.currentTarget });
});

function step(dir) {
    const i = NOTES.indexOf(current);
    const next = i === -1 ? (dir > 0 ? NOTES[0] : NOTES[NOTES.length - 1]) : NOTES[(i + dir + NOTES.length) % NOTES.length];
    go(next);
}

document.addEventListener('keydown', (e) => {
    if (!root.classList.contains('entered') && !root.classList.contains('skip-boot')) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (/input|textarea|select/i.test(document.activeElement?.tagName || '')) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    else if (e.key === 'Escape') { if (current !== 'home') go('home'); }
    else if (/^[0-9]$/.test(e.key)) { go(NOTES[+e.key]); }
});

window.addEventListener('popstate', () => {
    const id = (location.hash || '').slice(1);
    go(views[id] ? id : 'home', { push: false, focus: false });
});

/* ---------------- theme ---------------- */
const invert = $('#invert');
function applyTheme(t) {
    root.setAttribute('data-theme', t);
    invert.setAttribute('aria-pressed', String(t === 'carbon'));
    try { localStorage.setItem('kv-theme', t); } catch (e) {}
    $('meta[name="theme-color"]').setAttribute('content', t === 'carbon' ? '#0E0D0B' : '#F2EFE8');
}
invert.setAttribute('aria-pressed', String(root.dataset.theme === 'carbon'));
invert.addEventListener('click', (e) => {
    const next = root.dataset.theme === 'carbon' ? 'paper' : 'carbon';
    if (!document.startViewTransition || reduce) { applyTheme(next); return; }
    const x = e.clientX || window.innerWidth - 80, y = e.clientY || 28;
    const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const t = document.startViewTransition(() => applyTheme(next));
    t.ready.then(() => {
        root.animate(
            { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
            { duration: 700, easing: 'cubic-bezier(.76,0,.24,1)', pseudoElement: '::view-transition-new(root)' }
        );
    }).catch(() => {});
});

/* ---------------- cursor + magnetic ---------------- */
if (finePointer && !reduce) {
    root.classList.add('has-cursor');
    const cur = $('#cursor');
    let tx = -100, ty = -100, cx = -100, cy = -100;
    window.addEventListener('pointermove', (e) => {
        tx = e.clientX; ty = e.clientY;
        const hot = e.target.closest && e.target.closest('a, button, [role="button"], canvas#dsaCanvas');
        cur.classList.toggle('hot', !!hot);
    }, { passive: true });
    window.addEventListener('pointerdown', () => cur.classList.add('down'));
    window.addEventListener('pointerup', () => cur.classList.remove('down'));
    (function loop() {
        cx += (tx - cx) * .22; cy += (ty - cy) * .22;
        cur.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
        requestAnimationFrame(loop);
    })();

    $$('[data-magnetic]').forEach(el => {
        el.addEventListener('pointermove', (e) => {
            const r = el.getBoundingClientRect();
            const dx = e.clientX - (r.left + r.width / 2);
            const dy = e.clientY - (r.top + r.height / 2);
            el.style.transform = `translate(${dx * .18}px, ${dy * .3}px)`;
        });
        el.addEventListener('pointerleave', () => {
            el.style.transition = 'transform .5s cubic-bezier(.22,.61,.36,1)';
            el.style.transform = '';
            setTimeout(() => { el.style.transition = ''; }, 500);
        });
    });
}

/* ---------------- stages ---------------- */
function enterSite(animate) {
    if (root.classList.contains('entered')) return;
    root.classList.add('entered');
    try { sessionStorage.setItem('kv-booted', '1'); } catch (e) {}
    $('meta[name="theme-color"]').setAttribute('content', root.dataset.theme === 'carbon' ? '#0E0D0B' : '#F2EFE8');
    const id = (location.hash || '').slice(1);
    const start = views[id] ? id : 'home';
    history.replaceState({ id: start }, '', start === 'home' ? location.pathname + location.search : '#' + start);
    setActive(start);
    if (animate && !reduce) {
        root.classList.add('arrive');
        setTimeout(() => root.classList.remove('arrive'), 1500);
    }
}

$('#replayIntro').addEventListener('click', () => {
    try { sessionStorage.removeItem('kv-booted'); } catch (e) {}
    location.href = location.pathname + location.search;
});
$('#skipLink').addEventListener('click', (e) => {
    if (root.classList.contains('entered') || root.classList.contains('skip-boot')) return;
    e.preventDefault();
    $('#skipIntro').click();
});

if (root.classList.contains('skip-boot')) {
    enterSite(false);
} else {
    setTimeout(preloadWarp, 1200);
    runBoot({
        reduce,
        onSkip: () => enterSite(false),
        onEnter: async () => {
            const boot = $('#boot');
            if (reduce) { enterSite(false); return; }
            boot.classList.add('quake');
            preloadWarp();
            await new Promise(r => setTimeout(r, 480));
            boot.classList.add('collapse');
            await playWarp({ onPeak: () => enterSite(true) });
        }
    });
}
