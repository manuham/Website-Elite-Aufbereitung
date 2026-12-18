/* ===================================================================================
   /lackschutzfolie — the one live moment, RUHIG variant (RESEARCH-OEM-2027.md §8, D8 + D9).

   A curved panel of dark metallic paint, drawn by the graphics chip (WebGL). Left of the seam the film, right of it the
   bare paint. A stone on the bare side knocks out a chip down to the primer; on the film side it rings off. That is the
   whole demo: no HUD, no counter, no shake, no glow, no idle loop.

   Lifecycle (D9):
   - The poster (a still of the first frame, _build/ppf-poster.cjs) is the LCP. Nothing runs before the box is on screen.
   - Fine pointer: shaders compile in idle time once the box is visible, the canvas fades in over the poster, six stones
     fly once (700–1100 ms apart, alternating sides), then never again. The first own throw cancels the rest.
   - Coarse pointer (phones): the poster stays, with a „Simulation starten" button; a tap starts WebGL at DPR 1.25,
     without automatic stones. A tap is input, not a scroll effect.
   - Render on demand: frames run only while a stone or chip animates, the seam is dragged, the light follows the
     mouse, or for 1.5 s after the last event; never while hidden or off screen.
   - Reduced motion: the poster only, no button. No WebGL or a lost context: the poster stays.
   =================================================================================== */
