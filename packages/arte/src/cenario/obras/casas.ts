import { aguaAberta, aguaFurtada, caixa, chamine, corpo, telhado } from '../construcao.ts';
import { cachorros, comPeDePedra, degrau, floreira, hera, lampiao, paredes } from '../fachada.ts';
import { liso, type Obra, type Pintor } from '../obra.ts';
import { comRecortes, enxaimel, janela, pedras, porta, reboco, telhas, type Viga } from '../texturas.ts';
import * as T from '../tintas.ts';

// As casas de Halmere: reboco cor de mel, madeira aparente e telhado que abre na beira.

/** Moldura de vigas de um andar: postes nas pontas, travessas e escoras em X onde pedido. */
function armacao(largura: number, y0: number, y1: number, postes: readonly number[], escoras: readonly (readonly [number, number])[] = []): Viga[] {
  return [
    ...escoras.map(([a, b]): Viga => [a, y0 + 0.1, b, y1 - 0.1, 0.13]),
    ...postes.map((u): Viga => [u, y0, u, y1, 0.15]),
    [0.08, y0, 0.08, y1, 0.17],
    [largura - 0.08, y0, largura - 0.08, y1, 0.17],
    [0, y0, largura, y0, 0.17],
    [0, y1, largura, y1, 0.19],
  ];
}

export function casaPequena(o: Obra): void {
  const [x, z] = [[-3, 3], [-2.5, 2.5]] as const;
  const { naX, naZ } = paredes(x, z);
  const perfil = aguaAberta(2.95, 2.95);
  const y = 2.3;
  const parede = reboco(T.REBOCO, { semente: 1 });
  corpo(o, {
    x,
    z,
    alto: 2.6,
    empena: { eixo: 'x', perfil, y },
    faceZ: comPeDePedra(comRecortes(enxaimel(parede, armacao(6, 0.5, 2.5, [2.05, 3.95], [[0.16, 1.98], [5.84, 4.02]])), [
      porta(2.5, 1, 1.78),
      janela(0.65, 1, 0.84, 1.02, { venezianas: T.PANO_VINHO }),
      janela(4.5, 1, 0.84, 1.02, { venezianas: T.PANO_VINHO, semente: 2 }),
    ])),
    faceX: comPeDePedra(comRecortes(enxaimel(parede, [...armacao(5, 0.5, 2.5, [1.7, 3.3]), [1.25, 3.55, 3.75, 3.55, 0.15], [0.6, 2.6, 1.3, 3.5, 0.13], [4.4, 2.6, 3.7, 3.5, 0.13]]), [
      janela(2.05, 1, 0.9, 1.05, { venezianas: T.PANO_VINHO }),
      janela(2.14, 2.72, 0.72, 0.72, { arco: true }),
    ])),
  });
  telhado(o, { centro: [0, 0], eixo: 'x', comprimento: 6.8, perfil, y, pintar: () => telhas(T.TELHA_AZUL, { semente: 1, musgo: T.TELHA_MUSGO }), cumeeira: T.TELHA_AZUL });
  aguaFurtada(o, { x: -1.15, y: 2.95, z: 2.35, para: 'z', m: T.TELHA_AZUL, rosto: comRecortes(reboco(T.REBOCO), [janela(0.28, 0.2, 0.74, 0.78, { arco: true })]) });
  chamine(o, 1.5, -0.7, 3.6, 5.45);
  degrau(o, naZ, 3, 1.3);
  lampiao(o, naZ, 2.1, 2.02);
  floreira(o, naZ, 1.07, 1, 1, 1);
  floreira(o, naZ, 4.92, 1, 1, 2);
  floreira(o, naX, 2.5, 1, 1.05, 3);
}

