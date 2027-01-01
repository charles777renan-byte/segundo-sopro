import { CORPO, type Esqueleto } from '../heroi/esqueleto.ts';
import { PELE } from '../heroi/materiais.ts';
import type { Vestir } from '../heroi/peca.ts';
import type { Material } from '../material.ts';
import { Modelo, type Peca } from '../modelo.ts';
import { em, mover, escalar, som, sub, vez, type V3 } from '../vetores.ts';

// As seis formas de rosto. Mudam do olho para baixo: o alto da cabeça é igual em todas, porque é nele que
// os cabelos, as orelhas e os elmos assentam.

const r = CORPO.cabeca;

/** Medidas em raios da cabeça. */
export interface Feicao {
  /** Largura das maçãs do rosto. */
  macas: number;
  /** Largura do queixo, de canto a canto, e quanto cada canto é redondo. */
  queixo: number;
  canto: number;
  /** Quanto o queixo desce além do comum. */
  desce: number;
  /** Largura do pescoço, em metros. */
  pescoco: number;
}

/** Na ordem da lista de rostos de `docs/conteudo/aparencia.json`. */
const ROSTOS: readonly Omit<Feicao, 'pescoco'>[] = [
  { macas: 0.74, queixo: 0, canto: 0.2, desce: 0.14 },
  { macas: 1, queixo: 0.22, canto: 0.42, desce: -0.14 },
  { macas: 0.9, queixo: 0.44, canto: 0.22, desce: 0.06 },
  { macas: 0.98, queixo: 0.1, canto: 0.13, desce: 0.2 },
  { macas: 0.88, queixo: 0.1, canto: 0.3, desce: -0.04 },
  { macas: 0.76, queixo: 0.24, canto: 0.2, desce: 0.14 },
];
export const QUANTOS_ROSTOS = ROSTOS.length;

/** Os rostos do corpo A e, depois, os do B, que tem queixo e pescoço mais largos. */
export const FEICOES: readonly Feicao[] = [
  ...ROSTOS.map((f) => ({ ...f, pescoco: 0.05 })),
  ...ROSTOS.map((f) => ({ ...f, macas: f.macas + 0.05, queixo: f.queixo + 0.13, desce: f.desce + 0.04, pescoco: 0.068 })),
];

export function rostoDe({ macas, queixo, canto, desce, pescoco }: Feicao): Vestir {
  return (m, { peito, cabeca: c }) => {
    const h = (x: number, y: number, z: number): V3 => em(c, [x * r, y * r, z * r]);
    m.grupo(0).cone(PELE, h(0, -0.3, -0.05), em(peito, [0, 0.16, 0]), pescoco, pescoco * 1.1);
    m.grupo(0.05).ovo(PELE, mover(c, [0, r * 0.08, 0]), [r * 0.86, r * 0.92, r * 0.9]);
    const ponta = (s: number) => h(s * queixo, -0.74 - desce + (0.4 - canto) * 0.1, 0.46);
    for (const s of [-1, 1]) m.cone(PELE, h(s * (macas - 0.56), -0.26, 0.2), ponta(s), r * 0.56, r * canto);
    m.cone(PELE, ponta(-1), ponta(1), r * canto, r * canto);
  };
}

/** Uma casca em volta do queixo deste rosto, das bochechas para baixo: a base das barbas fechadas. */
export function cascaDoQueixo(material: Material, folga: number, { macas, queixo, canto, desce }: Feicao): Vestir {
  return (m, { cabeca: c }) => {
    const h = (x: number, y: number, z: number): V3 => em(c, [x * r, y * r, z * r]);
    const ponta = (s: number) => h(s * queixo, -0.78 - desce + (0.4 - canto) * 0.1, 0.47);
    m.grupo(0.03);
    for (const s of [-1, 1]) {
      m.cone(material, h(s * (macas - 0.56), -0.66 - desce * 0.3, 0.2), ponta(s), r * (0.5 + folga), r * (canto + folga));
      // Sobe pelo lado até o cabelo
      m.cone(material, h(s * (macas - 0.3), -0.7, 0.36), h(s * (macas + 0.02), -0.1, 0.02), r * (0.14 + folga), r * (0.06 + folga * 0.5));
    }
    m.cone(material, ponta(-1), ponta(1), r * (canto + folga), r * (canto + folga));
  };
}

/** Leva a barba junto com o queixo: ela foi feita em volta do rosto do boneco. */
export function noQueixo(vestir: Vestir, { queixo, canto, desce }: Feicao): Vestir {
  const largura = 0.8 + (queixo + canto - 0.24) * 0.75;
  return mudandoPontos(vestir, (p, corpo) => deformar(p, corpo, largura, desce));
}

/** Orelhas mais curtas, com a raiz no mesmo lugar: as de lebre não cabem na moldura. */
export function encurtar(vestir: Vestir, quanto: number): Vestir {
  return mudandoPontos(vestir, (p, { cabeca: c }) => {
    const acima = Math.max(0, escalar(sub(p, c.o), c.y) - r * 0.92);
    return som(p, vez(c.y, acima * (quanto - 1)));
  });
}

/** A mesma peça com cada ponto levado para outro lugar; as grossuras não mudam. */
function mudandoPontos(vestir: Vestir, mudar: (p: V3, corpo: Esqueleto) => V3): Vestir {
  return (m, corpo, pose) => {
    const solta = new Modelo();
    vestir(solta, corpo, pose);
    const antes = m.grupos.length;
    m.grupos.push(...solta.grupos);
    const levar = (p: V3) => mudar(p, corpo);
    for (const p of solta.pecas) {
      const centro = levar(p.centro);
      const grupo = p.grupo + antes;
      if (p.forma !== 'cone') m.pecas.push({ ...p, centro, grupo, base: { ...p.base, o: levar(p.base.o) } } as Peca);
      else {
        m.grupo(0);
        m.cone(p.material, levar(p.a), levar(som(p.a, p.ate)), p.ra, p.rb, p.luz);
        m.pecas.push({ ...m.pecas.pop()!, grupo });
      }
    }
  };
}

/** Quanto mais embaixo no rosto, mais o ponto acompanha o queixo. */
function deformar(p: V3, { cabeca: c }: Esqueleto, largura: number, desce: number): V3 {
  const d = sub(p, c.o);
  const [x, y] = [escalar(d, c.x), escalar(d, c.y) / r];
  const quanto = Math.max(0, Math.min(1, (-y - 0.1) / 0.6));
  return som(p, [c.x[0] * x * (largura - 1) * quanto, c.x[1] * x * (largura - 1) * quanto - desce * r * quanto, c.x[2] * x * (largura - 1) * quanto]);
}
