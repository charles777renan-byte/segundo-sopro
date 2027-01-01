import { aba, type Ar } from './heroi/panos.ts';
import { hex, material, trocasDe } from './material.ts';
import { Modelo } from './modelo.ts';
import { base, dobrar, em, inclinar, mis, misV, mover, rumo, som, tombar, uni, vez, virar, type Base, type V3 } from './vetores.ts';

/** Espantalho oco: um poste que pula, um casaco sem ninguém dentro e garras de galho. */
export const ANIMACOES_DO_ESPANTALHO = {
  parado: 4,
  /** Um pulo inteiro na perna de pau. */
  andar: 12,
  /** Ergue os braços e, lá em cima, treme. É o aviso da batida. */
  preparar: 4,
  /** O primeiro é o do impacto. */
  bater: 3,
  ferido: 1,
  caido: 3,
} as const;
export type AnimacaoDoEspantalho = keyof typeof ANIMACOES_DO_ESPANTALHO;

const VOLTA = Math.PI * 2;

export const CASACOS = [
  material('#18161a', '#28252b #413c42 #5f575b #877c79'),
  material('#141a1c', '#1d282b #30423f #4a6058 #6f8874'),
  material('#1f1414', '#32201f #503432 #714d45 #967061'),
];
const CASACO = CASACOS[0]!;
export const TROCAS_DE_CASACO = trocasDe(CASACO, CASACOS.slice(1));
const MADEIRA = material('#21140f', '#3b271f #5f4230 #8a6546 #b58f62');
const ESTOPA = material('#3c2a20', '#6b4f38 #a07e54 #cdaa74 #eed39c');
/** O GDD chama de palha negra o que ele deixa cair. */
const PALHA = material('#15111a', '#2b2430 #4e424a #82705f #cdb488');
const CHAPEU = material('#140f0d', '#231a17 #3a2c26 #574337 #7d6451');
const FITA = material('#2b1020', '#4a1c34 #75304c #9c4c66');
const CORDA = material('#3a2a1c', '#7a5d3a #b3925c #dcc088');
const OCO = material('#07050a', '#07050a #0d0a12 #15101c');
/** Amarelo doente. Nem o azul do Sopro nem o laranja do perigo. */
const LUZ = material('#6e6a1e', '#b5b03a #e8e45e #fbfab4', { luz: 0.3, leve: 1 });
const CORES_DO_ROSTO = { Y: hex('#f4f07a'), W: hex('#ffffe0'), P: hex('#1c1210') };

/** Metros que ele avança em um pulo, e a parte do pulo em que a ponta do poste fica fincada no chão. */
export const PULO_DO_ESPANTALHO = { metros: 1.6, apoio: 0.38 };

interface Pose {
  salto: number;
  /** Onde a ponta do poste pisa, à frente do meio do corpo. */
  ponta: number;
  /** Positivo pende para a frente. */
  inclinado: number;
  tombo: number;
  giro: number;
  /** Quanto o pescoço cai para o lado. */
  pescoco: number;
  /** Garra esquerda, em relação ao meio dos ombros; a direita é o espelho dela. */
  garra: V3;
  /** Quanto uma garra fica mais alta que a outra. */
  torto: number;
  ar: Ar;
}

const ar = (mudancas: Partial<Ar> = {}): Ar => ({ movimento: 0, vento: 0.2, lado: 0, onda: 0, ...mudancas });

