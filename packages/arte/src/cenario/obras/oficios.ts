import { acaso } from '../../material.ts';
import { base, em, tombar, type V3 } from '../../vetores.ts';
import { puxado, quatroAguas } from '../cobertura.ts';
import { bigorna } from '../coisasDaCidade.ts';
import { aguaAberta, aguaFurtada, aguaReta, caixa, chamine, corpo, telhado } from '../construcao.ts';
import { comPeDePedra, degrau, encostar, floreira, hera, lampiao, lenha, paredes, placaPendurada } from '../fachada.ts';
import { liso, type Obra, type Pintor } from '../obra.ts';
import { barril, brasao, caixote, estandarte, labareda, pousar } from '../pecas.ts';
import { comRecortes, enxaimel, janela, pedras, porta, PX, reboco, tabuas, telhas, type Recorte } from '../texturas.ts';
import * as T from '../tintas.ts';

// Onde a cidade trabalha: a forja da Gorete, o Salão dos Andarilhos e o banco.

export function oficina(o: Obra): void {
  // À esquerda a casa de pedra; à direita, o puxado aberto com a fornalha
  const [x, z] = [[-4, 1.1], [-3, 3]] as const;
  const { naZ } = paredes(x, z);
  const pedra = pedras(T.PEDRA_ESCURA, { semente: 4, fiada: 0.3, menor: 0.4, maior: 0.8, luz: 0.05 });
  const perfil = aguaAberta(2.98, 2.8);
  corpo(o, {
    x,
    z,
    alto: 3,
    empena: { eixo: 'z', perfil, y: 2.75 },
    faceZ: comRecortes(enxaimel(pedra, [[0, 2.9, 5.1, 2.9, 0.19], [1.2, 4.05, 3.9, 4.05, 0.15], [2.55, 2.9, 2.55, 5.3, 0.15], [0.9, 2.95, 1.75, 4, 0.13], [4.2, 2.95, 3.35, 4, 0.13]]), [
      porta(3, 1.1, 1.85, { batente: T.CANTARIA }),
      janela(0.85, 0.95, 1.3, 1.15, { vidros: [3, 2], venezianas: T.PANO_OCRE }),
      janela(1.5, 3.1, 0.66, 0.72),
      janela(2.95, 3.1, 0.66, 0.72),
    ]),
    faceX: pedra,
  });
  telhado(o, { centro: [-1.45, 0], eixo: 'z', comprimento: 6.8, perfil, y: 2.75, pintar: () => telhas(T.ARDOSIA, { semente: 5, musgo: T.TELHA_MUSGO }), cumeeira: T.ARDOSIA });
  // Chaminé larga da forja, que atravessa o puxado
  caixa(o, [1.75, 0, -1.75], [1.5, 4.1, 1.7], pedras(T.CANTARIA, { semente: 7, fiada: 0.28, menor: 0.36, maior: 0.7 }));
  chamine(o, 1.75, -1.75, 4.1, 6.55, T.CANTARIA, 1);
  caixa(o, [1.75, 4.1, -1.75], [1.3, 0.16, 1.5], liso(T.CANTARIA, 0.08));
  // A fornalha acesa, virada para +z
  o.placa([1.15, 0.72, -0.88], [1, 0, 0], [0, 1, 0], [1.2, 1.05], (u, v) => {
    const d = Math.hypot((u - 0.6) / 0.6, Math.max(0, v - 0.45) / 0.6);
    if (d > 1) return undefined;
    return d > 0.84 ? { m: T.BREU } : { m: T.VIDRO, aceso: true, luz: 0.62 - d * 0.4 - v * 0.22 };
  }, { vazada: true });
  caixa(o, [1.75, 0, -0.5], [1.6, 0.72, 0.8], pedras(T.CANTARIA, { semente: 9, fiada: 0.24, menor: 0.3, maior: 0.5 }));
  for (let i = 0; i < 14; i++) o.bola([1.2 + acaso(i, 1) * 1.1, 0.74, -0.76 + acaso(i, 2) * 0.5], [0.09, 0.07, 0.09], () => (acaso(i, 3) > 0.4 ? { m: T.FOGO, aceso: true, luz: 0.2 + acaso(i, 4) * 0.5 } : { m: T.BREU, luz: 0.2 }));
  labareda(o, [1.72, 0.76, -0.45], 0.5, 0.85, 0.3);
  const chao = tabuas(T.PEDRA_ESCURA, { largura: 0.5, semente: 2, luz: -0.06 });
  caixa(o, [2.55, 0, 0], [2.9, 0.08, 6], chao);
  for (const [a, b] of [[3.85, 0.1], [3.85, -2.85], [1.32, 0.1]] as const) {
    caixa(o, [a, 0.08, b], [0.19, 2.35, 0.19], tabuas(T.VIGA, { largura: 0.3 }));
    caixa(o, [a, 0, b], [0.34, 0.2, 0.34], liso(T.CANTARIA));
  }
  // O puxado cobre só a fornalha: a bigorna fica a céu aberto
  puxado(o, [1.02, 4.4], [-3.35, 0.45], [3.6, 2.55], telhas(T.ARDOSIA, { semente: 9, musgo: T.TELHA_MUSGO }));
  pousar(o, [2.85, 0.08, 1.75], () => bigorna(o, 0));
  barril(o, [3.55, 0.08, 0.72], 0.33, 0.8, T.TABUA);
  // Ferramentas na parede
  const naParede = { ...base([1.12, 0, 2.9]), x: [0, 0, -1] as V3, z: [1, 0, 0] as V3, comprimento: 6 };
  encostar(o, naParede, 1.4, 1.62, [1.5, 0.12, 0.08], liso(T.TABUA, 0.05));
  for (const [i, u] of [0.85, 1.25, 1.65, 2].entries()) {
    o.barra(em(naParede, [u, 1.55, 0.1]), em(naParede, [u, 0.95, 0.1]), 0.03, liso(T.TABUA, 0.16));
    encostar(o, naParede, u, i % 2 ? 0.86 : 1.44, [0.24, 0.14, 0.14], liso(T.FERRO, 0.2));
  }
  // Espadas em um cesto e escudo na porta
  o.tronco([1.5, 0.08, 2.55], 0.55, 0.2, 0.25, tabuas(T.TABUA, { largura: 0.09 }));
  for (const [i, s] of [-0.1, 0.02, 0.13].entries()) {
    const pe: V3 = [1.5 + s, 0.5, 2.55 - s * 0.5];
    const b = tombar(base(pe), -s * 1.4);
    o.barra(pe, em(b, [0, 0.72, 0]), 0.028, liso(T.FERRO, 0.35));
    o.barra(em(b, [-0.11, 0.72, 0]), em(b, [0.11, 0.72, 0]), 0.026, liso(T.OURO));
    o.barra(em(b, [0, 0.72, 0]), em(b, [0, 0.92, 0]), 0.03, liso([T.PANO_VINHO, T.PANO_AZUL, T.COURO][i]!));
  }
  placaPendurada(o, naZ, 2.65, 2.62, (a, b) => {
    // Martelo e bigorna
    const martelo = (Math.abs(a - b * 0.5) < 0.035 && b > -0.2 && b < 0.1) || (Math.abs(b - 0.13) < 0.06 && Math.abs(a - 0.06) < 0.15);
    return martelo ? { m: T.FERRO, luz: 0.34 } : undefined;
  });
  degrau(o, naZ, 3.55, 1.5);
  lampiao(o, naZ, 4.6, 2.1);
  lenha(o, naZ, 0.62, 0.95, 3);
  caixote(o, { ...base([-1.95, 0.26, 3.24]) }, [0.3, 0.26, 0.22], T.TABUA, 3);
}

