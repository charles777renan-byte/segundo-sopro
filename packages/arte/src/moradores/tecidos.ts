import { material } from '../material.ts';

// As cores de todos os moradores. São poucas e divididas entre eles: a folha inteira cabe em 256.

const DE_PELE = { leve: 0.75, luz: 0.12 };
export const MORENA = material('#4e2630', '#84483f #b9765a #dda17a #f5cda4', DE_PELE);
export const NEGRA = material('#2c161c', '#4f2c2a #7d4a3a #a86e50 #cf9a74', DE_PELE);

export const BRANCO = material('#4f4b58', '#8f8b96 #c0bcc2 #e6e3e4 #ffffff');
export const GRISALHO = material('#26242e', '#45424e #6d6975 #9b97a0 #ccc8cc');
export const PRETO = material('#120f1a', '#221d2e #383146 #574d66 #85788f');
export const CASTANHO = material('#24120f', '#45241b #6e3f2a #9a6540 #c99a66');

export const OURO_VELHO = material('#3d2a14', '#6d4f26 #9c7a3c #c7a560 #ead79c', { metal: 0.2 });
export const AZUL = material('#131b3c', '#22305f #35508f #5a7fbd #9cbfe6');
export const VINHO = material('#260e1a', '#46182a #702b3f #9c4a58 #c98484');
export const MOSTARDA = material('#3f260f', '#6f4818 #a67324 #d3a03c #f0d07c');
export const OLIVA = material('#1e2114', '#363b20 #565d30 #7f8548 #b0b276');
export const TERRA = material('#24150f', '#40281b #664430 #8f6649 #bd9570');
export const CARVAO = material('#14121a', '#24212c #3b3744 #5a5563 #878190');
/** Preto de asa de corvo, que puxa para o azul. */
export const PENA = material('#0c0e1c', '#1a1f36 #2f3858 #50608c #93a2c8');
export const MALVA = material('#241628', '#40284a #644472 #8f6c9a #c0a0c4');
export const ROSA = material('#40202f', '#74404f #a8677a #d49aa4 #f2ced0');
export const BRIM = material('#1b2233', '#303d57 #4c5f80 #7489aa #a8b9d0');
export const PALHA = material('#4a3216', '#846026 #bd9340 #e3c46e #faeab0');
export const CERA = material('#9a7424', '#eec558 #ffe79a #fffbe2', { leve: 1, luz: 0.25 });
