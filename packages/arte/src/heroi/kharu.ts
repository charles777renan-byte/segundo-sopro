import type { Modelo } from '../modelo.ts';
import { em, inclinar, mis, misV, mover, rumo, som, tombar, uni, vez, virar, type V3 } from '../vetores.ts';
import { CORPO, type Esqueleto } from './esqueleto.ts';
import { PELE } from './materiais.ts';
import { PELO, PELO_ANEL, PELO_PINTA, PELO_PONTA } from './materiaisDoBoneco.ts';
import { peso, ventoDe } from './panos.ts';
import type { Vestir } from './peca.ts';
import type { Pose } from './poses.ts';

// Orelhas e caudas dos Kharu. A forma é fixa; lisa, pintada, listrada e de ponta escura são trocas de
// cor dos anéis, das pintas e das pontas, feitas no jogo.

const r = CORPO.cabeca;
const noCorpo = ({ cabeca }: Esqueleto) => (x: number, y: number, z: number): V3 => em(cabeca, [x * r, y * r, z * r]);
/** As orelhas tremem de leve e deitam na corrida. */
const deitar = ({ vento, movimento, onda }: Pose) => ({
  tras: vento * 0.35 * Math.max(0, Math.cos(movimento)),
  tremor: 0.05 * Math.sin(Math.PI * 2 * onda),
});

/** Triângulo de pelo com o lado de dentro cor de pele, virado para a frente. */
function triangular(altura: number, base: number, abre: number): Vestir {
  return (m, c, pose) => {
    const h = noCorpo(c);
    const { tras, tremor } = deitar(pose);
    for (const s of [-1, 1]) {
      const pe = h(s * 0.52, 0.86, -0.06);
      const ponta = h(s * (0.52 + abre) + tremor * s, 0.86 + altura - tras * 0.3, -0.1 - tras);
      const no = (t: number) => misV(pe, ponta, t);
      // Achatada: duas colunas lado a lado, que se encontram na ponta
      for (const l of [-1, 1]) {
        const canto = h(s * 0.52 + l * base * 0.55, 0.84 - (l * s > 0 ? 0.16 : 0), -0.06);
        m.grupo(0.03).cone(PELO, canto, no(0.72), base * 0.5 * r, base * 0.26 * r);
      }
      m.grupo(0.02).cone(PELO_PONTA, no(0.7), ponta, base * 0.34 * r, 0.03 * r);
      const frente = rumo(c.cabeca, [0, 0.01, 0.035 + base * 0.04]);
      m.grupo(0).cone(PELE, som(no(0.12), frente), som(no(0.66), vez(frente, 0.55)), base * 0.34 * r, 0.05 * r, -0.12);
      m.grupo(0).ovo(PELO_PINTA, { ...c.cabeca, o: som(no(0.42), rumo(c.cabeca, [0, 0, -0.035])) }, [0.03, 0.032, 0.022]);
    }
  };
}

const redondas: Vestir = (m, c) => {
  for (const s of [-1, 1]) {
    const orelha = tombar(mover(c.cabeca, [s * 0.76 * r, 1.16 * r, -0.12 * r]), -s * 0.55);
    m.grupo(0.01).ovo(PELO, orelha, [0.38 * r, 0.42 * r, 0.15 * r]);
    m.grupo(0).ovo(PELE, mover(orelha, [0, -0.02 * r, 0.1 * r]), [0.19 * r, 0.21 * r, 0.1 * r], -0.12);
    // A mancha clara ou escura atrás da orelha das onças
    m.grupo(0).ovo(PELO_PINTA, mover(orelha, [0, 0.04 * r, -0.1 * r]), [0.17 * r, 0.16 * r, 0.1 * r]);
    m.grupo(0.01).ovo(PELO_PONTA, mover(orelha, [0, 0.31 * r, 0]), [0.24 * r, 0.14 * r, 0.14 * r]);
  }
};

const longas: Vestir = (m, c, pose) => {
  const h = noCorpo(c);
  const { tras, tremor } = deitar(pose);
  for (const s of [-1, 1]) {
    // A esquerda dobra na ponta: duas orelhas iguais pareceriam antenas
    const dobra = s > 0 ? 0.55 : 0;
    const pe = h(s * 0.36, 0.92, -0.14);
    const meio = h(s * 0.62, 1.9 - tras * 0.5, -0.3 - tras * 1.5);
    const ponta = h(s * (0.8 + dobra) + tremor * 2 * s, 2.75 - dobra * 1.3 - tras * 1.6, -0.5 - tras * 3.2);
    m.grupo(0.02).cone(PELO, pe, meio, 0.2 * r, 0.27 * r).cone(PELO, meio, misV(meio, ponta, 0.7), 0.27 * r, 0.19 * r);
    m.grupo(0.01).cone(PELO_PONTA, misV(meio, ponta, 0.66), ponta, 0.195 * r, 0.05 * r);
    const frente = rumo(c.cabeca, [0, 0.01, 0.034]);
    m.grupo(0.01)
      .cone(PELE, som(misV(pe, meio, 0.25), frente), som(meio, frente), 0.1 * r, 0.16 * r, -0.12)
      .cone(PELE, som(meio, frente), som(misV(meio, ponta, 0.6), vez(frente, 0.8)), 0.16 * r, 0.08 * r, -0.12);
    m.grupo(0).ovo(PELO_PINTA, { ...c.cabeca, o: som(meio, rumo(c.cabeca, [0, 0, -0.04])) }, [0.03, 0.04, 0.02]);
  }
};

