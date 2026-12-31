import { apontar, base, dobrar, em, esc, hex, inclinar, mat, mis, misV, Modelo, mover, rumo, som, sub, tam, tombar, uni, vez, virar } from './formas.mjs';

const { sin, cos, PI, abs, max, min } = Math;
const V2 = PI * 2;
// ---------- Poses. Escritas para o corpo do estilo 2 e ajustadas para os outros.
function catmull(chaves, t, ciclo) {
  const n = chaves.length; let i = 0; while (i < n - 1 && t >= chaves[i + 1].t) i++;
  const k = (j) => (ciclo ? chaves[(j + n) % n] : chaves[max(0, min(n - 1, j))]);
  const tt = (j) => (ciclo ? k(j).t + Math.floor(j / n) * ciclo : k(j).t);
  const p1 = k(i), p2 = k(i + 1), t1 = tt(i), t2 = tt(i + 1); if (t2 <= t1) return p1.v;
  const p0 = k(i - 1), p3 = k(i + 2), u = min(1, max(0, (t - t1) / (t2 - t1)));
  return p1.v.map((_, c) => {
    const m1 = (p2.v[c] - p0.v[c]) / max(1e-6, t2 - tt(i - 1)) * (t2 - t1), m2 = (p3.v[c] - p1.v[c]) / max(1e-6, tt(i + 2) - t1) * (t2 - t1);
    const u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * p1.v[c] + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * p2.v[c] + (u3 - u2) * m2;
  });
}
const PE = [[0, .40, .03, -.35], [.10, .24, 0, 0], [.24, -.08, 0, .05], [.38, -.40, .05, .65], [.52, -.52, .30, 1.35], [.70, -.08, .36, .75], [.88, .38, .20, -.15]].map(([t, z, y, a]) => ({ t, v: [z, y, a] }));

