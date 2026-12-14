/* Interactions that live inside individual notes. */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

export function initSections({ go, toast, reduce }) {
    initNow();
    initAgents();
    initPipe();
    initMedi();
    initKit(go);
    initCopy(toast);
    const dsa = initDsa(reduce);
    $$('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });

    return {
        show(view) {
            countUp(view, reduce);
            if (view.id === 'dsa') dsa.start(); else dsa.stop();
        }
    };
}

/* ---------- 00 profile ---------- */
function initNow() {
    const TEXT = {
        building: 'Evaluation harnesses for retrieval systems, and agents whose numbers come from models rather than from the LLM.',
        learning: 'System design, retrieval at scale, and the operations side of MLOps.',
        seeking: 'AI/ML, SDE or Data roles and internships starting 2027, in a team that ships models into real products.'
    };
    const out = $('#nowText');
    const tabs = $$('.now-tab');
    const set = (k) => {
        tabs.forEach(t => t.setAttribute('aria-pressed', String(t.dataset.now === k)));
        out.textContent = TEXT[k];
    };
    tabs.forEach(t => t.addEventListener('click', () => set(t.dataset.now)));
    set('building');
}

/* ---------- count-up ---------- */
function countUp(view, reduce) {
    $$('[data-count]', view).forEach(el => {
        const n = parseInt(el.dataset.count, 10);
        if (isNaN(n)) return;
        if (reduce) { el.textContent = n; return; }
        const start = performance.now(), d = 1100;
        el.textContent = '0';
        (function f(now) {
            const p = Math.min((now - start) / d, 1);
            el.textContent = Math.round(n * (1 - Math.pow(1 - p, 3)));
            if (p < 1) requestAnimationFrame(f);
        })(start);
    });
}

/* ---------- 01 corporate ---------- */
function initAgents() {
    const DATA = {
        chair: ['Chairman briefing', 'LangGraph supervisor · local LLM through Ollama', 'Collects every agent\'s output and writes one briefing. The LLM only writes prose around figures the models have already produced.'],
        stock: ['Stock agent', 'ARIMA + LSTM', 'Reads market data, compares a stock with the Sensex, and attaches a 5-day price forecast from trained models.'],
        risk: ['Risk agent', 'IsolationForest + autoencoder ensemble', 'Flags unusual movements as anomalies. The flag comes from the ensemble, not from a language model\'s impression.'],
        senti: ['Sentiment agent', 'TF-IDF + logistic regression baseline · fine-tuned DistilBERT', 'Scores news and filings as positive, neutral or negative. The baseline stays as a sanity check on the transformer.'],
        legal: ['Legal agent', 'Fine-tuned DistilBERT', 'Labels legal text so the briefing can point to the clauses that matter.']
    };
    const name = $('#agentName'), model = $('#agentModel'), note = $('#agentNote');
    const btns = $$('.agent');
    btns.forEach(b => b.addEventListener('click', () => {
        const d = DATA[b.dataset.agent];
        btns.forEach(x => x.classList.toggle('is-on', x === b));
        name.textContent = d[0]; model.textContent = d[1]; note.textContent = d[2];
    }));
}

/* ---------- 02 rag ---------- */
function initPipe() {
    const STEPS = [
        ['Streamlit', 'A customer-style product question enters the Streamlit demo, which can switch between all three systems.'],
        ['sentence-transformers', 'The question is embedded with a sentence-transformer, in the same vector space as the Amazon Q&A corpus.'],
        ['FAISS · LangChain', 'FAISS returns the nearest product Q&A passages, and LangChain\'s retrieval chain packs them into the prompt as evidence.'],
        ['QLoRA · PEFT · bitsandbytes', 'An instruction LLM fine-tuned with LoRA adapters on a 4-bit NF4 base writes the answer, constrained to the retrieved context.'],
        ['RAGAS', 'Faithfulness, answer relevancy, context precision and context recall are scored for each system, so a reduction in hallucination is measured, not assumed.']
    ];
    const tool = $('#pipeTool'), text = $('#pipeText');
    const btns = $$('#pipe button');
    btns.forEach(b => b.addEventListener('click', () => {
        const s = STEPS[+b.dataset.step];
        btns.forEach(x => x.classList.toggle('is-on', x === b));
        tool.textContent = s[0];
        text.textContent = s[1];
        text.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'ease-out' });
    }));
}

