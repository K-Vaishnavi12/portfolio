/* Portal navigation between notes.
   The current view zooms into a circular opening; the next view expands out of it.
   Every destination draws its own decoration around the same ring. */

const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const easeOut = t => 1 - Math.pow(1 - t, 3);
const easeInOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeIn = t => t * t * t;

function rgba(hex, a) {
    const h = hex.replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

function rng(seed) {
    let s = seed >>> 0 || 1;
    return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

export function createPortal(canvas) {
    const ctx = canvas.getContext('2d');
    let W = 0, H = 0;

    function size() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        W = window.innerWidth; H = window.innerHeight;
        canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function ring(x, y, r, color, width, alpha, blur) {
        if (r <= 0 || alpha <= 0) return;
        ctx.save();
        ctx.strokeStyle = rgba(color, alpha);
        ctx.lineWidth = width;
        ctx.shadowColor = rgba(color, Math.min(1, alpha * 1.2));
        ctx.shadowBlur = blur;
        ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
        ctx.restore();
    }

    function streaks(x, y, rays, inner, outer, color, alpha, t, inward) {
        ctx.save();
        ctx.lineCap = 'round';
        for (const ray of rays) {
            const phase = (ray.o + t * ray.s) % 1;
            const k = inward ? 1 - phase : phase;
            const a0 = inner + (outer - inner) * k;
            const a1 = a0 + ray.l * (outer - inner) * (inward ? 1 : -1) * .35;
            const ca = Math.cos(ray.a), sa = Math.sin(ray.a);
            ctx.strokeStyle = rgba(ray.c ? '#ffffff' : color, alpha * (1 - Math.abs(.5 - k)));
            ctx.lineWidth = ray.w;
            ctx.beginPath();
            ctx.moveTo(x + ca * a0, y + sa * a0);
            ctx.lineTo(x + ca * Math.max(inner, a1), y + sa * Math.max(inner, a1));
            ctx.stroke();
        }
        ctx.restore();
    }

    const DECOR = {
        home(x, y, r, c, a, t) { ring(x, y, r * 1.18, c, 1, a * .5, 0); },
        rings(x, y, r, c, a, t) {
            for (let i = 1; i <= 3; i++) ring(x, y, r * (1 + i * .16 + Math.sin(t * 6 + i) * .02), c, 1.2, a * (1 - i * .25), 6);
        },
        orbit(x, y, r, c, a, t) {
            ring(x, y, r * 1.28, c, 1, a * .4, 0);
            for (let i = 0; i < 4; i++) {
                const ang = t * 5 + i * TAU / 4;
                ctx.save();
                ctx.fillStyle = rgba(c, a);
                ctx.shadowColor = rgba(c, a); ctx.shadowBlur = 14;
                ctx.fillRect(x + Math.cos(ang) * r * 1.28 - 6, y + Math.sin(ang) * r * 1.28 - 6, 12, 12);
                ctx.restore();
            }
        },
        vector(x, y, r, c, a, t) {
            const step = 26, span = r * 1.9;
            ctx.save();
            ctx.fillStyle = rgba(c, a * .8);
            for (let gx = -span; gx <= span; gx += step) {
                for (let gy = -span; gy <= span; gy += step) {
                    const d = Math.hypot(gx, gy);
                    if (d < r * 1.05 || d > span) continue;
                    const pull = 1 - clamp(t * 1.6) * .35;
                    ctx.fillRect(x + gx * pull - 1.5, y + gy * pull - 1.5, 3, 3);
                }
            }
            ctx.restore();
        },
        frame(x, y, r, c, a, t) {
            ctx.save();
            ctx.strokeStyle = rgba(c, a);
            ctx.shadowColor = rgba(c, a); ctx.shadowBlur = 8;
            for (let i = 0; i < 3; i++) {
                const s = r * (1.25 + i * .22);
                ctx.save();
                ctx.translate(x, y);
                ctx.rotate(t * (i % 2 ? -1.6 : 1.6) + i * .3);
                ctx.lineWidth = 1.5;
                ctx.strokeRect(-s, -s, s * 2, s * 2);
                ctx.restore();
            }
            ctx.restore();
        },
        pulse(x, y, r, c, a, t) {
            ctx.save();
            ctx.strokeStyle = rgba(c, a);
            ctx.lineWidth = 2;
            ctx.shadowColor = rgba(c, a); ctx.shadowBlur = 10;
            ctx.beginPath();
            const w = r * 3.2, x0 = x - w / 2;
            for (let i = 0; i <= 80; i++) {
                const u = i / 80;
                const beat = Math.abs(u - .5) < .06 ? Math.sin((u - .44) / .12 * TAU) * r * .7 : Math.sin(u * 30 + t * 20) * 2;
                const py = y + beat;
                if (i === 0) ctx.moveTo(x0 + u * w, py); else ctx.lineTo(x0 + u * w, py);
            }
            ctx.stroke();
            ctx.restore();
        },
        fork(x, y, r, c, a, t) {
            const off = r * .55 * (1 - clamp(t * 1.4));
            ctx.save();
            ctx.lineWidth = 3;
            ctx.shadowBlur = 12;
            ctx.strokeStyle = rgba(c, a); ctx.shadowColor = rgba(c, a);
            ctx.beginPath(); ctx.arc(x - off, y, r * 1.2, Math.PI * .55, Math.PI * 1.45); ctx.stroke();
            ctx.strokeStyle = rgba('#ffffff', a * .8);
            ctx.beginPath(); ctx.arc(x + off, y, r * 1.2, -Math.PI * .45, Math.PI * .45); ctx.stroke();
            ctx.restore();
        },
        constellation(x, y, r, c, a, t) {
            const pts = [];
            for (let i = 0; i < 7; i++) {
                const ang = i * TAU / 7 + t * 1.2;
                const rr = r * (1.25 + (i % 2) * .22);
                pts.push([x + Math.cos(ang) * rr, y + Math.sin(ang) * rr]);
            }
            ctx.save();
            ctx.strokeStyle = rgba(c, a * .7);
            ctx.lineWidth = 1;
            ctx.beginPath();
            pts.forEach((p, i) => { const q = pts[(i + 2) % pts.length]; ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); });
            ctx.stroke();
            ctx.fillStyle = rgba(c, a);
            ctx.shadowColor = rgba(c, a); ctx.shadowBlur = 12;
            pts.forEach(p => { ctx.beginPath(); ctx.arc(p[0], p[1], 5, 0, TAU); ctx.fill(); });
            ctx.restore();
        },
        tri(x, y, r, c, a, t) {
            const cols = [c, '#ffffff', c];
            for (let i = 0; i < 3; i++) {
                const ang = i * TAU / 3 - Math.PI / 2 + t * 2;
                ring(x + Math.cos(ang) * r * .42, y + Math.sin(ang) * r * .42, r * .9, cols[i], 1.4, a * .8, 8);
            }
        },
        ticks(x, y, r, c, a, t) {
            ctx.save();
            ctx.strokeStyle = rgba(c, a);
            ctx.lineWidth = 1.5;
            for (let i = 0; i < 72; i++) {
                const ang = i * TAU / 72 + t * 1.5;
                const l = i % 6 === 0 ? 14 : 6;
                const r0 = r * 1.14;
                ctx.beginPath();
                ctx.moveTo(x + Math.cos(ang) * r0, y + Math.sin(ang) * r0);
                ctx.lineTo(x + Math.cos(ang) * (r0 + l), y + Math.sin(ang) * (r0 + l));
                ctx.stroke();
            }
            ctx.restore();
        },
        scatter(x, y, r, c, a, t, rays) {
            ctx.save();
            ctx.fillStyle = rgba(c, a);
            ctx.shadowColor = rgba(c, a); ctx.shadowBlur = 8;
            rays.forEach((ray, i) => {
                if (i % 2) return;
                const d = r * (1.1 + ((ray.o + t * ray.s * 2) % 1) * 1.4);
                ctx.fillRect(x + Math.cos(ray.a) * d - 2, y + Math.sin(ray.a) * d - 2, 4, 4);
            });
            ctx.restore();
        },
        waves(x, y, r, c, a, t) {
            for (let i = 0; i < 4; i++) {
                const k = ((t * 1.8) + i / 4) % 1;
                ring(x, y, r * (1 + k * 1.6), c, 1.5, a * (1 - k), 6);
            }
        }
    };

    function run({ from, to, origin, style, color, reduce, onSwap }) {
        return new Promise((resolve) => {
            if (reduce || !from) {
                onSwap();
                to.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' });
                resolve();
                return;
            }

            size();
            canvas.classList.add('on');

            const vr = to.parentElement.getBoundingClientRect();
            const x = origin.x, y = origin.y;
            const lx = x - vr.left, ly = y - vr.top;
            const R = Math.hypot(Math.max(lx, vr.width - lx), Math.max(ly, vr.height - ly)) + 40;
            const rOpen = Math.max(70, Math.min(W, H) * .1);
            const decor = DECOR[style] || DECOR.home;

            const rand = rng((x * 73856093) ^ (y * 19349663) ^ style.length * 83492791);
            const rays = [];
            const count = W < 700 ? 60 : 110;
            for (let i = 0; i < count; i++) {
                rays.push({ a: rand() * TAU, o: rand(), s: .9 + rand() * 1.8, l: .3 + rand() * .7, w: .6 + rand() * 1.8, c: rand() < .25 });
            }

            const fromScroll = from.querySelector('.view-scroll');
            const toScroll = to.querySelector('.view-scroll');
            from.classList.add('is-leaving');
            fromScroll.style.transformOrigin = `${lx}px ${ly}px`;

            const T = 980, OPEN = .36;
            let swapped = false;
            const start = performance.now();

            function frame(now) {
                const p = clamp((now - start) / T);
                const t = (now - start) / 1000;
                ctx.clearRect(0, 0, W, H);

                if (p < OPEN) {
                    const q = p / OPEN;
                    const wob = Math.sin(q * Math.PI * 6) * (1 - q) * .8;
                    fromScroll.style.transform = `scale(${1 + .1 * easeIn(q)}) skewX(${wob}deg)`;
                    fromScroll.style.filter = `blur(${q * 1.6}px) saturate(${1 + q * .4})`;

                    const r = rOpen * easeOut(q);
                    ctx.save();
                    const g = ctx.createRadialGradient(x, y, 0, x, y, Math.max(1, r));
                    g.addColorStop(0, 'rgba(255,255,255,.95)');
                    g.addColorStop(.55, rgba(color, .55));
                    g.addColorStop(1, rgba(color, .05));
                    ctx.fillStyle = g;
                    ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, TAU); ctx.fill();
                    ctx.restore();
                    streaks(x, y, rays, r, Math.max(W, H) * .7, color, .55 * q, t, true);
                    ring(x, y, r, color, 3, 1, 24);
                    decor(x, y, r, color, q, t, rays);
                } else {
                    if (!swapped) {
                        swapped = true;
                        onSwap();
                        to.classList.add('is-entering');
                        toScroll.style.transformOrigin = `${lx}px ${ly}px`;
                    }
                    const q = (p - OPEN) / (1 - OPEN);
                    const e = easeInOut(q);
                    const r = rOpen + (R - rOpen) * e;

                    to.style.clipPath = `circle(${r}px at ${lx}px ${ly}px)`;
                    toScroll.style.transform = `scale(${1.3 - .3 * e})`;
                    toScroll.style.filter = `blur(${(1 - e) * 6}px)`;

                    fromScroll.style.transform = `scale(${1.1 + 1.1 * e})`;
                    fromScroll.style.filter = `blur(${1.6 + e * 10}px)`;
                    from.style.opacity = String(1 - e);

                    const fade = Math.pow(1 - q, .8);
                    streaks(x, y, rays, r, r + Math.max(W, H) * .5, color, .6 * fade, t, false);
                    ring(x, y, r, color, 3 + 6 * (1 - q), fade, 30);
                    ring(x, y, r - 8, '#ffffff', 1, fade * .6, 0);
                    decor(x, y, r, color, fade, t, rays);
                }

                if (p < 1) { requestAnimationFrame(frame); return; }

                ctx.clearRect(0, 0, W, H);
                canvas.classList.remove('on');
                from.classList.remove('is-leaving');
                from.style.opacity = '';
                fromScroll.style.transform = fromScroll.style.filter = fromScroll.style.transformOrigin = '';
                to.classList.remove('is-entering');
                to.style.clipPath = '';
                toScroll.style.transform = toScroll.style.filter = toScroll.style.transformOrigin = '';
                resolve();
            }
            requestAnimationFrame(frame);
        });
    }

    return { run };
}