export function correr(f) {
  const pe = (p, lado) => { const [z, y, a] = catmull(PE, ((p % 1) + 1) % 1, 1); return [lado * .07, y, z, a]; };
  const s = sin(V2 * f), c = cos(V2 * f);
  return {
    q: [0, .035 * cos(2 * V2 * (f - .45)) - .05, 0], lean: .36, tomb: .05 * s, gq: .28 * c, gt: -.62 * c, hq: .1 * c, hp: .02 + .05 * cos(2 * V2 * (f - .3)),
    pD: pe(f, -1), pE: pe(f + .5, 1),
    mD: [-.31, -.27 + .05 * c, -.10 - .16 * c], mE: [.24 + .05 * c, -.24 + .10 * abs(c), .06 + .30 * c],
    ar: [-.30, -.05 + .10 * c, -.95], vento: 1, fase: f, lado: .1 * s,
  };
}
export function parado(f) {
  const s = sin(V2 * f), c = cos(V2 * f);
  return {
    q: [0, -.06 - .012 * s, 0], lean: .12 + .02 * s, tomb: 0, gq: -.35, gt: -.1, hq: .42, hp: -.02 - .02 * s,
    pD: [-.20, 0, -.17, 0], pE: [.14, 0, .20, 0],
    mD: [-.33, -.36 + .012 * c, .14], mE: [.27, -.33 + .012 * c, .16],
    ar: [-.15, -.42, .9], vento: .22, fase: f, lado: .25 * s + .2,
  };
}
const P0 = parado(0);
const G1 = [
  [0, P0],
  [1.2, { q: [0, -.14, -.10], lean: .05, tomb: -.05, gq: -.75, gt: -.75, hq: 1.3, hp: 0, pD: [-.22, 0, -.24, 0], pE: [.13, 0, .20, 0], mD: [-.30, .02, -.26], mE: [.16, -.12, .30], ar: [-.45, .55, -.75], vento: .1, lado: -.2 }],
  [2, { q: [0, -.15, -.12], lean: .05, tomb: -.06, gq: -.85, gt: -.9, hq: 1.5, hp: 0, pD: [-.22, 0, -.24, 0], pE: [.13, .06, .26, -.2], mD: [-.27, .05, -.30], mE: [.14, -.10, .33], ar: [-.25, .60, -.80], vento: .1, lado: -.2 }],
  [3, { q: [0, -.20, .16], lean: .30, tomb: .02, gq: -.15, gt: -.1, hq: .25, hp: 0, pD: [-.20, .02, -.42, .5], pE: [.12, 0, .48, 0], mD: [-.22, -.08, .44], mE: [.30, -.20, -.05], ar: [-.80, .02, .55], vento: .75, lado: .5 }],
  [4, { q: [0, -.22, .22], lean: .36, tomb: .05, gq: .25, gt: .45, hq: -.45, hp: .02, pD: [-.18, .05, -.46, .75], pE: [.12, 0, .50, 0], mD: [.16, -.12, .46], mE: [.30, -.22, -.18], ar: [.95, -.05, .30], vento: .9, lado: .9 }],
  [5, { q: [0, -.21, .22], lean: .34, tomb: .06, gq: .4, gt: .75, hq: -.8, hp: .02, pD: [-.18, .06, -.46, .8], pE: [.12, 0, .50, 0], mD: [.30, -.10, .28], mE: [.29, -.24, -.22], ar: [.75, .05, -.62], vento: .7, lado: .8 }],
  [7, { q: [0, -.20, .20], lean: .30, tomb: .05, gq: .42, gt: .8, hq: -.85, hp: .02, pD: [-.18, .05, -.44, .7], pE: [.12, 0, .50, 0], mD: [.31, -.10, .25], mE: [.28, -.26, -.18], ar: [.65, .08, -.75], vento: .45, lado: .5 }],
];
const G2 = [
  [0, G1.at(-1)[1]],
  [1.4, { q: [0, -.02, .06], lean: -.12, tomb: 0, gq: -.1, gt: -.1, hq: .1, hp: .06, pD: [-.16, 0, -.20, 0], pE: [.12, .12, .34, -.25], mD: [-.10, .42, -.02], mE: [.08, .38, .02], ar: [.05, .35, -.93], vento: .15, lado: 0 }],
  [2.2, { q: [0, .03, .08], lean: -.18, tomb: 0, gq: -.1, gt: -.1, hq: .1, hp: .08, pD: [-.16, .02, -.20, .2], pE: [.12, .16, .40, -.3], mD: [-.09, .45, -.06], mE: [.07, .41, -.02], ar: [.05, .05, -1], vento: .1, lado: 0 }],
  [3.2, { q: [0, -.16, .26], lean: .42, tomb: 0, gq: 0, gt: 0, hq: 0, hp: 0, pD: [-.16, .06, -.40, .7], pE: [.12, 0, .56, 0], mD: [-.07, .10, .48], mE: [.07, .06, .46], ar: [0, .35, .93], vento: .8, lado: 0 }],
  [4, { q: [0, -.28, .30], lean: .62, tomb: 0, gq: 0, gt: 0, hq: 0, hp: -.25, pD: [-.16, .08, -.42, .85], pE: [.12, 0, .58, 0], mD: [-.05, -.22, .42], mE: [.08, -.25, .40], ar: [0, -.55, .85], vento: 1, lado: 0 }],
  [5, { q: [0, -.30, .30], lean: .66, tomb: 0, gq: 0, gt: 0, hq: 0, hp: -.3, pD: [-.16, .08, -.42, .85], pE: [.12, 0, .58, 0], mD: [-.05, -.26, .40], mE: [.08, -.29, .38], ar: [0, -.62, .80], vento: .8, lado: .1 }],
  [7, { q: [0, -.24, .24], lean: .5, tomb: 0, gq: -.1, gt: 0, hq: .1, hp: -.2, pD: [-.17, .04, -.36, .5], pE: [.12, 0, .50, 0], mD: [-.10, -.28, .36], mE: [.14, -.30, .30], ar: [-.05, -.58, .82], vento: .4, lado: .2 }],
  [9, P0],
];
const lista = (p) => [...p.q, p.lean, p.tomb, p.gq, p.gt, p.hq, p.hp, ...p.pD, ...p.pE, ...p.mD, ...p.mE, ...p.ar, p.vento, p.lado];
function pose(chaves, t) {
  const v = catmull(chaves.map(([q, p]) => ({ t: q, v: lista(p) })), t);
  return { q: v.slice(0, 3), lean: v[3], tomb: v[4], gq: v[5], gt: v[6], hq: v[7], hp: v[8], pD: v.slice(9, 13), pE: v.slice(13, 17), mD: v.slice(17, 20), mE: v.slice(20, 23), ar: uni(v.slice(23, 26)), vento: v[26], lado: v[27], fase: t * .12 };
}
export const golpe1 = (t) => pose(G1, t);
export const golpe2 = (t) => pose(G2, t);

