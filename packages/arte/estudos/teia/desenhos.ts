import { anguloDaFatia, LIGACOES_DA_TEIA, PONTO_DA_TEIA, REGIOES_DA_TEIA, type RegiaoDaTeia, type TipoDePonto } from '@segundo-sopro/arvore';
import { METAIS, PEDRA } from '../../src/interface/pedra.ts';
import { acaso } from '../../src/material.ts';
import { nuvem, ruido } from '../../src/ruido.ts';
import { linhaEntre } from '../arvore/comum.ts';
import { entre, Pano, reduzir, tomDe, tons } from '../arvore/pano.ts';
import { sinal, type Sinal } from '../arvore/sinais.ts';
import { ESTADOS, LADO, LADO_DA_PECA, LUGARES, MEIO, quadroDa, RAIO, TIPOS, type Estado, type Tema } from './medidas.ts';

// A Mesa de Pedra no tamanho de verdade: a mesma pedra e o mesmo bronze, com nove fatias e a teia inteira.

const BRONZE = METAIS.bronze;
type Cores = Record<RegiaoDaTeia, number[]>;
interface Pintura {
  /** A pedra de cada fatia, do escuro ao claro. */
  pedra: Cores;
  /** A cor dos pontos e do emblema de cada região. */
  joia: Cores;
  /** Onde a cor da pedra aparece: na fatia toda, ou só chegando perto da beirada da mesa. */
  cor: 'toda' | 'beirada';
  /** O canal entre dois pontos usa a cor da região, em vez do bronze. */
  ligacaoColorida: boolean;
  /** Quanto o ponto apagado escurece. */
  apagado: number;
}
// O Sopro e o perigo têm cores só deles: nenhuma região passa perto.
const VIVAS: Cores = {
  brasa: tons('#8a4a1a #e89a2c #ffe08a'), cajado: tons('#8a2f68 #e070b4 #ffcdea'), mare: tons('#1f4ea8 #5592f0 #c4dcff'), alvor: tons('#8a7434 #ecd27a #fff8d8'),
  veu: tons('#4c30a0 #9474ec #dccfff'), arco: tons('#3f7420 #88c840 #dcf7a0'), vendaval: tons('#5c6678 #b4c0d2 #f4f8ff'), raiz: tons('#1e5a30 #48a058 #b4ecb0'), espada: tons('#7a2038 #c8506c #ffc4ce'),
};
const CARVAO = tons('#14131b #1c1b26 #262533 #333243');
const iguais = (cores: number[]) => Object.fromEntries(REGIOES_DA_TEIA.map((r) => [r, cores])) as Cores;
const PINTURAS: Record<Tema, Pintura> = {
  noite: { pedra: iguais(CARVAO), joia: VIVAS, cor: 'toda', ligacaoColorida: true, apagado: 0.1 },
  viva: {
    pedra: {
      brasa: tons('#6a3212 #95501a #b86c22 #d48c36'), cajado: tons('#541a44 #7c2c64 #a04480 #c0649c'), mare: tons('#14306c #1f4a98 #3064ba #4c82d2'), alvor: tons('#7a6428 #a88c3c #cbb058 #e4cf80'),
      veu: tons('#2e1c68 #452e90 #5e44b0 #7c62ca'), arco: tons('#33561a #4c7c26 #689c36 #88b850'), vendaval: tons('#4a5266 #6c778e #8e9ab0 #b0bacc'), raiz: tons('#123a20 #1e5630 #2e7242 #468c58'), espada: tons('#4c1426 #702238 #92364e #b05068'),
    },
    joia: VIVAS, cor: 'toda', ligacaoColorida: false, apagado: 0.42,
  },
  beirada: {
    pedra: {
      brasa: tons('#4a2812 #6e3e1a #945824 #b47836'), cajado: tons('#401a38 #602c54 #824272 #a05e90'), mare: tons('#162c58 #22447e #34609e #4e7cba'), alvor: tons('#50441e #75652e #988644 #b8a662'),
      veu: tons('#2a1e58 #40307a #58469a #7460b4'), arco: tons('#28421a #3e6426 #568036 #729c4e'), vendaval: tons('#363d4c #525c70 #707c92 #909cb0'), raiz: tons('#14301e #20482c #30623e #467c54'), espada: tons('#3e1624 #5c2434 #7c384a #985262'),
    },
    joia: VIVAS, cor: 'beirada', ligacaoColorida: false, apagado: 0.38,
  },
};
const EMBLEMAS: Record<RegiaoDaTeia, Sinal> = { brasa: 'fogo', cajado: 'esfera', mare: 'gota', alvor: 'chama', veu: 'olho', arco: 'flecha', vendaval: 'vento', raiz: 'folha', espada: 'espada' };

