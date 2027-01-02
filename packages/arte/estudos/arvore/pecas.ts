import type { TipoDePonto } from '@segundo-sopro/arvore';
import { desenharIcone } from '../../src/icones.ts';
import { AREA_DO_ICONE } from '../../src/telaDeIcone.ts';
import { desenhar, type Area } from '../../src/desenhar.ts';
import { ACO, BRASA, LATAO, MUSGO } from '../../src/heroi/materiais.ts';
import { material, type Material } from '../../src/material.ts';
import { FERRO, PEDRA } from '../../src/cenario/materiais.ts';
import { METAIS, PEDRA as TONS_DE_PEDRA } from '../../src/interface/pedra.ts';
import { Modelo } from '../../src/modelo.ts';
import { base, inclinar, mover, type V3 } from '../../src/vetores.ts';
import { Pano, tomDe, tons } from './pano.ts';
import { LADO_DO_SINAL, NOMES_DOS_SINAIS, sinal } from './sinais.ts';
import { LADO_DA_PECA, ORDEM_DAS_PECAS } from './quadros.ts';

// Cada ponto em três estados: apagado, ao alcance e aceso. Um quadro por tipo e por região, na ordem de
// `quadros.ts`.

const SOPROS = tons('#0b4a59 #157c88 #2bbcb4 #7ef0d6 #e4fff6');
type Cor = 'brasa' | 'vendaval' | 'raiz' | 'arma';
const CORES: Record<Cor, number[]> = {
  brasa: tons('#4a1b1b #8f4a1c #cf7d22 #f3b04a #ffe39a'),
  vendaval: tons('#54471f #8d7a35 #c9b65a #ecdf96 #fffbdc'),
  raiz: tons('#183327 #2d5f3d #4f8f48 #8cc060 #dcefa0'),
  arma: tons('#1d2747 #34488a #5a7cc4 #96b8ea #dcecff'),
};
const PEDRA_CLARA = material('#3c3650', '#6a6478 #918a94 #b8afa6 #dccfb4', { grao: [0.1, 9, 9, 9] });
const VIDRO_APAGADO = material('#1d2034', '#2c3150 #434a6e #656d92 #97a0bd');
const LUZ = material('#0b4a59', '#157c88 #2bbcb4 #5fe0cc #a8f8e6 #ffffff', { luz: 0.12, leve: 0.8 });
const MATERIAIS: Record<Cor, Material> = {
  brasa: BRASA,
  vendaval: material('#6b5a24', '#a8934a #d6c676 #f2e8a8 #fffdf0', { luz: 0.1, leve: 0.5 }),
  raiz: MUSGO,
  arma: ACO,
};
const meio = LADO_DA_PECA / 2;
const AREA: Area = { largura: LADO_DA_PECA, altura: LADO_DA_PECA, ancoraX: meio, ancoraY: meio };
type Estado = 'apagado' | 'perto' | 'aceso';

// --- A Grande Árvore: botões, frutos e flores --------------------------------------------------------

const RAIOS: Record<TipoDePonto, number> = { broto: 7, fruto: 14, final: 18, juramento: 21 };