// ---------- Esqueleto
function ossos(c, p) {
  const kp = (c.coxa + c.canela) / .8, kb = (c.braco + c.ante) / .53;
  const quad = tombar(virar(base(som([0, c.quadril, 0], vez(p.q, kp))), p.gq), p.tomb);
  const lomb = inclinar(quad, p.lean * .45);
  const peito = inclinar(virar({ ...lomb, o: em(lomb, [0, c.tronco * .5, 0]) }, p.gt), p.lean * .55);
  const om = em(peito, [0, c.tronco * .5, 0]);
  const pesco = em(peito, [0, c.tronco * .5 + c.pescoco, .01]);
  // A cabeça olha para a frente mesmo com o corpo torcido
  let cab = inclinar(virar(base(pesco), (p.gq + p.gt) + p.hq), p.lean * .35 - p.hp);
  cab = { ...cab, o: em(cab, [0, c.cab * .92, c.cab * .1]) };
  const J = { quad, lomb, peito, cab, pesco, om: om };
  for (const [L, s, pe, mao] of [['E', 1, p.pE, p.mE], ['D', -1, p.pD, p.mD]]) {
    const q = em(quad, [s * c.anca, 0, 0]);
    const tor = [pe[0] * kp * c.abre, pe[1] * kp + c.tornozelo * cos(pe[3] * .6), pe[2] * kp];
    const frente = rumo(quad, [s * .18, 0, 1]);
    const per = dobrar(q, tor, c.coxa, c.canela, frente);
    J['qua' + L] = q; J['joe' + L] = per.meio; J['tor' + L] = per.fim;
    J['pe' + L] = inclinar(virar(base(per.fim), s * .14 + p.gq * .5), pe[3]);
    const ob = em(peito, [s * c.ombro, c.tronco * .5 - .05, 0]);
    const alvo = em({ ...peito, o: om }, vez(mao, kb));
    const bra = dobrar(ob, alvo, c.braco, c.ante, rumo(peito, [s * .75, -.75, -.7]));
    J['omb' + L] = ob; J['cot' + L] = bra.meio; J['mao' + L] = bra.fim;
  }
  J.arma = apontar(J.maoD, rumo(peito, p.ar), rumo(peito, [1, 0, 0]));
  return J;
}

// ---------- Panos: fitas e folhas que ondulam e ficam para trás
function fita(M, m, o, c, n, r0, r1, p, { fase = 0, amp = 1, dir = [0, 0, 0], extra } = {}) {
  let a = o; const L = c / n;
  for (let i = 0; i < n; i++) {
    const k = (i + 1) / n, f = V2 * (p.fase * p.ondas - k * .75 + fase), v = min(1, p.vento * (.75 + .35 * k));
    const d = uni([p.lado * .5 * k + dir[0] + .35 * amp * k * sin(f), -(1.05 - v) + dir[1] + .32 * amp * k * cos(f) * (.3 + v), -(.15 + v) + dir[2]]);
    const b = som(a, vez(d, L)); M.cone(m, a, b, mis(r0, r1, (i) / n), mis(r0, r1, k), extra); a = b;
  }
}
function folha(M, m, b, larg, larg2, c, n, p, { fase = 0, amp = 1, grosso = .02, abre = 0, extra } = {}) {
  let o = b.o; const L = c / n;
  for (let i = 0; i < n; i++) {
    const k = (i + 1) / n, f = V2 * (p.fase * p.ondas - k * .6 + fase), v = min(1.15, p.vento * (.55 + .5 * k));
    const l = rumo(b, [p.lado * .35 * k + abre, 0, 0]);
    const d = uni([l[0], -(1.12 - v) + .22 * amp * k * sin(f) * (.25 + v) + l[1], -(.10 + v * .95) + .16 * amp * k * cos(f) + l[2]]);
    const q = som(o, vez(d, L)), w = mis(larg, larg2, k);
    M.caixa(m, apontar(vez(som(o, q), .5), vez(d, -1), b.x), [w / 2, L * .62, grosso], grosso * .9, extra); o = q;
  }
}

