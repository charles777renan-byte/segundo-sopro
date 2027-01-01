import { CIMA, DIREITA, ESCALA, OLHO } from '../desenhar.ts';
import type { Esqueleto } from '../heroi/esqueleto.ts';
import { Modelo, type Peca } from '../modelo.ts';
import { escalar, som, sub, tam, vez, type Base, type V3 } from '../vetores.ts';

// Cada parte do boneco é desenhada uma vez para cada forma que toma, e não uma vez por quadro. Para isso,
// o peito e a cabeça andam de pixel em pixel: a mesma cabeça serve em muitos quadros, só mudando de lugar.

/** Metros de um passo de profundidade. */
export const PASSO = 0.025;

export interface Camera {
  direita: V3;
  cima: V3;
  olho: V3;
}

/** A câmera vista de um personagem que girou. */
export function cameraDe(giro: number): Camera {
  const [c, s] = [Math.cos(giro), Math.sin(giro)];
  const desgirar = ([x, y, z]: V3): V3 => [x * c - z * s, y, x * s + z * c];
  return { direita: desgirar(DIREITA), cima: desgirar(CIMA), olho: desgirar(OLHO) };
}

export interface Lugar {
  x: number;
  y: number;
  z: number;
}

/** Em que pixel, e em que passo de profundidade, um ponto do corpo fica. */
export function lugarDe(p: V3, { direita, cima, olho }: Camera): Lugar {
  const redondo = (v: number) => Math.round(v) + 0;
  return { x: redondo(escalar(p, direita) * ESCALA), y: redondo(-escalar(p, cima) * ESCALA), z: redondo(escalar(p, olho) / PASSO) };
}

/** Na dúvida entre dois pixels, a cabeça fica no de cima: um a menos e o cachecol esconde a boca. */
const SUBIR_A_CABECA = 0.35;

/** Quanto andar para o ponto cair exatamente em um pixel. */
function ajuste(p: V3, camera: Camera, subir = 0): V3 {
  const { x, y, z } = lugarDe(som(p, vez(camera.cima, subir / ESCALA)), camera);
  const alvo = som(som(vez(camera.direita, x / ESCALA), vez(camera.cima, -y / ESCALA)), vez(camera.olho, z * PASSO));
  return sub(alvo, p);
}

const levar = (b: Base, d: V3): Base => ({ ...b, o: som(b.o, d) });

/** O peito leva junto braços e armas; a cabeça se acerta sozinha, a menos de um pixel dali. */
export function prenderAosPixels(c: Esqueleto, camera: Camera): Esqueleto {
  const d = ajuste(c.peito.o, camera);
  const daCabeca = som(d, ajuste(som(c.cabeca.o, d), camera, SUBIR_A_CABECA));
  return {
    ...c,
    peito: levar(c.peito, d),
    arma: levar(c.arma, d),
    arco: levar(c.arco, d),
    ombE: som(c.ombE, d),
    ombD: som(c.ombD, d),
    cotE: som(c.cotE, d),
    cotD: som(c.cotD, d),
    maoE: som(c.maoE, d),
    maoD: som(c.maoD, d),
    pescoco: som(c.pescoco, daCabeca),
    cabeca: levar(c.cabeca, daCabeca),
  };
}

/** O modelo com um ponto dele na origem. */
export function centrar(modelo: Modelo, origem: V3): Modelo {
  const novo = new Modelo();
  novo.grupos.splice(0, novo.grupos.length, ...modelo.grupos);
  for (const p of modelo.pecas) {
    const centro = sub(p.centro, origem);
    if (p.forma === 'cone') novo.pecas.push({ ...p, centro, a: sub(p.a, origem) });
    else novo.pecas.push({ ...p, centro, base: { ...p.base, o: sub(p.base.o, origem) } });
  }
  for (const c of modelo.carimbos) novo.carimbos.push({ ...c, p: sub(c.p, origem) });
  return novo;
}

const longe = (a: V3, b: V3): number => tam(sub(a, b));

function entrePecas(a: Peca, b: Peca): number {
  if (a.material !== b.material || a.luz !== b.luz) return Infinity;
  if (a.forma === 'cone' && b.forma === 'cone') {
    return Math.max(longe(a.a, b.a), longe(som(a.a, a.ate), som(b.a, b.ate)), Math.abs(a.ra - b.ra), Math.abs(a.rb - b.rb));
  }
  if (a.forma === 'cone' || b.forma === 'cone' || a.forma !== b.forma) return Infinity;
  const giro = Math.max(longe(a.base.x, b.base.x), longe(a.base.y, b.base.y), longe(a.base.z, b.base.z));
  return Math.max(longe(a.centro, b.centro), Math.abs(a.raio - b.raio), giro * a.raio);
}

/** O quanto um modelo precisa se mexer para virar o outro, em metros. Infinito se as peças não são as mesmas. */
export function diferenca(a: Modelo, b: Modelo, limite = Infinity): number {
  if (a.pecas.length !== b.pecas.length || a.carimbos.length !== b.carimbos.length) return Infinity;
  let maior = 0;
  for (let i = 0; i < a.pecas.length && maior <= limite; i++) maior = Math.max(maior, entrePecas(a.pecas[i]!, b.pecas[i]!));
  for (let i = 0; i < a.carimbos.length; i++) maior = Math.max(maior, longe(a.carimbos[i]!.p, b.carimbos[i]!.p));
  return maior;
}
