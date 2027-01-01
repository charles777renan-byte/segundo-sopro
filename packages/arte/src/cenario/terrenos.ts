import { acaso, hex } from '../material.ts';
import { prender } from '../vetores.ts';
import { acasoDaCasa, Ladrilho, lajeEm, mancha, manchas, noChao, type Assentamento, type PontoDoChao } from './periodo.ts';

// O chão dos mapas. Cada terreno tem poucos tons, próximos entre si: os personagens é que se destacam.

const tons = (cores: string) => cores.split(' ').map(hex);
/** De 0 a 1 para um dos tons. */
const tom = (escala: readonly number[], f: number) => escala[prender(Math.floor(f * escala.length), 0, escala.length - 1)]!;
/** Afasta do meio: os três ruídos somados quase nunca chegam perto de 0 ou de 1. */
const abrir = (f: number, quanto: number) => 0.5 + (f - 0.5) * quanto;

const GRAMA = tons('#54713f #5d7945 #678148 #72894c');
const TERRA = tons('#96705a #a07a5f #aa8566 #b48f6e');
const TUFO = tons('#456339 #8a9f55 #b9ba66');
const FLORES = tons('#f4e9d0 #ecc55c #b79ad0');
const FIAPO = tons('#8d6c40 #c4a154 #e0c273');
const PEDRINHA = tons('#6d5552 #a3948a #cbbdaa');

type Tufo = readonly number[];

function tufo(l: Ladrilho, px: number, py: number, semente: number, [base, meio, ponta]: Tufo, alto: number, flor?: number): void {
  for (let j = -2; j <= 2; j += 1 + Math.floor(acaso(semente, j + 9) * 2)) {
    const h = alto - Math.abs(j) + Math.floor(acaso(semente, j + 20) * 2);
    for (let q = 0; q < h; q++) {
      l.por(px + j + (q > h * 0.6 ? Math.sign(j) : 0), py - q, q > h * 0.62 ? ponta! : q > 0 ? meio! : base!);
    }
  }
  if (flor === undefined) return;
  for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) l.por(px + a, py - alto - b, flor);
  l.por(px, py - alto + 1, base!);
}

function pedrinha(l: Ladrilho, px: number, py: number, semente: number, [escura, media, clara]: readonly number[]): void {
  const largo = 3 + Math.floor(acaso(semente, 3) * 3);
  for (let i = 0; i < largo; i++) {
    l.por(px + i, py + 1, escura!);
    l.por(px + i, py, media!);
    if (i > 0 && i < largo - 1) l.por(px + i, py - 1, clara!);
  }
}

/** Folha caída, de dois ou três pixels. */
function folha(l: Ladrilho, px: number, py: number, sorte: number, cor: number, sombra: number): void {
  const lado = sorte > 0.5 ? 1 : -1;
  l.por(px, py + 1, sombra);
  l.por(px + lado, py + 1, sombra);
  l.por(px, py, cor);
  l.por(px + lado, py, cor);
  if (sorte > 0.25 && sorte < 0.75) l.por(px + lado, py - 1, cor);
}

function grama(): Ladrilho {
  const l = new Ladrilho().pintar((p) => tom(GRAMA, abrir(manchas(p, 8, 50), 1.7) + (mancha(p, 48, 46) - 0.5) * 0.17));
  return l.espalhar(24, 21, (px, py, sorte, i) => {
    if (sorte > 0.62) return;
    const flor = sorte < 0.075 ? FLORES[Math.floor(mancha(noChao(px, py), 3, 53) * 2.99)] : undefined;
    tufo(l, px, py, i, TUFO, 3 + Math.floor(acaso(i, 24) * 3), flor);
  });
}

