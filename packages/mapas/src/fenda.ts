import { sortear, type FichaDeSala, type Leva, type TipoDeObstaculo } from '@segundo-sopro/sim';
import { blocos } from './blocos.ts';
import { codificar } from './grade.ts';
import { OBJETOS } from './objetos.ts';
import { BEIRADA, TERRENOS, type MapaPronto, type Objeto, type Terreno } from './tipos.ts';

// Uma fenda é uma fila de cômodos ligados por corredores, feita de uma semente: a mesma semente e o mesmo
// nível dão sempre a mesma fenda, no servidor e no navegador.

export type NivelDaFenda = 1 | 2 | 3;
/** `gente` é a parte de cada leva que aparece: o nível 1 ensina as salas a quem ainda usa a roupa do começo. */
export const NIVEIS_DA_FENDA: Record<NivelDaFenda, { vida: number; dano: number; elites: number; salas: number; gente: number }> = {
  1: { vida: 0.9, dano: 0.85, elites: 1, salas: 3, gente: 0.6 },
  2: { vida: 1.3, dano: 1.1, elites: 2, salas: 4, gente: 0.8 },
  3: { vida: 1.9, dano: 1.35, elites: 3, salas: 5, gente: 1 },
};

type Forma = 'retangular' | 'corredor' | 'redonda' | 'cruz' | 'partida' | 'quadrada' | 'irregular' | 'andares';
interface Comodo {
  nome: string;
  forma: Forma;
  largura: number;
  fundo: number;
  chao: Terreno;
  levas: Leva[];
  /** Metros a partir do meio. Sem isto, os inimigos saem dos cantos. */
  bocas?: readonly (readonly [dx: number, dz: number])[];
  objetos: readonly (readonly [tipo: string, dx: number, dz: number, quadro?: number])[];
}