export function casaPequena2(o: Obra): void {
  const [x, z] = [[-2.5, 2.5], [-3, 3]] as const;
  const { naX, naZ } = paredes(x, z);
  const perfil = aguaAberta(2.95, 3.05);
  const y = 2.3;
  const parede = reboco(T.REBOCO_OCRE, { semente: 4 });
  corpo(o, {
    x,
    z,
    alto: 2.6,
    empena: { eixo: 'z', perfil, y },
    faceX: comPeDePedra(comRecortes(enxaimel(parede, armacao(6, 0.5, 2.5, [1.9, 3.8], [[5.84, 3.9]])), [
      porta(2.35, 1, 1.78, { m: T.PANO_AZUL }),
      janela(0.6, 1, 0.84, 1.02, { venezianas: T.PANO_VERDE }),
      janela(4.4, 1, 0.84, 1.02, { venezianas: T.PANO_VERDE }),
    ])),
    faceZ: comPeDePedra(comRecortes(enxaimel(parede, [...armacao(5, 0.5, 2.5, []), [1.2, 3.55, 3.8, 3.55, 0.15], [2.5, 3.6, 2.5, 4.9, 0.14], [1.3, 3.6, 2.4, 4.6, 0.12], [3.7, 3.6, 2.6, 4.6, 0.12]]), [
      janela(0.75, 1, 0.84, 1.1, { venezianas: T.PANO_VERDE }),
      janela(3.2, 1, 0.84, 1.1, { venezianas: T.PANO_VERDE, semente: 3 }),
      janela(2.1, 2.66, 0.8, 0.78, { vidros: [2, 1] }),
    ])),
  });
  telhado(o, { centro: [0, 0], eixo: 'z', comprimento: 6.8, perfil, y, pintar: () => telhas(T.TELHA_VINHO, { semente: 6, musgo: T.TELHA_MUSGO }), cumeeira: T.TELHA_VINHO });
  aguaFurtada(o, { x: 2.35, y: 2.95, z: -1.3, para: 'x', m: T.TELHA_VINHO, rosto: comRecortes(reboco(T.REBOCO_OCRE), [janela(0.28, 0.2, 0.74, 0.78, { arco: true })]) });
  chamine(o, -0.9, -1.6, 3.6, 5.5);
  degrau(o, naX, 2.85, 1.3);
  lampiao(o, naX, 3.72, 2.02);
  floreira(o, naZ, 1.17, 1, 1, 4);
  floreira(o, naZ, 3.62, 1, 1, 5);
  hera(o, naZ, [[0.12, 0.3, 0.3], [0.2, 0.8, 0.34], [0.12, 1.4, 0.3], [0.3, 1.95, 0.34], [0.75, 2.38, 0.3], [1.25, 2.5, 0.22]], 3);
  hera(o, naX, [[5.8, 0.3, 0.3], [5.7, 0.9, 0.26], [5.85, 1.4, 0.24]], 5);
}

