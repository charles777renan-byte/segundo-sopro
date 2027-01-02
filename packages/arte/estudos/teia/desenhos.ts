import { anguloDaFatia, LIGACOES_DA_TEIA, REGIOES_DA_TEIA, type RegiaoDaTeia, type TipoDePonto } from '@segundo-sopro/arvore';
import { METAIS, PEDRA } from '../../src/interface/pedra.ts';
import { acaso } from '../../src/material.ts';
import { nuvem, ruido } from '../../src/ruido.ts';
import { linhaEntre } from '../arvore/comum.ts';
import { entre, Pano, reduzir, tomDe, tons } from '../arvore/pano.ts';
import { sinal, type Sinal } from '../arvore/sinais.ts';
import { ESTADOS, LADO, LADO_DA_PECA, LUGARES, MEIO, quadroDa, RAIO, TIPOS, type Estado } from './medidas.ts';

// A Mesa de Pedra no tamanho de verdade: a mesma pedra e o mesmo bronze, com nove fatias e a teia inteira.

const BRONZE = METAIS.bronze;
/** A pedra de cada fatia, do escuro ao claro. O Sopro e o perigo têm cores só deles: nenhuma passa perto. */
const PEDRAS: Record<RegiaoDaTeia, number[]> = {
  brasa: tons('#33222a #522f31 #74433d #96614f'),
  cajado: tons('#33243a #4e3454 #6b4a6d #8a6787'),
  mare: tons('#1d2a40 #2b405c #3e5a79 #5a7995'),
  alvor: tons('#38322f #585046 #7d7260 #a0947a'),
  veu: tons('#272339 #3a3354 #534a71 #70668c'),
  arco: tons('#26302a #3b4a39 #566850 #758768'),
  vendaval: tons('#33322e #4f4d3e #716d52 #96906b'),
  raiz: tons('#1e2c2b #2e4540 #456356 #618370'),
  espada: tons('#222a3c #344059 #4d5c79 #6a7b97'),
};
const JOIAS: Record<RegiaoDaTeia, number[]> = {
  brasa: tons('#7a3a1c #d88a2c #ffd98a'), cajado: tons('#6a3a78 #b67cc8 #f0c8f4'), mare: tons('#274a86 #6496d6 #c6e0ff'), alvor: tons('#7d6430 #d8b964 #fff4c4'),
  veu: tons('#47388a #8c7cd0 #d6ccff'), arco: tons('#365e2c #78ac54 #d0eea0'), vendaval: tons('#6e6a34 #c4bc6c #fbf6c0'), raiz: tons('#2a5a3c #5c9c68 #bce4ac'), espada: tons('#34507c #7c9cc8 #dcecff'),
};
const EMBLEMAS: Record<RegiaoDaTeia, Sinal> = { brasa: 'fogo', cajado: 'esfera', mare: 'gota', alvor: 'chama', veu: 'olho', arco: 'flecha', vendaval: 'vento', raiz: 'folha', espada: 'espada' };

export function pintarMesa(): Pano {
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
    if (daBorda < 9 && r > 60) return daBorda > 8 ? PEDRAS[regiao][0] : tomDe(PEDRA.slice(1, 4), 0.42 + ruido(x / 7, y / 7, 41) * 0.3, x, y, 0.4);
    // Placas de pedra encaixadas, com a junta fina, e poucas rachaduras: o fundo não pode brigar com os pontos
    const grao = nuvem(x / 46, y / 40, 21 + REGIOES_DA_TEIA.indexOf(regiao)) * 0.5 + ruido(x / 4, y / 4, 27) * 0.12;
    if (Math.abs(ruido(x / 150, y / 150, 31) + (ruido(x / 14, y / 14, 32) - 0.5) * 0.1 - 0.5) < 0.0014) return PEDRAS[regiao][0];
    return tomDe(PEDRAS[regiao], 0.27 + grao * 0.42 + luz * 0.05 + acaso(x >> 1, y >> 1, 28) * 0.05, x, y, 0.4);
  });
  // Um sol de pedra lisa no centro
  pano.pintar((x, y, antes) => {
    const r = Math.hypot(x + 0.5 - MEIO, y + 0.5 - MEIO);
    return r < 44 ? (r > 41 ? BRONZE[r > 42.5 ? 1 : 3] : entre(antes, 0x15131c, 0.6)) : undefined;
  }, [MEIO - 46, MEIO - 46, MEIO + 46, MEIO + 46]);
  for (const [a, b] of LIGACOES_DA_TEIA) {
    for (const { x, y, d } of linhaEntre(LUGARES.get(a)!, LUGARES.get(b)!, 3.6)) {
      const longe = Math.abs(d);
      pano.ponto(x, y, longe > 2.6 ? BRONZE[d < 0 ? 1 : 4]! : longe > 1.9 ? BRONZE[d < 0 ? 0 : 2]! : 0x0b0d13);
    }
  }
  for (const [regiao, a] of fatias) {
    const [mx, my] = [Math.round(MEIO + Math.cos(a) * (RAIO - 12)), Math.round(MEIO + Math.sin(a) * (RAIO - 12))];
    pano.pintar((x, y) => {
      const [u, v] = [x + 0.5 - mx, y + 0.5 - my];
      const d = Math.hypot(u, v);
      if (d > 34) return undefined;
      if (d > 32.5 || (d < 27 && d > 25.5)) return BRONZE[0];
      if (d >= 27) return BRONZE[u + v < 0 ? 4 : 2];
      return tomDe(PEDRAS[regiao], 0.3 - (u + v) / 110 + ruido(x / 5, y / 5, 61) * 0.2, x, y);
    }, [mx - 35, my - 35, mx + 35, my + 35]);
    sinal(EMBLEMAS[regiao]).forEach((n, i) => {
      if (!n) return;
      for (let q = 0; q < 9; q++) pano.ponto(mx - 18 + (i % 12) * 3 + (q % 3), my - 18 + Math.floor(i / 12) * 3 + Math.floor(q / 3), JOIAS[regiao][n]!);
    });
  }
  return reduzir(pano);
}

const SOPROS = tons('#0b4a59 #157c88 #2bbcb4 #7ef0d6 #e4fff6');
function encaixe(tipo: TipoDePonto, estado: Estado, regiao: RegiaoDaTeia): Pano {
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
      if (tipo === 'broto') return estado === 'perto' ? tomDe(joia, tom + 0.25, x, y, 0.3) : entre(joia[1]!, 0x1a1822, 0.52);
      return entre(joia[0]!, 0x14121c, estado === 'perto' ? 0.15 + (1 - tom) * 0.3 : 0.55 + (1 - tom) * 0.25);
    }
    const lado = Math.floor(((Math.atan2(v, u) + Math.PI) / (Math.PI * 2)) * 8);
    return SOPROS[d < r * 0.38 ? 2 : [3, 4, 3, 2, 1, 0, 1, 2][lado]!];
  });
}
export function pintarPecas(): Pano {
  const folha = new Pano(LADO_DA_PECA * 12, LADO_DA_PECA * 9);
  for (const regiao of REGIOES_DA_TEIA) for (const tipo of TIPOS) for (const estado of ESTADOS) {
    const [c, l] = quadroDa(tipo, regiao, estado);
    folha.colar(encaixe(tipo, estado, regiao).cores, { largura: LADO_DA_PECA, altura: LADO_DA_PECA, ancoraX: 0, ancoraY: 0 }, c * LADO_DA_PECA, l * LADO_DA_PECA);
  }
  return reduzir(folha, 40);
}
