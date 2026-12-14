/* Stage 1 — the black developer console. */

const SNIPPETS = [
    'graph.add_node("supervisor", brief)',
    'index = faiss.IndexFlatIP(384)',
    'SELECT region, SUM(net_sales)\n  FROM fact_sales GROUP BY 1;',
    '@app.post("/predict")',
    'XGBClassifier(n_estimators=400)',
    'peft.LoraConfig(r=16, alpha=32)',
    'dag = DAG("retail_sales_etl")',
    'retries=3, retry_exponential_backoff=True',
    'shap.TreeExplainer(model)',
    'ragas.evaluate(ds, [faithfulness])',
    'valid_to = CURRENT_DATE  -- SCD2',
    'ollama.chat(model="phi3")',
    'IsolationForest(contamination=.02)',
    'hands.process(frame)  # pinch',
    'tfidf.fit_transform(corpus)',
    'docker compose up -d',
    'quantiles = [0.1, 0.5, 0.9]',
    'BitsAndBytesConfig(load_in_4bit=True)',
    'git commit -m "measure, then trust"',
    'curl -X POST /api/analyze'
];

const LOG = [
    'Booting developer environment...',
    'Loading AI systems...',
    'Connecting data pipelines...',
    'Initializing intelligent agents...',
    'Establishing space-time connection...',
    'Ready to explore.'
];

