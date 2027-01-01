import { em, type V3 } from '../../vetores.ts';
import { quatroAguas } from '../cobertura.ts';
import { caixa, corpo } from '../construcao.ts';
import { comPeDePedra, degrau, encostar, hera, lampiao, paredes, type Parede } from '../fachada.ts';
import { liso, type Obra } from '../obra.ts';
import { brasao, capim, estandarte } from '../pecas.ts';
import { comRecortes, janela, pedras, PX, tabuas, telhas, type Recorte } from '../texturas.ts';
import * as T from '../tintas.ts';

// As construções da muralha: a torre de vigia e o Portão da Rainha.

const muro = (semente: number, luz = 0) => pedras(T.CANTARIA, { fiada: 0.36, menor: 0.45, maior: 0.95, semente, luz, musgo: T.FOLHA_VERDE });

/** Ameias nas beiradas de um terraço quadrado. */
function ameias(o: Obra, [cx, y, cz]: V3, [l, f]: readonly [number, number], dente = 0.5, alto = 0.55): void {
  const grosso = 0.28;
  const por = (lado: number) => Math.max(2, Math.round(lado / (dente * 1.8)));
  const pedra = liso(T.CANTARIA, 0.02);
  for (let i = 0; i <= por(l); i++) for (const s of [-1, 1]) {
    caixa(o, [cx - l / 2 + dente / 2 + (i * (l - dente)) / por(l), y, cz + s * (f / 2 - grosso / 2)], [dente, alto, grosso], { topo: liso(T.CANTARIA, 0.08), x: pedra, z: pedra });
  }
  for (let i = 1; i < por(f); i++) for (const s of [-1, 1]) {
    caixa(o, [cx + s * (l / 2 - grosso / 2), y, cz - f / 2 + dente / 2 + (i * (f - dente)) / por(f)], [grosso, alto, dente], { topo: liso(T.CANTARIA, 0.08), x: pedra, z: pedra });
  }
}

/** Pano pendurado na parede, com a vara dourada. */
function pendurar(o: Obra, p: Parede, u: number, v: number, largura: number, altura: number, tamanho = 1, m = T.PANO_AZUL): void {
  o.placa(em(p, [u - largura / 2, v, 0.06]), p.x, p.y, [largura, altura], estandarte(largura, altura, m, tamanho), { vazada: true });
  o.barra(em(p, [u - largura / 2 - 0.1, v + altura, 0.09]), em(p, [u + largura / 2 + 0.1, v + altura, 0.09]), 0.045, liso(T.OURO));
}

export function torre(o: Obra): void {
  const lado = [-1.85, 1.85] as const;
  const { naX, naZ } = paredes(lado, lado);
  const pedra = muro(51);
  const face = (abertura: Recorte[]) => comPeDePedra(comRecortes(pedra, abertura), 0.6);
  caixa(o, [0, 0, 0], [4, 0.5, 4], muro(52));
  corpo(o, { x: lado, z: lado, alto: 5, faceZ: face([janela(1.5, 3.05, 0.7, 1.15, { arco: true })]), faceX: face([janela(0.55, 1.5, 0.6, 1, { arco: true }), janela(1.5, 3.05, 0.7, 1.15, { arco: true })]) });
  // O terraço avança sobre uma fileira de pedras
  for (const p of [naX, naZ]) for (let i = 0; i < 6; i++) encostar(o, p, 0.2 + i * 0.66, 4.6, [0.28, 0.4, 0.18], liso(T.CANTARIA, 0.03));
  caixa(o, [0, 5, 0], [4.15, 0.22, 4.15], liso(T.CANTARIA, 0.06));
  ameias(o, [0, 5.22, 0], [4.15, 4.15], 0.52, 0.55);
  // Guarita com o telhado azul
  caixa(o, [0, 5.22, 0], [2.3, 0.75, 2.3], tabuas(T.TABUA, { largura: 0.24 }));
  for (const x of [-1.05, 1.05]) for (const z of [-1.05, 1.05]) caixa(o, [x, 5.9, z], [0.16, 0.6, 0.16], liso(T.VIGA));
  quatroAguas(o, { x: [-1.55, 1.55], z: [-1.55, 1.55], y: 6.42, alto: 1.35, recuo: 1.55, pintar: telhas(T.TELHA_AZUL, { semente: 53 }), cumeeira: T.TELHA_AZUL, grossura: 0.12 });
  o.bola([0, 7.84, 0], [0.12, 0.14, 0.12], liso(T.OURO, 0.1));
  pendurar(o, naZ, 2.85, 1.7, 0.72, 1.6, 0.95);
  lampiao(o, naZ, 0.7, 2.1);
  hera(o, naX, [[3.5, 0.4, 0.34], [3.6, 1.05, 0.34], [3.4, 1.7, 0.34], [3.55, 2.35, 0.32], [3.4, 2.95, 0.26]], 41);
  capim(o, [[2.03, 1.4], [-1.2, 2.03], [1.1, 2.03]], 15);
}

/** As folhas do portão: ferro e ouro sobre madeira azul, com o farol no meio. */
function folhasDoPortao(largura: number, altura: number): Recorte {
  const meio = largura / 2;
  const nasce = altura - meio;
  const marca = brasao(meio, 1.35, 3);
  return {
    u: 0,
    v: 0,
    largura,
    altura,
    pintar(u, v, q) {
      const x = Math.abs(u - meio);
      const borda = v > nasce ? meio - Math.hypot(x, v - nasce) : meio - x;
      if (borda < 0) return undefined;
      if (borda < 0.2) return { m: T.OURO, luz: borda < PX ? -0.2 : borda > 0.2 - PX ? -0.16 : 0.02 };
      if (x < PX) return { m: T.BREU };
      const [a, b] = [u - marca.u, v - marca.v];
      const ouro = a >= 0 && b >= 0 && a < marca.largura && b < marca.altura ? marca.pintar(a, b, q) : undefined;
      if (ouro) return ouro;
      if ([0.45, 1.1, 3.25].some((h) => Math.abs(v - h) < 0.11)) return { m: T.FERRO, luz: Math.abs(((x / 0.3) % 1) - 0.5) < 0.16 ? 0.32 : 0.04 };
      if (Math.abs(((x / 0.72) % 1) - 0.5) < 0.05) return { m: T.FERRO, luz: 0.06 };
      return tabuas(T.PANO_AZUL, { largura: 0.24, semente: 5, luz: -0.12 })(u, v, q);
    },
  };
}

