import type { Comandos, IdDePoder, Inimigo, Jogador, Mundo, TipoDeArma } from '@segundo-sopro/sim';

// As cenas que mostram cada poder sem ninguém jogar. Cada uma diz, a cada passo, o que seria apertado.

interface Ponto { x: number; z: number }
export interface Cena {
  /** A arma que aparece na mão. */
  arma: TipoDeArma;
  /** A que distância a horda começa. */
  longe?: number;
  /** Os poderes dos outros botões, quando a cena precisa deles. */
  junto?: IdDePoder[];
  dura: number;
  atuar(t: number, palco: Palco): Partial<Comandos> & { botoes?: boolean[] };
}

export interface Palco {
  jogador: Jogador;
  inimigos: readonly Inimigo[];
  /** O meio do grupo mais junto que dá para alcançar. */
  bando(alcance: number): Ponto;
  perto(): Ponto;
}

export function criarPalco(mundo: Mundo, jogador: Jogador): Palco {
  const { inimigos } = mundo;
  const longe = (a: Ponto, b: Ponto) => Math.hypot(a.x - b.x, a.z - b.z);
  const frente = () => ({ x: jogador.x + 3, z: jogador.z + 3 });
  return {
    jogador,
    inimigos,
    bando(alcance) {
      let [melhor, mais]: [Ponto, number] = [frente(), 0];
      for (const i of inimigos) {
        // O que está muito para baixo ficaria atrás dos botões; muito à esquerda, atrás do texto
        const [dx, dz] = [i.x - jogador.x, i.z - jogador.z];
        if (Math.hypot(dx, dz) > alcance || dx + dz > 3.5 || dx - dz < -2) continue;
        const vizinhos = inimigos.filter((o) => longe(o, i) < 3);
        if (vizinhos.length <= mais) continue;
        mais = vizinhos.length;
        melhor = { x: vizinhos.reduce((s, o) => s + o.x, 0) / mais, z: vizinhos.reduce((s, o) => s + o.z, 0) / mais };
      }
      return melhor;
    },
    perto: () => inimigos.reduce<Ponto>((a, b) => (longe(b, jogador) < longe(a, jogador) ? b : a), { x: jogador.x + 50, z: jogador.z + 50 }),
  };
}

const em = ({ x, z }: Ponto) => ({ miraX: x, miraZ: z });
/** O mesmo rumo, sem passar de uma distância. */
const ate = (p: Ponto, de: Ponto, maximo: number): Ponto => {
  const d = Math.min(1, maximo / (Math.hypot(p.x - de.x, p.z - de.z) || 1));
  return { x: de.x + (p.x - de.x) * d, z: de.z + (p.z - de.z) * d };
};
const entre = (t: number, a: number, b: number) => t >= a && t < b;
/** Um aperto curto em um momento. */
const toque = (t: number, quando: number) => entre(t, quando, quando + 0.05);
/** Anda em roda, para a cena não ficar parada. */
const rodar = (t: number, ritmo = 1.1) => ({ moverX: Math.cos(t * ritmo), moverZ: Math.sin(t * ritmo) });
const irPara = ({ x, z }: Ponto, j: Jogador, ate = 0) => {
  const [dx, dz] = [x - j.x, z - j.z];
  const longe = Math.hypot(dx, dz) || 1;
  return longe > ate ? { moverX: dx / longe, moverZ: dz / longe } : {};
};
const fugir = (p: Ponto, j: Jogador) => irPara({ x: j.x * 2 - p.x, z: j.z * 2 - p.z }, j);

let mira: Ponto = { x: 0, z: 0 };