function poseDo(animacao: Exclude<AnimacaoDoEspantalho, 'caido'> | 'solto', i: number): Pose {
  const pendurado: Pose = {
    salto: 0,
    ponta: 0,
    inclinado: 0.06,
    tombo: 0.03,
    giro: 0,
    pescoco: 0.22,
    garra: [1.27, -0.03, 0],
    torto: 0.04,
    ar: ar(),
  };
  switch (animacao) {
    case 'parado': {
      // Quase imóvel: só o pano e a cabeça mexem
      const s = Math.sin((VOLTA * i) / 4);
      return { ...pendurado, tombo: 0.03 + 0.012 * s, pescoco: 0.22 + 0.03 * s, ar: ar({ lado: 0.3 * s, onda: i / 4 }) };
    }
    case 'andar': {
      // Pula no poste: finca a ponta à frente, passa por cima dela e se lança de novo
      const f = i / ANIMACOES_DO_ESPANTALHO.andar;
      const { metros, apoio } = PULO_DO_ESPANTALHO;
      const meio = (metros * apoio) / 2;
      const noChao = f < apoio;
      const k = noChao ? f / apoio : (f - apoio) / (1 - apoio);
      const noAr = noChao ? 0 : Math.sin(Math.PI * k);
      const volta = (1 - Math.cos(Math.PI * k)) / 2;
      const ponta = noChao ? mis(meio, -meio, k) : mis(-meio, meio, volta);
      // O corpo chega afundando e sai esticado; os braços e o pano chegam depois
      const peso = noChao ? Math.sin(Math.PI * Math.min(1, k * 1.25)) : 0;
      const atraso = Math.cos(VOLTA * (f - apoio - 0.42));
      return {
        ...pendurado,
        salto: 0.3 * noAr,
        ponta,
        inclinado: 0.1 - ponta * 0.95 + 0.06 * peso,
        tombo: 0.05 * Math.sin(VOLTA * f),
        giro: 0.1 * Math.sin(VOLTA * (f + 0.1)),
        pescoco: 0.15 + 0.14 * Math.sin(VOLTA * (f + 0.15)),
        garra: [1.24 - 0.04 * peso, 0.06 - 0.2 * atraso, -0.14 - 0.08 * atraso],
        torto: 0.08 * Math.sin(VOLTA * (f + 0.1)),
        ar: ar({ vento: 0.6, lado: 0.15 * Math.cos(VOLTA * f), onda: f, pulo: [1.6, f - apoio - 0.31] }),
      };
    }
    case 'preparar': {
      const treme = i < 2 ? 0 : i === 2 ? 1 : -1;
      return {
        ...pendurado,
        salto: i === 0 ? 0 : 0.04,
        inclinado: [-0.06, -0.24, -0.29, -0.27][i]!,
        tombo: 0.02 * treme,
        pescoco: 0.12 + 0.12 * treme,
        garra: [[0.72, 0.5, 0.1], [0.36, 0.92, 0.08], [0.33, 0.95, 0.02], [0.37, 0.93, 0.05]][i] as unknown as V3,
        torto: 0.03 * treme,
        ar: ar({ vento: 0.3, lado: 0.4 * treme, onda: 0.2 * i }),
      };
    }
    case 'bater':
      return {
        ...pendurado,
        inclinado: [0.86, 0.8, 0.42][i]!,
        pescoco: [-0.1, 0.1, 0.2][i]!,
        // Para baixo e para a frente, já com o tronco curvado
        garra: [[0.36, -0.42, 0.98], [0.4, -0.5, 0.92], [0.55, -0.75, 0.5]][i] as unknown as V3,
        torto: 0,
        ar: ar({ vento: [0.95, 0.6, 0.3][i]!, lado: 0.4, onda: 0.3 * i }),
      };
    case 'ferido':
      return {
        ...pendurado,
        inclinado: -0.34,
        tombo: 0.14,
        giro: 0.3,
        pescoco: -0.35,
        garra: [0.82, 0.2, 0.5],
        torto: 0.2,
        ar: ar({ movimento: Math.PI, vento: 0.8 }),
      };
    case 'solto':
      return {
        ...pendurado,
        salto: 0.05 - 0.05 * i,
        inclinado: -0.55 - 0.55 * i,
        tombo: 0.2 + 0.1 * i,
        pescoco: -0.6,
        garra: [0.7, 0.55, 0.35],
        torto: 0.25,
        ar: ar({ movimento: Math.PI, vento: 0.9 }),
      };
  }
}