/** Escudo azul com o brasão, para o alto de uma porta. */
function escudoDaCasa(u: number, v: number): Recorte {
  const [largura, altura] = [1, 1.02];
  const marca = brasao(largura / 2, 0.19, 1.5);
  return {
    u: u - largura / 2,
    v,
    largura,
    altura,
    pintar(a, b, q) {
      // Reto em cima e em ponta embaixo
      const meia = b > 0.45 ? 0.5 : 0.5 * Math.sqrt(1 - ((0.45 - b) / 0.45) ** 2);
      const borda = Math.min(meia - Math.abs(a - 0.5), altura - b);
      if (borda < 0) return undefined;
      if (borda < 0.07) return { m: T.OURO, luz: 0.04 };
      const [x, y] = [a - marca.u, b - marca.v];
      const ouro = x >= 0 && y >= 0 && x < marca.largura && y < marca.altura ? marca.pintar(x, y, q) : undefined;
      return ouro ?? { m: T.PANO_AZUL, luz: -0.08 };
    },
  };
}

export function salao(o: Obra): void {
  const [x, z] = [[-5, 5], [-4, 4]] as const;
  const { naX, naZ } = paredes(x, z);
  const perfil = aguaAberta(4.45, 5.1);
  const y = 3;
  const parede = reboco(T.REBOCO, { semente: 21 });
  const grande = (u: number, v: number, s = 0) => janela(u, v, 1, 1.55, { arco: true, vidros: [2, 3], semente: s });
  corpo(o, {
    x,
    z,
    alto: 3.35,
    empena: { eixo: 'x', perfil, y },
    faceZ: comPeDePedra(comRecortes(enxaimel(parede, [[0.1, 0.5, 0.1, 3.3, 0.22], [9.9, 0.5, 9.9, 3.3, 0.22], [0, 3.2, 10, 3.2, 0.22], [1.95, 0.6, 1.95, 3.2, 0.18], [8.05, 0.6, 8.05, 3.2, 0.18]]), [grande(0.6, 1), grande(2.1, 1, 1), grande(6.9, 1, 2), grande(8.45, 1, 3)]), 0.6),
    faceX: comPeDePedra(comRecortes(enxaimel(parede, [[0.1, 0.5, 0.1, 3.3, 0.22], [7.9, 0.5, 7.9, 3.3, 0.22], [0, 3.2, 8, 3.2, 0.22], [1.5, 4.85, 6.5, 4.85, 0.17], [4, 4.9, 4, 7.6, 0.17], [2.4, 4.9, 3.9, 6.6, 0.14], [5.6, 4.9, 4.1, 6.6, 0.14], [2.3, 0.6, 2.3, 3.2, 0.18], [5.7, 0.6, 5.7, 3.2, 0.18]]), [
      grande(0.85, 1),
      grande(3.5, 1, 1),
      grande(6.15, 1, 2),
      janela(2.15, 3.45, 0.85, 1.05, { arco: true }),
      janela(5, 3.45, 0.85, 1.05, { arco: true }),
    ]), 0.6),
  });
  telhado(o, { centro: [0, 0], eixo: 'x', comprimento: 10.95, perfil, y, pintar: () => telhas(T.TELHA_AZUL, { semente: 31, musgo: T.TELHA_MUSGO }), cumeeira: T.OURO, grossura: 0.2, falta: ([a, , b]) => Math.abs(a) < 1.75 && b > 3.9 });
  // As pontas das empenas cruzam no alto, com remate dourado
  for (const s of [-1, 1]) {
    o.barra([5.44, 7.75, s * 0.35], [5.44, 8.72, -s * 0.42], 0.085, liso(T.VIGA, 0.12));
    o.bola([5.44, 8.74, -s * 0.44], [0.12, 0.12, 0.12], liso(T.OURO, 0.1));
  }
  // O alpendre da entrada, com a porta dupla
  const frente = aguaAberta(1.95, 2.3);
  corpo(o, {
    x: [-1.5, 1.5],
    z: [1, 4.25],
    alto: 3.1,
    empena: { eixo: 'z', perfil: frente, y: 3.15 },
    faceZ: comPeDePedra(comRecortes(enxaimel(parede, [[0.09, 0.5, 0.09, 3.3, 0.2], [2.91, 0.5, 2.91, 3.3, 0.2], [0, 3.2, 3, 3.2, 0.2]]), [
      porta(0.65, 1.7, 2.2, { dupla: true, batente: T.PEDRA_PRIMEVA, m: T.PANO_AZUL }),
      escudoDaCasa(1.5, 3.36),
    ]), 0.6),
    faceX: comPeDePedra(parede, 0.6),
  });
  telhado(o, { centro: [0, 2.6], eixo: 'z', comprimento: 3.8, perfil: frente, y: 3.15, pintar: () => telhas(T.TELHA_AZUL, { semente: 36 }), cumeeira: T.OURO, grossura: 0.16 });
  degrau(o, { ...naZ, o: [-5, 0, 4.25] }, 5, 2.1, 1);
  // Estandarte na face da rua de trás
  o.placa(em(naX, [3.55, 5.05, 0.05]), naX.x, naX.y, [0.9, 1.75], estandarte(0.9, 1.75, T.PANO_VINHO, 1.1), { vazada: true });
  o.barra(em(naX, [3.45, 6.8, 0.08]), em(naX, [4.55, 6.8, 0.08]), 0.04, liso(T.OURO));
  aguaFurtada(o, { x: -3.3, y: 4, z: 3.45, para: 'z', m: T.TELHA_AZUL, largura: 1.4, rosto: comRecortes(parede, [janela(0.32, 0.18, 0.76, 0.8, { arco: true })]) });
  aguaFurtada(o, { x: 3.3, y: 4, z: 3.45, para: 'z', m: T.TELHA_AZUL, largura: 1.4, rosto: comRecortes(parede, [janela(0.32, 0.18, 0.76, 0.8, { arco: true })]) });
  chamine(o, -3.2, -1.2, 6.2, 8.5, T.CANTARIA, 0.8);
  chamine(o, 2.6, -1.4, 6.2, 8.4, T.CANTARIA, 0.7);
  // Bandeirolas entre a porta e as pontas
  for (const [de, ate] of [[0.1, 3.5], [6.5, 9.9]] as const) bandeirolas(o, em(naZ, [de, 2.98, 0.34]), em(naZ, [ate, 2.98, 0.34]), 9);
  placaPendurada(o, naX, 2.9, 2.9, (a, b) => {
    // Caneca e bota: comida e estrada
    const caneca = (Math.abs(a) < 0.12 && Math.abs(b + 0.02) < 0.14) || Math.abs(Math.hypot(a - 0.14, b) - 0.08) < 0.025;
    return caneca ? { m: T.OURO, luz: b > 0.07 ? 0.36 : 0.08 } : undefined;
  }, 0.74, 0.62);
  lampiao(o, { ...naZ, o: [-5, 0, 4.25] }, 3.78, 2.25);
  lampiao(o, { ...naZ, o: [-5, 0, 4.25] }, 6.22, 2.25);
  floreira(o, naX, 4, 1, 1.15, 21);
  floreira(o, naX, 1.35, 1, 1.15, 23);
  barril(o, [-4.55, 0, 4.24], 0.29, 0.8);
  barril(o, [4.55, 0, 4.24], 0.29, 0.8);
  hera(o, naX, [[7.8, 0.3, 0.36], [7.7, 1, 0.36], [7.85, 1.7, 0.34], [7.6, 2.4, 0.34], [7.3, 3, 0.28]], 25);
}

