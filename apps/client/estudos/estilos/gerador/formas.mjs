// Estudo de estilo (descartável). Formas orgânicas descritas por distância: cones arredondados,
// elipsoides e caixas macias que se fundem, vistas pela mesma câmera isométrica do jogo.
export const som = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const vez = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const esc = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cru = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const tam = (a) => Math.hypot(a[0], a[1], a[2]);
export const uni = (a) => vez(a, 1 / (tam(a) || 1));
export const mis = (a, b, t) => a + (b - a) * t;
export const misV = (a, b, t) => a.map((v, i) => mis(v, b[i], t));

// Uma base é um ponto com três eixos. Tudo no corpo é posto em relação a uma base.
export const base = (o = [0, 0, 0]) => ({ o, x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] });
export const em = (b, [x, y, z]) => som(b.o, som(vez(b.x, x), som(vez(b.y, y), vez(b.z, z))));
export const rumo = (b, [x, y, z]) => som(vez(b.x, x), som(vez(b.y, y), vez(b.z, z)));
export const mover = (b, p) => ({ ...b, o: em(b, p) });
const par = (u, v, a) => [som(vez(u, Math.cos(a)), vez(v, Math.sin(a))), som(vez(v, Math.cos(a)), vez(u, -Math.sin(a)))];
/** Inclina para a frente. */
export const inclinar = (b, a) => { const [y, z] = par(b.y, b.z, a); return { ...b, y, z }; };
/** Vira para a esquerda do personagem. */
export const virar = (b, a) => { const [z, x] = par(b.z, b.x, a); return { ...b, x, z }; };
/** Tomba para a direita do personagem. */
export const tombar = (b, a) => { const [x, y] = par(b.x, b.y, a); return { ...b, x, y }; };
/** Base com y ao longo de uma direção e x o mais perto possível de um lado. */
export function apontar(o, dir, lado) {
  const y = uni(dir);
  let z = cru(lado, y);
  if (tam(z) < 1e-3) z = cru([0, 0, 1], y);
  z = uni(z);
  return { o, x: cru(y, z), y, z };
}

/** Junta do meio de um braço ou perna. O polo diz para que lado ela dobra. */
export function dobrar(a, c, l1, l2, polo) {
  let d = sub(c, a);
  let n = tam(d);
  const max = (l1 + l2) * 0.999;
  if (n > max) { d = vez(d, max / n); n = max; }
  const u = uni(d);
  const p = uni(sub(polo, vez(u, esc(polo, u))));
  const ao = (l1 * l1 - l2 * l2 + n * n) / (2 * n);
  const h = Math.sqrt(Math.max(0, l1 * l1 - ao * ao));
  return { meio: som(a, som(vez(u, ao), vez(p, h))), fim: som(a, d) };
}