function terra(): Ladrilho {
  const l = new Ladrilho().pintar((p) => tom(TERRA, abrir(manchas(p, 8, 147), 1.4) + (mancha(p, 48, 146) - 0.5) * 0.16));
  return l.espalhar(32, 121, (px, py, sorte, i) => {
    if (sorte > 0.86) pedrinha(l, px, py, i, PEDRINHA);
    else if (sorte < 0.09) tufo(l, px, py, i, FIAPO, 3);
    // Sulcos rasos, da roda e da bota
    else if (sorte < 0.34) for (let a = 0; a < 3 + sorte * 14; a++) l.por(px + a, py + (a >> 1), TERRA[0]!);
  });
}

const RESTOLHO = tons('#9a7440 #a9834a #b99354 #c7a261');
const TALO = tons('#7f5a33 #d9b968 #f0d88e');

/** Trigo cortado: fileiras de tocos de palha, na direção da colheita. */
function palha(): Ladrilho {
  const l = new Ladrilho().pintar((p) => {
    const sulco = Math.abs(((p.uz % 32) + 32) % 32 - 16) < 5 ? -0.16 : 0.05;
    return tom(RESTOLHO, abrir(manchas(p, 6, 250), 1.35) + (mancha(p, 48, 246) - 0.5) * 0.3 + sulco);
  });
  // Uma fileira a cada 2/3 de metro em z, com tocos de 3 a 5 pixels
  for (let linha = 0; linha < 12; linha++) {
    for (let i = 0; i < 128; i++) {
      if (acaso(i, linha, 231) < 0.34) continue;
      const [ux, uz] = [i * 6 + Math.floor(acaso(i, linha, 232) * 5), linha * 32 + 14 + Math.floor(acaso(i, linha, 233) * 9)];
      const [px, py] = [(ux - uz) / 2, (ux + uz) / 4];
      const alto = 2 + Math.floor(acaso(i, linha, 234) * 3);
      l.por(px, py + 1, TALO[0]!);
      for (let q = 0; q < alto; q++) l.por(px, py - q, q === alto - 1 ? TALO[2]! : TALO[1]!);
    }
  }
  return l.espalhar(48, 240, (px, py, sorte) => {
    // Palha solta, deitada
    if (sorte < 0.5) for (let a = 0; a < 5; a++) l.por(px + a, py + (sorte < 0.25 ? a >> 1 : -(a >> 1)), a ? TALO[1]! : TALO[0]!);
  });
}

const TRIGAL = tons('#64452b #725030 #805c36 #92703f');

/** Terra escura e hastes: aparece só entre as moitas de trigo. */
function trigal(): Ladrilho {
  return new Ladrilho().pintar((p) => {
    const coluna = p.px >> 1;
    // Fios de 6 pixels de altura; 192 é divisível por 6, então a volta fecha
    const fio = acaso(coluna, Math.floor((((p.py + coluna * 6 * 5) % 192) + 192) % 192 / 6), 309);
    const f = fio > 0.88 ? 0.99 : fio > 0.55 ? 0.6 : fio > 0.2 ? 0.35 : 0.1;
    return tom(TRIGAL, f + (manchas(p, 6, 350) - 0.5) * 0.7);
  });
}

interface Calcamento {
  assentamento: Assentamento;
  /** Do mais escuro ao mais claro. */
  tons: readonly number[];
  junta: number;
  /** Largura da junta, em unidades. */
  vao: number;
  /** Quanto o canto é arredondado, em unidades. */
  canto: number;
  semente: number;
  /** Diferença de tom entre uma peça e outra. */
  variacao: number;
  gasto: number;
}

function calcar(c: Calcamento): (p: PontoDoChao) => { cor: number; numero: number; naJunta: boolean } {
  return (p) => {
    const { numero, daBorda } = lajeEm(p, c.assentamento);
    const [x0, x1, z0, z1] = daBorda;
    const canto = Math.min(x0, x1) + Math.min(z0, z1) < c.canto + c.vao;
    if (x0 < c.vao || z0 < c.vao || canto) return { cor: c.junta, numero, naJunta: true };
    const daPeca = 0.45 + (acaso(numero, 5, c.semente) - 0.5) * c.variacao;
    // A luz vem da esquerda da tela: clareia a borda de menor x e escurece a de maior
    const quina = x0 < c.vao + 2 ? 0.24 : x1 < 2 ? -0.24 : z1 < 2 ? 0.1 : 0;
    const f = daPeca + quina + (manchas(p, 7, c.semente + 30) - 0.5) * c.gasto + (mancha(p, 40, c.semente + 40) - 0.5) * 0.2;
    return { cor: tom(c.tons, f), numero, naJunta: false };
  };
}