export function runBoot({ onEnter, onSkip, reduce }) {
    const boot = document.getElementById('boot');
    const codeLayer = document.getElementById('bootCode');
    const field = document.getElementById('bootField');
    const clock = document.getElementById('bootClock');
    const cmd = document.getElementById('bootCmd');
    const caret = document.getElementById('bootCaret');
    const init = document.getElementById('bootInit');
    const log = document.getElementById('bootLog');
    const bar = document.getElementById('bootBar');
    const pct = document.getElementById('bootPct');
    const btn = document.getElementById('enterBtn');
    const skipBtn = document.getElementById('skipIntro');

    let alive = true;
    let fast = reduce;
    let ready = false;
    const wait = (ms) => new Promise(r => setTimeout(r, fast ? 0 : ms));

    /* floating code */
    if (!reduce) {
        const n = window.innerWidth < 700 ? 9 : 18;
        for (let i = 0; i < n; i++) {
            const s = document.createElement('span');
            s.textContent = SNIPPETS[i % SNIPPETS.length];
            const r = Math.random();
            if (r < .22) s.className = 'g';
            else if (r < .45) s.className = 'b';
            s.style.left = (4 + Math.random() * 84) + '%';
            s.style.top = (6 + Math.random() * 84) + '%';
            const dur = 14 + Math.random() * 14;
            s.style.animationDuration = dur + 's';
            s.style.animationDelay = (-Math.random() * dur) + 's';
            s.style.fontSize = (10.5 + Math.random() * 3) + 'px';
            codeLayer.appendChild(s);
        }
        window.addEventListener('pointermove', onParallax, { passive: true });
    }
    function onParallax(e) {
        const x = e.clientX / window.innerWidth - .5;
        const y = e.clientY / window.innerHeight - .5;
        codeLayer.style.transform = `translate3d(${x * -18}px, ${y * -12}px, 0)`;
    }

    /* particle field */
    const ctx = field.getContext('2d');
    let W = 0, H = 0, dpr = 1, raf = 0;
    const P = [];
    function size() {
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        W = field.clientWidth; H = field.clientHeight;
        field.width = W * dpr; field.height = H * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    size();
    window.addEventListener('resize', size);
    const count = window.innerWidth < 700 ? 40 : 80;
    for (let i = 0; i < count; i++) {
        P.push({
            x: Math.random() * W, y: Math.random() * H,
            vx: (Math.random() - .5) * .12, vy: (Math.random() - .5) * .12 - .04,
            r: Math.random() * 1.3 + .3,
            c: Math.random() < .5 ? '77,141,255' : (Math.random() < .5 ? '92,242,164' : '232,236,242'),
            tw: Math.random() * Math.PI * 2
        });
    }
    function frame(t) {
        if (!alive) return;
        ctx.clearRect(0, 0, W, H);
        for (let i = 0; i < P.length; i++) {
            const p = P[i];
            p.x += p.vx; p.y += p.vy;
            if (p.x < -10) p.x = W + 10; if (p.x > W + 10) p.x = -10;
            if (p.y < -10) p.y = H + 10; if (p.y > H + 10) p.y = -10;
            const a = .35 + .35 * Math.sin(t * .0012 + p.tw);
            ctx.beginPath();
            ctx.fillStyle = `rgba(${p.c},${a})`;
            ctx.shadowColor = `rgba(${p.c},.9)`;
            ctx.shadowBlur = 8;
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.shadowBlur = 0;
        ctx.lineWidth = .5;
        for (let i = 0; i < P.length; i++) {
            for (let j = i + 1; j < P.length; j++) {
                const dx = P[i].x - P[j].x, dy = P[i].y - P[j].y;
                const d2 = dx * dx + dy * dy;
                if (d2 < 9000) {
                    ctx.strokeStyle = `rgba(77,141,255,${.08 * (1 - d2 / 9000)})`;
                    ctx.beginPath(); ctx.moveTo(P[i].x, P[i].y); ctx.lineTo(P[j].x, P[j].y); ctx.stroke();
                }
            }
        }
        raf = requestAnimationFrame(frame);
    }
    if (!reduce) raf = requestAnimationFrame(frame);

    /* clock */
    const tick = () => {
        const d = new Date();
        clock.textContent = d.toTimeString().slice(0, 8) + ' IST';
    };
    tick();
    const clockId = setInterval(tick, 1000);

    /* sequence */
    async function sequence() {
        await wait(250);
        boot.classList.add('hello-in');
        await wait(1350);
        const text = 'kv-universe --boot --user vaishnavi';
        for (let i = 1; i <= text.length; i++) {
            if (!alive) return;
            cmd.textContent = text.slice(0, i);
            await wait(26);
        }
        await wait(260);
        init.classList.add('on');
        await wait(420);
        for (let i = 0; i < LOG.length; i++) {
            if (!alive) return;
            const li = document.createElement('li');
            const last = i === LOG.length - 1;
            li.innerHTML = '<span class="gt">&gt;</span><span></span>';
            li.lastChild.textContent = LOG[i];
            if (last) li.classList.add('ready');
            log.appendChild(li);
            const p = Math.round(((i + 1) / LOG.length) * 100);
            bar.style.width = p + '%';
            pct.textContent = p + '%';
            await wait(last ? 120 : 260 + Math.random() * 200);
            if (!last) {
                const ok = document.createElement('span');
                ok.className = 'ok';
                ok.textContent = '[ OK ]';
                li.appendChild(ok);
                await wait(90);
            }
        }
        caret.style.display = 'none';
        makeReady();
    }
    function makeReady() {
        if (ready) return;
        ready = true;
        btn.disabled = false;
        btn.classList.add('ready');
        try { btn.focus({ preventScroll: true }); } catch (e) {}
    }
    sequence();

    /* glow follows pointer inside the button */
    btn.addEventListener('pointermove', (e) => {
        const r = btn.getBoundingClientRect();
        btn.style.setProperty('--gx', ((e.clientX - r.left) / r.width * 100) + '%');
        btn.style.setProperty('--gy', ((e.clientY - r.top) / r.height * 100) + '%');
    });

    function teardown() {
        alive = false;
        cancelAnimationFrame(raf);
        clearInterval(clockId);
        window.removeEventListener('pointermove', onParallax);
        window.removeEventListener('resize', size);
        document.removeEventListener('keydown', onKey);
    }

    let done = false;
    btn.addEventListener('click', () => {
        if (!ready || done) return;
        done = true;
        btn.disabled = true;
        teardown();
        onEnter();
    });
    skipBtn.addEventListener('click', () => {
        if (done) return;
        done = true;
        teardown();
        onSkip();
    });
    function onKey(e) {
        if (e.key !== 'Enter' || e.target === btn) return;
        e.preventDefault();
        if (ready) btn.click();
        else { fast = true; }
    }
    document.addEventListener('keydown', onKey);

    return { teardown };
}