// ---------- Estilo 1: miniatura expressiva
const m1 = {
  pele: mat('#8a3a48', '#d0745f #f7ae88 #ffd2aa #ffeed8', { leve: .8, luz: .16 }), cabelo: mat('#4a1d33', '#6e2f3a #a34d3b #d97c3f #ffb95c'),
  roupa: mat('#1d2466', '#2b3a93 #3b62cf #5b95f5 #a2d4ff'), pano: mat('#5a4a78', '#a9a5cf #dcdcf2 #ffffff'), calca: mat('#3a2546', '#5a3d62 #7d5a80 #a4809c'),
  couro: mat('#4d1f2c', '#7c3a35 #b3623e #e39a55 #ffcb85'), aco: mat('#2c3565', '#5a70a8 #9dbbe4 #e0f1ff #ffffff', { metal: .45 }),
  ouro: mat('#7a3a1c', '#c87626 #f7b733 #ffe571 #fffbd0', { metal: .3 }), sopro: mat('#0c6673', '#19a3a3 #3fdcc4 #9dfbe0 #f0fffa'),
};
const C1 = { quadril: .43, coxa: .20, canela: .19, tronco: .34, pescoco: .0, cab: .40, anca: .105, ombro: .20, braco: .17, ante: .16, tornozelo: .07, abre: 1.9 };
function vestir1(J, M, p) {
  const m = m1, r = C1.cab;
  M.grupo(.02);
  for (const L of ['E', 'D']) {
    M.grupo(.04).cone(m.calca, J['qua' + L], J['joe' + L], .115, .10).cone(m.calca, J['joe' + L], J['tor' + L], .10, .085);
    const b = J['pe' + L];
    M.grupo(.05).cone(m.couro, em(b, [0, .10, 0]), em(b, [0, 0, 0]), .105, .10).cone(m.couro, em(b, [0, -.01, .0]), em(b, [0, -.015, .13]), .095, .085);
    M.grupo(0).ovo(m.ouro, mover(b, [0, .13, 0]), [.125, .045, .125]);
  }
  M.grupo(.08).ovo(m.roupa, mover(J.quad, [0, .03, 0]), [.19, .13, .16]).ovo(m.roupa, mover(J.peito, [0, .02, 0]), [.21, .22, .165]);
  folha(M, m.roupa, mover(J.quad, [0, .04, -.12]), .34, .42, .30, 3, p, { grosso: .03, amp: .8 });
  M.grupo(0).ovo(m.couro, mover(J.lomb, [0, .07, 0]), [.215, .05, .18]).caixa(m.ouro, mover(J.lomb, [0, .07, .175]), [.05, .045, .02], .015);
  for (const L of ['E', 'D']) {
    const s = L === 'E' ? 1 : -1;
    M.grupo(.04).cone(m.roupa, J['omb' + L], J['cot' + L], .095, .085).cone(m.pano, J['cot' + L], J['mao' + L], .075, .07);
    M.grupo(0).ovo(m.couro, { ...J.peito, o: J['mao' + L] }, [.095, .095, .095]);
    if (s > 0) M.grupo(0).ovo(m.aco, { ...tombar(J.peito, -.5), o: som(J.ombE, rumo(J.peito, [.03, .04, 0])) }, [.14, .10, .14]);
  }
  M.grupo(.05).ovo(m.sopro, mover(J.peito, [0, C1.tronco * .5 + .0, .01]), [.215, .085, .20]);
  fita(M.grupo(.03), m.sopro, em(J.peito, [.08, .16, -.15]), .62, 5, .075, .05, p); fita(M.grupo(.03), m.sopro, em(J.peito, [-.05, .16, -.15]), .46, 4, .07, .045, p, { fase: .3 });
  const c = J.cab, h = (x, y, z) => em(c, [x * r, y * r, z * r]);
  M.grupo(.10).ovo(m.pele, c, [r * .98, r * .90, r * .94]).ovo(m.pele, mover(c, [0, -r * .32, r * .22]), [r * .72, r * .56, r * .66]);
  M.grupo(.03).ovo(m.pele, mover(c, [r * .93, -r * .22, 0]), [.05, .075, .06]).ovo(m.pele, mover(c, [-r * .93, -r * .22, 0]), [.05, .075, .06]);
  M.grupo(.05).ovo(m.cabelo, mover(c, [0, r * .24, -r * .16]), [r * 1.08, r * .90, r * 1.02]);
  for (const [a, b, ra, rb] of [
    [[-.52, .88, .36], [-.92, .28, .62], .24, .03], [[-.20, .96, .44], [-.58, .46, .90], .25, .03], [[.16, .96, .46], [-.04, .36, 1.04], .25, .03], [[.52, .90, .38], [.52, .48, .90], .24, .03], [[.66, .74, .22], [.94, .30, .56], .22, .03],
    [[-.88, .36, -.22], [-1.08, -.42, -.18], .24, .05], [[.88, .36, -.22], [1.08, -.42, -.18], .24, .05],
    [[0, .95, -.1], [.30, 1.52, -.38], .32, .03], [[-.35, .85, -.3], [-.62, 1.36, -.72], .32, .03], [[.45, .75, -.45], [.80, 1.10, -.95], .32, .03],
    [[-.5, .1, -.8], [-.72, -.42, -1.22], .36, .05], [[.5, .1, -.8], [.72, -.42, -1.22], .36, .05], [[0, .0, -.9], [0, -.62, -1.22], .36, .05], [[0, .55, -.8], [.05, .72, -1.42], .36, .04]]) M.cone(m.cabelo, h(...a), h(...b), ra * r, rb * r);
  const K = { D: hex('#3a1630'), W: hex('#ffffff'), C: hex('#1fb0b8'), L: hex('#7bf0dc'), S: hex('#f08a78'), B: hex('#b5523c') };
  for (const s of [-1, 1]) {
    const n = uni(rumo(c, [s * .42, -.05, 1]));
    M.carimbo({ p: h(s * .40, -.22, .86), normal: n, folga: .2, minimo: .15, cores: K, desenho: (f) => (f > .62 ? ['DDD', 'DWD', 'DCC', 'DLC', '.D.'] : ['DD', 'WD', 'CC', 'LC', 'D.']) });
    M.carimbo({ p: h(s * .62, -.50, .72), normal: n, folga: .2, minimo: .45, cores: K, desenho: ['SS'] });
  }
  M.carimbo({ p: h(0, -.58, .90), normal: rumo(c, [0, 0, 1]), folga: .2, minimo: .5, cores: K, desenho: ['BB'] });
  return espada(M, J.arma, m, { c: .74, l: .075, g: .15 });
}