const PEDRAS_DA_RUA: Calcamento = {
  assentamento: { fiada: 32, menor: 32, maior: 60, semente: 401 },
  tons: tons('#94857d #9e8f83 #a89989 #b3a58f'),
  junta: hex('#7f7070'),
  vao: 2,
  canto: 5,
  semente: 410,
  variacao: 0.62,
  gasto: 0.6,
};

function calcada(): Ladrilho {
  const pedra = calcar(PEDRAS_DA_RUA);
  const l = new Ladrilho().pintar((p) => pedra(p).cor);
  return l.espalhar(32, 421, (px, py, sorte, i) => {
    // Capim nas juntas
    if (sorte < 0.16 && pedra(noChao(px, py)).naJunta) tufo(l, px, py, i, TUFO, 2);
  });
}

const LAJES_DA_PRACA: Calcamento = {
  assentamento: { fiada: 48, menor: 48, maior: 88, semente: 501 },
  tons: tons('#a99a85 #b7a88e #c4b699 #d0c3a6'),
  junta: hex('#8f8071'),
  vao: 2,
  canto: 2,
  semente: 510,
  variacao: 0.6,
  gasto: 0.75,
};

function praca(): Ladrilho {
  const pedra = calcar(LAJES_DA_PRACA);
  const l = new Ladrilho().pintar((p) => {
    const { cor, numero, naJunta } = pedra(p);
    // Rachaduras finas em uma laje a cada sete
    if (!naJunta && acaso(numero, 7, 520) < 0.15 && Math.abs(manchas(p, 9, 530) - 0.5) < 0.012) return LAJES_DA_PRACA.junta;
    return cor;
  });
  return l.espalhar(48, 521, (px, py, sorte, i) => {
    if (sorte < 0.3 && pedra(noChao(px, py)).naJunta) tufo(l, px, py, i, TUFO, 2);
  });
}

const MATA = tons('#46523a #4e5b3e #576442 #606b46');
const MUSGO = tons('#526b40 #5d7745 #69824b');
const FOLHAS = tons('#8a5f38 #a87a3f #c09a4c #7a4a3c');

function mata(): Ladrilho {
  const l = new Ladrilho().pintar((p) => {
    const musgo = manchas(p, 9, 650) + (mancha(p, 40, 651) - 0.5) * 0.16;
    if (musgo > 0.6) return tom(MUSGO, (musgo - 0.6) * 5 + (mancha(p, 48, 653) - 0.5) * 0.5);
    return tom(MATA, abrir(manchas(p, 8, 655), 1.6) + (mancha(p, 48, 656) - 0.5) * 0.26);
  });
  l.espalhar(12, 621, (px, py, sorte, i) => {
    // As folhas se juntam em montes, em vez de cobrir tudo por igual
    const monte = mancha(noChao(px, py), 6, 660);
    if (acaso(i, 3, 622) < monte * 1.15 - 0.22) folha(l, px, py, sorte, FOLHAS[Math.floor(sorte * 3.99)]!, MATA[0]!);
  });
  return l.espalhar(48, 631, (px, py, sorte, i) => {
    if (sorte < 0.36) tufo(l, px, py, i, tons('#34452f #5e7b46 #8a9a55'), 5);
    else if (sorte > 0.9) graveto(l, px, py, i);
  });
}

function graveto(l: Ladrilho, px: number, py: number, i: number): void {
  const sobe = acaso(i, 4) > 0.5 ? -1 : 1;
  for (let a = 0; a < 10; a++) {
    l.por(px + a, py + sobe * (a >> 1) + 1, MATA[0]!);
    l.por(px + a, py + sobe * (a >> 1), a % 5 ? 0x7d5a40 : 0x97714e);
  }
}