export const CENAS: Record<IdDePoder, Cena> = {
  corvos: { arma: 'cajado', dura: 8, atuar: (t, p) => ({ ...em(p.perto()), ...(t > 1 && rodar(t, 0.9)), botoes: [toque(t, 0.5)] }) },
  semente: {
    arma: 'arco',
    longe: 11,
    dura: 7.5,
    atuar(t, { jogador, perto }) {
      const quando = [0.35, 0.7, 1.05, 1.4];
      const qual = Math.min(3, quando.filter((q) => t >= q - 0.1).length - 1);
      const alvo = t < 1.6 ? { x: jogador.x + 1 + qual * 1.9, z: jogador.z - 5.2 + qual * 2.1 } : perto();
      return { ...em(alvo), ...(entre(t, 1.5, 2) && { moverX: -0.7, moverZ: 0.7 }), atacar: t > 4.4, botoes: [quando.some((q) => toque(t, q))] };
    },
  },
  sino: {
    arma: 'espada',
    dura: 8,
    atuar(t, { jogador }) {
      if (t < 0.6) mira = { x: jogador.x + 1.9, z: jogador.z - 1.3 };
      return { ...em(mira), atacar: entre(t, 3, 6.2), botoes: [toque(t, 0.5)] };
    },
  },
  forno: {
    arma: 'cajado',
    dura: 6.5,
    atuar(t, { jogador, bando }) {
      const alvo = bando(9);
      // A mira segue a horda sem pular de um lado para o outro
      if (t < 0.5) mira = alvo;
      else mira = { x: mira.x + (alvo.x - mira.x) * 0.03, z: mira.z + (alvo.z - mira.z) * 0.03 };
      const a = Math.atan2(mira.x - jogador.x, mira.z - jogador.z) + Math.sin(t * 1.9) * 0.5;
      return { miraX: jogador.x + Math.sin(a) * 6, miraZ: jogador.z + Math.cos(a) * 6, botoes: [entre(t, 0.6, 5)] };
    },
  },
  aurora: {
    arma: 'arco',
    dura: 7,
    atuar: (t, p) => ({ ...em(t > 1.9 && t < 2.3 ? mira : (mira = p.bando(14))), botoes: [entre(t, 0.5, 2) || entre(t, 4.6, 5.3)] }),
  },
  pele: { arma: 'espada', dura: 8.5, atuar: (t, p) => ({ ...em(p.bando(12)), ...(t > 0.8 && irPara(p.bando(12), p.jogador, 1)), atacar: t > 1.1, botoes: [toque(t, 0.5) || toque(t, 6.8)] }) },
  poco: { arma: 'cajado', dura: 6, atuar: (t, p) => ({ ...em(t > 0.9 ? mira : (mira = ate(p.bando(8), p.jogador, 5))), ...(entre(t, 1, 1.15) && fugir(mira, p.jogador)), atacar: entre(t, 1.5, 3), botoes: [toque(t, 0.7)] }) },
  lua: { arma: 'espada', dura: 6.5, atuar: (t, p) => ({ ...em(p.perto()), ...(t > 1.2 && rodar(t, 0.7)), botoes: [toque(t, 0.6)] }) },
  fio: { arma: 'cajado', dura: 7, atuar: (t, p) => ({ ...em(p.perto()), atacar: t > 1.6, ...(t > 1.6 && rodar(t, 0.5)), botoes: [toque(t, 0.7) || toque(t, 5)] }) },
  inverno: { arma: 'espada', dura: 8.5, atuar: (t, p) => ({ ...em(p.perto()), ...(t < 3.4 ? t > 0.8 && irPara(p.bando(12), p.jogador, 1.5) : irPara(p.perto(), p.jogador, 1.4)), atacar: t > 3.6, botoes: [toque(t, 0.4)] }) },
  sombra: {
    arma: 'arco',
    junto: ['aurora', 'lua'],
    dura: 9.5,
    atuar: (t, p) => ({
      ...em(p.perto()), ...(t > 0.9 && { moverX: Math.sign(Math.sin(t * 1.3)), moverZ: -Math.sign(Math.sin(t * 1.3)) }), atacar: entre(t, 1.2, 3.2),
      botoes: [toque(t, 0.4), entre(t, 3.5, 5), toque(t, 6.3)],
    }),
  },
  troca: {
    arma: 'espada',
    dura: 6.5,
    atuar(t, { jogador, inimigos, perto }) {
      // O mais longe que dá para alcançar, à esquerda: o lugar de onde você saiu fica à vista, longe do texto
      const lado = (i: Ponto) => i.x - i.z - jogador.x + jogador.z < -2 && Math.abs(i.x + i.z - jogador.x - jogador.z) < 6;
      const longe = (i: Ponto) => Math.hypot(i.x - jogador.x, i.z - jogador.z);
      const alvo = [...inimigos].filter((i) => i.tipo === 'rato' && longe(i) < 10.5 && lado(i)).sort((a, b) => longe(b) - longe(a))[0];
      const agora = [0.9, 2.6, 4.3].some((q) => toque(t, q));
      return { ...em(alvo && [0.9, 2.6, 4.3].some((q) => entre(t, q - 0.25, q + 0.05)) ? alvo : perto()), botoes: [agora] };
    },
  },
};