// ---------- Estilo 2: anime detalhado
const m2 = {
  pele: mat('#7a3642', '#b5625a #e79a7a #fccaa2 #ffe9d0', { leve: .75, luz: .15 }), cabelo: mat('#231530', '#3a2342 #653852 #a35c5a #dd9a6c #ffd9a0'),
  roupa: mat('#10183a', '#19244f #26397a #3a5eb0 #6a9ce0 #b5dcff'), forro: mat('#4b1530', '#7a2340 #b53a4c #e86f5e'), pano: mat('#3f3b63', '#8a88b3 #c3c4e2 #f0f0fb #ffffff'),
  calca: mat('#191629', '#262138 #3a3452 #554d70 #7a7192'), couro: mat('#2a1420', '#43212b #703a34 #a86043 #dc9a66'),
  aco: mat('#1f2746', '#34436c #667eab #a9c0de #e8f3ff #ffffff', { metal: .5 }), ouro: mat('#5b2b1b', '#8a4a22 #cc8730 #f6c44e #fff2ab', { metal: .3 }),
  sopro: mat('#0b4a59', '#157c88 #2bbcb4 #7ef0d6 #e4fff6', {}),
};
const C2 = { quadril: .84, coxa: .41, canela: .40, tronco: .44, pescoco: .055, cab: .20, anca: .095, ombro: .185, braco: .27, ante: .26, tornozelo: .08, abre: 1 };
function vestir2(J, M, p) {
  const m = m2, r = C2.cab;
  for (const L of ['E', 'D']) {
    M.grupo(.05).cone(m.calca, J['qua' + L], J['joe' + L], .098, .066).cone(m.calca, J['joe' + L], misV(J['joe' + L], J['tor' + L], .35), .068, .066);
    const b = J['pe' + L], meio = misV(J['joe' + L], J['tor' + L], .30);
    M.grupo(.05).cone(m.couro, meio, J['tor' + L], .078, .055).cone(m.couro, em(b, [0, -.02, -.02]), em(b, [0, -.045, .13]), .055, .042);
    M.grupo(0).cone(m.ouro, meio, som(meio, vez(sub(J['tor' + L], meio), .08)), .086, .084);
  }
  M.grupo(.10).ovo(m.roupa, mover(J.quad, [0, .03, 0]), [.135, .12, .105]).ovo(m.roupa, mover(J.peito, [0, .06, .005]), [.17, .19, .118]);
  // Abas do casaco, com o forro vermelho aparecendo
  for (const s of [-1, 1]) {
    folha(M.grupo(.03), m.roupa, virar(mover(J.quad, [s * .075, .02, -.085]), s * .25), .16, .20, .50, 5, p, { fase: s * .08, abre: s * .10, grosso: .016 });
    folha(M.grupo(.03), m.forro, virar(mover(J.quad, [s * .075, .015, -.062]), s * .25), .13, .17, .46, 5, p, { fase: s * .08, abre: s * .09, grosso: .012 });
    folha(M.grupo(.03), m.roupa, mover(J.quad, [s * .11, .02, .05]), .11, .10, .24, 3, { ...p, vento: p.vento * .5 }, { fase: s * .1, abre: s * .25, grosso: .015 });
  }
  M.grupo(0).cone(m.pano, em(J.peito, [0, .18, .115]), em(J.peito, [0, -.06, .122]), .022, .018);
  M.grupo(0).ovo(m.couro, mover(J.lomb, [0, .08, 0]), [.148, .034, .118]).caixa(m.ouro, mover(J.lomb, [0, .08, .118]), [.034, .03, .012], .01);
  M.grupo(0).cone(m.couro, em(J.peito, [.15, .17, .06]), em(J.lomb, [-.12, .10, .08]), .02, .02);
  for (const L of ['E', 'D']) {
    M.grupo(.05).cone(m.roupa, J['omb' + L], J['cot' + L], .074, .055).cone(m.roupa, J['cot' + L], misV(J['cot' + L], J['mao' + L], .30), .055, .055);
    M.grupo(.02).cone(m.couro, misV(J['cot' + L], J['mao' + L], .32), misV(J['cot' + L], J['mao' + L], .9), .062, .046);
    M.grupo(0).cone(m.pano, misV(J['cot' + L], J['mao' + L], .26), misV(J['cot' + L], J['mao' + L], .33), .066, .066);
    M.grupo(.02).ovo(m.couro, { ...J.peito, o: J['mao' + L] }, [.05, .055, .05]);
  }
  const om = tombar(J.peito, -.55);
  M.grupo(0).ovo(m.aco, { ...om, o: som(J.ombE, rumo(J.peito, [.022, .035, 0])) }, [.095, .062, .098]).ovo(m.aco, { ...tombar(J.peito, -.95), o: som(J.ombE, rumo(J.peito, [.062, -.03, 0])) }, [.075, .045, .085]);
  M.grupo(0).cone(m.pele, em(J.peito, [0, .2, 0]), J.pesco, .05, .05);
  M.grupo(.05).ovo(m.sopro, inclinar(mover(J.peito, [0, .245, .01]), .15), [.13, .055, .12]).ovo(m.sopro, mover(J.peito, [.03, .20, .09]), [.075, .05, .045]);
  fita(M.grupo(.03), m.sopro, em(J.peito, [.05, .23, -.09]), .95, 8, .042, .034, p, { extra: { luz: .06 } }); fita(M.grupo(.03), m.sopro, em(J.peito, [-.02, .23, -.09]), .72, 6, .038, .028, p, { fase: .28, dir: [-.12, .05, 0] });
  const c = J.cab, h = (x, y, z) => em(c, [x * r, y * r, z * r]);
  M.grupo(.05).ovo(m.pele, mover(c, [0, r * .08, 0]), [r * .86, r * .92, r * .90]).cone(m.pele, h(0, -.28, .22), h(0, -.72, .46), .60 * r, .20 * r);
  M.grupo(.02).ovo(m.pele, mover(c, [r * .86, -r * .18, -r * .02]), [.022, .042, .034]).ovo(m.pele, mover(c, [-r * .86, -r * .18, -r * .02]), [.022, .042, .034]);
  const g = p.vento * .28, o = .06 * sin(V2 * p.fase * p.ondas);
  M.grupo(.022).ovo(m.cabelo, mover(c, [0, r * .30, -r * .14]), [r * 1.0, r * .86, r * .98]);
  for (const [a, b, ra, rb, w = 1] of [
    [[-.52, .86, .28], [-.98, .20, .56], .22, .02], [[-.24, .98, .36], [-.68, .42, .84], .23, .02], [[.08, 1.0, .38], [-.08, .26, 1.08], .22, .02], [[.36, .96, .34], [.40, .50, .94], .23, .02], [[.62, .82, .22], [.96, .24, .56], .21, .02],
    [[-.84, .35, -.08], [-1.02, -.70, .08], .24, .03], [[.84, .35, -.08], [1.02, -.70, .08], .24, .03],
    [[.10, .92, .10], [.62, 1.42, .02], .40, .02, 1.3], [[-.28, .90, .05], [-.46, 1.44, -.30], .42, .02, 1.3], [[.42, .80, -.20], [1.04, 1.02, -.60], .40, .02, 1.3], [[0, .84, -.38], [.16, 1.36, -.98], .44, .02, 1.4], [[-.45, .74, -.25], [-1.06, 1.08, -.66], .38, .02, 1.3],
    [[-.60, .50, -.55], [-1.12, .66, -1.16], .32, .02, 1.4], [[.62, .42, -.60], [1.14, .44, -1.22], .32, .02, 1.4],
    [[-.42, .05, -.80], [-.72, -.42, -1.36], .32, .03, 1.5], [[.42, .05, -.80], [.72, -.46, -1.36], .32, .03, 1.5], [[0, .20, -.86], [0, -.18, -1.60], .34, .03, 1.5], [[-.2, -.25, -.76], [-.28, -.98, -1.10], .30, .03, 1.5], [[.25, -.25, -.76], [.34, -.98, -1.10], .30, .03, 1.5]])
    M.cone(m.cabelo, h(...a), h(b[0] + o * w, b[1] + g * w * .5 + o * w, b[2] - g * w), ra * r, rb * r);
  const K = { D: hex('#23122b'), W: hex('#ffffff'), C: hex('#1897a8'), L: hex('#6ff0dc'), B: hex('#a8574f') };
  for (const s of [-1, 1]) M.carimbo({ p: h(s * .40, -.20, .84), normal: uni(rumo(c, [s * .55, -.05, 1])), folga: .12, minimo: .12, cores: K, desenho: (f, l) => (f > .60 ? (l * s > 0 || abs(l) < .1 ? ['DDD', 'WDC', '.CL'] : ['DDD', 'CDW', 'LC.']) : ['DD', 'DC', '.L']) });
  M.carimbo({ p: h(.02, -.62, .80), normal: rumo(c, [0, 0, 1]), folga: .12, minimo: .5, cores: K, desenho: ['BB'] });
  return espada(M, J.arma, m, { c: .92, l: .058, g: .13 });
}