const LAMA = tons('#5c4439 #6a4f40 #785b47 #86684f');
const POCA = tons('#5b5258 #655d66 #706872');

function lama(): Ladrilho {
  const l = new Ladrilho().pintar((p) => {
    const f = abrir(manchas(p, 8, 750), 1.45);
    // Nos pontos mais baixos fica água parada, com um fio claro na beira de cima
    if (f < 0.2) return f > 0.175 ? LAMA[0]! : tom(POCA, 0.3 + (mancha(p, 9, 760) - 0.5) * 1.1);
    return tom(LAMA, f + (mancha(p, 44, 756) - 0.5) * 0.3);
  });
  return l.espalhar(32, 721, (px, py, sorte) => {
    if (sorte > 0.4) return;
    // Pegadas e bolhas de barro
    for (let a = 0; a < 4; a++) l.por(px + a, py, LAMA[3]!);
    for (let a = 0; a < 5; a++) l.por(px + a, py + 1, LAMA[0]!);
  });
}

const AGUA = tons('#40588a #476394 #4f6f9e #597ca7');
const BRILHO_DA_AGUA = tons('#86a9c4 #c5d8dc');

function agua(): Ladrilho {
  const l = new Ladrilho().pintar((p) => {
    // Ondas achatadas: a linha do ruído fica estreita e deitada na tela
    const onda = Math.sin(((p.py * 2 + 26 * mancha(p, 6, 851)) * Math.PI * 2) / 24) * 0.07;
    return tom(AGUA, abrir(manchas(p, 7, 850), 1.3) + onda);
  });
  return l.espalhar(24, 821, (px, py, sorte, i) => {
    if (sorte > 0.5) return;
    const largo = 4 + Math.floor(acaso(i, 8) * 9);
    for (let a = 0; a < largo; a++) {
      const ponta = a < 2 || a >= largo - 2;
      l.por(px + a, py + (ponta ? 1 : 0), sorte < 0.1 && !ponta ? BRILHO_DA_AGUA[1]! : BRILHO_DA_AGUA[0]!);
    }
  });
}

const ROCHA = tons('#9a8b80 #a99a8b #b8a997 #c6b8a3');
const FENDA_DA_ROCHA = hex('#83746e');

/** Rocha clara em placas irregulares, cada uma virada para um lado. */
function pedra(): Ladrilho {
  const n = 7;
  const l = new Ladrilho().pintar((p) => {
    const torto = { x: p.x + (mancha(p, 14, 961) - 0.5) * 0.7, z: p.z + (mancha(p, 14, 962) - 0.5) * 0.7 };
    const [a, b] = [(torto.x * n) / 8, (torto.z * n) / 8];
    let [perto, segundo, dono] = [9, 9, 0];
    for (let j = Math.floor(b) - 1; j <= Math.floor(b) + 1; j++) {
      for (let i = Math.floor(a) - 1; i <= Math.floor(a) + 1; i++) {
        const d = Math.hypot(i + 0.1 + 0.8 * acasoDaCasa(i, j, n, 963) - a, j + 0.1 + 0.8 * acasoDaCasa(i, j, n, 964) - b);
        if (d < perto) [segundo, perto, dono] = [perto, d, acasoDaCasa(i, j, n, 965)];
        else if (d < segundo) segundo = d;
      }
    }
    const beira = segundo - perto;
    if (beira < 0.045) return FENDA_DA_ROCHA;
    const quina = beira < 0.11 ? 0.14 : 0;
    return tom(ROCHA, 0.45 + (dono - 0.5) * 0.5 + quina + (manchas(p, 9, 950) - 0.5) * 0.9 + (mancha(p, 48, 951) - 0.5) * 0.2);
  });
  return l.espalhar(48, 921, (px, py, sorte, i) => {
    if (sorte > 0.72) pedrinha(l, px, py, i, tons('#83746e #b8a997 #d6cab5'));
    else if (sorte < 0.1) tufo(l, px, py, i, TUFO, 3);
  });
}