export function casaGrande(o: Obra): void {
  const [x, z] = [[-4.5, 4.5], [-3.5, 3.5]] as const;
  const terreo = paredes(x, z);
  const [x2, z2] = [[-4.5, 4.7], [-3.5, 3.7]] as const;
  const alto = paredes(x2, z2, 2.7);
  const pedra = pedras(T.CANTARIA, { semente: 3, fiada: 0.3, menor: 0.4, maior: 0.8, musgo: T.FOLHA_VERDE });
  corpo(o, {
    x,
    z,
    alto: 2.7,
    faceZ: comRecortes(pedra, [
      porta(5.5, 1.5, 2, { dupla: true, m: T.VIGA, batente: T.PEDRA_PRIMEVA }),
      janela(0.9, 0.95, 1, 1.15, { arco: true, caixilho: T.VIGA }),
      janela(2.9, 0.95, 1, 1.15, { arco: true, caixilho: T.VIGA }),
    ]),
    faceX: comRecortes(pedra, [janela(1.2, 0.95, 1, 1.15, { arco: true }), janela(4.7, 0.95, 1, 1.15, { arco: true })]),
  });
  const parede = reboco(T.REBOCO, { semente: 7 });
  const perfil = aguaAberta(4, 3.5);
  const y = 4.95;
  corpo(o, {
    x: x2,
    z: z2,
    y: 2.7,
    alto: 2.5,
    empena: { eixo: 'x', perfil, y },
    faceZ: comRecortes(enxaimel(parede, armacao(9.2, 0.08, 2.35, [1.55, 3.05, 4.6, 7.9], [[0.16, 1.5], [4.52, 3.12]])), [
      janela(1.85, 0.7, 0.9, 1.15, { venezianas: T.PANO_AZUL }),
    ]),
    faceX: comRecortes(enxaimel(parede, [...armacao(7.2, 0.08, 2.35, [2.4, 4.8], [[0.16, 2.3], [7.04, 4.9]]), [1.5, 3.5, 5.7, 3.5, 0.15], [3.6, 3.5, 3.6, 5.4, 0.14], [0.9, 2.4, 1.9, 3.5, 0.13], [6.3, 2.4, 5.3, 3.5, 0.13]]), [
      janela(3.1, 0.7, 1, 1.15, { venezianas: T.PANO_AZUL }),
      janela(2.6, 2.55, 0.8, 0.8, { arco: true }),
      janela(3.85, 2.55, 0.8, 0.8, { arco: true }),
    ]),
  });
  cachorros(o, terreo.naZ, 2.72, 0.24);
  cachorros(o, terreo.naX, 2.72, 0.24);
  telhado(o, { centro: [0.1, 0.1], eixo: 'x', comprimento: 9.9, perfil, y, pintar: () => telhas(T.TELHA_VINHO, { semente: 11, musgo: T.TELHA_MUSGO }), cumeeira: T.TELHA_VINHO, falta: ([a, , b]) => a > 0.15 && a < 3.85 && b > 3.5 });
  // A frente com empena própria, sobre a porta
  const deFrente = aguaAberta(2.05, 2.5);
  corpo(o, {
    x: [0.35, 3.65],
    z: [0, 3.95],
    y: 2.7,
    alto: 2.6,
    empena: { eixo: 'z', perfil: deFrente, y: 5 },
    faceZ: comRecortes(enxaimel(reboco(T.REBOCO_ROSADO, { semente: 2 }), [...armacao(3.3, 0.08, 2.4, []), [0.8, 3.2, 2.5, 3.2, 0.13], [1.65, 3.2, 1.65, 4.6, 0.13]]), [
      janela(0.85, 0.6, 1.6, 1.4, { vidros: [4, 2], venezianas: T.PANO_AZUL }),
      janela(1.32, 2.5, 0.66, 0.66, { arco: true }),
    ]),
    faceX: reboco(T.REBOCO_ROSADO),
  });
  telhado(o, { centro: [2, 1.9], eixo: 'z', comprimento: 4.8, perfil: deFrente, y: 5, pintar: () => telhas(T.TELHA_VINHO, { semente: 15 }), cumeeira: T.TELHA_VINHO });
  aguaFurtada(o, { x: -2.3, y: 5.6, z: 3.05, para: 'z', m: T.TELHA_VINHO, rosto: comRecortes(reboco(T.REBOCO), [janela(0.28, 0.2, 0.74, 0.78, { arco: true })]) });
  chamine(o, -3.2, -0.6, 6.4, 8.55, T.CANTARIA, 0.75);
  degrau(o, terreo.naZ, 6.25, 2, 2);
  lampiao(o, terreo.naZ, 5.05, 2);
  lampiao(o, terreo.naZ, 7.5, 2);
  floreira(o, alto.naZ, 2.3, 0.7, 1.1, 6);
  floreira(o, paredes([0.35, 3.65], [0, 3.95], 2.7).naZ, 1.65, 0.6, 1.8, 7);
  floreira(o, alto.naX, 3.6, 0.7, 1.15, 8);
  hera(o, terreo.naZ, [[0.2, 0.3, 0.34], [0.3, 0.9, 0.36], [0.2, 1.5, 0.32], [0.4, 2.1, 0.34], [0.9, 2.35, 0.24]], 9);
  hera(o, terreo.naX, [[6.7, 0.3, 0.34], [6.8, 0.95, 0.32], [6.7, 1.6, 0.3]], 12);
}