/* ---------- 07 medicare ---------- */
function initMedi() {
    const LANG = {
        en: ['How do I book an appointment?', 'Pick a doctor and a time slot on the Appointments page. I can walk you through the steps, but I can\'t diagnose or prescribe.'],
        hi: ['मैं अपॉइंटमेंट कैसे बुक करूँ?', 'अपॉइंटमेंट पेज पर डॉक्टर और समय चुनें। मैं प्रक्रिया समझा सकता हूँ, लेकिन निदान या दवा नहीं बता सकता।'],
        te: ['అపాయింట్‌మెంట్ ఎలా బుక్ చేయాలి?', 'అపాయింట్‌మెంట్స్ పేజీలో డాక్టర్‌ను, సమయాన్ని ఎంచుకోండి. నేను దశలను వివరించగలను, కానీ రోగనిర్ధారణ లేదా మందులు సూచించలేను.']
    };
    const q = $('#chatQ'), a = $('#chatA');
    const btns = $$('.lang-switch button');
    const set = (k) => {
        btns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === k)));
        [q, a].forEach(el => { el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; });
        q.textContent = LANG[k][0];
        a.textContent = LANG[k][1];
        q.lang = a.lang = k;
    };
    btns.forEach(b => b.addEventListener('click', () => set(b.dataset.lang)));
    set('en');
}

/* ---------- 09 toolkit ---------- */
function initKit(go) {
    const read = $('#kitRead');
    const btns = $$('#kit button');
    const label = id => document.getElementById(id)?.dataset.label || id;
    btns.forEach(b => {
        const ids = (b.dataset.in || '').split(/\s+/).filter(Boolean);
        if (ids.length) {
            const sup = document.createElement('sup');
            sup.textContent = ids.length;
            b.appendChild(sup);
        }
        b.setAttribute('aria-pressed', 'false');
        b.addEventListener('click', () => {
            const on = b.getAttribute('aria-pressed') === 'true';
            btns.forEach(x => x.setAttribute('aria-pressed', 'false'));
            read.innerHTML = '<p class="mono-label">Evidence</p>';
            if (on) {
                read.insertAdjacentHTML('beforeend', '<p class="kit-empty">Select a tool.</p>');
                return;
            }
            b.setAttribute('aria-pressed', 'true');
            const name = b.firstChild.textContent.trim();
            if (!ids.length) {
                const p = document.createElement('p');
                p.className = 'kit-empty';
                p.textContent = name + ' isn\'t featured in these notes yet.';
                read.appendChild(p);
                return;
            }
            ids.forEach(id => {
                const link = document.createElement('button');
                link.type = 'button';
                link.textContent = label(id) + ' →';
                link.addEventListener('click', (e) => go(id, { event: e, source: link }));
                read.appendChild(link);
            });
        });
    });
}

/* ---------- 10 contact ---------- */
function initCopy(toast) {
    $('#copyEmail')?.addEventListener('click', async () => {
        try {
            await navigator.clipboard.writeText('kvaishu0405@gmail.com');
            toast('Email copied');
        } catch (e) {
            toast('kvaishu0405@gmail.com');
        }
    });
}