const TABUAS: Assentamento = { fiada: 16, menor: 96, maior: 190, semente: 1001 };
const MADEIRA = tons('#85593d #946646 #a2734d #b08258');
const JUNTA_DA_TABUA = hex('#6b4433');

function tabua(): Ladrilho {
  return new Ladrilho().pintar((p) => {
    const { numero, daBorda } = lajeEm(p, TABUAS);
    const [x0, x1, z0, z1] = daBorda;
    if (z0 < 2 || x0 < 2) return JUNTA_DA_TABUA;
    // Um prego em cada ponta da tábua
    if ((x0 === 6 || x0 === 7 || x1 === 5 || x1 === 6) && (z0 === 8 || z0 === 9)) return JUNTA_DA_TABUA;
    // Veio: riscos compridos na direção da tábua, que mudam de uma para outra
    const risco = acaso(Math.floor((x0 + z0 * 7) / 22), numero * 8 + (z0 >> 1), 1020);
    const veio = risco > 0.8 ? -0.22 : risco < 0.16 ? 0.16 : 0;
    const daTabua = 0.48 + (acaso(numero, 3, 1010) - 0.5) * 0.75;
    return tom(MADEIRA, daTabua + veio + (z1 < 2 ? 0.14 : 0) + (manchas(p, 7, 1030) - 0.5) * 0.45);
  });
}

const lajesDeFenda = (escala: string, junta: string, gasto: number): Calcamento => ({
  assentamento: { fiada: 64, menor: 64, maior: 112, semente: 1101 },
  tons: tons(escala),
  junta: hex(junta),
  vao: 2,
  canto: 3,
  semente: 1110,
  variacao: 0.6,
  gasto,
});

function salao(gasto: boolean): Ladrilho {
  const c = gasto ? lajesDeFenda('#38304a #413853 #4a405c #544a66', '#2a2338', 1.1) : lajesDeFenda('#4b4263 #564c6e #61577a #6c6284', '#3a3250', 0.7);
  const pedra = calcar(c);
  const l = new Ladrilho().pintar((p) => {
    const { cor, numero, naJunta } = pedra(p);
    if (naJunta) return cor;
    const chance = gasto ? 0.6 : 0.2;
    if (acaso(numero, 9, 1120) < chance && Math.abs(manchas(p, 8, 1130) - 0.5) < (gasto ? 0.018 : 0.01)) return c.junta;
    // Nas mais velhas, a terra come o canto
    if (gasto && manchas(p, 6, 1140) > 0.68) return c.tons[0]!;
    return cor;
  });
  return l.espalhar(48, 1121, (px, py, sorte, i) => {
    if (sorte > (gasto ? 0.62 : 0.86)) pedrinha(l, px, py, i, [c.junta, c.tons[2]!, c.tons[3]!]);
  });
}

const NADA = tons('#120d1c #161023 #1b142a #211932');

/** O nada em volta da fenda: quase preto, com um resto de poeira. */
function vazio(): Ladrilho {
  const l = new Ladrilho().pintar((p) => tom(NADA, abrir(manchas(p, 4, 1250), 1.5) + (mancha(p, 40, 1251) - 0.5) * 0.12));
  return l.espalhar(48, 1221, (px, py, sorte) => {
    if (sorte < 0.22) l.por(px, py, sorte < 0.06 ? 0x5a4a78 : 0x3a2f54);
  });
}

const DESENHOS = {
  grama,
  terra,
  palha,
  trigal,
  calcada,
  praca,
  mata,
  lama,
  agua,
  pedra,
  tabua,
  salao: () => salao(false),
  salaoFundo: () => salao(true),
  vazio,
} satisfies Record<string, () => Ladrilho>;

export type Terreno = keyof typeof DESENHOS;
export const TERRENOS = Object.keys(DESENHOS) as readonly Terreno[];

export const desenharTerreno = (nome: Terreno): Int32Array => DESENHOS[nome]().cores;
