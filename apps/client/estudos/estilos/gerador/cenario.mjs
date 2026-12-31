import { acaso, base, desenhar, em, hex, inclinar, mat, Modelo, mover, tombar, virar } from './formas.mjs';
import { ESTILOS } from './heroi.mjs';
const suave = (t) => t * t * (3 - 2 * t);
function ruido(x, y) { const i = Math.floor(x), j = Math.floor(y), u = suave(x - i), v = suave(y - j); const a = acaso(i, j), b = acaso(i + 1, j), c = acaso(i, j + 1), d = acaso(i + 1, j + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
const nuvem = (x, y) => ruido(x, y) * .55 + ruido(x * 2.1 + 9, y * 2.1) * .3 + ruido(x * 4.3, y * 4.3 + 5) * .15;

export const TELA = { 1: { L: 248, A: 124, zoom: 3 }, 2: { L: 372, A: 186, zoom: 2 }, 3: { L: 372, A: 186, zoom: 2 } };
const TEMA = {
  1: { grama: '#3f8f4d #56ab4f #74c653 #9bdc5e', terra: '#c98d58 #dda768 #edc07c #f7d695', borda: '#a86d48', tufo: ['#2f7a48', '#8fe05e', '#c9f57a'], flor: ['#ffffff', '#ffd84f', '#ff8fb0'], trigo: ['#b9782c', '#eab23f', '#ffe07a', '#fff3b5'], sombra: [30, 40, 90, .30] },
  2: { grama: '#3d5a3f #52704a #6f8a52 #93a35c', terra: '#7d5a4a #96705a #b18a6a #cda67c', borda: '#62443f', tufo: ['#33503c', '#8a9f55', '#c4c06a'], flor: ['#f4e9d0', '#e9a15c', '#cf6f6f'], trigo: ['#7d5230', '#b97f3a', '#e3b155', '#f9de92'], sombra: [34, 24, 58, .42] },
  3: { grama: '#171a18 #20241e #2b2e24 #383829', terra: '#211a19 #2d2422 #3a2f2a #4a3d33', borda: '#140f10', tufo: ['#101311', '#33362a', '#4d4a35'], flor: ['#4d4a35', '#4d4a35', '#5d3a34'], trigo: ['#1b1614', '#2f2720', '#463a2b', '#5d4d36'], sombra: [4, 4, 10, .55] },
};
function objetos(n) {
  const k = (h) => h, W = [];
  const mad = n === 1 ? mat('#4d2430', '#7f4433 #b26c3f #dd9b56 #f8ca86', { grao: [.16, 5, 22, 5] }) : n === 2 ? mat('#2a1722', '#43283a #6b4038 #97633f #c59158', { grao: [.22, 6, 40, 6] }) : mat('#0c0808', '#161011 #281d1b #3f2f28 #5c4738', { grao: [.3, 7, 40, 7] });
  const palha = n === 1 ? mat('#7d4a1c', '#c98a2c #efb942 #ffdc6b #fff2ab', { grao: [.2, 9, 14, 9] }) : n === 2 ? mat('#4a2c1c', '#855428 #bd8538 #e3b558 #f8dc90', { grao: [.34, 22, 26, 22] }) : mat('#120d0a', '#2a2017 #46371f #66522f #8a7142', { grao: [.4, 22, 26, 22] });
  const folha = n === 1 ? mat('#1d5a45', '#2f8a4d #52b552 #86da5a #c8f57e', { grao: [.10, 7, 7, 7] }) : mat('#1f2f35', '#2c4a42 #46693f #7f8f45 #c7b559', { grao: [.26, 14, 14, 14] });
  const pedra = n === 3 ? mat('#0b0c10', '#16181d #262a30 #3b4146 #575f60', { grao: [.26, 8, 8, 8] }) : mat('#3a3a58', '#6d7090 #989cb8 #c5cad8 #eceff2', { grao: [.12, 7, 7, 7] });
  const ferro = mat('#14141c', '#262834 #444857 #71788a #aab2bc', { metal: .4 }), fogo = mat('#7a2f12', '#ff9a3c #ffc65a #ffe9a0 #fffbe2', { luz: .55 });
  const por = (u, w, f, giro = 0, sombra = .5) => { const M = new Modelo(); f(M); W.push({ u, w, M, giro, sombra }); };
  const feno = (M) => { M.grupo(0).caixa(palha, mover(base(), [0, .38, 0]), [.72, .38, .42], .05); for (const x of [-.32, .32]) M.grupo(0).caixa(mad, mover(base(), [x, .38, 0]), [.035, .395, .435], .02); };
  const cerca = (M) => { for (const x of [-1.1, 0, 1.1]) M.grupo(0).cone(mad, [x, 0, 0], [x + .02, .92, 0], .085, .07); for (const y of [.38, .7]) M.grupo(0).cone(mad, [-1.35, y, .07], [1.35, y + .03, .07], .05, .045); };
  const lampiao = (M) => {
    M.grupo(0).cone(mad, [0, 0, 0], [.03, 2.15, 0], .08, .06).cone(mad, [0, 2.05, 0], [.55, 2.18, 0], .05, .04);
    const o = [.52, 1.78, 0]; M.grupo(0).cone(ferro, [.52, 2.14, 0], [.52, 1.98, 0], .014, .014).ovo(fogo, base(o), [.10, .14, .10]).caixa(ferro, base([.52, 1.95, 0]), [.14, .03, .14], .01).caixa(ferro, base([.52, 1.62, 0]), [.13, .025, .13], .01);
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) M.grupo(0).cone(ferro, [.52 + a * .115, 1.94, b * .115], [.52 + a * .115, 1.63, b * .115], .013, .013);
  };
  const arvore = (M) => {
    M.grupo(.12).cone(mad, [0, 0, 0], [.06, 1.5, 0], .20, .13).cone(mad, [.05, 1.2, 0], [.5, 1.9, .1], .09, .06).cone(mad, [.05, 1.25, 0], [-.45, 1.85, .05], .09, .06);
    M.grupo(.10); for (const [x, y, z, r] of [[0, 2.4, 0, .72], [.62, 2.1, .1, .52], [-.62, 2.15, .1, .55], [.25, 2.0, .55, .48], [-.3, 1.95, .5, .46], [.3, 2.85, -.1, .5], [-.35, 2.8, -.1, .48], [.0, 3.1, .05, .38]]) M.ovo(folha, base([x, y, z]), [r, r * .84, r]);
  };
  const seca = (M) => { M.grupo(.08).cone(mad, [0, 0, 0], [.10, 1.5, 0], .22, .13).cone(mad, [.10, 1.5, 0], [-.10, 2.6, 0], .13, .07); for (const [a, b, r] of [[[.08, 1.4, 0], [.85, 2.2, .1], .08], [[.85, 2.2, .1], [1.0, 2.9, .1], .05], [[.7, 2.05, .1], [1.35, 2.35, .3], .045], [[0, 1.9, 0], [-.75, 2.5, -.1], .07], [[-.75, 2.5, -.1], [-.95, 3.1, 0], .04], [[-.6, 2.35, 0], [-1.2, 2.4, .2], .04], [[-.1, 2.6, 0], [.25, 3.3, 0], .05], [[-.1, 2.6, 0], [-.35, 3.25, .1], .04]]) M.cone(mad, a, b, r, r * .45); for (const s of [-1, 1]) M.cone(mad, [0, .12, 0], [s * .42, 0, .22], .13, .04); };
  const lapide = (M) => { const b = tombar(base([0, 0, 0]), .10); M.grupo(.02).caixa(pedra, mover(b, [0, .36, 0]), [.27, .36, .08], .03).ovo(pedra, mover(b, [0, .70, 0]), [.26, .20, .08]); M.grupo(0).caixa(pedra, base([0, .05, 0]), [.36, .07, .17], .02); };
  const ruina = (M) => { let y = 0; for (let i = 0; i < 4; i++) { let x = -1.25 + (i % 2) * .16; while (x < 1.2 - i * .42) { const l = .36 + acaso(i, x * 9 | 0) * .22; M.grupo(0).caixa(pedra, base([x + l / 2, y + .16, (acaso(i, x * 7 | 0) - .5) * .05]), [l / 2 - .012, .152, .22], .03); x += l; } y += .315; } };
  const pedras = (M) => { for (const [x, z, r] of [[0, 0, .24], [.32, .12, .16], [-.2, .22, .12]]) M.grupo(0).ovo(pedra, inclinar(virar(base([x, r * .45, z]), x * 5), .3), [r, r * .72, r * .85]); };
  const F = Math.PI / 4;
  if (n === 1) { por(-4.3, -3.1, arvore, F, .8); por(3.0, -3.0, feno, F + .35, .7); por(4.4, -2.0, feno, F - .4, .7); por(-1.2, -3.0, cerca, F, .9); por(-3.9, 2.0, pedras, F, .3); por(4.3, 2.3, pedras, 2, .3); }
  if (n === 2) { por(-4.1, -3.2, arvore, F, .9); por(3.3, -2.8, feno, F + .35, .7); por(4.5, -1.9, feno, F - .5, .7); por(-1.1, -3.1, cerca, F, .9); por(1.5, -3.1, cerca, F, .9); por(-2.6, -1.9, lampiao, F, .3); por(4.4, 2.3, pedras, F, .3); }
  if (n === 3) { por(-4.0, -2.6, seca, F, .8); por(3.3, -3.0, ruina, F, 1); por(-1.7, -2.0, lampiao, F, .3); por(.9, -2.4, lapide, F + .2, .4); por(1.9, -1.7, lapide, F - .3, .4); por(4.6, 2.2, lapide, F + .2, .4); por(-4.4, 2.0, pedras, F, .3); }
  return W;
}

export function cenario(n) {
  const E = ESTILOS[n], T = TEMA[n], { L, A } = TELA[n], S = E.est.escala, cx = L * .5, cy = A * .70;
  const px = new Uint8Array(L * A * 4), frente = new Uint8Array(L * A * 4), cores = (s) => s.split(' ').map(hex);
  const G = cores(T.grama), D = cores(T.terra), bd = hex(T.borda), [t0, t1, t2] = T.tufo.map(hex), fl = T.flor.map(hex), tr = T.trigo.map(hex);
  const por = (b, x, y, c, a = 1) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= L || y >= A) return; const o = (y * L + x) * 4; if (a >= 1 || !b[o + 3]) { b[o] = c[0]; b[o + 1] = c[1]; b[o + 2] = c[2]; b[o + 3] = 255; } else for (let i = 0; i < 3; i++) b[o + i] = b[o + i] * (1 - a) + c[i] * a; };
  const caminho = (u, w) => Math.abs(w - .15 + (ruido(u * .7 + 4, 3) - .5) * 1.1) - 1.25 + (ruido(u * 2.4, w * 2.4) - .5) * .7;
  const res = n === 1 ? 1 : 1.35;
  for (let y = 0; y < A; y++) for (let x = 0; x < L; x++) {
    const u = (x - cx) / S, w = ((y - cy) / S) * 2, k = caminho(u, w);
    const f = nuvem(u * 1.1 * res + 20, w * .9 * res + 7), fino = acaso(x >> (n === 1 ? 1 : 0), y) * .10;
    if (k < 0) { const q = f * 1.15 + fino - .08 - (k > -.22 ? .16 : 0); por(px, x, y, D[Math.max(0, Math.min(3, Math.floor(q * 4)))]); }
    else { if (k < .07) por(px, x, y, bd); else por(px, x, y, G[Math.max(0, Math.min(3, Math.floor((f * 1.2 + fino - .12) * 4)))]); }
  }
  // Tufos, flores, pedrinhas e trigo, de trás para a frente
  const planta = [];
  const muitos = n === 1 ? 150 : 420;
  for (let i = 0; i < muitos; i++) { const x = acaso(i, 11) * L, y = acaso(i, 23) * A, k = caminho((x - cx) / S, ((y - cy) / S) * 2); if (k > .1) planta.push({ y, f: () => { const h = 2 + (acaso(i, 5) * (n === 1 ? 3 : 5) | 0); for (let j = -2; j <= 2; j += 1 + (acaso(i, j + 9) * 2 | 0)) for (let q = 0; q < h - Math.abs(j) * .7; q++) por(px, x + j + (q > h * .6 ? Math.sign(j) : 0), y - q, q > h * .55 ? t2 : q ? t1 : t0); if (acaso(i, 31) > .86) { const c = fl[acaso(i, 37) * 3 | 0]; por(px, x, y - h, c); por(px, x + 1, y - h, c); if (n > 1) por(px, x, y - h - 1, c); } } }); else if (acaso(i, 41) > .72 && k < -.3) planta.push({ y, f: () => { por(px, x, y, D[3]); por(px, x + 1, y, D[2]); por(px, x, y + 1, bd); por(px, x + 1, y + 1, bd); } }); }
  const espiga = (b, x, y, i, alto, esc = 1) => { const incl = (acaso(i, 3) - .35) * .34, c = acaso(i, 8); for (let q = 0; q < alto; q++) por(b, x + incl * q, y - q, q < alto * .4 ? tr[0] : tr[1]); const g = Math.round((n === 1 ? 4 : 6) * esc); for (let q = 0; q < g; q++) { const X = x + incl * (alto + q), Y = y - alto - q; por(b, X, Y, tr[c > .5 ? 3 : 2]); if (q < g - 1) { por(b, X - 1, Y, tr[2]); por(b, X + 1, Y, tr[1]); } } };
  const topo = cy - (n === 1 ? 2.05 : 2.0) * S, denso = n === 3 ? .16 : .62;
  for (let y = -4; y < topo; y += n === 1 ? 2 : 2) for (let x = 0; x < L; x++) if (acaso(x, y + 900) < denso * .5) planta.push({ y: y + acaso(x, y) * 2, f: () => espiga(px, x, y + acaso(x, y) * 2, x * 7 + y * 131, (n === 1 ? 9 : 13) + acaso(x, y + 3) * 5) });
  const objs = objetos(n).map((o) => { const l = n === 1 ? 110 : 190, a = n === 1 ? 104 : 160, x = Math.round(cx + o.u * S), y = Math.round(cy + (o.w * S) / 2); return { y, f: () => {
    const [r, g, b, k] = T.sombra, R = o.sombra * S * 1.35; for (let j = -R; j < R; j++) for (let i = -R * 2; i < R * 2; i++) { const e = (i - R * .55) / (R * 1.35), v = j / (R * .48); if (e * e + v * v < 1) por(px, x + i, y + j, [r, g, b], k); }
    const im = desenhar(o.M, o.giro, { ...E.est, sombra: Math.min(.6, E.est.sombra), amostras: 2 }, l, a, l >> 1, a - 18);
    for (let j = 0; j < a; j++) for (let i = 0; i < l; i++) { const q = (j * l + i) * 4; if (im[q + 3]) por(px, x + i - (l >> 1), y + j - (a - 18), [im[q], im[q + 1], im[q + 2]]); } } }; });
  for (const p of [...planta, ...objs].sort((a, b) => a.y - b.y)) p.f();
  // Folhagem perto da câmera, para dar profundidade
  for (let x = 0; x < L; x++) { const perto = Math.abs(x / L - .5) * 2; for (let q = 0; q < 3; q++) if (acaso(x, q + 71) < (n === 3 ? .20 : .5) * Math.max(0, perto - .25)) espiga(frente, x, A + 5 - q * 2, x * 13 + q, (n === 1 ? 6 : 10) + perto * (n === 1 ? 12 : 20) + acaso(x, q) * 5, 1.2); }
  // Luz do ambiente
  const lamp = n === 2 ? [-2.6 + .37, -1.9, .0] : [-1.7 + .37, -2.0, .0], lx = cx + lamp[0] * S, ly = cy + (lamp[1] * S) / 2 - 1.1 * S * (n === 3 ? .55 : 1);
  for (const b of [px, frente]) for (let y = 0; y < A; y++) for (let x = 0; x < L; x++) {
    const o = (y * L + x) * 4; if (!b[o + 3] || n === 1) continue;
    const xadrez = ((x & 1) ^ (y & 1)) * .05 + ((x & 3) + (y & 3)) * .008;
    if (n === 2) { const q = Math.max(0, 1 - Math.hypot(x / L - .95, (y / A + .15) * .8) * 1.05), f = Math.floor((q + xadrez) * 7) / 7; b[o] = Math.min(255, b[o] * (1 + f * .32) + f * 26); b[o + 1] = Math.min(255, b[o + 1] * (1 + f * .12) + f * 10); b[o + 2] = b[o + 2] * (1 - f * .20); }
    else { const d = Math.hypot((x - lx) / S, ((y - ly) / S) * 1.5) / 4.2, f = Math.max(0, Math.floor((1 - d + xadrez) * 6) / 6); b[o] = Math.min(255, b[o] * (.82 + f * 1.5) + f * 22); b[o + 1] = Math.min(255, b[o + 1] * (.86 + f * .95) + f * 9); b[o + 2] = Math.min(255, b[o + 2] * (1.05 + f * .25)); }
  }
  return { px, frente, L, A, cx: Math.round(cx), cy: Math.round(cy) };
}