/** Barbante com triângulos de pano. */
function bandeirolas(o: Obra, a: V3, b: V3, quantas: number): void {
  const ponto = (f: number): V3 => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f - Math.sin(f * Math.PI) * 0.34, a[2] + (b[2] - a[2]) * f];
  const cores = [T.PANO_VINHO, T.PANO_CREME, T.PANO_OCRE, T.PANO_AZUL];
  o.junto(() => {
    for (let i = 0; i < quantas; i++) {
      const [p, q] = [ponto(i / quantas), ponto((i + 1) / quantas)];
      o.barra(p, q, 0.016, liso(T.VIGA));
      o.placa([p[0] + 0.04, (p[1] + q[1]) / 2 - 0.3, p[2]], [1, 0, 0], [0, 1, 0], [[0, 0.3], [0.3, 0.3], [0.15, 0]], liso(cores[i % 4]!, 0.05));
    }
  });
}

export function banco(o: Obra): void {
  const [x, z] = [[-3.5, 3.5], [-3, 3]] as const;
  const { naZ } = paredes(x, z);
  const pedra = pedras(T.CANTARIA, { fiada: 0.44, menor: 0.7, maior: 1.1, semente: 41, luz: 0.05, variacao: 0.12 });
  /** Janela funda, com grade de ferro. */
  const gradeada = (u: number, v: number): ReturnType<typeof janela> => {
    const j = janela(u, v, 0.85, 1.35, { arco: true, caixilho: T.PEDRA_PRIMEVA, vidros: [1, 1] });
    return { ...j, pintar: (a, b, q) => {
      const pingo = j.pintar(a, b, q);
      const ferro = pingo?.aceso && (Math.abs((a / 0.17) % 1 - 0.5) > 0.37 || Math.abs((b / 0.45) % 1 - 0.5) > 0.44);
      return ferro ? { m: T.FERRO, luz: 0 } : pingo;
    } };
  };
  const cofre: ReturnType<typeof janela> = {
    u: 2.55,
    v: 0.3,
    largura: 1.9,
    altura: 2.35,
    pintar(u, v) {
      const [a, b] = [u - 0.95, v - 1.05];
      if (Math.min(u, 1.9 - u, 2.35 - v) < 0.16) return { m: T.PEDRA_PRIMEVA, luz: Math.min(u, 1.9 - u, 2.35 - v) < PX ? -0.1 : 0.06 };
      const d = Math.hypot(a, b);
      // O volante no meio da porta de ferro
      if (d < 0.1) return { m: T.OURO, luz: 0.2 };
      if (Math.abs(d - 0.34) < 0.04) return { m: T.OURO, luz: 0.06 };
      const raio = (Math.atan2(b, a) / Math.PI) * 3 + 6;
      if (d < 0.46 && Math.abs(raio - Math.round(raio)) * d < 0.045) return { m: T.OURO, luz: 0 };
      if (Math.min(u - 0.16, 1.74 - u, 2.19 - v, v) < 0.1) return { m: T.FERRO, luz: ((u + v) / 0.22) % 1 < 0.3 ? 0.3 : 0.1 };
      return { m: T.FERRO, luz: Math.abs(a) < PX * 0.5 ? -0.2 : 0.02 };
    },
  };
  caixa(o, [0, 0, 0], [7, 0.3, 6], liso(T.CANTARIA, 0.05));
  corpo(o, {
    x: [-3.35, 3.35],
    z: [-2.85, 2.85],
    y: 0.3,
    alto: 3.9,
    faceZ: comRecortes(pedra, [{ ...cofre, u: 2.4, v: 0 }, gradeada(0.85, 1), gradeada(5, 1)]),
    faceX: comRecortes(pedra, [gradeada(0.8, 1), gradeada(2.42, 1), gradeada(4.05, 1)]),
  });
  // Cunhais e cornija
  for (const [a, b] of [[-3.35, 2.85], [3.35, 2.85], [3.35, -2.85]] as const) caixa(o, [a, 0.3, b], [0.5, 3.9, 0.5], pedras(T.PEDRA_PRIMEVA, { fiada: 0.39, menor: 0.5, maior: 0.5, semente: 3, luz: -0.03 }));
  caixa(o, [0, 4.2, 0], [7.3, 0.2, 6.3], liso(T.PEDRA_PRIMEVA, 0.02));
  const dentes: Pintor = (u) => ({ m: T.CANTARIA, luz: (u / 0.3) % 1 < 0.45 ? -0.2 : 0.06 });
  caixa(o, [0, 4, 0], [7, 0.2, 6], dentes);
  quatroAguas(o, { x: [-3.85, 3.85], z: [-3.35, 3.35], y: 4.52, alto: 1.95, recuo: 2.5, pintar: telhas(T.TELHA_VINHO, { semente: 44 }), cumeeira: T.TELHA_VINHO, beira: T.PEDRA_PRIMEVA });
  // Frontão sobre a porta, com a moeda
  for (const u of [1.9, 5.1]) {
    const c = em(naZ, [u, 0, -0.02]);
    o.tronco([c[0], 0.3, c[2]], 2.85, 0.21, 0.17, (a) => ({ m: T.PEDRA_PRIMEVA, luz: Math.abs(((a / 0.11) % 1 + 1) % 1 - 0.5) < 0.2 ? -0.08 : 0.05 }));
    caixa(o, [c[0], 0.3, c[2]], [0.5, 0.18, 0.46], liso(T.PEDRA_PRIMEVA));
    caixa(o, [c[0], 3.1, c[2]], [0.5, 0.16, 0.46], liso(T.PEDRA_PRIMEVA, 0.05));
  }
  const empena = aguaReta(2, 1.05);
  caixa(o, [0, 3.26, 2.98], [3.9, 0.3, 0.5], liso(T.PEDRA_PRIMEVA, 0.02));
  corpo(o, { x: [-1.9, 1.9], z: [1, 3.2], y: 3.56, alto: 0.1, empena: { eixo: 'z', perfil: empena, y: 3.56 }, faceX: liso(T.PEDRA_PRIMEVA), faceZ: (u, v) => {
    const d = Math.hypot(u - 1.9, v - 0.45);
    if (d < 0.3) return { m: T.OURO, luz: d > 0.24 ? -0.08 : Math.abs(u - 1.9) < 0.05 || Math.abs(v - 0.45) < 0.04 ? 0.32 : 0.1 };
    return { m: T.PEDRA_PRIMEVA, luz: -0.06 };
  } });
  telhado(o, { centro: [0, 2.1], eixo: 'z', comprimento: 2.7, perfil: empena, y: 3.56, pintar: () => telhas(T.TELHA_VINHO, { semente: 47 }), beira: T.PEDRA_PRIMEVA, cumeeira: T.TELHA_VINHO, grossura: 0.13 });
  degrau(o, { ...naZ, o: [-3.5, 0, 3] }, 3.5, 2.5, 1);
  lampiao(o, { ...naZ, o: [-3.5, 0.3, 2.85] }, 1.55, 2);
  lampiao(o, { ...naZ, o: [-3.5, 0.3, 2.85] }, 5.42, 2);
}
