/* Stage 2 — the time-space transit.
   Three.js is fetched lazily; a Canvas 2D version runs if WebGL or the CDN is unavailable. */

const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
let threeLoad = null;

export function preloadWarp() {
    if (!threeLoad) threeLoad = import(THREE_URL).catch(() => null);
    return threeLoad;
}

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const easeIn = (t) => t * t * t;
const wait = (ms) => new Promise(r => setTimeout(r, ms));

export async function playWarp({ duration = 3300, onPeak }) {
    const warp = document.getElementById('warp');
    const canvas = document.getElementById('warpCanvas');
    const flash = document.getElementById('warpFlash');
    let peaked = false;
    const peak = () => { if (!peaked) { peaked = true; onPeak(); } };

    warp.classList.add('on');
    canvas.style.opacity = '0';
    canvas.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 520, easing: 'ease-out', fill: 'forwards' });

    try {
        const THREE = await Promise.race([preloadWarp(), wait(1600).then(() => null)]);
        let run = null;
        if (THREE) {
            try { run = threeWarp(THREE, canvas); } catch (e) { run = null; }
        }
        if (!run) run = canvasWarp(canvas);
        await timeline(duration, (p, dt) => {
            run.update(p, dt);
            flash.style.opacity = String(smooth(.6, .97, p));
        });
        flash.style.opacity = '1';
        run.dispose();
    } catch (e) {
        flash.style.opacity = '1';
    }

    peak();
    warp.classList.add('dissolve');
    await wait(60);
    const fade = flash.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1000, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
    try { await fade.finished; } catch (e) {}
    warp.classList.remove('on', 'dissolve');
    flash.style.opacity = '0';
    fade.cancel();
}

function timeline(duration, step) {
    return new Promise((resolve) => {
        const start = performance.now();
        let last = start;
        function f(now) {
            const p = clamp((now - start) / duration);
            step(p, Math.min((now - last) / 1000, .05));
            last = now;
            if (p < 1) requestAnimationFrame(f);
            else resolve();
        }
        requestAnimationFrame(f);
    });
}