export function sobrado(o: Obra): void {
  const [x, z] = [[-3.5, 3.1], [-3.5, 3.1]] as const;
  // A torrinha da quina: o telhado da casa para onde ela começa
  const [cx, cz, r] = [2.15, 2.15, 1.32];
  const terreo = paredes(x, z);
  const pedra = pedras(T.CANTARIA, { semente: 9, fiada: 0.3, menor: 0.4, maior: 0.75, musgo: T.FOLHA_VERDE });
  const parede = reboco(T.REBOCO_ROSADO, { semente: 8 });
  corpo(o, {
    x,
    z,
    alto: 2.6,
    faceZ: comRecortes(pedra, [porta(2.5, 1.1, 1.8, { m: T.PANO_AZUL }), janela(0.7, 0.95, 0.95, 1.1, { arco: true })]),
    faceX: comRecortes(pedra, [janela(2.9, 0.95, 0.95, 1.1, { arco: true }), janela(4.8, 0.95, 0.95, 1.1, { arco: true })]),
  });
  const perfil = aguaAberta(3.85, 3.3);
  corpo(o, {
    x,
    z,
    y: 2.6,
    alto: 2.5,
    empena: { eixo: 'x', perfil, y: 4.8 },
    faceZ: comRecortes(enxaimel(parede, armacao(6.6, 0.08, 2.3, [2, 4.1], [[0.16, 1.9]])), [janela(2.6, 0.7, 0.9, 1.15, { venezianas: T.PANO_VERDE })]),
    faceX: comRecortes(enxaimel(parede, [...armacao(6.6, 0.08, 2.3, [2.4, 4.4], [[6.44, 4.5]]), [1.6, 3.4, 5, 3.4, 0.15], [3.3, 3.4, 3.3, 5.2, 0.14]]), [
      janela(2.95, 0.7, 0.9, 1.15, { venezianas: T.PANO_VERDE }),
      janela(2.9, 2.5, 0.8, 0.8, { arco: true }),
    ]),
  });
  telhado(o, { centro: [-0.2, -0.2], eixo: 'x', comprimento: 7.3, perfil, y: 4.8, pintar: () => telhas(T.TELHA_AZUL, { semente: 21, musgo: T.TELHA_MUSGO }), cumeeira: T.TELHA_AZUL, falta: ([a, , b]) => a > cx - r && b > cz - 0.15 });
  const volta = (raio: number, angulos: readonly number[], v: number, l: number, a: number, fundo: Pintor, arco = true): Pintor =>
    comRecortes(fundo, angulos.map((g) => janela(g * raio - l / 2, v, l, a, { arco, vidros: [2, 2] })));
  o.tronco([cx, 0, cz], 2.6, r, r, volta(r, [0.15, 1.42], 0.95, 0.8, 1.15, pedra));
  o.tronco([cx, 2.55, cz], 0.18, r + 0.12, r + 0.12, liso(T.VIGA, 0.06));
  const altoDaTorre = enxaimel(parede, [[-3, 0.06, 5, 0.06, 0.15], [-3, 3.1, 5, 3.1, 0.19], [-3, 1.5, 5, 1.5, 0.001], ...[-1.9, -0.62, 0.62, 1.55, 2.6, 3.6].map((u): Viga => [u * r * 0.98, 0, u * r * 0.98, 3.2, 0.14])]);
  o.tronco([cx, 2.72, cz], 3.2, r + 0.05, r + 0.05, volta(r + 0.05, [0, 1.09, 2.05], 0.7, 0.78, 1.3, altoDaTorre));
  o.tronco([cx, 5.78, cz], 0.14, r + 0.42, r + 0.42, liso(T.VIGA, 0.06));
  const cone = telhas(T.TELHA_AZUL, { semente: 24, largura: 0.3 });
  o.junto(() => {
    o.tronco([cx, 5.9, cz], 0.6, r + 0.45, r - 0.08, (u, v, q) => cone(u, 3.1 - v, q));
    o.tronco([cx, 6.5, cz], 2.1, r - 0.08, 0.05, (u, v, q) => cone(u, 2.5 - v * 1.15, q));
  });
  o.barra([cx, 8.5, cz], [cx, 8.72, cz], 0.045, liso(T.OURO));
  o.bola([cx, 8.76, cz], [0.13, 0.13, 0.13], liso(T.OURO, 0.1));
  aguaFurtada(o, { x: -1.7, y: 5.45, z: 2.6, para: 'z', m: T.TELHA_AZUL, rosto: comRecortes(parede, [janela(0.28, 0.2, 0.74, 0.78, { arco: true })]) });
  chamine(o, -2.1, -1.2, 6.2, 8.5);
  degrau(o, terreo.naZ, 3.05, 1.4, 2);
  lampiao(o, terreo.naZ, 2.1, 2.1);
  floreira(o, paredes(x, z, 2.6).naZ, 3.05, 0.7, 1.1, 11);
  floreira(o, paredes(x, z, 2.6).naX, 3.4, 0.7, 1.1, 12);
  hera(o, terreo.naX, [[6.3, 0.3, 0.34], [6.4, 0.9, 0.34], [6.2, 1.6, 0.34], [6.4, 2.3, 0.36], [6.2, 3, 0.3], [6.35, 3.6, 0.26]], 14);
  caixa(o, [-2.95, 0, 3.3], [0.5, 0.35, 0.34], liso(T.TELHA_VINHO));
  hera(o, { ...terreo.naZ, o: [-3.5, 0, 3.24] }, [[0.55, 0.48, 0.24]], 17);
}