// ---------- Estilo 3: fantasia sombria
const m3 = {
  pele: mat('#120a0c', '#170e10 #2a1a1a #4d3229 #8a6049'), cabelo: mat('#120d10', '#1c1518 #2e2323 #4a3833'),
  pano: mat('#170f12', '#22171a #362427 #523634 #75504a #9c7361'), capa: mat('#1a0a0e', '#1d0b10 #34121a #541d22 #7d322d #a85540'),
  calca: mat('#110f12', '#1b181c #2c282b #443d3c #635954'), couro: mat('#150d0b', '#251814 #42291e #674330 #946748 #c0936a'),
  aco: mat('#0d0f14', '#13161d #232932 #3c4650 #63727a #9fadab #e8ecd8', { metal: .6 }), ouro: mat('#1f130a', '#3d2812 #6d4a1e #a87c34 #e3bd6a', { metal: .4 }),
  sopro: mat('#08262b', '#0e3a40 #1c686a #46a79c #a5ebd4', {}),
};
const C3 = { quadril: .93, coxa: .46, canela: .45, tronco: .50, pescoco: .07, cab: .142, anca: .10, ombro: .215, braco: .30, ante: .28, tornozelo: .085, abre: 1.05 };
function vestir3(J, M, p) {
  const m = m3, r = C3.cab;
  for (const L of ['E', 'D']) {
    const j = J['joe' + L], t = J['tor' + L], b = J['pe' + L], f = rumo(b, [0, 0, 1]);
    M.grupo(.05).cone(m.calca, J['qua' + L], j, .102, .072).cone(m.couro, j, t, .070, .052);
    M.grupo(.01).cone(m.aco, som(misV(j, t, .12), vez(f, .014)), som(misV(j, t, .85), vez(f, .012)), .072, .054);
    M.grupo(0).ovo(m.aco, { ...b, o: som(j, vez(f, .03)) }, [.062, .072, .058]);
    M.grupo(0).cone(m.aco, som(misV(J['qua' + L], j, .35), vez(f, .02)), som(misV(J['qua' + L], j, .75), vez(f, .02)), .092, .076);
    M.grupo(.04).cone(m.aco, em(b, [0, -.02, -.03]), em(b, [0, -.05, .14]), .056, .038);
  }
  M.grupo(.08).ovo(m.pano, mover(J.quad, [0, .02, 0]), [.145, .13, .115]).ovo(m.pano, mover(J.lomb, [0, .12, 0]), [.135, .14, .105]);
  M.grupo(.03).ovo(m.aco, mover(J.peito, [0, .08, .01]), [.185, .19, .135]);
  M.grupo(0).cone(m.aco, em(J.peito, [0, .20, .13]), em(J.peito, [0, -.06, .145]), .022, .012, { luz: .12 });
  M.grupo(0).ovo(m.couro, mover(J.lomb, [0, .06, 0]), [.155, .036, .128]).caixa(m.ouro, mover(J.lomb, [0, .06, .126]), [.036, .034, .014], .01).cone(m.couro, em(J.lomb, [.15, .04, .02]), em(J.lomb, [.16, -.08, .03]), .045, .05);
  // Saiote em tiras rasgadas
  for (const [x, z, c, a] of [[0, .10, .34, 0], [.10, .06, .28, .2], [-.10, .06, .30, -.2], [.13, -.04, .34, .3], [-.13, -.04, .32, -.3]]) folha(M.grupo(.02), m.pano, mover(J.quad, [x, .01, z]), .10, .075, c, 3, { ...p, vento: p.vento * .55 }, { fase: x * 2, abre: a, grosso: .014 });
  // Capa pesada, com a barra rasgada em pontas
  for (const [x, c, f] of [[-.15, .86, .1], [-.05, 1.0, .0], [.05, .92, .05], [.15, .98, .14]]) folha(M.grupo(.035), m.capa, virar(mover(J.peito, [x, .20, -.12]), x * 1.2), .15, .11, c, 7, { ...p, vento: p.vento * .82 }, { fase: f, abre: x * .7, grosso: .018 });
  M.grupo(.05).ovo(m.capa, mover(J.peito, [0, .235, -.02]), [.225, .075, .165]);
  for (const L of ['E', 'D']) {
    const s = L === 'E' ? 1 : -1, o = J['omb' + L], c = J['cot' + L], h = J['mao' + L];
    M.grupo(.04).cone(m.pano, o, c, .080, .062).cone(m.couro, c, h, .058, .045);
    M.grupo(.01).cone(m.aco, misV(c, h, .15), misV(c, h, .88), .066, .050); M.grupo(0).ovo(m.aco, { ...J.peito, o: c }, [.06, .06, .06]);
    M.grupo(.02).ovo(m.couro, { ...J.peito, o: h }, [.05, .055, .05]);
    for (let i = 0; i < (s > 0 ? 3 : 2); i++) M.grupo(0).ovo(m.aco, { ...tombar(J.peito, -s * (.45 + i * .35)), o: som(o, rumo(J.peito, [s * (.02 + i * .035), .055 - i * .055, 0])) }, [.105 - i * .008, .05, .115 - i * .01]);
  }
  fita(M.grupo(.03), m.sopro, em(J.peito, [.07, .26, -.06]), .60, 6, .032, .016, p, { fase: .2 });
  // Capuz sobre elmo aberto: o rosto fica na sombra
  const c = J.cab, h = (x, y, z) => em(c, [x * r, y * r, z * r]);
  M.grupo(.03).ovo(m.pele, c, [r * .84, r * 1.0, r * .88]).cone(m.pele, h(0, -.3, .25), h(0, -.75, .42), .55 * r, .28 * r);
  M.grupo(.06).ovo(m.capa, mover(c, [0, r * .28, -r * .22]), [r * 1.16, r * 1.12, r * 1.14]).cone(m.capa, h(0, .9, -.3), h(0, .55, -1.5), .75 * r, .18 * r).cone(m.capa, h(-1.0, .2, .22), h(-.95, -1.1, .05), .22 * r, .42 * r).cone(m.capa, h(1.0, .2, .22), h(.95, -1.1, .05), .22 * r, .42 * r).cone(m.capa, h(-.55, 1.08, .42), h(.55, 1.08, .42), .22 * r, .22 * r).cone(m.capa, h(-1.0, .3, .36), h(-.55, 1.08, .42), .18 * r, .22 * r).cone(m.capa, h(1.0, .3, .36), h(.55, 1.08, .42), .18 * r, .22 * r);
  const K = { D: hex('#0d0709'), L: hex('#c9e8d8') };
  for (const s of [-1, 1]) M.carimbo({ p: h(s * .38, -.02, .86), normal: uni(rumo(c, [s * .5, 0, 1])), folga: .10, minimo: .35, cores: K, desenho: ['L'] });
  return espada(M, J.arma, m, { c: 1.08, l: .064, g: .17 });
}