/* ---------------------------------------------------------------- WebGL */
function threeWarp(THREE, canvas) {
    const W = window.innerWidth, H = window.innerHeight;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(W, H, false);
    renderer.setClearColor(0x000000, 1);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(58, W / H, .1, 600);

    /* tunnel of light streaks */
    const tubeGeo = new THREE.CylinderGeometry(6, 6, 360, 160, 1, true);
    tubeGeo.rotateX(Math.PI / 2);
    tubeGeo.translate(0, 0, -175);
    const tunnelMat = new THREE.ShaderMaterial({
        side: THREE.BackSide,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
            uTravel: { value: 0 },
            uOpacity: { value: 0 },
            uStretch: { value: 0 },
            uA: { value: new THREE.Color('#4D8DFF') },
            uB: { value: new THREE.Color('#ffffff') },
            uC: { value: new THREE.Color('#5CF2A4') }
        },
        vertexShader: `
            varying vec2 vUv; varying float vZ;
            void main(){
                vUv = uv;
                vec4 wp = modelMatrix * vec4(position, 1.0);
                vZ = wp.z;
                gl_Position = projectionMatrix * viewMatrix * wp;
            }`,
        fragmentShader: `
            uniform float uTravel, uOpacity, uStretch;
            uniform vec3 uA, uB, uC;
            varying vec2 vUv; varying float vZ;
            float h(float n){ return fract(sin(n) * 43758.5453123); }
            void main(){
                float cols = 260.0;
                float id = floor(vUv.x * cols);
                float r1 = h(id), r2 = h(id + 19.7), r3 = h(id + 41.3);
                float lane = fract(vUv.x * cols);
                float laneMask = smoothstep(0.0, 0.4, lane) * smoothstep(1.0, 0.6, lane);
                float z = -vZ;
                float s = fract(z * (0.012 + 0.02 * r2) + uTravel * (0.6 + r1 * 1.4) + r3 * 7.0);
                float tail = mix(22.0, 3.5, uStretch);
                float streak = pow(1.0 - s, tail) * smoothstep(0.0, 0.015, s);
                float on = step(0.42, r2);
                float far = smoothstep(340.0, 30.0, z);
                float near = smoothstep(0.0, 8.0, z);
                vec3 col = r3 < 0.18 ? uC : mix(uA, uB, r1 * 0.85);
                float a = streak * on * laneMask * far * near * uOpacity;
                gl_FragColor = vec4(col * a * 1.8, a);
            }`
    });
    scene.add(new THREE.Mesh(tubeGeo, tunnelMat));

    /* star streaks */
    const N = window.innerWidth < 700 ? 900 : 1700;
    const stars = new Float32Array(N * 3);
    const pos = new Float32Array(N * 6);
    const col = new Float32Array(N * 6);
    const palette = [[1, 1, 1], [.62, .76, 1], [.6, 1, .82], [1, .82, .74]];
    for (let i = 0; i < N; i++) {
        const r = .5 + Math.random() * 5.2, a = Math.random() * Math.PI * 2;
        stars[i * 3] = Math.cos(a) * r;
        stars[i * 3 + 1] = Math.sin(a) * r;
        stars[i * 3 + 2] = -Math.random() * 340;
        const c = palette[Math.random() < .6 ? 0 : (Math.random() * palette.length) | 0];
        col.set([c[0], c[1], c[2], c[0] * .08, c[1] * .08, c[2] * .12], i * 6);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const starMat = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    scene.add(new THREE.LineSegments(starGeo, starMat));

    /* expanding energy waves */
    const ringGeo = new THREE.RingGeometry(.965, 1, 160);
    const rings = [];
    for (let i = 0; i < 10; i++) {
        const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({
            color: i % 3 === 0 ? 0x9cf7cc : 0xa9c6ff, transparent: true, opacity: 0,
            blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
        }));
        m.visible = false;
        m.userData = { life: 0, live: false };
        scene.add(m);
        rings.push(m);
    }
    let nextRing = 0, ringClock = 0;

    /* the light at the end */
    const tex = (() => {
        const c = document.createElement('canvas');
        c.width = c.height = 256;
        const g = c.getContext('2d');
        const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
        grd.addColorStop(0, 'rgba(255,255,255,1)');
        grd.addColorStop(.18, 'rgba(255,255,255,.95)');
        grd.addColorStop(.42, 'rgba(160,195,255,.45)');
        grd.addColorStop(1, 'rgba(77,141,255,0)');
        g.fillStyle = grd;
        g.fillRect(0, 0, 256, 256);
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        return t;
    })();
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }));
    glow.position.set(0, 0, -40);
    scene.add(glow);

    let travel = 0, roll = 0;

    function update(p, dt) {
        const speed = 3 + 320 * Math.pow(p, 2.4);
        travel += speed * dt * .016;

        tunnelMat.uniforms.uTravel.value = travel;
        tunnelMat.uniforms.uOpacity.value = smooth(.1, .32, p);
        tunnelMat.uniforms.uStretch.value = smooth(.25, .85, p);

        const len = .25 + speed * .05;
        for (let i = 0; i < N; i++) {
            let z = stars[i * 3 + 2] + speed * dt;
            if (z > 2) z -= 340;
            stars[i * 3 + 2] = z;
            const x = stars[i * 3], y = stars[i * 3 + 1];
            pos[i * 6] = x; pos[i * 6 + 1] = y; pos[i * 6 + 2] = z;
            pos[i * 6 + 3] = x; pos[i * 6 + 4] = y; pos[i * 6 + 5] = z - len;
        }
        starGeo.attributes.position.needsUpdate = true;
        starMat.opacity = smooth(.06, .3, p);

        ringClock += dt;
        if (p > .1 && p < .78 && ringClock > .2) {
            ringClock = 0;
            const r = rings[nextRing++ % rings.length];
            r.userData.life = 0; r.userData.live = true; r.visible = true;
            r.position.set(0, 0, -26);
        }
        for (const r of rings) {
            if (!r.userData.live) continue;
            r.userData.life += dt;
            const l = r.userData.life;
            const s = .15 + l * (9 + p * 20);
            r.scale.set(s, s, 1);
            r.position.z += speed * dt * .25;
            r.material.opacity = Math.max(0, 1 - l / 1.15) * .85;
            if (l > 1.15) { r.userData.live = false; r.visible = false; }
        }

        const g = smooth(0, .12, p) * (.6 + .4 * Math.sin(p * 40));
        glow.material.opacity = Math.min(1, .25 + g + p);
        const gs = .5 + 2 * smooth(0, .2, p) + 200 * easeIn(smooth(.45, 1, p));
        glow.scale.set(gs, gs, 1);

        camera.fov = 58 + 52 * easeIn(p);
        camera.updateProjectionMatrix();
        roll += dt * (.12 + 1.6 * p * p);
        camera.rotation.z = roll;
        const shake = p < .16 ? (1 - p / .16) * .05 : 0;
        camera.position.x = (Math.random() - .5) * shake;
        camera.position.y = (Math.random() - .5) * shake;

        renderer.render(scene, camera);
    }

    function dispose() {
        tubeGeo.dispose(); tunnelMat.dispose();
        starGeo.dispose(); starMat.dispose();
        ringGeo.dispose(); rings.forEach(r => r.material.dispose());
        tex.dispose(); glow.material.dispose();
        renderer.dispose();
    }

    update(0, 0);
    return { update, dispose };
}

