// Gera as folhas dos três estilos em paralelo. uso: node gerar.mjs <pasta de saída> [estilos, ex: 1,3]
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { mkdirSync, writeFileSync } from 'node:fs';
import { desenhar } from './formas.mjs';
import { correr, ESTILOS, golpe1, golpe2, heroi, parado, rastroDe } from './heroi.mjs';
import { ESTR, rato } from './rato.mjs';
import { cenario, TELA } from './cenario.mjs';
import { colar, salvar } from './png.mjs';
const D = Math.PI / 2, LESTE = D * 1.5;
const G1 = [1.2, 2, 3, 4, 5, 6, 7], R1 = { 3: [2, 3], 4: [2.5, 4], 5: [3.6, 5] }, G2 = [.8, 1.6, 2.2, 3.2, 4, 5, 7, 8], R2 = { 3.2: [2.2, 3.2], 4: [2.6, 4], 5: [3.4, 4.4] };
function tarefa({ n, q, i, k }) {
  const E = ESTILOS[n], h = (p, g, r, o) => desenhar(heroi(n, p, o).M, g, E.est, E.L, E.A, E.ax, E.ay, r);
  if (q === 'fundo') return cenario(n);
  if (q === 'parado') return h(parado(i / 8), k ? D : LESTE);
  if (q === 'correr') return h(correr(i / 10), LESTE);
  if (q === 'volta') return h(correr(i / 8), k * D / 2);
  if (q === 'golpe1') return h(golpe1(G1[i]), LESTE, R1[G1[i]] && rastroDe(n, golpe1, ...R1[G1[i]]));
  if (q === 'golpe2') return h(golpe2(G2[i]), LESTE, R2[G2[i]] && rastroDe(n, golpe2, ...R2[G2[i]]));
  const R = ESTR(n), p = q === 'rato' ? { f: i / 8 } : q === 'pulo' ? { f: .12 + i * .1, salto: 0, boca: 1 } : { f: i * .15, ferido: 1, boca: 1 };
  return desenhar(rato(n, p), -D / 2, R.est, R.L, R.A, R.ax, R.ay);
}
if (!isMainThread) parentPort.on('message', (t) => parentPort.postMessage({ t, r: tarefa(t) }));
else {
  const saida = process.argv[2], quais = (process.argv[3] ?? '1,2,3').split(',').map(Number), t0 = performance.now(); mkdirSync(saida, { recursive: true });
  const fila = [], feito = {};
  for (const n of quais) { fila.push({ n, q: 'fundo', i: 0 }); const m = (q, c, k) => { for (let i = 0; i < c; i++) fila.push({ n, q, i, k }); }; m('parado', 8); m('correr', 10); m('golpe1', 7); m('golpe2', 8); m('rato', 8); m('pulo', 2); m('ferido', 2); for (let k = 0; k < 8; k++) m('volta', 8, k); for (let i = 0; i < 8; i++) fila.push({ n, q: 'parado', i, k: 1 }); }
  const total = fila.length; let prontos = 0;
  await new Promise((ok) => { for (let w = 0; w < 9; w++) { const W = new Worker(new URL(import.meta.url)); const mais = () => { const t = fila.shift(); t ? W.postMessage(t) : W.terminate(); }; W.on('message', ({ t, r }) => { feito[`${t.n} ${t.q} ${t.k ?? 0} ${t.i}`] = r; if (++prontos === total) ok(); mais(); }); W.on('error', (e) => { console.error(e); process.exit(1); }); mais(); } });
  const guia = {};
  for (const n of quais) {
    const E = ESTILOS[n], R = ESTR(n), g = (guia[n] = { nome: E.nome, ...TELA[n], S: E.est.escala, heroi: { L: E.L, A: E.A, ax: E.ax, ay: E.ay, col: 8 }, rato: { L: R.L, A: R.A, ax: R.ax, ay: R.ay, col: 6 }, anim: {} });
    const pega = (q, c, k = 0) => Array.from({ length: c }, (_, i) => feito[`${n} ${q} ${k} ${i}`]);
    const junta = (arq, L, A, col, partes) => { const qs = []; for (const [nome, l] of partes) { g.anim[nome] = [qs.length, l.length]; qs.push(...l); } const f = colar(qs, L, A, col); salvar(`${saida}/${arq}`, f.px, f.W, f.H); };
    junta(`heroi${n}.png`, E.L, E.A, 8, [['parado', pega('parado', 8)], ['correr', pega('correr', 10)], ['golpe1', pega('golpe1', 7)], ['golpe2', pega('golpe2', 8)], ['frente', pega('parado', 8, 1)], ...Array.from({ length: 8 }, (_, k) => [`volta${k}`, pega('volta', 8, k)])]);
    junta(`rato${n}.png`, R.L, R.A, 6, [['rato', pega('rato', 8)], ['pulo', pega('pulo', 2)], ['ferido', pega('ferido', 2)]]);
    const c = feito[`${n} fundo 0 0`]; g.cx = c.cx; g.cy = c.cy; salvar(`${saida}/fundo${n}.png`, c.px, c.L, c.A); salvar(`${saida}/frente${n}.png`, c.frente, c.L, c.A);
  }
  if (quais.length === 3) writeFileSync(`${saida}/guia.json`, JSON.stringify(guia));
  console.log(total, 'desenhos em', ((performance.now() - t0) / 1000).toFixed(1), 's'); process.exit(0);
}