(() => {
  const stage = document.querySelector('.pf-stage');
  if (!stage) return;
  const cv = stage.querySelector('.pf-gl');
  const fx = stage.querySelector('.pf-fx');
  const seamEl = stage.querySelector('.pf-seam');
  const playBtn = stage.querySelector('.pf-play');
  const startBtn = stage.querySelector('.pf-start');
  const mq = (q) => matchMedia(q).matches;
  const reduced = mq('(prefers-reduced-motion: reduce)');
  const coarse = mq('(pointer: coarse)') || !mq('(pointer: fine)');
  const posterRun = /[?&]poster\b/.test(location.search);   // _build/ppf-poster.cjs renders the poster from this very code
  const phoneBox = () => mq('(max-width: 699px)');
  let seam = phoneBox() ? 0.5 : 0.6;   // where the film ends, 0..1 from the left; on wide screens clear of the headline
  const place = () => {
    stage.style.setProperty('--seam', seam.toFixed(4));
    seamEl.style.transform = `translate3d(${(seam * stage.clientWidth).toFixed(1)}px,0,0)`;
    const v = Math.round(seam * 100);
    seamEl.setAttribute('aria-valuenow', String(v));
    seamEl.setAttribute('aria-valuetext', `${v} % mit Folie`);
  };
  place();
  if (reduced && !posterRun) return;   // the poster and its two captions are the final state

  /* ---------------------------------------------------------------- the shader */
  const MAXH = 24;
  const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FS = `
precision highp float;
uniform vec2 R; uniform float T; uniform vec2 M; uniform float E; uniform vec3 C;
uniform vec4 H[${MAXH}];
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
vec3 hash3(vec2 p){ return vec3(hash(p), hash(p+17.1), hash(p+31.7)); }
float ht(vec2 q){
  float b = -0.30*q.x*q.x - 0.22*q.y*q.y + 0.06*q.x*q.y;
  float l = q.y - 0.14 - 0.16*q.x + 0.10*q.x*q.x;
  b += 0.018*smoothstep(-0.006, 0.006, l) - 0.03*max(l,0.);
  float l2 = q.y + 0.30 + 0.05*q.x;
  b += 0.012*smoothstep(-0.03, 0.03, l2);
  return b;
}
vec3 env(vec3 r){
  vec2 s = r.xy + (M - 0.5) * vec2(0.6, 0.4);
  vec3 c = mix(vec3(0.010,0.011,0.013), vec3(0.050,0.052,0.056), smoothstep(-0.7, 0.8, s.y));
  float bx = smoothstep(0.62, 0.54, abs(s.x + 0.05)) * smoothstep(0.17, 0.11, abs(s.y - 0.44));
  c += vec3(1.0,0.99,0.98) * 2.2 * bx;
  float d = s.y - 0.05 + 0.18*s.x;
  c += vec3(0.96,0.97,0.98) * 1.5 * smoothstep(0.016, 0.004, abs(d)) * smoothstep(1.0, 0.7, abs(s.x));
  c += vec3(0.9,0.92,0.95) * 0.7 * smoothstep(0.07, 0.03, abs(s.x + 0.78)) * smoothstep(0.7, 0.5, abs(s.y));
  return c;
}
void main(){
  vec2 p = gl_FragCoord.xy / R;
  float A = R.x / R.y;
  vec2 q = vec2((p.x - 0.5) * A, p.y - 0.5);
  float e = 1.5 / R.y;
  float dx = (ht(q + vec2(e,0.)) - ht(q - vec2(e,0.))) / (2.*e);
  float dy = (ht(q + vec2(0.,e)) - ht(q - vec2(0.,e))) / (2.*e);
  vec3 n = normalize(vec3(-dx*1.1, -dy*1.1, 1.0));
  vec3 V = normalize(vec3(q * 0.32, -1.0));
  bool film = p.x < E;
  vec3 chipCol = vec3(0.); float chipA = 0.; float dull = 0.; vec3 ring = vec3(0.);
  for (int i = 0; i < ${MAXH}; i++) {
    vec4 h = H[i];
    if (h.z <= 0.) continue;
    float dt = T - h.z;
    if (dt < 0.) continue;
    vec2 c = vec2((h.x - 0.5) * A, h.y - 0.5);
    vec2 dq = q - c;
    float d = length(dq);
    float seed = fract(h.x*91.7 + h.y*13.1);
    if (h.w < 1.5) {
      float r = (0.008 + 0.011*seed) * min(dt*14., 1.);
      float ang = atan(dq.y, dq.x);
      float dd = d * (1.0 + 0.13*sin(ang*3.0 + seed*40.) + 0.07*sin(ang*7.0 + seed*13.));
      if (dd < r) {
        float k = dd / r;
        vec3 primer = mix(vec3(0.86,0.86,0.84), vec3(0.44,0.44,0.44), smoothstep(0.15, 0.75, k) * 0.7);
        chipCol = mix(primer, vec3(0.10), smoothstep(0.72, 1.0, k));
        chipA = 1.;
        n = normalize(n + vec3(dq/r*0.9, 0.));
      }
      dull = max(dull, (1. - smoothstep(r, r*2.2, dd)) * 0.7);
      vec2 o = (hash3(vec2(seed, 3.)).xy - 0.5) * r * 3.2;
      if (length(q - c - o) < r*0.28) { chipCol = vec3(0.7); chipA = 1.; }
    } else {
      float rr = dt * 0.30;
      ring += vec3(0.85) * exp(-pow((d - rr)/0.004, 2.)) * exp(-dt*4.0) * 0.35;
    }
  }
  vec3 r = reflect(V, n);
  float ndv = max(dot(-V, n), 0.);
  float f = 0.04 + 0.96*pow(1. - ndv, 5.);
  vec3 L = normalize(vec3(-0.25 + (M.x-0.5)*0.6, 0.55, 0.8));
  vec3 base = C * (0.35 + 0.9*max(dot(n, L), 0.)) * (0.55 + 0.45*n.z*n.z);
  vec2 cell = floor(q * 1400.);
  vec3 rn = hash3(cell);
  vec3 fn = normalize(n + (rn - 0.5) * 0.55);
  float g = dot(env(reflect(V, fn)), vec3(0.33));
  base += (C * 6. + vec3(0.06)) * g * step(0.80, rn.x) * 0.14;
  base += vec3(1.0) * pow(g, 2.) * step(0.996, rn.y) * 0.35;
  vec3 col = base * (1. - f*0.4) + env(r) * (0.22 + f*0.9) * (1. - dull);
  if (chipA > 0.) col = chipCol * (0.35 + 0.75*max(dot(n, L), 0.)) + env(r)*0.04;
  float px = (p.x - E) * R.x;
  if (film) col += env(r) * 0.06;
  col += vec3(0.9) * exp(-px*px/2.) * 0.35;
  col *= 1. - 0.22 * exp(-pow(max(px,0.)-3., 2.)/18.) * step(0., px);
  col += ring;
  float vig = smoothstep(1.25, 0.35, length((p - 0.5) * vec2(1.0, 1.15)));
  col *= 0.35 + 0.65*vig;
  col = col / (1. + col * 0.35);
  gl_FragColor = vec4(pow(max(col, 0.), vec3(0.4545)), 1.);
}`;

  let gl = null, U = {}, ctx = null, dpr = 1, W = 0, Hh = 0;
  const hits = new Float32Array(MAXH * 4);
  let hitAt = 0;
  const t0 = performance.now();
  const now = () => (performance.now() - t0) / 1000;
  const mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
  const stones = [];
  const bits = [];
  const rnd = (a, b) => a + Math.random() * (b - a);
  let started = false, visible = true, raf = 0, until = 0, dragging = false, dead = false;

  function init() {
    if (started || dead) return;
    started = true;
    try {
      gl = cv.getContext('webgl', { antialias: false, alpha: false, premultipliedAlpha: false, preserveDrawingBuffer: posterRun });
      if (!gl) throw new Error('no webgl');
      const sh = (type, src) => {
        const o = gl.createShader(type);
        gl.shaderSource(o, src); gl.compileShader(o);
        if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o));
        return o;
      };
      const prog = gl.createProgram();
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
      gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(prog, 'a');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      ['R', 'T', 'M', 'E', 'C', 'H'].forEach((k) => { U[k] = gl.getUniformLocation(prog, k === 'H' ? 'H[0]' : k); });
      gl.uniform3f(U.C, 0.030, 0.034, 0.040);   // a dark graphite metallic: the paint is the demo, not the brand colour
    } catch (err) {
      fail();
      return;
    }
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); fail(); });
    ctx = fx.getContext('2d');
    size();
    new ResizeObserver(() => { size(); kick(0.2); }).observe(stage);
    render(now());
    stage.classList.add('is-live');
    seamEl.hidden = false;
    place();
    if (posterRun) { document.documentElement.dataset.posterReady = '1'; return; }
    bind();
    if (!coarse) {
      playBtn.hidden = false;
      setTimeout(autoNext, 700 + 400);   // after the canvas has faded in over the poster
    }
  }
  function fail() {
    dead = true;
    cancelAnimationFrame(raf); raf = 0;
    stage.classList.remove('is-live');
    stage.classList.add('no-gl');
    seamEl.hidden = true; playBtn.hidden = true; startBtn.hidden = true;
  }
  function size() {
    const r = stage.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, coarse ? 1.25 : 1.5);
    W = r.width; Hh = r.height;
    cv.width = Math.round(W * dpr); cv.height = Math.round(Hh * dpr);
    fx.width = Math.round(W * dpr); fx.height = Math.round(Hh * dpr);
    gl.viewport(0, 0, cv.width, cv.height);
    place();
  }

  /* ---------------------------------------------------------------- stones */
  function stoneShape() {
    const n = 7 + Math.floor(Math.random() * 4);
    return Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return [Math.cos(a) * rnd(0.7, 1.1), Math.sin(a) * rnd(0.6, 1.0)]; });
  }
  function throwAt(x, y) {
    const ang = rnd(0, Math.PI * 2);
    stones.push({ x, y, t: now(), dur: rnd(0.34, 0.48), from: [Math.cos(ang) * rnd(0.18, 0.35), Math.sin(ang) * rnd(0.12, 0.26) - 0.15], size: rnd(5, 10), rot: rnd(0, 6), spin: rnd(-8, 8), shape: stoneShape(), tone: rnd(0.45, 0.65) });
    kick(0);
  }
  function land(st) {
    const onFilm = st.x < seam;
    const i = hitAt % MAXH;
    hits[i * 4] = st.x; hits[i * 4 + 1] = 1 - st.y; hits[i * 4 + 2] = now(); hits[i * 4 + 3] = onFilm ? 2 : 1;
    hitAt += 1;
    const X = st.x * W, Y = st.y * Hh;
    if (onFilm) bits.push({ kind: 'back', x: X, y: Y, vx: rnd(-200, 200), vy: rnd(-260, -120), t: now(), life: 0.5, size: st.size, rot: st.rot, spin: st.spin * 1.5, shape: st.shape, tone: st.tone });
    else for (let k = 0; k < 6; k++) bits.push({ kind: 'flake', x: X, y: Y, vx: rnd(-220, 220), vy: rnd(-300, 40), t: now(), life: rnd(0.4, 0.7), white: Math.random() < 0.5, r: rnd(0.8, 2), rot: rnd(0, 6) });
    kick(1.5);
  }
  function drawStone(x, y, sc, st, alpha) {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(st.rot); ctx.scale(sc, sc);
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    st.shape.forEach(([a, b], i) => (i ? ctx.lineTo(a * st.size, b * st.size) : ctx.moveTo(a * st.size, b * st.size)));
    ctx.closePath();
    const v = Math.round(255 * st.tone);
    ctx.fillStyle = `rgb(${v},${v - 2},${v - 6})`;
    ctx.fill();
    ctx.restore();
  }
  function drawFx(t) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, Hh);
    for (let i = stones.length - 1; i >= 0; i--) {
      const st = stones[i];
      const u = Math.min((t - st.t) / st.dur, 1);
      const e = u * u;
      st.rot += st.spin * 0.016;
      drawStone((st.x + st.from[0] * (1 - e)) * W, (st.y + st.from[1] * (1 - e)) * Hh, 0.12 + 0.88 * e, st, 1);
      if (u >= 1) { stones.splice(i, 1); land(st); }
    }
    for (let i = bits.length - 1; i >= 0; i--) {
      const b = bits[i];
      const a = (t - b.t) / b.life;
      if (a >= 1) { bits.splice(i, 1); continue; }
      const dt = t - b.t;
      if (b.kind === 'back') drawStone(b.x + b.vx * dt * 1.4, b.y + b.vy * dt * 1.2, 1 + a * 2.2, { ...b, rot: b.rot + b.spin * dt }, (1 - a) * 0.8);
      else {
        ctx.save(); ctx.translate(b.x + b.vx * dt, b.y + b.vy * dt + 900 * dt * dt); ctx.rotate(b.rot + dt * 10);
        ctx.fillStyle = b.white ? `rgba(220,220,214,${1 - a})` : `rgba(60,62,68,${1 - a})`;
        ctx.fillRect(-b.r, -b.r * 0.6, b.r * 2, b.r * 1.2);
        ctx.restore();
      }
    }
  }

  /* ---------------------------------------------------------------- render on demand */
  function render(t) {
    mouse.x += (mouse.tx - mouse.x) * 0.12;
    mouse.y += (mouse.ty - mouse.y) * 0.12;
    gl.uniform2f(U.R, cv.width, cv.height);
    gl.uniform1f(U.T, t);
    gl.uniform2f(U.M, mouse.x, mouse.y);
    gl.uniform1f(U.E, seam);
    gl.uniform4fv(U.H, hits);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    place();
  }
  function kick(hold) {
    until = Math.max(until, now() + hold);
    if (!raf && visible && !dead && gl && document.visibilityState === 'visible') raf = requestAnimationFrame(frame);
  }
  function frame() {
    raf = 0;
    const t = now();
    render(t);
    drawFx(t);
    const settling = Math.abs(mouse.tx - mouse.x) > 0.002 || Math.abs(mouse.ty - mouse.y) > 0.002;
    if (stones.length || bits.length || dragging || settling || t < until) kick(0);
  }
  new IntersectionObserver(([en]) => {
    visible = en.isIntersecting;
    if (visible && !started && !coarse && !posterRun) (window.requestIdleCallback || ((f) => setTimeout(f, 200)))(init, { timeout: 1500 });
    if (visible) kick(0.1);
  }, { threshold: 0.01 }).observe(stage);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') kick(0.1); });

  /* ---------------------------------------------------------------- six stones, once (fine pointer only) */
  let autoLeft = 6;
  let paused = false;
  let autoTimer = 0;
  function autoNext() {
    if (autoLeft <= 0 || dead) { playBtn.hidden = true; return; }
    if (paused || !visible) { autoTimer = setTimeout(autoNext, 400); return; }
    const bare = autoLeft % 2 === 0;   // bare side first: the chip is the point
    const x = bare ? rnd(Math.min(seam + 0.06, 0.9), 0.92) : rnd(0.1, Math.max(seam - 0.06, 0.12));
    throwAt(x, rnd(0.22, 0.7));
    autoLeft -= 1;
    autoTimer = setTimeout(autoNext, rnd(700, 1100));
  }
  function stopAuto() { autoLeft = 0; clearTimeout(autoTimer); playBtn.hidden = true; }
  playBtn.addEventListener('click', () => {
    paused = !paused;
    playBtn.setAttribute('aria-pressed', String(paused));
    playBtn.setAttribute('aria-label', paused ? 'Animation fortsetzen' : 'Animation anhalten');
  });

  /* ---------------------------------------------------------------- input */
  const local = (e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
  const nearSeam = (x) => Math.abs(x - seam) * W < (coarse ? 30 : 20);
  const setSeam = (v) => { seam = Math.min(Math.max(v, 0.06), 0.94); kick(0.3); };
  function bind() {
    stage.addEventListener('pointermove', (e) => {
      const [x, y] = local(e);
      if (dragging) { setSeam(x); return; }
      if (e.pointerType === 'mouse') { mouse.tx = x; mouse.ty = 1 - y; kick(0.2); }
    });
    stage.addEventListener('pointerdown', (e) => {
      if (e.target.closest('a, button')) return;
      const [x, y] = local(e);
      if (e.target.closest('.pf-seam') || nearSeam(x)) {
        dragging = true; stage.setPointerCapture(e.pointerId); stage.classList.add('is-drag'); return;
      }
      if (e.pointerType === 'touch') return;   // on touch a stone flies on a tap (click), never on the start of a scroll
      if (y < 0.12 || y > 0.94) return;
      stopAuto();
      throwAt(x, y);
    });
    stage.addEventListener('click', (e) => {
      if (!coarse || e.target.closest('a, button, .pf-seam')) return;
      const [x, y] = local(e);
      if (y < 0.08 || y > 0.94 || nearSeam(x)) return;
      throwAt(x, y);
    });
    const stopDrag = () => { if (!dragging) return; dragging = false; stage.classList.remove('is-drag'); kick(0.2); };
    stage.addEventListener('pointerup', stopDrag);
    stage.addEventListener('pointercancel', stopDrag);
    seamEl.addEventListener('keydown', (e) => {
      const step = e.shiftKey ? 0.1 : 0.02;
      if (e.key === 'ArrowLeft') setSeam(seam - step);
      else if (e.key === 'ArrowRight') setSeam(seam + step);
      else if (e.key === 'Home') setSeam(0);
      else if (e.key === 'End') setSeam(1);
      else return;
      e.preventDefault();
    });
  }

  if (posterRun) { init(); return; }
  if (coarse) {
    startBtn.hidden = false;
    startBtn.addEventListener('click', () => { startBtn.hidden = true; init(); if (dead) startBtn.hidden = true; });
  }
})();