export function pintarMesa(tema: Tema): Pano {
  const { pedra: PEDRAS, joia: JOIAS, cor, ligacaoColorida } = PINTURAS[tema];
  const pano = new Pano(LADO, LADO);
  const fatias = REGIOES_DA_TEIA.map((regiao) => [regiao, anguloDaFatia(regiao)] as const);
  pano.pintar((x, y) => {
    const [u, v] = [x + 0.5 - MEIO, y + 0.5 - MEIO];
    const r = Math.hypot(u, v);
    if (r > RAIO) {
      // A espessura da mesa embaixo, e a sombra dela
      if (v > 0 && Math.hypot(u, v - 24) <= RAIO) return tomDe(PEDRA.slice(0, 4), 0.4 - (v - Math.sqrt(Math.max(0, RAIO ** 2 - u * u))) / 70 + ruido(x / 9, y / 4, 6) * 0.3, x, y);
      return Math.hypot(u - 8, v - 32) < RAIO + 14 ? 0x07060b : undefined;
    }
    const a = Math.atan2(v, u);
    const luz = (-u - v * 1.3) / r / 1.64;
    const f = RAIO - r;
    if (f < 24) {
      if (f < 1.6 || f > 22.4) return BRONZE[0];
      const n = ((a / (Math.PI * 2)) * 180 + 180) % 1;
      const rebite = Math.hypot((n - 0.5) * 42, f - 12);
      if (rebite < 4.4) return BRONZE[rebite > 3.4 ? 0 : n < 0.5 ? 5 : 3];
      return tomDe(BRONZE.slice(1, 5), 0.42 + luz * 0.34 + (f < 4.5 ? 0.3 : f > 19.5 ? -0.3 : 0) + (ruido(a * 90, r / 4, 8) - 0.5) * 0.2, x, y);
    }
    if (f < 29) return PEDRA[f < 27 ? 0 : 3];
    let [regiao, perto] = ['brasa' as RegiaoDaTeia, 9];
    for (const [qual, meio] of fatias) {
      const d = Math.abs(Math.atan2(Math.sin(a - meio), Math.cos(a - meio)));
      if (d < perto) [perto, regiao] = [d, qual];
    }
    const daBorda = (Math.PI / 9 - perto) * r;
    if (daBorda < 9 && r > 60) return daBorda > 8 ? PEDRAS[regiao][0] : tomDe(tema === 'viva' ? PEDRA.slice(1, 4) : [CARVAO[0]!, CARVAO[3]!, PEDRA[1]!], 0.42 + ruido(x / 7, y / 7, 41) * 0.3, x, y, 0.4);
    // Placas de pedra encaixadas, com a junta fina, e poucas rachaduras: o fundo não pode brigar com os pontos
    const grao = nuvem(x / 46, y / 40, 21 + REGIOES_DA_TEIA.indexOf(regiao)) * 0.5 + ruido(x / 4, y / 4, 27) * 0.12;
    if (Math.abs(ruido(x / 150, y / 150, 31) + (ruido(x / 14, y / 14, 32) - 0.5) * 0.1 - 0.5) < 0.0014) return PEDRAS[regiao][0];
    const claro = 0.27 + grao * 0.42 + luz * 0.05 + acaso(x >> 1, y >> 1, 28) * 0.05;
    const tinta = tomDe(PEDRAS[regiao], claro, x, y, 0.4);
    if (cor === 'toda') return tinta;
    // A cor nasce na beirada da mesa e some a caminho do centro, em degraus
    const quanto = Math.max(0, (r / RAIO - 0.4) / 0.6) ** 1.5;
    return entre(tomDe(CARVAO, claro, x, y, 0.4), tinta, Math.round(quanto * 24) / 24);
  });
  // Um sol de pedra lisa no centro
  pano.pintar((x, y, antes) => {
    const r = Math.hypot(x + 0.5 - MEIO, y + 0.5 - MEIO);
    return r < 44 ? (r > 41 ? BRONZE[r > 42.5 ? 1 : 3] : entre(antes, 0x15131c, 0.6)) : undefined;
  }, [MEIO - 46, MEIO - 46, MEIO + 46, MEIO + 46]);
  for (const [a, b] of LIGACOES_DA_TEIA) {
    const joia = JOIAS[(PONTO_DA_TEIA.get(a) ?? PONTO_DA_TEIA.get(b))!.regiao];
    for (const { x, y, d } of linhaEntre(LUGARES.get(a)!, LUGARES.get(b)!, 3.6)) {
      const longe = Math.abs(d);
      const metal = ligacaoColorida ? [entre(joia[0]!, 0x14121c, 0.45), joia[0]!, entre(joia[0]!, joia[1]!, 0.4)] : [BRONZE[0]!, BRONZE[d < 0 ? 1 : 2]!, BRONZE[4]!];
      pano.ponto(x, y, longe > 2.6 ? metal[d < 0 ? 1 : 2]! : longe > 1.9 ? metal[d < 0 ? 0 : 1]! : 0x0b0d13);
    }
  }
  // Os emblemas vêm depois de juntar as cores parecidas: são pequenos, e perderiam a deles
  const pronto = reduzir(pano, 6, 215);
  for (const [regiao, a] of fatias) {
    const [mx, my] = [Math.round(MEIO + Math.cos(a) * (RAIO - 12)), Math.round(MEIO + Math.sin(a) * (RAIO - 12))];
    pronto.pintar((x, y) => {
      const [u, v] = [x + 0.5 - mx, y + 0.5 - my];
      const d = Math.hypot(u, v);
      if (d > 34) return undefined;
      if (d > 32.5 || (d < 27 && d > 25.5)) return BRONZE[0];
      if (d >= 27) return BRONZE[u + v < 0 ? 4 : 2];
      return tomDe([entre(JOIAS[regiao][0]!, 0x14121c, 0.6), entre(JOIAS[regiao][0]!, 0x14121c, 0.25), JOIAS[regiao][0]!], 0.3 - (u + v) / 110 + ruido(x / 5, y / 5, 61) * 0.2, x, y);
    }, [mx - 35, my - 35, mx + 35, my + 35]);
    sinal(EMBLEMAS[regiao]).forEach((n, i) => {
      if (!n) return;
      for (let q = 0; q < 9; q++) pronto.ponto(mx - 18 + (i % 12) * 3 + (q % 3), my - 18 + Math.floor(i / 12) * 3 + Math.floor(q / 3), JOIAS[regiao][n]!);
    });
  }
  return pronto;
}

