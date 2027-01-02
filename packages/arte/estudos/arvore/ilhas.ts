import { ABERTAS, LIGACOES, REGIOES, type Regiao } from '@segundo-sopro/arvore';
import { desenharLabareda, AREA_DA_LABAREDA } from '../../src/efeitos/fogo.ts';
import { AREA_DO_TRIGO, desenharTrigo } from '../../src/cenario/plantas.ts';
import { AREA_DAS_ARVORES, desenharPlanta, type Planta } from '../../src/cenario/vegetacao.ts';
import { acaso } from '../../src/material.ts';
import { nuvem, ruido } from '../../src/ruido.ts';
import { CENTROS, curvaDe, fechados, linhaEntre, lugaresDe, lugarNoTronco, TAMANHOS, type XY } from './comum.ts';
import { entre, Pano, reduzir, tomDe, tons } from './pano.ts';

// As Ilhas do Sopro: um arquipélago no céu, com o mesmo chão isométrico do jogo. Cada ponto é um
// lampião; quem acende um, abre o caminho até o próximo.

const CHAO: Record<Regiao | 'praca' | 'arma', number[]> = {
  brasa: tons('#3b2230 #54303a #714341 #8f5b4b #b07c5c'),
  vendaval: tons('#8c6a34 #ae8a3e #cfac50 #e6ca6e #f6e39a'),
  raiz: tons('#25503c #356b41 #4b8746 #6ca250 #97bd62'),
  praca: tons('#77707c #8f8788 #aaa08f #c6b99c #ddd0ad'),
  arma: tons('#4b5670 #5f6b86 #7a869c #98a2b0 #b8bec2'),
  mare: tons('#5d6a8f #6f7ea3 #8594b5'), veu: tons('#5d5c8c #70709f #8585b0'), alvor: tons('#7a7899 #908eab #a7a5bd'),
};
const PENHASCO = tons('#241c33 #372b45 #4f3e57 #6c5668 #8d7378');
const MAR = tons('#6a86c8 #7f9bd6 #98b1e2 #b3c6ec #cfdbf4 #e9eefa #fbfaf6');

interface Ilha { tipo: keyof typeof CHAO; bolas: (readonly [number, number, number])[]; grossa: number; semente: number }

function ilha(pano: Pano, { tipo, bolas, grossa, semente }: Ilha): (x: number, y: number) => boolean {
  const dentro = (x: number, y: number): number => {
    let h = -99;
    for (const [bx, by, r] of bolas) h = Math.max(h, r - Math.hypot(x - bx, (y - by) * 2));
    return h + (ruido(x / 17, y / 8.5, semente) - 0.5) * 20 + (ruido(x / 5, y / 2.5, semente + 1) - 0.5) * 6;
  };
  const caixa: [number, number, number, number] = [
    Math.min(...bolas.map(([x, , r]) => x - r)) - 14, Math.min(...bolas.map(([, y, r]) => y - r / 2)) - 10,
    Math.max(...bolas.map(([x, , r]) => x + r)) + 14, Math.max(...bolas.map(([, y, r]) => y + r / 2)) + grossa + 24,
  ];
  // O barranco: cada coluna desce do chão, mais curta nas pontas
  const beira = new Map<number, number>();
  for (let x = Math.floor(caixa[0]); x < caixa[2]; x++) for (let y = Math.floor(caixa[3]); y > caixa[1]; y--) if (dentro(x, y) > 0) {
    beira.set(x, y);
    break;
  }
  const alto = (x: number) => {
    const meio = (caixa[0] + caixa[2]) / 2;
    const u = Math.abs(x - meio) / ((caixa[2] - caixa[0]) / 2);
    return grossa * (1 - u ** 3) * (0.7 + ruido(x / 13, 3, semente + 5) * 0.6) + 5;
  };
  const cores = CHAO[tipo];
  const apagada = cores.length === 3;
  pano.pintar((x, y) => {
    const b = beira.get(x);
    if (b === undefined || y <= b - 1 || y > b + alto(x)) return undefined;
    const f = (y - b) / alto(x);
    const pedra = ruido(x / 7, y / 11, semente + 7) * 0.5 + ruido(x / 2.5, y / 5, semente + 8) * 0.2;
    if (apagada) return tomDe(cores, 0.3 - f * 0.3 + pedra * 0.4, x, y);
    return f > 0.97 ? PENHASCO[0] : tomDe(PENHASCO, 0.62 - f * 0.5 + pedra * 0.55 - 0.2, x, y);
  }, caixa);
  pano.pintar((x, y) => {
    const h = dentro(x, y);
    if (h <= 0) return undefined;
    if (h < 2.2) return apagada ? cores[0] : tipo === 'brasa' ? 0x3b2230 : tipo === 'praca' || tipo === 'arma' ? 0x5a5464 : entre(cores[0]!, 0x1b2430, 0.4);
    const [gx, gz] = [x / 48 + y / 24, y / 24 - x / 48];
    if (tipo === 'praca' || tipo === 'arma') {
      // As mesmas lajes da praça de Halmere
      const [a, c] = [((gx % 1) + 1) % 1, ((gz * 1 + Math.floor(gx) * 0.5) % 1 + 1) % 1];
      const laje = acaso(Math.floor(gx), Math.floor(gz + Math.floor(gx) * 0.5), semente);
      if (a < 0.045 || c < 0.045) return cores[0];
      return tomDe(cores.slice(1), 0.34 + laje * 0.34 + (nuvem(x / 26, y / 13, semente) - 0.5) * 0.5 + (a < 0.1 || c < 0.1 ? 0.14 : 0), x, y);
    }
    const manchas = nuvem(x / 44, y / 22, semente + 11);
    if (tipo === 'brasa') {
      const fenda = Math.abs(nuvem(x / 30, y / 15, semente + 13) - 0.5);
      if (fenda < 0.011) return 0xffc84a;
      if (fenda < 0.022) return 0xc26a16;
      if (fenda < 0.032) return 0x6b3322;
    }
    const capim = tipo !== 'brasa' && acaso(Math.floor(x / 2), Math.floor((y + (x % 2)) / 3), semente + 14) > 0.9 ? 0.2 : 0;
    return tomDe(cores, 0.16 + manchas * 0.72 + capim + (h < 7 && !apagada ? 0.1 : 0), x, y, 0.35);
  }, caixa);
  return (x, y) => dentro(x, y) > 1;
}