export function portaoDaRainha(o: Obra): void {
  const torres = [-4.3, 4.3] as const;
  // O corpo do meio, recuado, com o arco fechado
  const meio = paredes([-3, 3], [-1.5, 1.35]);
  const [largura, altura] = [4, 4.6];
  const folhas = folhasDoPortao(largura, altura);
  const arco: Recorte = {
    u: 1 - 0.42,
    v: 0,
    largura: largura + 0.84,
    altura: altura + 0.42,
    pintar(u, v, q) {
      const dentro = folhas.pintar(u - 0.42, v, q);
      if (dentro) return dentro;
      // Aduelas claras em volta
      const x = u - 0.42 - largura / 2;
      const nasce = altura - largura / 2;
      const r = Math.hypot(x, v - nasce);
      const fora = v > nasce ? r - largura / 2 : Math.abs(x) - largura / 2;
      if (fora > 0.42) return undefined;
      const passo = v > nasce ? (Math.atan2(v - nasce, x) / Math.PI) * 15 : v / 0.42;
      const junta = passo - Math.floor(passo) < 0.1;
      return { m: T.PEDRA_PRIMEVA, luz: junta ? -0.22 : fora > 0.42 - PX || fora < PX ? 0.12 : 0 };
    },
  };
  corpo(o, { x: [-3, 3], z: [-1.5, 1.35], alto: 6.4, faceZ: comRecortes(muro(61), [arco]), faceX: muro(62) });
  caixa(o, [0, 6.1, 0], [6, 0.3, 3.2], liso(T.PEDRA_PRIMEVA, 0.04));
  ameias(o, [0, 6.4, -0.05], [5.6, 3], 0.56, 0.6);
  // A coroa da Rainha, em relevo sobre o arco
  o.placa(em(meio.naZ, [2.2, 5.05, 0.09]), meio.naZ.x, meio.naZ.y, [1.6, 1], (u, v) => {
    const x = Math.abs(u - 0.8);
    const dentes = 0.42 + 0.46 * Math.abs(((x + 0.16) / 0.32) % 1 - 0.5) * 2 * (1 - x * 0.45);
    if (x > 0.66) return undefined;
    if (v < 0.24) return { m: T.OURO, luz: Math.abs(v - 0.12) < 0.05 && Math.abs(((u / 0.22) % 1) - 0.5) < 0.2 ? 0.4 : v > 0.2 ? 0.2 : 0 };
    return v < dentes ? { m: T.OURO, luz: v > dentes - 0.07 ? 0.3 : 0.08 } : undefined;
  }, { vazada: true });
  for (const [i, cx] of torres.entries()) {
    const x = [cx - 1.55, cx + 1.55] as const;
    const z = [-1.8, 1.8] as const;
    const { naX, naZ } = paredes(x, z);
    caixa(o, [cx, 0, 0], [3.4, 0.7, 4], muro(63 + i));
    const pedra = muro(65 + i);
    corpo(o, { x, z, alto: 6.9, faceZ: comRecortes(pedra, [janela(1.2, 4.7, 0.7, 1.2, { arco: true })]), faceX: comRecortes(pedra, [janela(1.45, 2.3, 0.7, 1.2, { arco: true }), janela(1.45, 4.7, 0.7, 1.2, { arco: true })]) });
    for (const p of [naX, naZ]) {
      const quantas = Math.round(p.comprimento / 0.6);
      for (let k = 0; k < quantas; k++) encostar(o, p, 0.24 + (k * (p.comprimento - 0.48)) / (quantas - 1), 6.5, [0.26, 0.4, 0.16], liso(T.CANTARIA, 0.03));
    }
    caixa(o, [cx, 6.9, 0], [3.4, 0.24, 3.9], liso(T.PEDRA_PRIMEVA, 0.04));
    ameias(o, [cx, 7.14, 0], [3.4, 3.9], 0.5, 0.5);
    quatroAguas(o, { x: [cx - 1.3, cx + 1.3], z: [-1.5, 1.5], y: 7.35, alto: 2.15, recuo: 1.3, pintar: telhas(T.TELHA_AZUL, { semente: 68 + i }), cumeeira: T.TELHA_AZUL, grossura: 0.12 });
    o.bola([cx, 9.6, 0], [0.15, 0.2, 0.15], liso(T.OURO, 0.1));
    pendurar(o, naZ, 1.55, 1.35, 1.25, 2.9, 1.75);
    for (const u of [0.42, 2.68]) lampiao(o, { ...naZ, o: [naZ.o[0], 0, 1.95] }, u, 1.55);
  }
  degrau(o, meio.naZ, 3, 4.6, 1);
  hera(o, paredes([2.75, 5.85], [-1.8, 1.8]).naX, [[3.3, 0.4, 0.34], [3.4, 1.05, 0.34], [3.2, 1.75, 0.34], [3.35, 2.4, 0.3], [3.3, 3, 0.26]], 43);
  capim(o, [[-5.2, 2.03], [-3.4, 2.03], [4.9, 2.03], [6.02, 1], [6.02, -1]], 19);
}

