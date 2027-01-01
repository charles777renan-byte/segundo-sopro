import { material } from '../material.ts';
import { CABELO } from './materiais.ts';

// Materiais que só existem no personagem em camadas. Vários usam as mesmas cores do cabelo: no jogo,
// cada um recebe a cor que o jogador escolheu, e por isso precisam ser materiais separados.

const COR_DE_PELO = [CABELO.linha, CABELO.tons] as const;
const pelo = () => ({ linha: COR_DE_PELO[0], tons: [...COR_DE_PELO[1]] });

/** Pelagem dos Kharu: o grosso do pelo, os anéis e as pintas da cauda, e as pontas. */
export const PELO = pelo();
export const PELO_ANEL = pelo();
export const PELO_PINTA = pelo();
export const PELO_PONTA = pelo();
/** Barba por fazer: no jogo, fica entre a cor da pele e a do cabelo. */
export const BARBA_RALA = material('#5c2c3a', '#8c4a4e #b9735f #cf9878 #dcb391', { leve: 0.75, luz: 0.12 });

export const LINHO_CRU = material('#4b3a33', '#7d6a58 #ab967a #d3c19d #efe3c4');
export const PELE_CRUA = material('#2f1d16', '#4c3226 #74513a #9c7553 #c7a37a #e6cda6', { grao: [0.16, 60, 38, 60] });
export const COBRE = material('#3b1a1c', '#642f2a #9a523a #cb845a #f0b98a #ffe6c4', { metal: 0.35 });
export const PINHO = material('#40281a', '#6b4629 #9c7040 #c99c60 #edcb90');
export const CARVALHO = material('#1d1214', '#332021 #573631 #7f5544 #a87c5e');
/** Couro escuro e esverdeado, da Capa de Ronda curtida. */
export const COURO_ESCURO = material('#15181f', '#22283a #364056 #505c74 #76839a');
/** Linho tingido uma vez só: o roxo apagado de quem está começando. */
export const MALVA = material('#2c2440', '#473a62 #6d5b8c #9784b4 #c2b3d6');
