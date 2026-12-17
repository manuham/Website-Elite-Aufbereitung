/* ===================================================================================
   /lackschutzfolie — „Das Steinschlag-Labor" (hero).

   Manuel, 2026-12-17: „be bold … show me what's possible these days". So the page does not tell what a paint protection
   film does, it shows it: a curved panel of deep metallic paint, drawn live by the graphics chip (WebGL). Clear coat,
   glinting metal flakes, studio light strips that slide over the curve with the mouse. Stones fly at it. On the bare
   side every stone knocks out a chip down to the white primer. On the film side it just rings off. Tap to throw your
   own stone, drag the film edge to move it.

   Nothing here is a measurement and nothing claims one: the counter only counts what happens on this screen.
   Falls back to a still photo without WebGL, and to one still frame with „reduce motion".
   =================================================================================== */
(() => {
  const box = document.querySelector('.pl-hero');
  if (!box) return;
  const cv = box.querySelector('.pl-gl');
  const fx = box.querySelector('.pl-fx');
  const seamEl = box.querySelector('.pl-seam');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = matchMedia('(pointer: coarse)').matches;

  const gl = cv.getContext('webgl', { antialias: false, alpha: false, premultipliedAlpha: false, powerPreference: 'high-performance' });
  if (!gl) { box.classList.add('no-gl'); return; }

  const MAXH = 40;
  const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FS = `
precision highp float;
uniform vec2 R; uniform float T; uniform vec2 M; uniform float E; uniform float S; uniform vec3 C;
uniform vec4 H[${MAXH}];
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
vec3 hash3(vec2 p){ return vec3(hash(p), hash(p+17.1), hash(p+31.7)); }
float A;
float ht(vec2 q){
  float b = -0.30*q.x*q.x - 0.22*q.y*q.y + 0.06*q.x*q.y;
  float l = q.y - 0.14 - 0.16*q.x + 0.10*q.x*q.x;            // the car's character line
  b += 0.018*smoothstep(-0.006, 0.006, l) - 0.03*max(l,0.);
  float l2 = q.y + 0.30 + 0.05*q.x;                           // a lower, softer crease
  b += 0.012*smoothstep(-0.03, 0.03, l2);
  return b;
}
vec3 env(vec3 r){
  vec2 s = r.xy + (M - 0.5) * vec2(0.8, 0.5);
  vec3 c = mix(vec3(0.010,0.012,0.013), vec3(0.055,0.06,0.065), smoothstep(-0.7, 0.8, s.y));
  // the big soft box above
  float bx = smoothstep(0.62, 0.54, abs(s.x + 0.05)) * smoothstep(0.17, 0.11, abs(s.y - 0.44));
  c += vec3(1.0,0.99,0.97) * 2.6 * bx;
  // a long thin strip light, slightly tilted
  float d = s.y - 0.05 + 0.18*s.x;
  c += vec3(0.95,0.98,1.0) * 1.8 * smoothstep(0.016, 0.004, abs(d)) * smoothstep(1.0, 0.7, abs(s.x));
  // a tall light at the side
  c += vec3(0.85,0.92,1.0) * 0.9 * smoothstep(0.07, 0.03, abs(s.x + 0.78)) * smoothstep(0.7, 0.5, abs(s.y));
  c += vec3(0.30,0.70,0.57) * 0.16 * exp(-pow((s.y+0.55)/0.25,2.));   // the brand green, a faint floor bounce
  return c;
}
void main(){
  vec2 p = gl_FragCoord.xy / R;
  A = R.x / R.y;
  vec2 q = vec2((p.x - 0.5) * A, p.y - 0.5);
  float e = 1.5 / R.y;
  float dx = (ht(q + vec2(e,0.)) - ht(q - vec2(e,0.))) / (2.*e);
  float dy = (ht(q + vec2(0.,e)) - ht(q - vec2(0.,e))) / (2.*e);
  vec3 n = normalize(vec3(-dx*1.1, -dy*1.1, 1.0));
  vec3 V = normalize(vec3(q * 0.32, -1.0));
  bool film = p.x < E;

  // chips perturb the surface first
  vec3 chipCol = vec3(0.); float chipA = 0.; float dull = 0.; vec3 glow = vec3(0.);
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
        vec3 primer = mix(vec3(0.86,0.86,0.83), vec3(0.42,0.43,0.42), smoothstep(0.15, 0.75, k) * 0.7);
        vec3 rim = vec3(0.10,0.11,0.11);
        chipCol = mix(primer, rim, smoothstep(0.72, 1.0, k));
        chipA = 1.;
        n = normalize(n + vec3(dq/r*0.9, 0.));
      }
      dull = max(dull, (1. - smoothstep(r, r*2.2, dd)) * 0.7);
      // a few tiny satellite chips
      vec2 o = (hash3(vec2(seed, 3.)).xy - 0.5) * r * 3.2;
      if (length(q - c - o) < r*0.28) { chipCol = vec3(0.7); chipA = 1.; }
      glow += vec3(1.0,0.95,0.85) * max(0., 1. - dt/0.12) * exp(-d*d/(r*r*6.+1e-6)) * 1.4;
    } else {
      float rr = dt * 0.32;
      float ring = exp(-pow((d - rr)/0.005, 2.)) * exp(-dt*3.2);
      glow += vec3(0.55,1.0,0.82) * ring * 0.9;
      glow += vec3(0.9,1.0,0.95) * max(0., 1. - dt/0.09) * exp(-d*d/0.00012) * 1.2;
    }
  }

  vec3 r = reflect(V, n);
  float ndv = max(dot(-V, n), 0.);
  float f = 0.04 + 0.96*pow(1. - ndv, 5.);
  vec3 L = normalize(vec3(-0.25 + (M.x-0.5)*0.8, 0.55, 0.8));
  vec3 base = C * (0.35 + 0.9*max(dot(n, L), 0.)) * (0.55 + 0.45*n.z*n.z);

  // metal flakes: tiny mirrors, each tilted a little, glinting where a light strip is
  vec2 cell = floor(q * 1400.);
  vec3 rn = hash3(cell);
  vec3 fn = normalize(n + (rn - 0.5) * 0.55);
  float g = dot(env(reflect(V, fn)), vec3(0.33));
  base += (C * 6. + vec3(0.08,0.13,0.11)) * g * step(0.80, rn.x) * 0.16;
  base += vec3(1.0) * pow(g, 2.) * step(0.996, rn.y) * 0.45;

  vec3 col = base * (1. - f*0.4) + env(r) * (0.22 + f*0.9) * (1. - dull);
  if (chipA > 0.) col = chipCol * (0.35 + 0.75*max(dot(n, L), 0.)) + env(r)*0.04;

  // the film: a touch more gloss, a wet bright edge, a thin lip on the bare side
  float px = (p.x - E) * R.x;
  if (film) col += env(r) * 0.07 + vec3(0.02,0.05,0.04) * S;
  col += vec3(0.85,1.0,0.94) * exp(-px*px/3.) * 0.85;
  col *= 1. - 0.25 * exp(-pow(max(px,0.)-3., 2.)/18.) * step(0., px);
  col += vec3(0.6,1.0,0.85) * exp(-pow((E - p.x)*A/0.05, 2.)) * 0.22 * S;   // the squeegee, while the film goes on

  col += glow;
  float vig = smoothstep(1.25, 0.35, length((p - 0.5) * vec2(1.0, 1.15)));
  col *= 0.35 + 0.65*vig;
  col += (hash(gl_FragCoord.xy + fract(T)) - 0.5) * 0.008;
  col = col / (1. + col * 0.35);
  gl_FragColor = vec4(pow(max(col, 0.), vec3(0.4545)), 1.);
}`;

  const sh = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  let prog;
  try {
    prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  } catch (err) {
    console.warn('ppf-lab: no shader', err);
    box.classList.add('no-gl');
    return;
  }
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'a');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = {};
  ['R', 'T', 'M', 'E', 'S', 'C', 'H'].forEach((k) => { U[k] = gl.getUniformLocation(prog, k === 'H' ? 'H[0]' : k); });
  gl.uniform3f(U.C, 0.022, 0.085, 0.066);   // deep emerald metallic — the Elité green, as paint

  /* ---------------------------------------------------------------- state */
  const hits = new Float32Array(MAXH * 4);
  let hitAt = 0;
  const count = { all: 0, bare: 0, film: 0 };
  const hud = {
    all: box.querySelector('[data-c="all"]'), bare: box.querySelector('[data-c="bare"]'), film: box.querySelector('[data-c="film"]'),
  };
  let W = 0, Hh = 0, dpr = 1;
  let seam = 0;          // where the film ends, 0..1 from the left
  let seamGoal = box.clientWidth > 900 ? 0.6 : 0.5;   // on a wide screen the edge stays clear of the headline
  let squeegee = 0;
  const mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, active: false };
  const t0 = performance.now();
  const now = () => (performance.now() - t0) / 1000;

  const ctx = fx.getContext('2d');
  function size() {
    const r = box.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, coarse ? 1.25 : 1.5);
    const px = r.width * r.height * dpr * dpr;
    if (px > 2.6e6) dpr *= Math.sqrt(2.6e6 / px);
    W = r.width; Hh = r.height;
    cv.width = Math.round(W * dpr); cv.height = Math.round(Hh * dpr);
    fx.width = Math.round(W * Math.min(window.devicePixelRatio || 1, 2)); fx.height = Math.round(Hh * Math.min(window.devicePixelRatio || 1, 2));
    gl.viewport(0, 0, cv.width, cv.height);
  }
  size();
  new ResizeObserver(size).observe(box);

  /* ---------------------------------------------------------------- stones */
  const stones = [];
  const bits = [];
  const rnd = (a, b) => a + Math.random() * (b - a);
  function stoneShape() {
    const n = 7 + Math.floor(Math.random() * 4);
    return Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return [Math.cos(a) * rnd(0.7, 1.1), Math.sin(a) * rnd(0.6, 1.0)]; });
  }
  function throwAt(x, y) {   // x,y in 0..1, y from the top
    const ang = rnd(0, Math.PI * 2);
    stones.push({ x, y, t: now(), dur: rnd(0.32, 0.5), from: [Math.cos(ang) * rnd(0.18, 0.4), Math.sin(ang) * rnd(0.12, 0.3) - 0.15], size: rnd(5, 11), rot: rnd(0, 6), spin: rnd(-9, 9), shape: stoneShape(), tone: rnd(0.45, 0.7) });
  }
  function land(s) {
    const onFilm = s.x < seam;
    const i = hitAt % MAXH;
    hits[i * 4] = s.x; hits[i * 4 + 1] = 1 - s.y; hits[i * 4 + 2] = now(); hits[i * 4 + 3] = onFilm ? 2 : 1;
    hitAt += 1;
    count.all += 1; count[onFilm ? 'film' : 'bare'] += 1;
    if (hud.all) { hud.all.textContent = count.all; hud.bare.textContent = count.bare; hud.film.textContent = 0; }
    hud.bare && hud.bare.parentElement.classList.toggle('is-hot', count.bare > 0);
    const X = s.x * W, Y = s.y * Hh;
    if (onFilm) {
      // the stone rings off and comes back towards you
      bits.push({ kind: 'back', x: X, y: Y, vx: rnd(-260, 260), vy: rnd(-320, -120), t: now(), life: 0.55, size: s.size, rot: s.rot, spin: s.spin * 2, shape: s.shape, tone: s.tone });
      for (let k = 0; k < 6; k++) bits.push({ kind: 'spark', x: X, y: Y, vx: rnd(-420, 420), vy: rnd(-420, 200), t: now(), life: rnd(0.18, 0.34) });
    } else {
      for (let k = 0; k < 12; k++) bits.push({ kind: 'flake', x: X, y: Y, vx: rnd(-300, 300), vy: rnd(-380, 60), t: now(), life: rnd(0.45, 0.9), white: Math.random() < 0.45, r: rnd(0.8, 2.4), rot: rnd(0, 6) });
      box.classList.remove('is-shake'); void box.offsetWidth; box.classList.add('is-shake');
    }
  }
  function drawStone(x, y, sc, s, alpha) {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(s.rot); ctx.scale(sc, sc);
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    s.shape.forEach(([a, b], i) => (i ? ctx.lineTo(a * s.size, b * s.size) : ctx.moveTo(a * s.size, b * s.size)));
    ctx.closePath();
    const g = ctx.createRadialGradient(-s.size * 0.3, -s.size * 0.35, 1, 0, 0, s.size * 1.2);
    const v = Math.round(255 * s.tone);
    g.addColorStop(0, `rgb(${v + 50},${v + 46},${v + 40})`);
    g.addColorStop(1, `rgb(${v - 70},${v - 72},${v - 74})`);
    ctx.fillStyle = g; ctx.fill();
    ctx.restore();
  }
  function drawFx(t) {
    const k = fx.width / W;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.clearRect(0, 0, W, Hh);
    for (let i = stones.length - 1; i >= 0; i--) {
      const s = stones[i];
      const u = Math.min((t - s.t) / s.dur, 1);
      const e = u * u;
      const X = (s.x + s.from[0] * (1 - e)) * W, Y = (s.y + s.from[1] * (1 - e)) * Hh;
      s.rot += s.spin * 0.016;
      for (let g = 3; g >= 1; g--) {   // a short blur trail
        const ue = Math.max(u - g * 0.05, 0) ** 2;
        drawStone((s.x + s.from[0] * (1 - ue)) * W, (s.y + s.from[1] * (1 - ue)) * Hh, 0.12 + 0.88 * ue, s, 0.12);
      }
      drawStone(X, Y, 0.12 + 0.88 * e, s, 1);
      if (u >= 1) { stones.splice(i, 1); land(s); }
    }
    for (let i = bits.length - 1; i >= 0; i--) {
      const b = bits[i];
      const a = (t - b.t) / b.life;
      if (a >= 1) { bits.splice(i, 1); continue; }
      const dt = t - b.t;
      const x = b.x + b.vx * dt, y = b.y + b.vy * dt + 900 * dt * dt;
      if (b.kind === 'back') {
        drawStone(b.x + b.vx * dt * 1.4, b.y + b.vy * dt * 1.2, 1 + a * 2.6, { ...b, rot: b.rot + b.spin * dt }, (1 - a) * 0.9);
      } else if (b.kind === 'spark') {
        ctx.strokeStyle = `rgba(190,255,225,${1 - a})`; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(b.x + b.vx * dt * 0.6, b.y + b.vy * dt * 0.6); ctx.lineTo(x, b.y + b.vy * dt); ctx.stroke();
      } else {
        ctx.save(); ctx.translate(x, y); ctx.rotate(b.rot + dt * 12);
        ctx.fillStyle = b.white ? `rgba(220,220,212,${1 - a})` : `rgba(30,110,88,${1 - a})`;
        ctx.fillRect(-b.r, -b.r * 0.6, b.r * 2, b.r * 1.2);
        ctx.restore();
      }
    }
  }

  /* ---------------------------------------------------------------- input */
  let dragging = false;
  const local = (e) => { const r = box.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
  const nearSeam = (x) => Math.abs(x - seam) * W < (coarse ? 34 : 22);
  box.addEventListener('pointermove', (e) => {
    const [x, y] = local(e);
    mouse.tx = x; mouse.ty = 1 - y; mouse.active = true;
    if (dragging) { seamGoal = Math.min(Math.max(x, 0.06), 0.94); seam = seamGoal; }
    box.classList.toggle('is-near', !dragging && nearSeam(x));
  });
  box.addEventListener('pointerleave', () => { mouse.active = false; box.classList.remove('is-near'); });
  box.addEventListener('pointerdown', (e) => {
    if (e.target.closest('a, button')) return;
    const [x, y] = local(e);
    if (nearSeam(x) || e.target.closest('.pl-seam')) { dragging = true; box.setPointerCapture(e.pointerId); box.classList.add('is-drag'); return; }
    if (y < 0.08) return;
    throwAt(x, y); lastUser = now();
    box.classList.add('has-thrown');
  });
  const stopDrag = () => { dragging = false; box.classList.remove('is-drag'); };
  box.addEventListener('pointerup', stopDrag);
  box.addEventListener('pointercancel', stopDrag);
  seamEl.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      seamGoal = Math.min(Math.max(seamGoal + (e.key === 'ArrowLeft' ? -0.04 : 0.04), 0.06), 0.94); seam = seamGoal;
    }
  });

  /* ---------------------------------------------------------------- the loop */
  let visible = true;
  let lastUser = -10;
  let nextAuto = 1.4;
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) req(); }, { threshold: 0 }).observe(box);
  let raf = 0;
  const req = () => { if (!raf && !reduced) raf = requestAnimationFrame(frame); };

  function render(t) {
    mouse.x += ((mouse.active ? mouse.tx : 0.5 + 0.16 * Math.sin(t * 0.31)) - mouse.x) * 0.06;
    mouse.y += ((mouse.active ? mouse.ty : 0.5 + 0.12 * Math.cos(t * 0.23)) - mouse.y) * 0.06;
    gl.uniform2f(U.R, cv.width, cv.height);
    gl.uniform1f(U.T, t);
    gl.uniform2f(U.M, mouse.x, mouse.y);
    gl.uniform1f(U.E, seam);
    gl.uniform1f(U.S, squeegee);
    gl.uniform4fv(U.H, hits);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    seamEl.style.transform = `translate3d(${(seam * W).toFixed(1)}px,0,0)`;
    box.style.setProperty('--seam', seam.toFixed(4));
  }

  function frame() {
    raf = 0;
    if (!visible) return;
    const t = now();
    // the intro: the film is laid on from the left, a squeegee light runs with its edge
    if (t > 0.5 && t < 2.3 && !dragging) {
      const u = Math.min((t - 0.5) / 1.6, 1);
      seam = seamGoal * (1 - (1 - u) ** 3);
      squeegee = Math.sin(u * Math.PI);
    } else squeegee *= 0.92;
    // stones keep coming, a little slower once you throw your own
    if (t > nextAuto) {
      const quiet = t - lastUser < 4;
      const left = Math.random() < 0.5;
      const bareFull = count.bare > 26;
      const x = left || bareFull ? rnd(0.08, Math.max(seam - 0.04, 0.1)) : rnd(Math.min(seam + 0.04, 0.9), 0.94);
      throwAt(x, rnd(0.16, 0.72));
      nextAuto = t + (quiet ? rnd(1.6, 2.6) : rnd(0.55, 1.15));
    }
    render(t);
    drawFx(t);
    req();
  }

  if (reduced) {
    // one still frame: the film on the left, a few chips on the right — the whole story without movement
    seam = seamGoal;
    [[0.62, 0.55], [0.71, 0.38], [0.8, 0.62], [0.67, 0.28], [0.86, 0.45], [0.3, 0.4]].forEach(([x, y], i) => {
      hits[i * 4] = x; hits[i * 4 + 1] = y; hits[i * 4 + 2] = -5 + 0.001; hits[i * 4 + 3] = x < seam ? 2 : 1;
    });
    hits.forEach((v, i) => { if (i % 4 === 2 && v) hits[i] = 0.001; });
    render(10);
    return;
  }
  box.classList.add('is-live');
  req();
})();