function fruta(tipo: TipoDePonto, estado: Estado, cor: Cor): Pano {
  const p = new Pano(LADO_DA_PECA, LADO_DA_PECA);
  const r = RAIOS[tipo];
  const aceso = estado === 'aceso';
  const cores = aceso ? SOPROS : estado === 'perto' ? CORES[cor] : tons('#21182c #3c3049 #574a63 #766a80 #a398a8');
  // Folhinhas ou pétalas em volta
  const petalas = tipo === 'juramento' ? 9 : tipo === 'final' ? 7 : tipo === 'fruto' ? 3 : 0;
  const folha = tipo === 'fruto' ? tons('#1f2f2b #3b6a42 #6fa555') : aceso ? [0x5a3218, 0xcf9a45, 0xfff2ab] : estado === 'perto' ? [0x3a2110, 0x96602a, 0xe0b25a] : tons('#21182c #4a3d55 #746880');
  for (let i = 0; i < petalas; i++) {
    const a = tipo === 'fruto' ? -Math.PI / 2 + (i - 1) * 0.75 : (i / petalas) * Math.PI * 2 - Math.PI / 2;
    const [fx, fy] = [Math.cos(a) * r * 1.02, Math.sin(a) * r * 1.02];
    const [comp, larg] = [r * (tipo === 'fruto' ? 0.42 : 0.44), r * (tipo === 'fruto' ? 0.25 : 0.3)];
    p.pintar((x, y) => {
      const [u, v] = [x + 0.5 - meio - fx, y + 0.5 - meio - fy];
      const [w, l] = [u * Math.cos(a) + v * Math.sin(a), -u * Math.sin(a) + v * Math.cos(a)];
      const d = Math.hypot(w / comp, l / (larg * (1 - Math.max(0, w / comp) * 0.55)));
      return d > 1 ? undefined : d > 0.74 ? folha[0] : folha[u + v < fx * 0 - 1 ? 2 : 1];
    });
  }
  const R = tipo === 'broto' ? r : r * 0.93;
  p.pintar((x, y) => {
    const [u, v] = [x + 0.5 - meio, y + 0.5 - meio];
    const d = Math.hypot(u, v) / R;
    if (d > 1) return undefined;
    if (d > 1 - 1.3 / R) return cores[0];
    if (tipo !== 'broto' && d > 1 - 3.2 / R) return (aceso ? [0xcf9a45, 0xfff2ab] : estado === 'perto' ? [0x96602a, 0xf6d88a] : [0x574a63, 0x8c8094])[u + v < 0 ? 1 : 0];
    if (tipo !== 'broto' && d > 1 - 4.2 / R) return cores[0];
    const luz = 0.5 - (u * 0.6 + v) / R / 2.3;
    if (Math.hypot(u + R * 0.36, v + R * 0.42) < R * 0.17) return cores[4];
    return tomDe(cores.slice(tipo === 'broto' ? 1 : 0, 4), luz, x, y, 0.35);
  });
  return p;
}

// --- A Mesa de Pedra: encaixes de bronze e pedras de Sopro -----------------------------------------

function encaixe(tipo: TipoDePonto, estado: Estado, cor: Cor): Pano {
  const p = new Pano(LADO_DA_PECA, LADO_DA_PECA);
  const r = { broto: 8, fruto: 15, final: 19, juramento: 22 }[tipo];
  const aceso = estado === 'aceso';
  const metal = estado === 'apagado' ? METAIS.ferro : METAIS.bronze;
  /** O formato também diz o tipo: redondo, oitavado, losango e estrela. */
  const longe = (u: number, v: number): number => {
    const [a, b] = [Math.abs(u), Math.abs(v)];
    if (tipo === 'broto') return Math.hypot(u, v);
    if (tipo === 'fruto') return Math.max(a, b, (a + b) * 0.74);
    if (tipo === 'final') return (a + b) * 0.8;
    return Math.min(Math.max(a, b) * 1.22, (a + b) * 0.86);
  };
  p.pintar((x, y) => {
    const [u, v] = [x + 0.5 - meio, y + 0.5 - meio];
    const d = longe(u, v);
    if (d > r) return undefined;
    const f = r - d;
    if (f < 1.3) return metal[0];
    const aba = tipo === 'broto' ? 3.3 : 4.6;
    if (f < aba) return metal[u + v < 0 ? (f < 2.4 ? 5 : 4) : f < 2.4 ? 3 : 2];
    if (f < aba + 1.2) return metal[0];
    if (!aceso) return tomDe(estado === 'perto' ? [CORES[cor][0]!, CORES[cor][0]!, CORES[cor][1]!] : TONS_DE_PEDRA.slice(0, 3), 0.5 + (u + v) / r / 2.4, x, y, 0.5);
    // Uma joia lapidada: cada lado recebe a luz de um jeito
    const lado = Math.floor(((Math.atan2(v, u) + Math.PI) / (Math.PI * 2)) * 8);
    const mesa = d < r * 0.38;
    return SOPROS[mesa ? 2 : [3, 4, 3, 2, 1, 0, 1, 2][lado]!];
  });
  return p;
}

