import { desenhar, type Area } from '../desenhar.ts';
import type { Folha } from '../folhas.ts';
import { RETRATO } from '../interface/medidas.ts';
import { desenharRetratoDeMorador, MORADORES_RETRATADOS, type MoradorRetratado } from '../interface/retratosDeMoradores.ts';
import { montarMorador, QUADROS_DO_MORADOR } from '../moradores/gente.ts';
import { MORADORES, type IdDeMorador } from '../moradores/todos.ts';

const AREA: Area = { largura: 130, altura: 150, ancoraX: 65, ancoraY: 110 };
const DIRECOES = 8;

/** Os moradores de Halmere, um movimento para cada pessoa, e os retratos deles. */
export const FOLHAS_DE_MORADORES: Readonly<Record<string, Folha>> = {
  moradores: {
    area: AREA,
    animacoes: Object.fromEntries(Object.keys(MORADORES).map((id) => [id, QUADROS_DO_MORADOR])),
    direcoes: DIRECOES,
    desenhar: (id, quadro, giro) => desenhar(montarMorador(MORADORES[id as IdDeMorador], quadro), giro, AREA).cores,
  },
  retratosDeMoradores: {
    area: { largura: RETRATO, altura: RETRATO, ancoraX: 0, ancoraY: 0 },
    animacoes: Object.fromEntries(MORADORES_RETRATADOS.map((id) => [id, 1])),
    direcoes: 1,
    inteira: true,
    desenhar: (id) => desenharRetratoDeMorador(id as MoradorRetratado),
  },
};