interface Ossos {
  poste: Base;
  peito: Base;
  cabeca: Base;
  ombros: [V3, V3];
  cotovelos: [V3, V3];
  maos: [V3, V3];
}

function montar(pose: Pose): Ossos {
  const poste = tombar(inclinar(base([0, pose.salto, pose.ponta]), pose.inclinado), pose.tombo);
  // Curvado demais, o poste dobra na cintura: só o casaco desce
  const cintura = inclinar(mover(poste, [0, 0.78, 0]), pose.inclinado * 0.35);
  const peito = virar(mover(cintura, [0, 0.36, 0]), pose.giro);
  const nuca = em(peito, [0, 0.4, 0.03]);
  const deitada = tombar(inclinar({ ...peito, o: nuca }, -pose.inclinado * 0.75 + 0.08), pose.pescoco);
  const meio = em(peito, [0, 0.27, 0]);
  const braco = (s: 1 | -1) => {
    const [x, y, z] = pose.garra;
    const ombro = em(peito, [s * 0.26, 0.27, 0]);
    const alvo = em({ ...peito, o: meio }, [s * x, y + s * pose.torto, z]);
    const { meio: cotovelo, fim } = dobrar(ombro, alvo, 0.48, 0.56, rumo(peito, [s, 0.25, -0.5]));
    return { ombro, cotovelo, mao: fim };
  };
  const [e, d] = [braco(1), braco(-1)];
  return {
    poste,
    peito,
    cabeca: mover(deitada, [0, 0.2, 0]),
    ombros: [e.ombro, d.ombro],
    cotovelos: [e.cotovelo, d.cotovelo],
    maos: [e.mao, d.mao],
  };
}

export const ossosDoEspantalho = (animacao: Exclude<AnimacaoDoEspantalho, 'caido'>, i: number): Ossos =>
  montar(poseDo(animacao, i));

export function espantalho(animacao: AnimacaoDoEspantalho, i: number): Modelo {
  if (animacao === 'caido' && i === 2) return monte();
  const pose = animacao === 'caido' ? poseDo('solto', i) : poseDo(animacao, i);
  const m = new Modelo();
  const ossos = montar(pose);
  const { poste, peito, cabeca } = ossos;

  // Perna de pau, com a ponta gasta
  m.grupo(0)
    .cone(MADEIRA, em(poste, [0, 0.02, 0]), em(poste, [0, 0.16, 0]), 0.028, 0.055)
    .cone(MADEIRA, em(poste, [0, 0.14, 0]), em(poste, [0, 0.8, 0]), 0.055, 0.06);
  m.grupo(0).cone(CORDA, em(poste, [0, 0.34, 0]), em(poste, [0, 0.42, 0]), 0.075, 0.075);

  casaco(m, peito, pose.ar);
  [1, -1].forEach((s, k) => braco(m, peito, ossos.ombros[k]!, ossos.cotovelos[k]!, ossos.maos[k]!, s, pose.ar));
  rosto(m, cabeca);
  chapeu(m, cabeca);
  return m;
}

function casaco(m: Modelo, peito: Base, vento: Ar): void {
  m.grupo(0.08)
    .ovo(CASACO, mover(peito, [0, 0.1, 0]), [0.34, 0.29, 0.235])
    .ovo(CASACO, mover(peito, [0, -0.2, 0]), [0.25, 0.21, 0.195]);
  // Barra rasgada: tiras de comprimentos diferentes em volta do poste
  const tiras = [0.42, 0.3, 0.46, 0.34, 0.44, 0.28, 0.38];
  tiras.forEach((comprimento, k) => {
    const volta = virar(mover(peito, [0, -0.26, 0]), (VOLTA * k) / tiras.length + 0.3);
    m.grupo(0.02);
    aba(m, CASACO, mover(volta, [0, 0, 0.17]), [0.21, 0.08], comprimento, 3, vento, { fase: k * 0.17, solta: 0.6 });
  });
  // O peito aberto: escuro por dentro, com costelas de madeira e uma luz presa
  m.grupo(0).ovo(OCO, mover(peito, [0, 0.0, 0.16]), [0.17, 0.27, 0.09]);
  m.grupo(0).ovo(LUZ, mover(peito, [0, -0.04, 0.235]), [0.05, 0.07, 0.03]);
  for (const y of [-0.16, 0.05, 0.17]) {
    for (const s of [-1, 1]) {
      m.grupo(0).cone(MADEIRA, em(peito, [s * 0.2, y + 0.04, 0.17]), em(peito, [s * 0.06, y, 0.255]), 0.026, 0.014);
    }
  }
  tufo(m, em(peito, [0, 0.4, 0]), peito, 11, 0.24, 0.06);
}