// --- As Ilhas do Sopro: lampiões, altares e Faróis no chão isométrico ---------------------------------

const PE: Area = { largura: LADO_DA_PECA, altura: LADO_DA_PECA, ancoraX: meio, ancoraY: LADO_DA_PECA - 14 };

/** O mesmo modelo, em outro tamanho. */
function aumentar(m: Modelo, k: number): Modelo {
  const novo = new Modelo();
  novo.grupos.splice(0, 1, ...m.grupos);
  const v = ([x, y, z]: V3): V3 => [x * k, y * k, z * k];
  for (const p of m.pecas) {
    const comum = { centro: v(p.centro), raio: p.raio * k };
    if (p.forma === 'cone') novo.pecas.push({ ...p, ...comum, a: v(p.a), ate: v(p.ate), ra: p.ra * k, rb: p.rb * k, l2: p.l2 * k * k, a2: p.a2 * k * k });
    else if (p.forma === 'ovo') novo.pecas.push({ ...p, ...comum, base: { ...p.base, o: v(p.base.o) }, raios: v(p.raios) });
    else novo.pecas.push({ ...p, ...comum, base: { ...p.base, o: v(p.base.o) }, meia: v(p.meia), quina: p.quina * k });
  }
  return novo;
}

function lampiao(tipo: TipoDePonto, estado: Estado, cor: Cor): Pano {
  const m = new Modelo();
  const aceso = estado === 'aceso';
  const pedra = estado === 'apagado' ? PEDRA : PEDRA_CLARA;
  const metal = estado === 'apagado' ? FERRO : LATAO;
  const k = 1.35;
  const vidro = aceso ? LUZ : estado === 'perto' ? MATERIAIS[cor] : VIDRO_APAGADO;
  const b = base();
  if (tipo === 'broto') {
    m.grupo(0.03).cone(pedra, [0, 0.03, 0], [0, 0.1, 0], 0.17, 0.13).cone(pedra, [0, 0.1, 0], [0, 0.26, 0], 0.08, 0.08);
    m.grupo(0).cone(metal, [0, 0.27, 0], [0, 0.29, 0], 0.1, 0.13);
    if (aceso) m.grupo(0.05).ovo(LUZ, mover(b, [0, 0.43, 0]), [0.13, 0.15, 0.13]).cone(LUZ, [0, 0.5, 0], [0.02, 0.76, -0.02], 0.09, 0.012);
    else m.grupo(0).ovo(vidro, mover(b, [0, 0.41, 0]), [0.13, 0.12, 0.13]);
  } else if (tipo === 'fruto') {
    m.grupo(0).caixa(pedra, mover(b, [0, 0.07, 0]), [0.31, 0.08, 0.31], 0.03);
    m.grupo(0.04).cone(pedra, [0, 0.15, 0], [0, 0.42, 0], 0.18, 0.13);
    m.grupo(0).cone(metal, [0, 0.45, 0], [0, 0.5, 0], 0.17, 0.21);
    m.grupo(0).ovo(vidro, mover(b, [0, 0.78, 0]), [0.25, 0.25, 0.25]);
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3 + 0.4;
      const em = (r: number, y: number): V3 => [Math.sin(a) * r, y, Math.cos(a) * r];
      m.grupo(0.02).cone(metal, em(0.17, 0.5), em(0.23, 0.6), 0.03, 0.014);
    }
  } else if (tipo === 'final') {
    // Um Farol pequeno
    m.grupo(0).cone(pedra, [0, 0.02, 0], [0, 0.14, 0], 0.36, 0.33);
    m.grupo(0).cone(pedra, [0, 0.14, 0], [0, 0.82, 0], 0.26, 0.19);
    m.grupo(0).cone(metal, [0, 0.86, 0], [0, 0.9, 0], 0.25, 0.28);
    m.grupo(0).ovo(vidro, mover(b, [0, 1.13, 0]), [0.25, 0.24, 0.25]);
    m.grupo(0).cone(MATERIAIS.arma, [0, 1.34, 0], [0, 1.52, 0], 0.25, 0.02);
    m.grupo(0).ovo(metal, mover(b, [0, 1.56, 0]), [0.045, 0.06, 0.045]);
  } else {
    // Duas pedras compridas e uma por cima, com o Sopro preso no meio
    for (const s of [-1, 1]) m.grupo(0).caixa(pedra, inclinar(mover(b, [s * 0.34, 0.56, -s * 0.34]), 0), [0.13, 0.58, 0.13], 0.05);
    m.grupo(0).cone(pedra, [-0.44, 1.2, 0.44], [0.44, 1.2, -0.44], 0.14, 0.14);
    m.grupo(0).caixa(pedra, mover(b, [0, 0.04, 0]), [0.52, 0.05, 0.52], 0.03);
    m.grupo(0).ovo(vidro, mover(b, [0, 0.66, 0]), [0.24, 0.3, 0.24]);
    m.grupo(0).cone(metal, [-0.3, 1.02, 0.3], [0.3, 1.02, -0.3], 0.04, 0.04);
    for (const s of [-1, 1]) m.grupo(0).ovo(metal, mover(b, [s * 0.34, 1.4, -s * 0.34]), [0.08, 0.1, 0.08]);
  }
  const maior = aumentar(m, k);
  const p = new Pano(LADO_DA_PECA, LADO_DA_PECA);
  // Sombra no chão
  const largo = { broto: 10, fruto: 18, final: 20, juramento: 26 }[tipo];
  p.pintar((x, y) => (Math.hypot((x + 0.5 - meio - 3) / largo, (y + 0.5 - PE.ancoraY - 1) / (largo / 2)) < 1 && (x + y) % 2 ? 0x2a2440 : undefined));
  return p.colar(desenhar(maior, 0, PE).cores, PE, PE.ancoraX, PE.ancoraY);
}