/** As oito da fase 4A. Cada leva mistura pelo menos três papéis. */
export const SALAS_DE_CACA: readonly Comodo[] = [
  {
    nome: 'Celeiro virado', forma: 'retangular', largura: 24, fundo: 16, chao: 'tabua',
    levas: [{ rato: 14, espantalho: 1, arqueiro: 2 }, { rato: 18, espantalho: 2, arqueiro: 3 }],
    objetos: [['carrocaQuebrada', -8, -5], ['caixote', 6, -6], ['caixote', 7.4, -5.6], ['barril', -9.6, 5], ['saco', 9.8, 5.6], ['saco', 8.6, 6.3]],
  },
  {
    nome: 'Corredor de portas', forma: 'corredor', largura: 40, fundo: 8, chao: 'salao',
    levas: [{ rato: 10, arqueiro: 2, espantalho: 1 }, { rato: 12, arqueiro: 3, espantalho: 1 }, { rato: 8, lobo: 3, arqueiro: 3 }],
    bocas: [[16, 0], [8, 0], [0, 0]],
    objetos: [['barril', -14, -3], ['caixote', -4, 3], ['barril', 6, -3], ['vela', 14, 3], ['vela', -10, 3]],
  },
  {
    nome: 'Poço seco', forma: 'redonda', largura: 22, fundo: 22, chao: 'salao',
    levas: [{ rato: 16, espantalho: 1, rezadeira: 1 }, { rato: 18, arqueiro: 3, rezadeira: 1 }],
    bocas: [[2, 0], [-2, 0], [0, 2], [0, -2]],
    objetos: [['poco', 0, 0], ['ossos', -5, 4], ['ossos', 6, -3], ['rocha', -7, -4]],
  },
  {
    nome: 'Capela sem teto', forma: 'cruz', largura: 28, fundo: 28, chao: 'salaoFundo',
    levas: [{ espantalho: 2, rezadeira: 1, rato: 12 }, { espantalho: 2, rezadeira: 2, sussurro: 14 }],
    bocas: [[0, -9], [-9, 0], [9, 0], [0, -6]],
    objetos: [['altar', 0, -11], ['vela', -2, -10], ['vela', 2, -10], ['banco', -3, 2], ['banco', 3, 2], ['banco', -3, 5], ['banco', 3, 5], ['lapide', -11, -3], ['lapide', 11, -3]],
  },
  {
    nome: 'Ponte partida', forma: 'partida', largura: 26, fundo: 16, chao: 'salao',
    levas: [{ arqueiro: 5, rato: 8, espantalho: 1 }, { arqueiro: 6, lobo: 3, espantalho: 2 }],
    bocas: [[8, -4], [8, 4], [10, 0]],
    objetos: [['barricada', 5, -4], ['barricada', 5, 4], ['caixote', 10.5, -6.4], ['ossos', -6, 4]],
  },
  {
    nome: 'Mesa posta', forma: 'quadrada', largura: 20, fundo: 20, chao: 'tabua',
    levas: [{ sussurro: 14, choro: 2, rezadeira: 1 }, { sussurro: 16, choro: 3, espantalho: 1 }],
    bocas: [[-8, -8], [8, -8], [8, 8], [-8, 8]],
    objetos: [['mesa', 0, -2], ['mesa', 0, 3], ['vela', -3, -2], ['vela', 3, 3], ['barril', -8.6, 2]],
  },
  {
    nome: 'Milharal fechado', forma: 'irregular', largura: 30, fundo: 26, chao: 'palha',
    levas: [{ lobo: 3, rato: 10, arqueiro: 2 }, { lobo: 6, rato: 8, espantalho: 2 }],
    objetos: Array.from({ length: 70 }, (_, i) => ['milho', Math.cos(i * 2.39996) * (3 + Math.sqrt(i) * 1.15), Math.sin(i * 2.39996) * (3 + Math.sqrt(i) * 1.05)] as const),
  },
  {
    nome: 'Escada para baixo', forma: 'andares', largura: 14, fundo: 36, chao: 'salao',
    levas: [{ rato: 10, arqueiro: 2, espantalho: 1 }, { sussurro: 12, choro: 2, espantalho: 1 }, { sussurro: 10, rezadeira: 1, lobo: 3 }],
    bocas: [[-4, 2], [4, 2], [-4, 14], [4, 14]],
    objetos: [['vela', -5.5, -14], ['vela', 5.5, -2], ['ossos', -4, 9], ['caixao', 5, 14]],
  },
];

const ENTRADA: Comodo = { nome: 'Entrada', forma: 'quadrada', largura: 11, fundo: 11, chao: 'salao', levas: [], objetos: [['vela', -4, -4], ['vela', 4, -4], ['ossos', 3, 3.5]] };
const ESCOLHA: Comodo = {
  nome: 'Escolha', forma: 'quadrada', largura: 16, fundo: 14, chao: 'salaoFundo', levas: [{ capitao: 1, arqueiro: 2, rato: 6 }],
  bocas: [[5, -4], [5, 4], [-5, -5]], objetos: [['bau', -4, -3], ['fonte', 4, -2], ['vela', -5.6, -3], ['vela', -2.4, -3]],
};
const PATIO: Comodo = {
  nome: 'Pátio da forca', forma: 'redonda', largura: 26, fundo: 26, chao: 'salaoFundo', levas: [{ carrasco: 1 }],
  objetos: [['pilar', -6, -6], ['pilar', 6, -6], ['pilar', -6, 6], ['pilar', 6, 6], ['cepo', 0, -8.5], ['vela', -9, 0], ['vela', 9, 0], ['vela', 1.6, -9.4], ['ossos', -4, 9]],
};

const CORREDOR = { comprido: 7, largo: 3 };