export function pintarIlhas(): Pano {
  const { largura, altura } = TAMANHOS.ilhas;
  const pano = new Pano(largura, altura);
  // Um mar de nuvens visto de cima
  pano.pintar((x, y) => {
    const ondas = nuvem(x / 130, y / 52, 3) * 0.75 + nuvem(x / 46, y / 20, 4) * 0.3;
    const luz = nuvem((x - 9) / 130, (y - 7) / 52, 3) * 0.75 + nuvem((x - 9) / 46, (y - 7) / 20, 4) * 0.3;
    return tomDe(MAR, 0.16 + ondas * 0.46 + (ondas - luz) * 0.9, x, y, 0.8);
  });
  const lugares = lugaresDe('ilhas');
  // A sombra das ilhas nas nuvens
  const sombra = (bolas: Ilha['bolas'], dy: number) => pano.pintar((x, y, antes) => {
    let h = -99;
    for (const [bx, by, r] of bolas) h = Math.max(h, r - Math.hypot(x - bx - 20, (y - by - dy) * 2));
    return h + (ruido(x / 20, y / 10, 9) - 0.5) * 30 > 0 ? entre(antes, 0x3f4f94, (x + y) % 2 ? 0.36 : 0.26) : undefined;
  });

  const lista: Ilha[] = [];
  for (const [i, regiao] of REGIOES.entries()) {
    const aberta = (ABERTAS as readonly Regiao[]).includes(regiao);
    const daqui = aberta
      ? [...lugares].filter(([id]) => id.startsWith(`tronco.${regiao}`) && !/b1$/.test(id)).map(([id, l]) => [l, /\.(f|j)/.test(id) ? 64 : 52] as const)
      : fechados('ilhas').filter((f) => f.regiao === regiao && /\.(f|j|b[3-9])/.test(f.id)).map((f) => [f.lugar, 40] as const);
    const miolo = (aberta ? [[4.2, 0], [5.6, 0], [6.9, 0], [6.9, -1.9], [6.9, 1.9], [7.9, -0.9], [7.9, 0.9]] : [[5.6, 0], [7, -1], [7, 1]]).map(
      ([l, v]) => [...lugarNoTronco('ilhas', regiao, l!, v!), aberta ? 84 : 70] as const,
    );
    lista.push({ tipo: regiao, bolas: [...daqui.map(([[x, y], r]) => [x, y, r] as const), ...miolo], grossa: aberta ? 52 : 24, semente: 100 + i * 20 });
  }
  const [cx, cy] = CENTROS.ilhas.tronco;
  lista.push({ tipo: 'praca', bolas: [[cx, cy, 128]], grossa: 46, semente: 300 });
  const doGalho = [...lugares].filter(([id]) => id.startsWith('espada.') && !/b1$|comeco/.test(id)).map(([, [x, y]]) => [x, y, 56] as const);
  lista.push({ tipo: 'arma', bolas: [...doGalho, ...[300, 400].flatMap((dx) => [-46, 0, 46].map((dy) => [CENTROS.ilhas.galho[0] + dx, CENTROS.ilhas.galho[1] + dy, 92] as const)), [...CENTROS.ilhas.galho, 104]], grossa: 60, semente: 340 });
  for (const { bolas } of lista) sombra(bolas, 86);
  // As de trás primeiro
  const dentro = new Map<string, (x: number, y: number) => boolean>();
  for (const i of lista.toSorted((a, b) => Math.max(...a.bolas.map(([, y]) => y)) - Math.max(...b.bolas.map(([, y]) => y)))) dentro.set(i.tipo, ilha(pano, i));

  // Os caminhos: pedras claras no chão, e pontes onde não há chão
  const PEDRAS = tons('#5b5260 #b9ad95 #ddd1b0 #f3ead0');
  const TABUA = tons('#2a1722 #6b4038 #97633f #c59158');
  for (const [a, b] of LIGACOES) {
    if (/^(arco|cajado)/.test(a)) continue;
    const [de, para] = [lugares.get(a)!, lugares.get(b)!];
    for (const { x, y, t, d } of linhaEntre(de, para, 6, curvaDe('ilhas', a, b))) {
      const noChao = [...dentro.values()].some((f) => f(x, y));
      const n = Math.hypot(para[0] - de[0], (para[1] - de[1]) * 2);
      if (!noChao) {
        const tabua = (t * n) % 7;
        pano.ponto(x, y, Math.abs(d) > 5 ? TABUA[0]! : tabua < 1.3 ? TABUA[0]! : TABUA[tabua < 3 ? 3 : 2]!);
        if (Math.abs(d) > 5 && d > 0) pano.ponto(x, y + 2, TABUA[0]!);
        continue;
      }
      const passo = (t * n) / 13;
      const pedra = Math.hypot((passo % 1) - 0.5, d / 10);
      if (pedra < 0.42) pano.ponto(x, y, PEDRAS[pedra > 0.35 ? 0 : d < -1 ? 3 : 2]!);
    }
  }
  // Enfeites: nada por cima de um ponto nem de um caminho
  const ocupados = [...lugares].filter(([id]) => !/^(arco|cajado)/.test(id)).map(([, l]) => l);
  const caminhos = LIGACOES.filter(([a]) => !/^(arco|cajado)/.test(a)).flatMap(([a, b]) => linhaEntre(lugares.get(a)!, lugares.get(b)!, 1));
  const livre = ([x, y]: XY, folga: number, alto = 0) =>
    ocupados.every(([a, b]) => Math.hypot(a - x, (b - y) * 2) > folga && !(Math.abs(a - x) < folga * 0.75 && b < y && b > y - alto))
    && caminhos.every((p) => Math.hypot(p.x - x, (p.y - y) * 2) > folga * 0.55);
  const pequenos: { x: number; y: number; pintar: () => void }[] = [];
  const ARVORES: Record<string, Planta[]> = {};
  const espalhar = (regiao: Regiao, quantos: number, folga: number, alto: number, semente: number, por: (x: number, y: number, i: number) => void) => {
    for (let i = 0; i < quantos; i++) {
      const [x, y] = lugarNoTronco('ilhas', regiao, 2.6 + acaso(i, 1, semente) * 7, (acaso(i, 2, semente) - 0.5) * 8);
      if (!dentro.get(regiao)!(x, y + 4) || !dentro.get(regiao)!(x, y - 4) || !livre([x, y], folga, alto)) continue;
      if (pequenos.some((p) => Math.hypot(p.x - x, (p.y - y) * 2) < folga * (regiao === 'vendaval' ? 0.42 : 0.9))) continue;
      pequenos.push({ x, y, pintar: () => por(x, y, i) });
    }
  };
  espalhar('brasa', 200, 40, 56, 401, (x, y, i) => void pano.colar(desenharLabareda(i % 3 ? 'baixa' : 'alta', i % 8), AREA_DA_LABAREDA, x, y));
  espalhar('vendaval', 900, 42, 62, 402, (x, y, i) => void pano.colar(desenharTrigo(i % 5, i % 4), AREA_DO_TRIGO, x, y));
  espalhar('raiz', 260, 50, 62, 403, (x, y, i) => {
    const qual = (ARVORES['raiz'] ??= ['arbusto', 'arbusto'] as Planta[])[i % 2]!;
    pano.colar(desenharPlanta(qual, [0, 2][i % 2]!), AREA_DAS_ARVORES, x, y);
  });
  for (const p of pequenos.toSorted((a, b) => a.y - b.y)) p.pintar();
  // Nuvens por cima das fechadas
  for (const regiao of ['mare', 'veu', 'alvor'] as const) {
    const [x0, y0] = lugarNoTronco('ilhas', regiao, 6.3, 0);
    pano.pintar((x, y) => {
      const d = Math.hypot((x - x0) / 290, (y - y0) / 120);
      const n = nuvem(x / 62, y / 25, 500 + REGIOES.indexOf(regiao)) + 0.16 - d * d * 0.5;
      const acima = nuvem((x - 6) / 62, (y - 6) / 25, 500 + REGIOES.indexOf(regiao)) + 0.16 - d * d * 0.5;
      return n < 0.44 ? undefined : tomDe(MAR.slice(2), 0.5 + (n - acima) * 3.4 + (n - 0.5) * 0.5, x, y, 0.5);
    }, [x0 - 300, y0 - 130, x0 + 300, y0 + 130]);
  }
  return reduzir(pano);
}