/* ---------------------------------------------------------------- Canvas 2D fallback */
function canvasWarp(canvas) {
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const W = window.innerWidth, H = window.innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cx = W / 2, cy = H / 2, F = Math.max(W, H) * .5;
    const N = 700;
    const S = [];
    for (let i = 0; i < N; i++) S.push({ x: (Math.random() - .5) * 2, y: (Math.random() - .5) * 2, z: Math.random() * 3 + .1, pz: 0 });
    const waves = [];
    let clock = 0, roll = 0;

    function update(p, dt) {
        const speed = .2 + 7 * Math.pow(p, 2.2);
        ctx.fillStyle = `rgba(0,0,0,${.55 - .35 * p})`;
        ctx.fillRect(0, 0, W, H);
        roll += dt * (.1 + p * 1.2);
        const cr = Math.cos(roll), sr = Math.sin(roll);
        ctx.lineCap = 'round';
        for (const s of S) {
            s.pz = s.z;
            s.z -= speed * dt;
            if (s.z < .05) { s.z = 3; s.pz = 3; s.x = (Math.random() - .5) * 2; s.y = (Math.random() - .5) * 2; }
            const rx = s.x * cr - s.y * sr, ry = s.x * sr + s.y * cr;
            const x1 = cx + rx / s.z * F * .3, y1 = cy + ry / s.z * F * .3;
            const x0 = cx + rx / s.pz * F * .3, y0 = cy + ry / s.pz * F * .3;
            const a = Math.min(1, (3 - s.z) / 2);
            ctx.strokeStyle = `rgba(200,220,255,${a})`;
            ctx.lineWidth = Math.max(.6, (3 - s.z) * .9);
            ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
        }
        clock += dt;
        if (p > .1 && p < .78 && clock > .2) { clock = 0; waves.push({ r: 4, a: .9 }); }
        for (const w of waves) {
            w.r += (240 + p * 900) * dt; w.a -= dt * .8;
            if (w.a <= 0) continue;
            ctx.strokeStyle = `rgba(170,200,255,${w.a})`;
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(cx, cy, w.r, 0, Math.PI * 2); ctx.stroke();
        }
        const gr = 6 + 40 * smooth(0, .2, p) + Math.max(W, H) * easeIn(smooth(.45, 1, p));
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, gr);
        g.addColorStop(0, 'rgba(255,255,255,1)');
        g.addColorStop(.35, 'rgba(200,220,255,.6)');
        g.addColorStop(1, 'rgba(77,141,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(cx, cy, gr, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);
    return { update, dispose() {} };
}
