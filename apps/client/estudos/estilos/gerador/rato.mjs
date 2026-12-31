import { apontar, base, dobrar, em, hex, inclinar, mat, mis, Modelo, mover, rumo, som, uni, vez, virar } from './formas.mjs';
import { ESTILOS } from './heroi.mjs';
const { sin, cos, PI } = Math, V2 = PI * 2;
const TIPOS = {
  1: { k: .98, corpo: .25, peito: .22, cab: .215, foc: .15, ore: .155, perna: .13, alt: .24, rabo: .62, gr: [.045, .02],
    pelo: mat('#33234f', '#514072 #7d6ba3 #ab9dcc #d9d0ee'), barriga: mat('#6b4a6e', '#b79bc0 #e2cfe3 #fbf0f7'), rosa: mat('#7a2f55', '#c9587e #f58fa6 #ffc4cb'), dente: mat('#8a7a90', '#e8e2ee #ffffff'),
    olho: [['WD', 'DD', 'DD'], { D: '#2b1230', W: '#ffffff' }] },
  2: { k: 1, corpo: .20, peito: .175, cab: .125, foc: .20, ore: .085, perna: .17, alt: .25, rabo: .85, gr: [.036, .010],
    pelo: mat('#1f1626', '#33263a #57425a #83687a #b4968e #dec7a8'), barriga: mat('#4a3642', '#80656c #b89a92 #e2cdb8'), rosa: mat('#4f2030', '#8a4353 #c97478 #f0a99c'), dente: mat('#6b6070', '#d6d0c8 #ffffff'),
    olho: [['WL', 'LL'], { L: '#ffb03a', W: '#fff2b0' }] },
  3: { k: 1.12, corpo: .175, peito: .175, cab: .12, foc: .23, ore: .07, perna: .20, alt: .28, rabo: .95, gr: [.034, .008],
    pelo: mat('#0d090b', '#171113 #2a2020 #43342f #62503f #867158'), barriga: mat('#1d1214', '#3a2627 #5e403b #866155'), rosa: mat('#1f0c0f', '#43191c #75302e #a85648'), dente: mat('#2b2320', '#a89a7c #e0d6b4'),
    olho: [['LL'], { L: '#ff5b3a' }] },
};
/** f: ponto do galope. ferido: 0 a 1, o corpo arqueia para trás. */
export function rato(n, { f = 0, salto = 0, ferido = 0, boca = 0 }) {
  const t = TIPOS[n], M = new Modelo(), k = t.k, g = sin(V2 * f), c = cos(V2 * f);
  const alt = t.alt * k + .05 * Math.max(0, sin(V2 * (f + .1))) + salto;
  const arco = ferido * .5;
  const centro = inclinar(base([0, alt, 0]), .16 * g - ferido * 1.0);
  const estica = 1 + .10 * c;
  const anca = mover(centro, [0, -.01 + arco * .1, -.19 * k * estica]), peito = mover(centro, [0, .01, .17 * k * estica]);
  const cab = inclinar(mover(peito, [0, t.peito * k * .42, t.peito * k * .85]), .25 - .22 * g - ferido * .7);
  M.grupo(.12).ovo(t.pelo, anca, [t.corpo * k * .95, t.corpo * k, t.corpo * k * 1.12]).ovo(t.pelo, peito, [t.peito * k * .9, t.peito * k * .95, t.peito * k * 1.05])
    .cone(t.pelo, em(peito, [0, .04, .05]), cab.o, t.peito * k * .75, t.cab * k * .9);
  if (n < 3) M.grupo(0).ovo(t.barriga, mover(centro, [0, -t.corpo * k * .42, .02]), [t.corpo * k * .66, t.corpo * k * .66, .28 * k]);
  else {
    // Costelas e espinhos: magro e doente
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) M.grupo(.01).cone(t.barriga, em(centro, [s * .06, .15 * k, .16 - i * .075]), em(centro, [s * .155 * k, -.04, .13 - i * .08]), .016, .02, { luz: .06 });
    for (let i = 0; i < 6; i++) { const z = .24 - i * .095; M.grupo(0).cone(t.pelo, em(centro, [0, .13 * k, z]), em(centro, [0, .27 * k + (i % 2) * .04, z - .10]), .045, .006); }
  }
  const h = (x, y, z) => em(cab, [x * k, y * k, z * k]);
  M.grupo(.05).ovo(t.pelo, cab, [t.cab * k * 1.02, t.cab * k * .95, t.cab * k * 1.1]).cone(t.pelo, h(0, -.02, t.cab * .4), h(0, -.045, t.cab * .7 + t.foc * .75), t.cab * k * .74, .045 * k);
  M.grupo(0).ovo(t.rosa, mover(cab, [0, -.035 * k, (t.cab * .7 + t.foc) * k]), [.036 * k, .032 * k, .03 * k]);
  const ab = boca * .55;
  M.grupo(.03).cone(t.barriga, h(0, -.07, t.cab * .45), som(h(0, -.075, t.cab * .4), rumo(inclinar(cab, .25 + ab), [0, 0, (t.foc + .06) * k])), t.cab * k * .42, .026 * k);
  for (const s of [-1, 1]) M.grupo(0).cone(t.dente, h(s * .013, -.07, t.cab * .7 + t.foc * .80), h(s * .013, -.125, t.cab * .7 + t.foc * .82), .012 * k, .007 * k);
  for (const s of [-1, 1]) {
    const o = virar(mover(cab, [s * t.cab * .72 * k, t.cab * .82 * k, -t.cab * .25 * k]), s * .35);
    M.grupo(0).ovo(t.pelo, o, [t.ore * k, t.ore * k * 1.1, .03 * k]).ovo(t.rosa, mover(o, [0, 0, .018 * k]), [t.ore * k * .68, t.ore * k * .78, .025 * k]);
    const [d, cor] = t.olho;
    M.carimbo({ p: h(s * t.cab * .72, t.cab * .28, t.cab * .72), normal: uni(rumo(cab, [s * .9, .25, .55])), folga: .10, minimo: .12, cores: Object.fromEntries(Object.entries(cor).map(([a, b]) => [a, hex(b)])), desenho: d });
  }
  // Galope: as de trás empurram juntas, as da frente alcançam
  const pata = (b, s, z0, fase, polo) => {
    const p = f + fase, z = z0 + .20 * k * cos(V2 * p) * (1 - ferido), y = Math.max(0, sin(V2 * p)) * .13 * k;
    const o = em(b, [s * .10 * k, -.06 * k, 0]);
    const alvo = ferido ? em(b, [s * .15 * k, -.10 * k - .1 * ferido, .10 * k + z0 * .6]) : [o[0] * 1.25, .035 + y + salto * .75, z];
    const q = dobrar(o, alvo, t.perna * k, t.perna * k, polo);
    M.grupo(.04).cone(t.pelo, o, q.meio, .068 * k, .045 * k).cone(t.pelo, q.meio, q.fim, .042 * k, .03 * k);
    M.grupo(0).cone(t.rosa, q.fim, som(q.fim, [0, -.01, .055 * k]), .034 * k, .026 * k);
  };
  for (const s of [-1, 1]) { pata(peito, s, .20 * k, .02 * s, [0, 0, -1]); pata(anca, s, -.20 * k, .42 + .03 * s, [0, 0, 1]); }
  let a = em(anca, [0, .02, -t.corpo * k * .95]);
  for (let i = 0; i < 8; i++) {
    const u = (i + 1) / 8, w = V2 * (f - u * .9);
    const b = som(a, vez(uni([.45 * sin(w), .10 + .55 * u * u + .30 * cos(w) * u + ferido * .6, -1]), t.rabo * k / 8));
    M.grupo(.02).cone(t.rosa, a, b, mis(t.gr[0], t.gr[1], i / 8) * k, mis(t.gr[0], t.gr[1], u) * k); a = b;
  }
  return M;
}
export const ESTR = (n) => ({ ...ESTILOS[n], L: n === 1 ? 72 : 104, A: n === 1 ? 56 : 84, ax: n === 1 ? 36 : 52, ay: n === 1 ? 40 : 56 });
