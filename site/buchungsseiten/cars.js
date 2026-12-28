/* The five car sizes as side views, all drawn to the same scale from their real length, height and wheelbase.
   Only the light on the edge shows, like a teaser picture: roof line bright, the rest falls into black. */
const M = 66;                                    // one metre in drawing units
// points in metres: x from the nose, y up from the ground. top = bonnet, screen, roof, tail. glass = the side windows.
const C = {
  kleinwagen: { l: 4.07, w: .32, a: .83, b: 3.38, top: [[.02, .42], [.04, .62], [.18, .76], [.62, .90], [.98, .97], [1.32, 1.18], [1.72, 1.40], [2.25, 1.455], [2.9, 1.42], [3.45, 1.32], [3.72, 1.20], [3.93, .98], [4.03, .78], [4.05, .48]], glass: [[1.22, .98], [1.50, 1.17], [1.80, 1.335], [2.28, 1.375], [2.9, 1.345], [3.36, 1.24], [3.60, 1.04], [2.6, 1.0]] },
  kompakt: { l: 4.28, w: .33, a: .86, b: 3.48, top: [[.02, .42], [.04, .62], [.20, .76], [.70, .90], [1.12, .97], [1.50, 1.18], [1.95, 1.40], [2.5, 1.46], [3.15, 1.43], [3.75, 1.33], [4.0, 1.18], [4.16, .96], [4.24, .78], [4.26, .46]], glass: [[1.38, .98], [1.70, 1.18], [2.02, 1.335], [2.52, 1.38], [3.15, 1.35], [3.62, 1.25], [3.88, 1.05], [2.8, 1.0]] },
  mittelklasse: { l: 4.94, w: .345, a: .92, b: 3.84, top: [[.02, .42], [.05, .62], [.24, .75], [.85, .88], [1.42, .95], [1.86, 1.16], [2.34, 1.39], [2.86, 1.445], [3.36, 1.40], [3.86, 1.24], [4.24, 1.07], [4.66, 1.03], [4.84, .97], [4.90, .74], [4.91, .46]], glass: [[1.70, .97], [2.04, 1.16], [2.42, 1.325], [2.88, 1.37], [3.34, 1.325], [3.78, 1.18], [4.02, 1.05], [3.1, .99]] },
  suv: { l: 4.75, w: .37, a: .92, b: 3.76, top: [[.02, .50], [.04, .80], [.20, .97], [.72, 1.08], [1.22, 1.14], [1.58, 1.38], [1.96, 1.62], [2.6, 1.70], [3.4, 1.68], [4.1, 1.58], [4.38, 1.36], [4.58, 1.12], [4.70, .92], [4.72, .54]], glass: [[1.48, 1.15], [1.76, 1.38], [2.04, 1.555], [2.62, 1.615], [3.4, 1.595], [3.98, 1.50], [4.24, 1.24], [3.0, 1.17]] },
  gross: { l: 5.10, w: .36, a: .96, b: 4.06, top: [[.02, .44], [.05, .78], [.18, 1.02], [.56, 1.14], [.86, 1.40], [1.20, 1.78], [1.58, 1.95], [2.4, 1.985], [3.6, 1.985], [4.6, 1.95], [4.94, 1.84], [5.03, 1.40], [5.07, .90], [5.07, .48]], glass: [[.98, 1.20], [1.18, 1.50], [1.42, 1.76], [1.74, 1.82], [3.2, 1.83], [4.66, 1.79], [4.80, 1.62], [4.78, 1.26], [2.6, 1.22]] },
};
const W = 5.1 * M + 20; const H = 2.12 * M + 14;
export function carArt(id) {
  const c = C[id]; const ox = (W - c.l * M) / 2; const X = (x) => (ox + x * M).toFixed(1); const Y = (y) => (H - 8 - y * M).toFixed(1); const g = `g-${id}`;
  const spline = (p, closed) => { const P = p.map(([x, y]) => [+X(x), +Y(y)]); const at = (i) => (closed ? P[(i + P.length) % P.length] : P[Math.max(0, Math.min(P.length - 1, i))]); let d = `M${P[0].join(' ')}`; const n = closed ? P.length : P.length - 1;
    for (let i = 0; i < n; i++) { const [a, b, e, f] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; const k = .16; d += `C${(b[0] + (e[0] - a[0]) * k).toFixed(1)} ${(b[1] + (e[1] - a[1]) * k).toFixed(1)} ${(e[0] - (f[0] - b[0]) * k).toFixed(1)} ${(e[1] - (f[1] - b[1]) * k).toFixed(1)} ${e[0]} ${e[1]}`; } return d + (closed ? 'Z' : ''); };
  const arch = c.w + .05; const sill = .23; const roof = spline(c.top);
  const under = `L${X(c.l - .06)} ${Y(.30)}L${X(c.b + arch)} ${Y(sill + .03)}A${arch * M} ${arch * M} 0 0 0 ${X(c.b - arch)} ${Y(sill)}L${X(c.a + arch)} ${Y(sill)}A${arch * M} ${arch * M} 0 0 0 ${X(c.a - arch)} ${Y(sill + .03)}L${X(.05)} ${Y(.30)}Z`;
  const wheel = (x) => `<g><circle cx="${X(x)}" cy="${Y(c.w)}" r="${(c.w * M).toFixed(1)}" fill="#050506" stroke="#fff" stroke-opacity=".16" stroke-width=".7"/><circle cx="${X(x)}" cy="${Y(c.w)}" r="${(c.w * M * .66).toFixed(1)}" fill="#0f1012" stroke="#fff" stroke-opacity=".42" stroke-width=".7"/>${[0, 72, 144, 216, 288].map((r) => `<path d="M${X(x)} ${(+Y(c.w) - c.w * M * .12).toFixed(1)}V${(+Y(c.w) - c.w * M * .6).toFixed(1)}" stroke="#fff" stroke-opacity=".34" stroke-width="1.9" stroke-linecap="round" transform="rotate(${r} ${X(x)} ${Y(c.w)})"/>`).join('')}</g>`;
  const [n0, n1] = [c.top[1], c.top[2]]; const t0 = c.top[c.top.length - 3]; const t1 = c.top[c.top.length - 2]; const sh = c.top[3][1];
  const pillar = (c.glass[1][0] + c.glass[5][0]) / 2 + .1; const gb = c.glass[7][1];
  return `<svg class="car-svg" viewBox="0 0 ${W.toFixed(0)} ${H.toFixed(0)}" aria-hidden="true"><defs>
    <linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a4e55"/><stop offset=".26" stop-color="#1f2226"/><stop offset=".5" stop-color="#121417"/><stop offset=".56" stop-color="#1b1d21"/><stop offset=".74" stop-color="#0c0d0f"/><stop offset="1" stop-color="#030304"/></linearGradient>
    <linearGradient id="s-${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".28" stop-color="#fff"/><stop offset=".66" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity=".3"/></linearGradient>
    <linearGradient id="h-${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".4" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <linearGradient id="q-${id}" x1="0" y1="0" x2=".25" y2="1"><stop offset="0" stop-color="#b9c0c8" stop-opacity=".55"/><stop offset=".42" stop-color="#3b4046"/><stop offset=".43" stop-color="#1b1d20"/><stop offset="1" stop-color="#0c0d0f"/></linearGradient>
    <radialGradient id="b-${id}"><stop offset="0" stop-color="#000" stop-opacity=".8"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs>
    <ellipse cx="${W / 2}" cy="${H - 8}" rx="${(c.l * M * .54).toFixed(0)}" ry="7" fill="url(#b-${id})"/>
    <path d="${roof}${under}" fill="url(#${g})"/><path d="${spline(c.glass, true)}" fill="url(#q-${id})"/>
    <path d="M${X(pillar)} ${Y(c.glass[3][1])}L${X(pillar + .05)} ${Y(gb)}" stroke="#101113" stroke-width="3.4"/>
    <path d="${roof}" fill="none" stroke="url(#s-${id})" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M${X(c.l * .06)} ${Y(sh * .84)}C${X(c.l * .3)} ${Y(sh * .93)} ${X(c.l * .7)} ${Y(sh * .95)} ${X(c.l * .97)} ${Y(sh * .9)}" fill="none" stroke="url(#h-${id})" stroke-width="1.6"/>
    <path d="M${X(c.a + arch + .1)} ${Y(.42)}L${X(c.b - arch - .1)} ${Y(.45)}" stroke="url(#h-${id})" stroke-width="1" opacity=".7"/>
    <path d="M${X(n0[0] + .05)} ${Y(n1[1] - .05)}L${X(n1[0] + .2)} ${Y(n1[1] - .01)}" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><path d="M${X(t1[0] - .03)} ${Y(t0[1] - .06)}L${X(t1[0] - .26)} ${Y(t0[1] - .04)}" stroke="#ff4a3d" stroke-width="2.4" stroke-linecap="round" opacity=".9"/>
    ${wheel(c.a)}${wheel(c.b)}</svg>`;
}