const SOPROS = tons('#0b4a59 #157c88 #2bbcb4 #7ef0d6 #e4fff6');
function encaixe(tipo: TipoDePonto, estado: Estado, regiao: RegiaoDaTeia, { joia: JOIAS, apagado }: Pintura): Pano {
  const p = new Pano(LADO_DA_PECA, LADO_DA_PECA);
  const meio = LADO_DA_PECA / 2;
  const r = { broto: 9, fruto: 16, final: 20, juramento: 23 }[tipo];
  const metal = estado === 'apagado' && tipo === 'broto' ? METAIS.ferro : BRONZE;
  const joia = JOIAS[regiao];
  const longe = (u: number, v: number): number => {
    const [a, b] = [Math.abs(u), Math.abs(v)];
    if (tipo === 'broto') return Math.hypot(u, v);
    if (tipo === 'fruto') return Math.max(a, b, (a + b) * 0.74);
    if (tipo === 'final') return (a + b) * 0.8;
    return Math.min(Math.max(a, b) * 1.22, (a + b) * 0.86);
  };
  return p.pintar((x, y) => {
    const [u, v] = [x + 0.5 - meio, y + 0.5 - meio];
    const d = longe(u, v);
    if (d > r) return undefined;
    const f = r - d;
    if (f < 1.3) return 0x0c0a10;
    const aba = tipo === 'broto' ? 3.3 : 4.6;
    if (f < aba) return metal[u + v < 0 ? (f < 2.4 ? 5 : 4) : f < 2.4 ? 3 : 2];
    if (f < aba + 1.2) return 0x0c0a10;
    if (estado !== 'aceso') {
      const tom = Math.round((0.5 - (u + v) / r / 2.4) * 5) / 5;
      // O Broto apagado já mostra a cor da região; no Fruto, o fundo fica escuro para o sinal aparecer
      if (tipo === 'broto') return estado === 'perto' ? tomDe(joia, tom + 0.25, x, y, 0.3) : entre(joia[1]!, 0x1a1822, apagado);
      return entre(joia[0]!, 0x14121c, estado === 'perto' ? 0.15 + (1 - tom) * 0.3 : 0.55 + (1 - tom) * 0.25);
    }
    const lado = Math.floor(((Math.atan2(v, u) + Math.PI) / (Math.PI * 2)) * 8);
    return SOPROS[d < r * 0.38 ? 2 : [3, 4, 3, 2, 1, 0, 1, 2][lado]!];
  });
}
export function pintarPecas(tema: Tema): Pano {
  const folha = new Pano(LADO_DA_PECA * 12, LADO_DA_PECA * 9);
  for (const regiao of REGIOES_DA_TEIA) for (const tipo of TIPOS) for (const estado of ESTADOS) {
    const [c, l] = quadroDa(tipo, regiao, estado);
    folha.colar(encaixe(tipo, estado, regiao, PINTURAS[tema]).cores, { largura: LADO_DA_PECA, altura: LADO_DA_PECA, ancoraX: 0, ancoraY: 0 }, c * LADO_DA_PECA, l * LADO_DA_PECA);
  }
  return reduzir(folha, 40);
}
