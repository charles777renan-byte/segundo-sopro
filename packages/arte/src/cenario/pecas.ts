import { CIMA, DIREITA } from '../desenhar.ts';
import { acaso, type Material } from '../material.ts';
import { ruido } from '../ruido.ts';
import { base, em, mover, som, vez, type Base, type V3 } from '../vetores.ts';
import { liso, type Obra, type Pintor } from './obra.ts';
import { PX, PY, tabuas, type Recorte } from './texturas.ts';
import { AGUA_CLARA, CERA, FERRO, FOGO, FOLHA_VERDE, OURO, PANO_AZUL, TABUA, VIGA } from './tintas.ts';

// Peças pequenas, usadas nos objetos e nos prédios.

/** Barril de pé, mais largo no meio. */
export function barril(o: Obra, [x, y, z]: V3, raio = 0.34, alto = 0.92, m: Material = TABUA, semente = 0): void {
  const gomos = 4;
  const r = (k: number) => raio * (0.82 + 0.2 * Math.sin(Math.PI * (0.1 + 0.8 * (k / gomos))));
  o.junto(() => {
    for (let k = 0; k < gomos; k++) {
      const h = alto / gomos;
      o.tronco([x, y + k * h, z], h, r(k), r(k + 1), (u, v) => {
        const sobe = k * h + v;
        const arco = [0.12, 0.34, 0.66, 0.88].some((a) => Math.abs(sobe - a * alto) < 0.034);
        if (arco) return { m: FERRO, luz: 0.06 };
        const ripa = (u / r(k)) * 2.6 + 20;
        return { m, luz: (ripa % 1 < 0.2 ? -0.2 : 0) + (acaso(Math.floor(ripa), 1, semente) - 0.5) * 0.16 };
      });
    }
    o.disco([x, y + alto - 0.03, z], r(gomos) - 0.02, (u, v) => (Math.hypot(u, v) > r(gomos) - 0.07 ? { m, luz: 0.1 } : tabuas(m, { largura: 0.15, luz: -0.12 })(u + 3, v + 3, { p: [0, 0, 0], px: 0, py: 0 })));
  });
}

/** Caixote de tábuas com moldura e uma travessa. */
export function caixote(o: Obra, b: Base, [x, y, z]: V3, m: Material = TABUA, semente = 0): void {
  const face = (largo: number, alto: number, qual: number): Pintor => (u, v, toque) => {
    const borda = Math.min(u, largo - u, v, alto - v);
    if (borda < 0.1) return { m, luz: borda < PX ? -0.06 : borda > 0.1 - PX ? -0.24 : 0.12 };
    const torta = Math.abs((v - 0.1) * (largo - 0.2) - (u - 0.1) * (alto - 0.2)) / Math.hypot(largo, alto);
    if (qual < 2 && torta < 0.06) return { m, luz: torta > 0.06 - PX * 0.7 ? -0.14 : 0.06 };
    return tabuas(m, { largura: 0.15, deitadas: qual < 2, semente: semente + qual, luz: -0.1 })(u, v, toque);
  };
  o.bloco(b, [x, y, z], { z: face(2 * x, 2 * y, 0), x: face(2 * z, 2 * y, 1), topo: face(2 * x, 2 * z, 2) });
}

/** Roda de carroça no plano dos eixos x e y da base. */
export function roda(o: Obra, b: Base, r: number, m: Material = VIGA): void {
  const face = (luz: number): Pintor => (u, v) => {
    const [x, y] = [u - r, v - r];
    const d = Math.hypot(x, y);
    if (d > r) return undefined;
    if (d > r - 0.05) return { m: FERRO, luz: luz + 0.05 };
    if (d > r - 0.15) return { m, luz: luz + 0.08 };
    if (d < 0.11) return { m: d < 0.05 ? FERRO : m, luz: luz + 0.1 };
    const volta = (Math.atan2(y, x) / (Math.PI * 2)) * 8 + 8;
    return Math.abs(volta - Math.round(volta)) * d * 0.785 < 0.032 ? { m, luz } : undefined;
  };
  o.junto(() => {
    for (const [fora, luz] of [[0.05, 0.06], [-0.05, -0.2]] as const) {
      o.placa(em(b, [-r, -r, fora]), b.x, b.y, [2 * r, 2 * r], face(luz), { vazada: true });
    }
  });
}

/** Chama virada para quem olha. A fase, de 0 a 1, fecha a volta. */
export function labareda(o: Obra, pe: V3, largura: number, altura: number, fase = 0, m: Material = FOGO): void {
  const pintar: Pintor = (a, b) => {
    const sobe = b / altura;
    const volta = fase * Math.PI * 2;
    const balanco = (Math.sin(sobe * 5 - volta) * 0.1 + Math.sin(sobe * 9 - volta * 2 + 1) * 0.06) * sobe * largura * 1.5;
    const meia = (largura / 2) * Math.min(1, (sobe + 0.1) * 4) * (1 - sobe) ** 0.72;
    // Línguas que se soltam do lado, subindo com a fase
    const lingua = 0.16 * largura * Math.sin(sobe * 11 - volta + (a > largura ? 2 : 0)) * (1 - sobe);
    const fora = Math.abs(a - largura - balanco) / Math.max(0.001, meia + lingua);
    if (fora > 1) return undefined;
    const calor = (1 - fora) * 0.75 + (1 - sobe) * 0.42;
    return { m, aceso: true, luz: calor };
  };
  o.placa(som(pe, vez(DIREITA, -largura)), DIREITA, CIMA, [2 * largura, altura], pintar, { vazada: true });
}