/** Palha saindo para todos os lados de um ponto. */
function tufo(m: Modelo, o: V3, b: Base, quantas: number, comprimento: number, desce: number): void {
  for (let k = 0; k < quantas; k++) {
    const a = (VOLTA * k) / quantas;
    const ponta = som(o, rumo(b, [Math.sin(a) * comprimento, -desce - 0.05 * (k % 3), Math.cos(a) * comprimento]));
    m.grupo(0).cone(PALHA, o, ponta, 0.045, 0.012);
  }
}

function braco(m: Modelo, peito: Base, ombro: V3, cotovelo: V3, mao: V3, s: number, vento: Ar): void {
  m.grupo(0.04).cone(CASACO, ombro, cotovelo, 0.125, 0.105).cone(CASACO, cotovelo, misV(cotovelo, mao, 0.35), 0.105, 0.125);
  // Remendo no cotovelo e a manga pendurada
  m.grupo(0).ovo(FITA, { ...peito, o: som(cotovelo, rumo(peito, [0, 0.04, 0.05])) }, [0.055, 0.055, 0.055]);
  m.grupo(0.02);
  aba(m, CASACO, { ...virar(peito, s * 1.57), o: misV(cotovelo, mao, 0.2) }, [0.2, 0.08], 0.26, 2, vento, { fase: s * 0.2, solta: 0.5 });
  m.grupo(0.02).cone(MADEIRA, misV(cotovelo, mao, 0.3), mao, 0.036, 0.042);

  const ao = uni(som(mao, vez(cotovelo, -1)));
  const palma: Base = { ...peito, o: misV(cotovelo, mao, 0.62) };
  tufo(m, palma.o, palma, 8, 0.15, 0.02);
  // Quatro dedos de galho, abertos e curvos
  for (const k of [-1.5, -0.5, 0.5, 1.5]) {
    const abre = rumo(peito, [k * 0.055, 0, Math.abs(k) * -0.01]);
    const no = som(som(mao, vez(ao, 0.1)), abre);
    const ponta = som(som(no, vez(ao, 0.12)), rumo(peito, [k * 0.02, -0.05, 0.04]));
    m.grupo(0.01).cone(MADEIRA, mao, no, 0.032, 0.024).cone(MADEIRA, no, ponta, 0.024, 0.006);
  }
}