/* ---------- 06 spatial dsa: a small spring lab ---------- */
function initDsa(reduce) {
    const canvas = $('#dsaCanvas');
    if (!canvas) return { start() {}, stop() {} };
    const ctx = canvas.getContext('2d');
    const acc = getComputedStyle(document.getElementById('dsa')).getPropertyValue('--acc').trim() || '#E8B100';
    let W = 0, H = 0, raf = 0, running = false, shape = 'tree';
    let nodes = [], edges = [], drag = null, hover = null;

    const SHAPES = {
        tree: {
            pts: [[.5, .16], [.3, .4], [.7, .4], [.18, .66], [.4, .66], [.6, .66], [.82, .66]],
            e: [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6]],
            v: [50, 30, 70, 20, 40, 60, 80]
        },
        list: {
            pts: [[.12, .45], [.27, .45], [.42, .45], [.57, .45], [.72, .45], [.87, .45]],
            e: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]],
            v: [3, 8, 1, 9, 4, 7]
        },
        graph: {
            pts: [[.5, .14], [.78, .3], [.78, .62], [.5, .76], [.22, .62], [.22, .3], [.5, .45]],
            e: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [6, 0], [6, 2], [6, 4]],
            v: ['A', 'B', 'C', 'D', 'E', 'F', 'G']
        }
    };

    function size() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        W = canvas.clientWidth; H = canvas.clientHeight;
        canvas.width = W * dpr; canvas.height = H * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function build(name) {
        shape = name;
        const s = SHAPES[name];
        const old = nodes;
        nodes = s.pts.map((p, i) => ({
            tx: p[0], ty: p[1],
            x: old[i] ? old[i].x : p[0] * W + (Math.random() - .5) * 80,
            y: old[i] ? old[i].y : p[1] * H + (Math.random() - .5) * 80,
            vx: 0, vy: 0, v: s.v[i]
        }));
        edges = s.e;
        if (!running) draw();
    }

    function step() {
        for (const n of nodes) {
            if (n === drag) continue;
            n.vx += (n.tx * W - n.x) * .035;
            n.vy += (n.ty * H - n.y) * .035;
        }
        for (const [a, b] of edges) {
            const A = nodes[a], B = nodes[b];
            const rest = Math.hypot((A.tx - B.tx) * W, (A.ty - B.ty) * H);
            const dx = B.x - A.x, dy = B.y - A.y;
            const d = Math.hypot(dx, dy) || 1;
            const f = (d - rest) * .02;
            const fx = dx / d * f, fy = dy / d * f;
            if (A !== drag) { A.vx += fx; A.vy += fy; }
            if (B !== drag) { B.vx -= fx; B.vy -= fy; }
        }
        for (const n of nodes) {
            if (n === drag) continue;
            n.vx *= .82; n.vy *= .82;
            n.x += n.vx; n.y += n.vy;
        }
    }

    function draw() {
        ctx.clearRect(0, 0, W, H);
        ctx.strokeStyle = 'rgba(242,239,232,.08)';
        ctx.lineWidth = 1;
        for (let x = 0; x < W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
        for (let y = 0; y < H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

        ctx.lineWidth = 2;
        for (const [a, b] of edges) {
            const A = nodes[a], B = nodes[b];
            const hot = A === drag || B === drag;
            ctx.strokeStyle = hot ? acc : 'rgba(242,239,232,.45)';
            ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.stroke();
            if (shape === 'list') {
                const ang = Math.atan2(B.y - A.y, B.x - A.x);
                const ex = B.x - Math.cos(ang) * 24, ey = B.y - Math.sin(ang) * 24;
                ctx.beginPath();
                ctx.moveTo(ex, ey);
                ctx.lineTo(ex - Math.cos(ang - .5) * 9, ey - Math.sin(ang - .5) * 9);
                ctx.moveTo(ex, ey);
                ctx.lineTo(ex - Math.cos(ang + .5) * 9, ey - Math.sin(ang + .5) * 9);
                ctx.stroke();
            }
        }
        const r = Math.max(18, Math.min(26, W / 30));
        for (const n of nodes) {
            const hot = n === drag || n === hover;
            ctx.save();
            if (hot) { ctx.shadowColor = acc; ctx.shadowBlur = 28; }
            ctx.fillStyle = hot ? acc : '#F2EFE8';
            ctx.beginPath(); ctx.arc(n.x, n.y, hot ? r * 1.15 : r, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
            ctx.fillStyle = '#12110F';
            ctx.font = '600 13px "IBM Plex Mono", monospace';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(String(n.v), n.x, n.y + 1);
        }
    }

    function loop() {
        if (!running) return;
        step(); draw();
        raf = requestAnimationFrame(loop);
    }

    const pick = (x, y) => nodes.find(n => Math.hypot(n.x - x, n.y - y) < 30);
    const local = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };

    canvas.addEventListener('pointerdown', e => {
        const [x, y] = local(e);
        drag = pick(x, y);
        if (drag) { canvas.setPointerCapture(e.pointerId); canvas.classList.add('grabbing'); }
    });
    canvas.addEventListener('pointermove', e => {
        const [x, y] = local(e);
        if (drag) { drag.x = x; drag.y = y; drag.vx = drag.vy = 0; }
        else hover = pick(x, y) || null;
        if (!running) draw();
    });
    const release = () => { drag = null; canvas.classList.remove('grabbing'); };
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);

    $$('.dsa-btns button').forEach(b => b.addEventListener('click', () => {
        $$('.dsa-btns button').forEach(x => x.classList.toggle('is-on', x === b));
        build(b.dataset.shape);
    }));

    window.addEventListener('resize', () => { if (running) { size(); } });

    return {
        start() {
            if (running) return;
            size();
            if (!nodes.length) build('tree');
            if (reduce) {
                nodes.forEach(n => { n.x = n.tx * W; n.y = n.ty * H; });
                draw();
            }
            running = true;
            loop();
        },
        stop() {
            running = false;
            cancelAnimationFrame(raf);
        }
    };
}
