import { desenhar } from '../desenhar.ts';
import { LATAO, SOPRO } from '../heroi/materiais.ts';
import { material, type Material } from '../material.ts';
import { Modelo } from '../modelo.ts';
import { base, mover, type V3 } from '../vetores.ts';
import { CORUJA } from './medidas.ts';

const ROCHA = material('#121018', '#2a2833 #444250 #666372 #8f8b97 #c4bfc4', { grao: [0.16, 26, 26, 26] });
const ROCHA_ESCURA = material('#121018', '#211f29 #373542 #545160 #787481');
const GIROS = { esquerda: 1.25, direita: 0.32 };
export type Ponta = keyof typeof GIROS;

/** Coruja de pedra que guarda uma ponta da barra e olha para o meio. */
export function desenharCoruja(ponta: Ponta): Int32Array {
  const m = new Modelo();
  const ovo = (de: Material, p: V3, raios: V3, luz = 0) => m.ovo(de, mover(base(), p), raios, luz);

  m.grupo(0.02).caixa(ROCHA_ESCURA, mover(base(), [0, 0.06, 0]), [0.42, 0.1, 0.36], 0.04);
  m.grupo(0).cone(LATAO, [-0.36, 0.19, 0.3], [0.36, 0.19, 0.3], 0.03, 0.03);
  m.grupo(0.1);
  ovo(ROCHA, [0, 0.62, 0], [0.33, 0.46, 0.3]);
  ovo(ROCHA, [0, 1.2, 0.03], [0.35, 0.28, 0.3]);
  // Penas do peito, em fileiras desencontradas
  for (let fila = 0; fila < 4; fila++) {
    for (let i = -1; i <= 1; i++) {
      const x = i * 0.15 + (fila % 2 ? 0.075 : 0);
      m.grupo(0);
      ovo(ROCHA, [x, 0.88 - fila * 0.14, 0.27 - Math.abs(i) * 0.05], [0.085, 0.1, 0.05], 0.05);
    }
  }
  for (const lado of [-1, 1]) {
    // Asa aberta para trás, em quatro penas compridas
    for (let i = 0; i < 4; i++) {
      const ombro: V3 = [lado * 0.27, 0.95 - i * 0.12, -0.02];
      const ponta: V3 = [lado * (0.62 - i * 0.05), 1.32 - i * 0.27, -0.16];
      m.grupo(0.01).cone(ROCHA, ombro, ponta, 0.12, 0.05, -i * 0.04);
    }
    m.grupo(0.03).cone(ROCHA, [lado * 0.2, 1.36, 0.02], [lado * 0.34, 1.62, 0], 0.1, 0.02);
    m.grupo(0);
    ovo(ROCHA, [lado * 0.145, 1.21, 0.27], [0.15, 0.16, 0.07], 0.12);
    ovo(ROCHA_ESCURA, [lado * 0.135, 1.21, 0.33], [0.09, 0.09, 0.04]);
    ovo(SOPRO, [lado * 0.13, 1.21, 0.36], [0.055, 0.055, 0.04], 0.25);
    m.grupo(0).cone(LATAO, [lado * 0.13, 0.2, 0.28], [lado * 0.15, 0.17, 0.38], 0.06, 0.03);
  }
  m.grupo(0).cone(LATAO, [0, 1.14, 0.33], [0, 1.02, 0.4], 0.05, 0.015);
  // Cada lado é desenhado de novo, e não espelhado: a luz do jogo vem sempre da esquerda
  return desenhar(m, GIROS[ponta], { ...CORUJA, ancoraX: 32, ancoraY: 60 }).cores;
}