export function vela(o: Obra, [x, y, z]: V3, alto: number, r = 0.055): void {
  o.junto(() => {
    o.tronco([x, y, z], alto, r * 1.15, r, liso(CERA));
    o.disco([x, y + alto, z], r, liso(CERA, 0.2));
    o.bola([x, y + 0.02, z], [r * 1.9, 0.035, r * 1.9], liso(CERA, -0.08));
  });
  labareda(o, [x, y + alto, z], 0.13, 0.27);
}

/** Folhagem baixa com flores por cima. */
export function canteiro(o: Obra, { o: [x, y, z], x: ao }: Base, comprimento: number, grossura: number, alto: number, petalas: readonly Material[], semente = 0): void {
  const quantas = Math.max(3, Math.round(comprimento / 0.17));
  for (let i = 0; i < quantas; i++) {
    const s = ((i + 0.5) / quantas - 0.5) * comprimento;
    const sobe = alto * (0.6 + 0.5 * acaso(i, 1, semente));
    const para = (acaso(i, 2, semente) - 0.5) * grossura * 0.5;
    const c: V3 = [x + ao[0] * s + ao[2] * para, y + sobe * 0.45, z + ao[2] * s + ao[0] * para];
    o.bola(c, [0.14, sobe * 0.55, 0.14], liso(FOLHA_VERDE, (acaso(i, 3, semente) - 0.5) * 0.16));
  }
  for (let i = 0; i < quantas * 2; i++) {
    const s = (acaso(i, 5, semente) - 0.5) * comprimento;
    const para = acaso(i, 6, semente) * grossura * 0.5;
    const m = petalas[Math.floor(acaso(i, 7, semente) * petalas.length * 0.999)]!;
    o.bola([x + ao[0] * s + ao[2] * para, y + alto * (0.65 + 0.6 * acaso(i, 8, semente)), z + ao[2] * s + ao[0] * para], [0.068, 0.062, 0.068], liso(m, 0.1));
  }
}

/** Capim no pé das coisas: assenta a peça no chão. */
export function capim(o: Obra, pontos: readonly (readonly [x: number, z: number])[], semente = 0, m: Material = FOLHA_VERDE): void {
  pontos.forEach(([x, z], i) => {
    o.junto(() => {
      for (let k = -2; k <= 2; k++) {
        const alto = 0.1 + 0.16 * acaso(i, k + 9, semente);
        const meio = som([x, 0, z], vez(DIREITA, k * 0.045));
        o.barra(meio, som(meio, [0, alto, 0].map((v, j) => v + DIREITA[j]! * k * 0.035) as unknown as V3), 0.021, liso(m, k < 0 ? 0.16 : 0));
      }
    });
  });
}

/** Saco de grãos, com a boca amarrada. */
export function saco(o: Obra, [x, y, z]: V3, m: Material, gordo = 1): void {
  o.junto(() => {
    o.bola([x, y + 0.27 * gordo, z], [0.3 * gordo, 0.29 * gordo, 0.27 * gordo], liso(m));
    o.bola([x, y + 0.13 * gordo, z], [0.33 * gordo, 0.17 * gordo, 0.3 * gordo], liso(m, -0.02));
    o.bola([x + 0.02, y + 0.62 * gordo, z], [0.13 * gordo, 0.09 * gordo, 0.12 * gordo], liso(m, 0.08));
  });
  o.tronco([x + 0.01, y + 0.52 * gordo, z], 0.05, 0.1 * gordo, 0.1 * gordo, liso(VIGA, 0.1));
}

/** A torre com a luz em cima: o brasão de Halmere. */
const BRASAO = [
  '.....c.....',
  '..c..c..c..',
  '...c.c.c...',
  '....ccc....',
  '.ccccccccc.',
  '....ooo....',
  '...ooooo...',
  '....o.o....',
  '....ooo....',
  '....ooo....',
  '....ooo....',
  '...ooooo...',
  '...oo.oo...',
  '..ooo.ooo..',
];

/** O brasão com o meio do pé em (u, v). */
export const brasao = (u: number, v: number, tamanho = 1, luz = 0): Recorte => {
  const [du, dv] = [PX * tamanho, PY * tamanho];
  return {
    u: u - (BRASAO[0]!.length * du) / 2,
    v,
    largura: BRASAO[0]!.length * du,
    altura: BRASAO.length * dv,
    pintar(a, b) {
      const letra = BRASAO[BRASAO.length - 1 - Math.floor(b / dv)]?.[Math.floor(a / du)];
      if (letra === undefined || letra === '.') return undefined;
      return { m: OURO, luz: luz + (letra === 'c' ? 0.3 : 0.12) };
    },
  };
};