function espada(M, b, m, { c, l, g }) {
  // A lâmina é a base apontada: y ao longo do fio
  M.grupo(0).cone(m.couro, em(b, [0, -.10, 0]), em(b, [0, .07, 0]), .024, .022).ovo(m.ouro, mover(b, [0, -.12, 0]), [.035, .035, .035]);
  M.grupo(0).cone(m.ouro, em(b, [-g, .085, 0]), em(b, [g, .085, 0]), .026, .026);
  M.grupo(0).caixa(m.aco, mover(b, [0, .08 + c * .46, 0]), [l, c * .46, .022], .012).cone(m.aco, em(b, [0, .08 + c * .88, 0]), em(b, [0, .08 + c, 0]), l * .8, .010);
  return { guarda: em(b, [0, .12, 0]), ponta: em(b, [0, .08 + c, 0]) };
}

export const ESTILOS = {
  1: { nome: 'miniatura', corpo: C1, vestir: vestir1, est: { escala: 22.627, amostras: 3, contorno: hex('#2a1433'), dentro: 'linha', degrau: .10, luz: [-.55, 1, .45], sombra: 0, borda: .12 }, L: 96, A: 84, ax: 48, ay: 60, rastro: ['#4fd6d6', '#a8fbef', '#ffffff'] },
  2: { nome: 'anime', corpo: C2, vestir: vestir2, est: { escala: 34, amostras: 3, contorno: 'cor', dentro: 'linha', degrau: .075, luz: [-.75, 1, .55], sombra: .55, borda: .42, contraluz: [.9, .5, -.9] }, L: 150, A: 124, ax: 75, ay: 88, rastro: ['#2b9fb5', '#7ff0de', '#e9fffb', '#ffffff'] },
  3: { nome: 'sombrio', corpo: C3, vestir: vestir3, est: { escala: 34, amostras: 3, contorno: 'cor', dentro: 'tom', degrau: .09, luz: [.85, .95, .15], sombra: .85, borda: .45, contraluz: [-1, .5, -.5], exposicao: -.08 }, L: 164, A: 132, ax: 82, ay: 92, rastro: ['#4b5a66', '#93a7ad', '#e6efe6'] },
};
export function heroi(n, p, ondas = 1) {
  const E = ESTILOS[n], M = new Modelo(); p.ondas = ondas;
  const J = ossos(E.corpo, p); const arma = E.vestir(J, M, p);
  return { M, arma };
}
export const rastroDe = (n, golpe, t0, t1, passos = 16) => ({ cores: ESTILOS[n].rastro.map(hex), pontos: Array.from({ length: passos + 1 }, (_, i) => { const { arma } = heroi(n, golpe(mis(t0, t1, i / passos))); return [arma.guarda, arma.ponta]; }) });