export class Modelo {
  pecas = [];
  carimbos = [];
  #grupo = 0;
  grupos = [];
  /** Peças do mesmo grupo se fundem; k é a maciez da emenda, em metros. */
  grupo(k) { this.grupos.push(k); this.#grupo = this.grupos.length - 1; return this; }
  #por(p) { this.pecas.push({ grupo: this.#grupo, luz: 0, ...p }); return this; }
  cone(m, a, b, ra, rb, extra) {
    const c = vez(som(a, b), 0.5);
    return this.#por({ t: 0, m, a, b, ra, rb, c, R: tam(sub(a, b)) / 2 + Math.max(ra, rb), ...pre(a, b, ra, rb), ...extra });
  }
  ovo(m, b, r, extra) { return this.#por({ t: 1, m, b, r, c: b.o, R: Math.max(...r), ...extra }); }
  caixa(m, b, h, q, extra) { return this.#por({ t: 2, m, b, h: h.map((v) => Math.max(0.001, v - q)), q, c: b.o, R: tam(h), ...extra }); }
  carimbo(c) { this.carimbos.push(c); return this; }
}
function pre(a, b, r1, r2) {
  const ba = sub(b, a), l2 = esc(ba, ba) || 1e-9, rr = r1 - r2, a2 = l2 - rr * rr;
  return { ba, l2, rr, a2, il2: 1 / l2 };
}

function distancia(p, x, y, z) {
  if (p.t === 0) {
    const px = x - p.a[0], py = y - p.a[1], pz = z - p.a[2], ba = p.ba;
    const yy = px * ba[0] + py * ba[1] + pz * ba[2], zz = yy - p.l2;
    const qx = px * p.l2 - ba[0] * yy, qy = py * p.l2 - ba[1] * yy, qz = pz * p.l2 - ba[2] * yy;
    const x2 = qx * qx + qy * qy + qz * qz, y2 = yy * yy * p.l2, z2 = zz * zz * p.l2;
    const k = Math.sign(p.rr) * p.rr * p.rr * x2;
    if (Math.sign(zz) * p.a2 * z2 > k) return Math.sqrt(x2 + z2) * p.il2 - p.rb;
    if (Math.sign(yy) * p.a2 * y2 < k) return Math.sqrt(x2 + y2) * p.il2 - p.ra;
    return (Math.sqrt(x2 * p.a2 * p.il2) + yy * p.rr) * p.il2 - p.ra;
  }
  const b = p.b, dx = x - b.o[0], dy = y - b.o[1], dz = z - b.o[2];
  const u = dx * b.x[0] + dy * b.x[1] + dz * b.x[2], v = dx * b.y[0] + dy * b.y[1] + dz * b.y[2], w = dx * b.z[0] + dy * b.z[1] + dz * b.z[2];
  if (p.t === 1) {
    const r = p.r, a1 = u / r[0], a2 = v / r[1], a3 = w / r[2];
    const k0 = Math.sqrt(a1 * a1 + a2 * a2 + a3 * a3);
    const k1 = Math.sqrt((a1 / r[0]) ** 2 + (a2 / r[1]) ** 2 + (a3 / r[2]) ** 2);
    return k1 < 1e-6 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1;
  }
  const h = p.h, a = Math.abs(u) - h[0], c = Math.abs(v) - h[1], d = Math.abs(w) - h[2];
  const fa = a > 0 ? a : 0, fc = c > 0 ? c : 0, fd = d > 0 ? d : 0;
  return Math.sqrt(fa * fa + fc * fc + fd * fd) + Math.min(Math.max(a, c, d), 0) - p.q;
}

let perto = null;
const acc = new Float64Array(64), donos = new Array(64);
/** Menor distância até o modelo; deixa em `perto` a peça responsável. */
function campo(pecas, grupos, x, y, z) {
  const n = grupos.length;
  for (let i = 0; i < n; i++) acc[i] = 1e9;
  const melhor = donos;
  for (let i = 0; i < pecas.length; i++) {
    const p = pecas[i], g = p.grupo, d = distancia(p, x, y, z), a = acc[g];
    if (a > 1e8) { acc[g] = d; melhor[g] = p; p.d = d; continue; }
    const k = grupos[g];
    const h = k > 0 ? Math.max(k - Math.abs(a - d), 0) / k : 0;
    if (d < melhor[g].d) { melhor[g] = p; p.d = d; }
    acc[g] = Math.min(a, d) - h * h * k * 0.25;
  }
  let m = 1e9;
  for (let i = 0; i < n; i++) if (acc[i] < m) { m = acc[i]; perto = melhor[i]; }
  return m;
}

const R2 = Math.SQRT1_2, C30 = Math.cos(Math.PI / 6);
const DIREITA = [R2, 0, -R2], CIMA = [-0.5 * R2, C30, -0.5 * R2], OLHO = [C30 * R2, 0.5, C30 * R2];

/**
 * Desenha o modelo virado para uma direção. Devolve pixels RGBA e a âncora (o ponto do chão).
 * estilo: { escala, amostras, contorno, luz, borda, sombra, passos }
 */
export function desenhar(modelo, giro, est, L, A, ax, ay, rastro) {
  const s = est.escala, n = est.amostras ?? 3, W = L * n, H = A * n;
  const volta = (v) => { const c = Math.cos(giro), q = Math.sin(giro); return [v[0] * c - v[2] * q, v[1], v[0] * q + v[2] * c]; };
  const dir = volta(DIREITA), cima = volta(CIMA), olho = volta(OLHO), luz = volta(uni(est.luz)), contra = volta(uni(est.contraluz ?? [-1, 0.4, -1]));
  const { pecas, grupos } = modelo;
  const proj = pecas.map((p) => ({ p, u: esc(p.c, dir) * s * n + ax * n, v: ay * n - esc(p.c, cima) * s * n, w: esc(p.c, olho), r: (p.R + 0.03) * s * n }));
  const mat = new Array(W * H), tom = new Float32Array(W * H), prof = new Float32Array(W * H).fill(-1e9), peca = new Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const vis = []; let topo = -1e9, fundo = 1e9;
    for (const q of proj) {
      const du = q.u - i - 0.5, dv = q.v - j - 0.5;
      if (du * du + dv * dv > q.r * q.r) continue;
      vis.push(q.p); topo = Math.max(topo, q.w + q.p.R); fundo = Math.min(fundo, q.w - q.p.R);
    }
    if (!vis.length) continue;
    const u = (i + 0.5 - ax * n) / (s * n), v = (ay * n - j - 0.5) / (s * n);
    let t = topo + 0.05, d = 1, x, y, z;
    for (let k = 0; k < 56 && t > fundo - 0.05; k++) {
      x = dir[0] * u + cima[0] * v + olho[0] * t; y = dir[1] * u + cima[1] * v + olho[1] * t; z = dir[2] * u + cima[2] * v + olho[2] * t;
      d = campo(vis, grupos, x, y, z);
      if (d < 0.0025) break;
      t -= d * 0.92;
    }
    if (d >= 0.006) continue;
    const dono = perto, e = 0.004;
    const nx = campo(vis, grupos, x + e, y, z) - campo(vis, grupos, x - e, y, z);
    const ny = campo(vis, grupos, x, y + e, z) - campo(vis, grupos, x, y - e, z);
    const nz = campo(vis, grupos, x, y, z + e) - campo(vis, grupos, x, y, z - e);
    const N = uni([nx, ny, nz]);
    // Cantos fundos escurecem: é o que dá volume a dobras de roupa e cabelo
    const f1 = campo(pecas, grupos, x + N[0] * 0.07, y + N[1] * 0.07, z + N[2] * 0.07);
    const f2 = campo(pecas, grupos, x + N[0] * 0.18, y + N[1] * 0.18, z + N[2] * 0.18);
    const oco = Math.max(0, Math.min(1, 1 - (0.07 - f1) * 4.5 - (0.18 - f2) * 1.6));
    let sol = 1;
    if (est.sombra) {
      let q = 0.05;
      for (let k = 0; k < 14 && q < 1.4; k++) {
        const g = campo(pecas, grupos, x + N[0] * 0.02 + luz[0] * q, y + N[1] * 0.02 + luz[1] * q, z + N[2] * 0.02 + luz[2] * q);
        sol = Math.min(sol, (g * 9) / q + 0.1); if (g < 0.004) { sol = 0; break; }
        q += Math.max(0.03, g);
      }
      sol = Math.max(0, Math.min(1, sol));
    }
    const dif = esc(N, luz);
    const leve = dono.m.leve ?? 0; // rostos recebem menos sombra, senão somem embaixo do cabelo
    let l = 0.42 + 0.46 * dif * (dif > 0 ? 1 - est.sombra * (1 - leve) * (1 - sol) : 1 - leve * .5);
    l = l * (0.45 + 0.55 * mis(oco, 1, leve)) + dono.luz + (dono.m.luz ?? 0) + (est.exposicao ?? 0);
    if (dono.m.grao) { const [q, fx, fy, fz] = dono.m.grao; l += q * (acaso(Math.floor(x * fx) + Math.floor(z * fz) * 57, Math.floor(y * fy)) - .5); }
    const brilho = dono.m.metal;
    if (brilho) { const h = uni(som(luz, olho)); l += brilho * Math.max(0, esc(N, h)) ** 14 - brilho * 0.12; }
    if (est.borda) { const b = (1 - Math.max(0, esc(N, olho))) ** 2.2 * Math.max(0, esc(N, contra)); l += est.borda * b * 1.7; }
    const o = j * W + i;
    mat[o] = dono.m; tom[o] = l; prof[o] = t; peca[o] = dono;
  }
  // Cada pixel final é a escolha da maioria das amostras: manchas limpas, sem pixels soltos
  const px = new Uint8Array(L * A * 4), M = new Array(L * A), T = new Int8Array(L * A), P = new Float32Array(L * A).fill(-1e9), G = new Array(L * A);
  for (let y = 0; y < A; y++) for (let x = 0; x < L; x++) {
    const votos = new Map(); let cheios = 0;
    for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) {
      const o = (y * n + b) * W + x * n + a; if (!mat[o]) continue;
      cheios++; const q = votos.get(mat[o]) ?? { n: 0, l: 0, p: -1e9, g: peca[o] };
      q.n += mat[o].peso ?? 1; q.k = (q.k ?? 0) + 1; q.l += tom[o]; if (prof[o] > q.p) { q.p = prof[o]; q.g = peca[o]; } votos.set(mat[o], q);
    }
    if (cheios < n * n * 0.45) continue;
    let m, q; for (const [k, w] of votos) if (!q || w.n > q.n) { m = k; q = w; }
    const o = y * L + x, c = m.cores.length; let l = q.l / q.k;
    if (est.pontilhado && !m.metal) l += ((((x + ay) & 1) ^ ((y + ax) & 1)) - 0.5) * est.pontilhado;
    M[o] = m; P[o] = q.p; G[o] = q.g; T[o] = Math.max(0, Math.min(c - 1, Math.floor(l * c)));
  }
  const viz = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const por = (o, c, a = 255) => { px[o * 4] = c[0]; px[o * 4 + 1] = c[1]; px[o * 4 + 2] = c[2]; px[o * 4 + 3] = a; };
  for (let y = 0; y < A; y++) for (let x = 0; x < L; x++) {
    const o = y * L + x; let linha = 0, vm;
    for (const [a, b] of viz) {
      const i = x + a, j = y + b; if (i < 0 || j < 0 || i >= L || j >= A) continue;
      const q = j * L + i; if (!M[q]) continue;
      if (!M[o]) { linha = 1; if (!vm || b === -1) vm = M[q]; }
      else if (P[q] - P[o] > est.degrau && G[q] !== G[o]) linha = 2;
    }
    if (!M[o]) { if (linha && est.contorno) por(o, est.contorno === 'cor' ? vm.linha : est.contorno); continue; }
    por(o, linha === 2 && !M[o].semLinha ? (est.dentro === 'linha' ? M[o].linha : M[o].cores[Math.max(0, T[o] - 2)]) : M[o].cores[T[o]]);
  }
  for (const c of modelo.carimbos) {
    const N = c.normal, fr = esc(N, olho); if (fr < (c.minimo ?? 0.2)) continue;
    const cx = Math.round(esc(c.p, dir) * s + ax - 0.5), cy = Math.round(ay - esc(c.p, cima) * s - 0.5), w = esc(c.p, olho);
    const lado = esc(N, dir);
    const des = typeof c.desenho === 'function' ? c.desenho(fr, lado) : c.desenho;
    des.forEach((lin, b) => [...lin].forEach((ch, a) => {
      if (ch === '.') return;
      const x = cx + a - (lin.length >> 1), y = cy + b - (des.length >> 1), o = y * L + x;
      if (x < 0 || y < 0 || x >= L || y >= A || !M[o] || P[o] > w + (c.folga ?? 0.09)) return;
      por(o, c.cores[ch]);
    }));
  }
  if (rastro) {
    // O rastro liga a ponta e a guarda da lâmina, instante por instante: sempre acompanha a arma
    const pt = (p) => [esc(p, dir) * s + ax, ay - esc(p, cima) * s, esc(p, olho)];
    const q = rastro.pontos.map(([a, b]) => [pt(a), pt(b)]);
    for (let i = 0; i + 1 < q.length; i++) {
      const id = (i + 1) / q.length, a0 = mis(0.9, 0.25, i / q.length), a1 = mis(0.9, 0.25, id);
      const [A0, B0] = q[i], [A1, B1] = q[i + 1];
      for (let f = 0; f <= 16; f++) for (let e = 0; e <= 60; e++) {
        const k = f / 16, r = mis(mis(a0, a1, k), 1, e / 60);
        const P0 = misV(A0, B0, r), P1 = misV(A1, B1, r), p = misV(P0, P1, k);
        const x = Math.floor(p[0]), y = Math.floor(p[1]); if (x < 0 || y < 0 || x >= L || y >= A) continue;
        const o = y * L + x; if (M[o] && P[o] > p[2] + 0.02) continue;
        const v = id * 0.6 + (e / 60) * 0.55; const c = rastro.cores; por(o, c[Math.min(c.length - 1, Math.floor(v * c.length))]);
      }
    }
  }
  return px;
}

export function acaso(x, y) { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }
export const hex = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
/** Material: tons do escuro ao claro e a cor da linha em volta. */
export const mat = (linha, tons, extra) => ({ linha: hex(linha), cores: tons.split(' ').map(hex), ...extra });