/** Pano pendurado, com a ponta em bico e barra dourada. `largura` e `altura` em metros. */
export const estandarte = (largura: number, altura: number, m: Material = PANO_AZUL, tamanho = 1): Pintor => {
  const marca = brasao(largura / 2, altura * 0.36, tamanho);
  return (u, v, toque) => {
    // A ponta de baixo é cortada em dois bicos
    const corte = 0.2 * (1 - Math.abs(u - largura / 2) / (largura / 2));
    if (v < corte) return undefined;
    const borda = Math.min(u, largura - u, v - corte, altura - v);
    if (borda < 0.055) return { m: OURO, luz: borda < PX ? -0.06 : 0.08 };
    const pingo = u >= marca.u && v >= marca.v && u < marca.u + marca.largura && v < marca.v + marca.altura ? marca.pintar(u - marca.u, v - marca.v, toque) : undefined;
    if (pingo) return pingo;
    const dobra = Math.sin(u * 17 + v * 2) * 0.07;
    return { m, luz: dobra + (ruido(u * 5, v * 3, 3) - 0.5) * 0.08 };
  };
};

/** Lanterna pendurada, acesa. */
export function lanterna(o: Obra, p: V3, tamanho = 1): void {
  const b = base(p);
  o.junto(() => {
    const vidro: Pintor = (u, v) => {
      const [l, a] = [0.2 * tamanho, 0.26 * tamanho];
      const borda = Math.min(u, l - u, v, a - v);
      return borda < PX * 0.9 ? { m: FERRO, luz: 0 } : { m: FOGO, aceso: true, luz: 0.55 + (v / a) * 0.35 };
    };
    o.bloco(b, [0.1 * tamanho, 0.13 * tamanho, 0.1 * tamanho], vidro);
    o.bloco(mover(b, [0, 0.16 * tamanho, 0]), [0.135 * tamanho, 0.03, 0.135 * tamanho], liso(FERRO, 0.08));
    o.bloco(mover(b, [0, -0.15 * tamanho, 0]), [0.115 * tamanho, 0.025, 0.115 * tamanho], liso(FERRO));
  });
  o.barra(som(p, [0, 0.18 * tamanho, 0]), som(p, [0, 0.32 * tamanho, 0]), 0.018, liso(FERRO));
}

/** Espelho d'água com brilhos curtos. */
export const aguaParada = (semente = 0): Pintor => (u, v) => {
  const onda = ruido(u * 2.2 + semente, v * 7, semente + 1);
  return { m: AGUA_CLARA, aceso: true, luz: onda > 0.78 ? 0.86 : 0.28 + onda * 0.36 };
};

/** Chapa grossa com qualquer contorno, no plano dos eixos x e y da base. A frente é o lado de z. */
export function chapa(o: Obra, b: Base, contorno: readonly (readonly [number, number])[], grossura: number, frente: Pintor, lado: Pintor): void {
  o.junto(() => {
    const d = grossura / 2;
    o.placa(em(b, [0, 0, d]), b.x, b.y, contorno, frente);
    o.placa(em(b, [0, 0, -d]), b.x, b.y, contorno, lado);
    contorno.forEach(([x0, y0], i) => {
      const [x1, y1] = contorno[(i + 1) % contorno.length]!;
      const comprimento = Math.hypot(x1 - x0, y1 - y0);
      const ao = vez(som(vez(b.x, x1 - x0), vez(b.y, y1 - y0)), 1 / comprimento);
      o.placa(em(b, [x0, y0, -d]), ao, b.z, [comprimento, grossura], lado);
    });
  });
}

/** Contorno de lápide ou porta: reto embaixo, redondo em cima, com o meio do pé na origem. */
export function arcoCheio(largura: number, altura: number, pontos = 8): [number, number][] {
  const r = largura / 2;
  return [
    [-r, 0],
    [r, 0],
    ...Array.from({ length: pontos + 1 }, (_, i): [number, number] => {
      const a = (i / pontos) * Math.PI;
      return [Math.cos(a) * r, altura - r + Math.sin(a) * r];
    }),
  ];
}

/** Faz uma peça pronta em outro lugar da obra. */
export function pousar(o: Obra, [x, y, z]: V3, fazer: () => void): void {
  const antes = o.superficies.length;
  fazer();
  for (const s of o.superficies.slice(antes)) {
    const { pintar, encontrar } = s;
    Object.assign(s, {
      cantos: s.cantos.map((p): V3 => [p[0] + x, p[1] + y, p[2] + z]),
      encontrar: (origem: V3, direcao: V3, desde: number) => encontrar([origem[0] - x, origem[1] - y, origem[2] - z], direcao, desde),
      pintar: ((u, v, q) => pintar(u, v, { ...q, p: [q.p[0] - x, q.p[1] - y, q.p[2] - z] })) satisfies Pintor,
    });
  }
}