/** Na ordem da lista de orelhas de `docs/conteudo/aparencia.json`. */
export const ORELHAS: Readonly<Record<string, Vestir>> = {
  lobo: triangular(1.06, 0.54, 0.24),
  onca: redondas,
  lebre: longas,
  raposa(m, c, pose) {
    triangular(1.15, 0.74, 0.36)(m, c, pose);
    // Tufos claros saindo de dentro
    const h = noCorpo(c);
    for (const s of [-1, 1]) m.grupo(0).cone(PELO_PONTA, h(s * 0.4, 0.85, 0.16), h(s * 0.5, 1.22, 0.1), 0.12 * r, 0.03 * r);
  },
};

interface Cauda {
  comprimento: number;
  partes: number;
  /** Quanto a ponta vira para cima, de 0 a 1. */
  sobe: number;
  grossura(k: number): number;
}

/** O caminho da cauda: sai por cima da roupa, pende e balança com a passada. */
function caminho({ quadril }: Esqueleto, pose: Pose, { comprimento, partes, sobe }: Cauda): V3[] {
  const { atras, lado } = ventoDe(pose, 0);
  const costas = vez(quadril.z, -1);
  const pontos: V3[] = [em(quadril, [0, 0.075, -0.1])];
  for (let i = 0; i < partes; i++) {
    const k = (i + 1) / partes;
    const onda = Math.PI * 2 * (pose.onda - k * 0.45);
    const corre = pose.vento * 0.75;
    const balanco = (0.22 + 0.5 * k) * Math.sin(onda) * (0.55 + 0.25 * corre) + pose.lado * 0.15;
    // Sai para trás, cai com o peso e vira na ponta
    const altura = k < 0.3 ? 0.05 : mis(-0.95, sobe * 1.5 - 0.35, (k - 0.3) / 0.7) * (1 - corre * 0.55) + corre * 0.12;
    const para = uni(som(som(vez(costas, k < 0.3 ? 1 : 0.55), vez(atras, 0.35 + corre * 0.9)), som(vez(lado, balanco), [0, altura + peso(pose, k) * 1.4, 0])));
    const p = som(pontos.at(-1)!, vez(para, comprimento / partes));
    pontos.push([p[0], Math.max(0.07, p[1]), p[2]]);
  }
  return pontos;
}

/** Pelo por todo o comprimento, com anéis, pintas por cima e a ponta à parte. */
function vestirDePelo(m: Modelo, c: Esqueleto, pontos: readonly V3[], { partes, grossura }: Cauda): void {
  for (let i = 0; i < partes; i++) {
    const [a, b] = [pontos[i]!, pontos[i + 1]!];
    const [ka, kb] = [i / partes, (i + 1) / partes];
    const material = i >= partes - 2 ? PELO_PONTA : i % 2 ? PELO_ANEL : PELO;
    m.grupo(0.02).cone(material, a, b, grossura(ka), grossura(kb), i % 2 ? 0.02 : 0);
    if (i === 0 || i >= partes - 2) continue;
    const meio = misV(a, b, 0.5);
    const raio = grossura((ka + kb) / 2);
    const s = i % 2 ? 1 : -1;
    m.grupo(0).ovo(PELO_PINTA, { ...c.quadril, o: som(meio, [s * raio * 0.5, raio * 0.62, -raio * 0.3]) }, [raio * 0.5, raio * 0.5, raio * 0.5]);
  }
}

const cauda = (ficha: Cauda): Vestir => (m, c, pose) => vestirDePelo(m, c, caminho(c, pose, ficha), ficha);

/** Na ordem da lista de caudas de `docs/conteudo/aparencia.json`. */
export const CAUDAS: Readonly<Record<string, Vestir>> = {
  cheia: cauda({ comprimento: 0.86, partes: 8, sobe: 0.75, grossura: (k) => 0.034 + 0.088 * Math.sin(Math.PI * k ** 1.15) ** 0.8 }),
  fina: cauda({ comprimento: 1.02, partes: 9, sobe: 1, grossura: (k) => mis(0.038, 0.03, k) + (k > 0.85 ? 0.01 : 0) }),
  curta(m, { quadril }, pose) {
    const treme = 0.02 * Math.sin(Math.PI * 4 * pose.onda);
    const pe = inclinar(virar(mover(quadril, [treme, 0.06, -0.17]), treme * 4), -0.3);
    m.grupo(0.02).ovo(PELO, pe, [0.085, 0.09, 0.085]);
    m.grupo(0.01).cone(PELO_PONTA, em(pe, [0, 0.03, -0.03]), em(pe, [treme, 0.13, -0.09]), 0.062, 0.014);
    m.grupo(0).ovo(PELO_PINTA, mover(pe, [0.045, 0.03, -0.055]), [0.026, 0.026, 0.026]);
    m.grupo(0).ovo(PELO_ANEL, mover(pe, [-0.04, -0.03, -0.06]), [0.028, 0.02, 0.028]);
  },
};