export function gerarFenda(semente: number, nivel: NivelDaFenda): MapaPronto {
  const sorte = { semente: semente | 0 };
  const acaso = () => sortear(sorte);
  const { elites, salas: quantas, vida, dano, gente } = NIVEIS_DA_FENDA[nivel];

  // --- A ordem: sem repetir sala, e nunca duas seguidas da mesma forma --------------------------------
  const sobram = [...SALAS_DE_CACA];
  const escolhidas: Comodo[] = [];
  while (escolhidas.length < quantas) {
    const anterior = escolhidas.at(-1)?.forma;
    const servem = sobram.filter(({ forma }) => forma !== anterior);
    const sala = servem[Math.floor(acaso() * servem.length)]!;
    sobram.splice(sobram.indexOf(sala), 1);
    escolhidas.push(sala);
  }
  const fila = [
    { comodo: ENTRADA, tipo: 'entrada' as const },
    ...escolhidas.map((comodo) => ({ comodo, tipo: 'luta' as const })),
    { comodo: ESCOLHA, tipo: 'escolha' as const },
    { comodo: PATIO, tipo: 'chefe' as const },
  ];

  // --- Onde fica cada cômodo: a fila desce para a direita ou para a esquerda da tela -------------------
  const lugares: { x: number; z: number; comodo: Comodo; tipo: (typeof fila)[number]['tipo'] }[] = [];
  const corredores: { x: number; z: number; largura: number; fundo: number }[] = [];
  const portas: { x: number; z: number; emX: boolean }[] = [];
  let paraX = acaso() < 0.5;
  for (const { comodo, tipo } of fila) {
    const antes = lugares.at(-1);
    if (!antes) {
      lugares.push({ x: 0, z: 0, comodo, tipo });
      continue;
    }
    // O corredor comprido só se atravessa ao longo dele, e os andares só se descem
    const entraEmX = comodo.forma === 'corredor' || comodo.forma === 'partida' ? true : comodo.forma === 'andares' ? false : undefined;
    const saiEmX = antes.comodo.forma === 'corredor' || antes.comodo.forma === 'partida' ? true : antes.comodo.forma === 'andares' ? false : undefined;
    paraX = saiEmX ?? entraEmX ?? !paraX;
    const { x, z, comodo: c } = antes;
    const { comprido, largo } = CORREDOR;
    // No meio de um metro: assim os três metros de corredor saem inteiros na grade
    const noMeio = (n: number) => Math.floor(n) + 0.5;
    if (paraX) {
      const meio = x + c.largura / 2 + comprido / 2;
      corredores.push({ x: meio, z: noMeio(z), largura: comprido + 2, fundo: largo });
      portas.push({ x: noMeio(x + c.largura / 2 + 1), z: noMeio(z), emX: true });
      const nx = x + c.largura / 2 + comprido + comodo.largura / 2;
      lugares.push({ x: nx, z: entraEmX === false ? z + comodo.fundo / 2 - 7 : z, comodo, tipo });
    } else {
      const meio = z + c.fundo / 2 + comprido / 2;
      corredores.push({ x: noMeio(x), z: meio, largura: largo, fundo: comprido + 2 });
      portas.push({ x: noMeio(x), z: noMeio(z + c.fundo / 2 + 1), emX: false });
      const nz = z + c.fundo / 2 + comprido + comodo.fundo / 2;
      lugares.push({ x: entraEmX ? x + comodo.largura / 2 - 5 : x, z: nz, comodo, tipo });
    }
  }

  // --- Tudo em uma grade de 1 metro -------------------------------------------------------------------
  const cantos = lugares.flatMap(({ x, z, comodo: c }) => [[x - c.largura / 2, z - c.fundo / 2], [x + c.largura / 2, z + c.fundo / 2]] as const);
  const [x0, z0] = [Math.floor(Math.min(...cantos.map(([x]) => x))) - BEIRADA, Math.floor(Math.min(...cantos.map(([, z]) => z))) - BEIRADA];
  const largura = 2 * Math.ceil((Math.max(...cantos.map(([x]) => x)) + BEIRADA - x0) / 2);
  const fundo = 2 * Math.ceil((Math.max(...cantos.map(([, z]) => z)) + BEIRADA - z0) / 2);
  const numero = (t: Terreno) => TERRENOS.indexOf(t);
  const vazio = numero('vazio');
  const chao = new Uint8Array(largura * fundo).fill(vazio);
  const pintar = (terreno: Terreno, x: number, z: number, l: number, f: number, dentro: (dx: number, dz: number) => boolean = () => true) => {
    for (let b = Math.floor(z - f / 2 - z0); b < z + f / 2 - z0; b++) {
      for (let a = Math.floor(x - l / 2 - x0); a < x + l / 2 - x0; a++) {
        const [dx, dz] = [a + 0.5 + x0 - x, b + 0.5 + z0 - z];
        if (a >= 0 && b >= 0 && a < largura && b < fundo && Math.abs(dx) < l / 2 && Math.abs(dz) < f / 2 && dentro(dx, dz)) chao[b * largura + a] = numero(terreno);
      }
    }
  };
  for (const { x, z, largura: l, fundo: f } of corredores) pintar('salao', x, z, l, f);
  for (const { x, z, comodo } of lugares) pintar(comodo.chao, x, z, comodo.largura, comodo.fundo, contorno(comodo));
  lugares.forEach(({ x, z, comodo }) => {
    if (comodo.forma !== 'partida') return;
    // O vão do meio, com uma passagem estreita
    pintar('vazio', x, z, 4, comodo.fundo);
    pintar('tabua', x, z, 4, 4);
  });

  const noCentro = (x: number, z: number): [number, number] => [redondar(x - x0 - largura / 2), redondar(z - z0 - fundo / 2)];
  const tipos: string[] = [];
  const objetos: Objeto[] = [];
  const obstaculos: MapaPronto['obstaculos'] = [];
  const por = (tipo: string, x: number, z: number, quadro?: number): number => {
    const ficha = OBJETOS[tipo]!;
    if (!tipos.includes(tipo)) tipos.push(tipo);
    const [cx, cz] = noCentro(x, z);
    objetos.push([tipos.indexOf(tipo), ficha.mexe ? 0 : (quadro ?? Math.floor(acaso() * ficha.quadros)), cx, cz]);
    if (ficha.largura > 0) obstaculos.push([ficha.obstaculo, cx, cz, ficha.largura / 2, ficha.fundo / 2]);
    return obstaculos.length - 1;
  };

  // As portas vêm primeiro: as salas dizem quais abrem pelo número delas
  const dasPortas = portas.map(({ x, z, emX }) => {
    const tipo = emX ? 'portaZ' : 'portaX';
    if (!tipos.includes(tipo)) tipos.push(tipo);
    const [cx, cz] = noCentro(x, z);
    objetos.push([tipos.indexOf(tipo), 0, cx, cz]);
    return obstaculos.push(['porta' satisfies TipoDeObstaculo, cx, cz, emX ? 0.5 : 1.5, emX ? 1.5 : 0.5]) - 1;
  });
  for (const { x, z, comodo } of lugares) for (const [tipo, dx, dz, quadro] of comodo.objetos) if (contorno(comodo)(dx, dz)) por(tipo, x + dx, z + dz, quadro);

  // Paredes altas ao fundo e baixas na frente, para nunca tapar quem luta
  const piso = (a: number, b: number) => a >= 0 && b >= 0 && a < largura && b < fundo && chao[b * largura + a] !== vazio;
  for (let b = 0; b < fundo; b++) {
    for (let a = 0; a < largura; a++) {
      if (piso(a, b)) continue;
      const tipo = piso(a, b + 1) ? 'paredeX' : piso(a + 1, b) ? 'paredeZ' : piso(a, b - 1) ? 'muroX' : piso(a - 1, b) ? 'muroZ' : undefined;
      if (!tipo) continue;
      if (!tipos.includes(tipo)) tipos.push(tipo);
      objetos.push([tipos.indexOf(tipo), Math.floor(acaso() * OBJETOS[tipo]!.quadros), a + 0.5 - largura / 2, b + 0.5 - fundo / 2]);
    }
  }
  for (const r of blocos(chao, largura, fundo, (v) => v === vazio)) {
    obstaculos.push(['parede', r.x + r.largura / 2 - largura / 2, r.z + r.fundo / 2 - fundo / 2, r.largura / 2, r.fundo / 2]);
  }

  const salas = lugares.map(({ x, z, comodo, tipo }, i): FichaDeSala => {
    const [cx, cz] = noCentro(x, z);
    const padrao = [[-0.32, -0.3], [0.32, -0.3], [0.32, 0.3], [-0.32, 0.3]].map(([a, b]) => [a! * comodo.largura, b! * comodo.fundo] as const);
    return {
      nome: comodo.nome, tipo, x: cx, z: cz, meiaLargura: comodo.largura / 2, meiaProfundidade: comodo.fundo / 2,
      levas: comodo.levas.map((leva) => Object.fromEntries(Object.entries(leva).map(([tipo, n]) => [tipo, Math.max(1, Math.round(n * gente))]))),
      elites: tipo === 'luta' && i % 2 === 1 ? elites : tipo === 'escolha' ? 1 : 0,
      bocas: (comodo.bocas ?? padrao).map(([dx, dz]) => ({ x: redondar(cx + dx), z: redondar(cz + dz) })),
      portas: i < dasPortas.length ? [dasPortas[i]!] : [],
    };
  });
  // A entrada não tem ninguém: a porta dela já começa aberta
  const [entrada, ultimo] = [salas[0]!, salas.at(-1)!];
  const escolha = salas.at(-2)!;
  return {
    id: 'fenda', nome: 'Fenda de Caça', nivel, seguro: false, largura, fundo, chao: codificar(chao), fora: 'vazio', tipos, objetos, obstaculos,
    portais: [{ para: 'trigais', x: entrada.x, z: entrada.z - 3.5, eixo: 'x', fechado: false, chegadaX: entrada.x, chegadaZ: entrada.z }],
    pontos: [
      { id: 'bau', nome: 'Baú trancado', x: escolha.x - 4, z: escolha.z - 3, tipo: 'uso' },
      { id: 'fonte', nome: 'Fonte', x: escolha.x + 4, z: escolha.z - 2, tipo: 'uso' },
      { id: 'fim', nome: 'Saída da fenda', x: ultimo.x, z: ultimo.z + 9, tipo: 'uso' },
    ],
    acampamentos: [], coletas: [], moradores: [], salas, forca: { vida, dano },
  };
}

/** Se um ponto, contado do meio, fica dentro do cômodo. */
function contorno({ forma, largura, fundo }: Comodo): (dx: number, dz: number) => boolean {
  switch (forma) {
    case 'redonda':
      // Os lados ficam retos na altura das portas
      return (dx, dz) => Math.hypot(dx, dz) < largura / 2 || Math.min(Math.abs(dx), Math.abs(dz)) < 2;
    case 'cruz':
      return (dx, dz) => Math.abs(dx) < largura * 0.22 || Math.abs(dz) < fundo * 0.22;
    case 'irregular':
      return (dx, dz) => Math.abs(dx) / (largura / 2) + Math.abs(dz) / (fundo / 2) < 1.45 && !(dx > largura * 0.28 && dz < -fundo * 0.2);
    case 'andares':
      // Três andares ligados por lances estreitos
      return (dx, dz) => Math.abs(dx) < 2.5 || !(Math.abs(Math.abs(dz) - 6) < 1);
    default:
      return () => true;
  }
}

const redondar = (n: number) => Math.round(n * 100) / 100;