function rosto(m: Modelo, cabeca: Base): void {
  m.grupo(0.05)
    .ovo(ESTOPA, cabeca, [0.225, 0.225, 0.21])
    .cone(ESTOPA, em(cabeca, [0, -0.1, 0.02]), em(cabeca, [0, -0.25, 0]), 0.15, 0.075);
  m.grupo(0).cone(CORDA, em(cabeca, [0, -0.2, 0]), em(cabeca, [0, -0.235, 0]), 0.105, 0.105);
  m.grupo(0).cone(CORDA, em(cabeca, [0.06, -0.22, 0.09]), em(cabeca, [0.09, -0.38, 0.13]), 0.02, 0.014);
  // Um remendo na testa e palha escapando pela costura
  m.grupo(0).cone(PALHA, em(cabeca, [-0.18, -0.06, 0.04]), em(cabeca, [-0.32, -0.12, 0.05]), 0.035, 0.008);
  for (const s of [-1, 1]) {
    m.carimbo({
      p: em(cabeca, [s * 0.095, 0.0, 0.17]),
      normal: uni(rumo(cabeca, [s * 0.5, 0, 1])),
      folga: 0.1,
      minimo: 0.15,
      cores: CORES_DO_ROSTO,
      desenho: (frente, lado) =>
        frente < 0.55 ? ['PP', 'YP', 'YP'] : lado * s >= 0 ? ['PPP', 'YYP', 'WYP'] : ['PPP', 'PYY', 'PYW'],
    });
  }
  // Boca costurada
  m.carimbo({
    p: em(cabeca, [0, -0.125, 0.16]),
    normal: rumo(cabeca, [0, 0, 1]),
    folga: 0.1,
    minimo: 0.4,
    cores: CORES_DO_ROSTO,
    desenho: ['P.P.P.P', 'PPPPPPP', 'P.P.P.P'],
  });
}

function chapeu(m: Modelo, cabeca: Base): void {
  const aro = tombar(inclinar(mover(cabeca, [0, 0.13, -0.04]), -0.2), 0.12);
  m.grupo(0.02).ovo(CHAPEU, aro, [0.42, 0.03, 0.38]);
  m.grupo(0.05)
    .cone(CHAPEU, em(aro, [0, 0.03, 0]), em(aro, [0.02, 0.2, -0.02]), 0.215, 0.18)
    .cone(CHAPEU, em(aro, [0.02, 0.2, -0.02]), em(aro, [0.1, 0.36, -0.1]), 0.18, 0.09);
  m.grupo(0).cone(FITA, em(aro, [0, 0.045, 0]), em(aro, [0, 0.09, 0]), 0.226, 0.218);
}

/** Desmontado: palha, casaco vazio, a travessa e o chapéu por cima. */
function monte(): Modelo {
  const m = new Modelo();
  m.grupo(0.08).ovo(PALHA, base([0, 0.06, 0]), [0.62, 0.12, 0.5]).ovo(PALHA, base([0.12, 0.14, -0.05]), [0.36, 0.13, 0.3]);
  for (let k = 0; k < 14; k++) {
    const a = (VOLTA * k) / 14;
    const longe = mis(0.66, 0.86, (k * 0.37) % 1);
    const [x, z] = [Math.sin(a), Math.cos(a) * 0.8];
    m.grupo(0).cone(PALHA, [x * 0.45, 0.08, z * 0.45], [x * longe, 0.03, z * longe], 0.045, 0.01);
  }
  m.grupo(0).cone(MADEIRA, [-0.85, 0.12, 0.42], [0.5, 0.2, 0.12], 0.045, 0.045);
  m.grupo(0.06)
    .ovo(CASACO, tombar(base([-0.1, 0.17, 0.08]), 0.1), [0.4, 0.1, 0.27])
    .cone(CASACO, [0.15, 0.17, 0.15], [0.62, 0.08, 0.32], 0.1, 0.085)
    .cone(CASACO, [-0.35, 0.16, 0.05], [-0.66, 0.08, -0.22], 0.1, 0.085);
  const solto = tombar(base([0.08, 0.34, -0.08]), 0.18);
  m.grupo(0.02).ovo(CHAPEU, solto, [0.42, 0.035, 0.38]);
  m.grupo(0.05)
    .cone(CHAPEU, em(solto, [0, 0.02, 0]), em(solto, [0.02, 0.17, 0]), 0.215, 0.17)
    .cone(CHAPEU, em(solto, [0.02, 0.17, 0]), em(solto, [0.12, 0.26, -0.03]), 0.17, 0.09);
  m.grupo(0).cone(FITA, em(solto, [0, 0.045, 0]), em(solto, [0, 0.09, 0]), 0.226, 0.218);
  return m;
}