export function pintarPecas(): [string, Pano][] {
  const fazer = { grande: fruta, mesa: encaixe, ilhas: lampiao };
  const folhas = Object.entries(fazer).map(([nome, desenharPeca]): [string, Pano] => {
    const folha = new Pano(LADO_DA_PECA * 12, LADO_DA_PECA * 4);
    ORDEM_DAS_PECAS.forEach(([tipo, cor, estado], i) => {
      const peca = desenharPeca(tipo, estado, cor);
      folha.colar(peca.cores, { ...AREA, ancoraX: 0, ancoraY: 0 }, (i % 12) * LADO_DA_PECA, Math.floor(i / 12) * LADO_DA_PECA);
    });
    return [`pecas-${nome}`, folha];
  });
  const sinais = new Pano(NOMES_DOS_SINAIS.length * LADO_DO_SINAL, LADO_DO_SINAL);
  NOMES_DOS_SINAIS.forEach((nome, i) => sinal(nome).forEach((v, j) => {
    if (v) sinais.ponto(i * LADO_DO_SINAL + (j % LADO_DO_SINAL), Math.floor(j / LADO_DO_SINAL), v === 2 ? 0xffffff : 0x808080);
  }));
  const armas = new Pano(AREA_DO_ICONE.largura * 3, AREA_DO_ICONE.altura);
  (['espada', 'arco', 'cajado'] as const).forEach((arma, i) => armas.colar(desenharIcone(arma), { ...AREA_DO_ICONE, ancoraX: 0, ancoraY: 0 }, i * AREA_DO_ICONE.largura, 0));
  return [...folhas, ['sinais', sinais], ['armas', armas]];
}
