import {
  HABILIDADES, habilidadeDoBotao, TIPOS_DA_HABILIDADE, TIPOS_DE_ARMA, type Botao, type Equipamento, type IdDeEntalhe, type IdDeHabilidade, type TipoDeHabilidade,
} from '@segundo-sopro/sim';

// Os entalhes: o que cada um muda, o que cobra e em que habilidade cabe.

export interface FichaDeEntalhe {
  nome: string;
  muda: string;
  cobra: string;
  /** Onde cabe, olhando só para a habilidade. */
  cabe(id: IdDeHabilidade, botao: Botao): boolean;
}

const tem = (id: IdDeHabilidade, ...tipos: TipoDeHabilidade[]) => tipos.every((tipo) => TIPOS_DA_HABILIDADE[id].includes(tipo));
const custa = (id: IdDeHabilidade) => HABILIDADES[id].custo > 0;
const fere = (id: IdDeHabilidade) => tem(id, 'dano');

export const FICHAS_DOS_ENTALHES: Readonly<Record<IdDeEntalhe, FichaDeEntalhe>> = {
  repetir: { nome: 'Repetir', muda: 'A habilidade sai de novo meio segundo depois, com 35% do dano', cobra: '60% mais custo', cabe: (id) => fere(id) && custa(id) },
  partir: { nome: 'Partir', muda: 'Dois projéteis a mais', cobra: '25% menos dano em cada', cabe: (id) => tem(id, 'projetil') },
  juntar: { nome: 'Juntar', muda: 'Todos os projéteis viram um só, com 70% do dano somado', cobra: 'Perde a área coberta', cabe: (id) => id === 'flechaDividida' },
  atravessar: { nome: 'Atravessar', muda: 'Atravessa três inimigos a mais', cobra: '15% menos dano', cabe: (id) => tem(id, 'projetil') },
  alargar: { nome: 'Alargar', muda: '25% mais área', cobra: '15% menos dano, ou 25% mais recarga se ela não fere', cabe: (id) => tem(id, 'area') },
  apertar: { nome: 'Apertar', muda: '25% mais dano', cobra: '35% menos área', cabe: (id) => tem(id, 'dano', 'area') },
  guardar: { nome: 'Guardar', muda: 'Um uso guardado a mais', cobra: '40% mais recarga', cabe: (_, botao) => botao !== 'suprema' },
  apressar: { nome: 'Apressar', muda: '25% menos recarga', cobra: '40% mais custo', cabe: custa },
  poupar: { nome: 'Poupar', muda: '35% menos custo', cobra: '15% menos dano', cabe: (id) => fere(id) && custa(id) },
  gastar: { nome: 'Gastar', muda: '30% mais dano', cobra: '50% mais custo', cabe: (id) => fere(id) && custa(id) },
  demorar: { nome: 'Demorar', muda: '35% mais dano', cobra: 'Sai 0,6 segundo depois', cabe: (id) => tem(id, 'dano', 'area') },
  acender: { nome: 'Acender', muda: 'Deixa Queimando', cobra: '15% menos dano direto', cabe: fere },
  abalar: { nome: 'Abalar', muda: 'Deixa Abalado', cobra: '15% menos dano', cabe: fere },
  prender: { nome: 'Prender', muda: 'Deixa Preso o primeiro atingido', cobra: '20% menos dano', cabe: fere },
  puxar: { nome: 'Puxar', muda: 'Puxa os inimigos para o meio do golpe', cobra: '15% menos dano', cabe: (id) => tem(id, 'dano', 'area') },
  colher: { nome: 'Colher', muda: 'Cada derrubado por ela devolve 3 de Sopro', cobra: '20% mais custo', cabe: (id) => fere(id) && custa(id) },
  proteger: { nome: 'Proteger', muda: 'Ao usar, um escudo de 10 por 2 segundos, uma vez a cada 4 segundos', cobra: '25% mais recarga', cabe: () => true },
  reagir: { nome: 'Reagir', muda: 'Sai sozinha quando você cai abaixo de metade da vida', cobra: 'Não sai mais pela tecla; 50% mais recarga', cabe: (_, botao) => botao === 'peito' || botao === 'elmo' },
};

const NAO_COMBINAM: readonly (readonly [IdDeEntalhe, IdDeEntalhe])[] = [
  ['partir', 'juntar'], ['alargar', 'apertar'], ['poupar', 'gastar'], ['guardar', 'apressar'],
];

/** Em que Maestria se abre cada encaixe. */
/** Os botões que vêm de uma peça. O quarto só tem o que for escolhido. */
type BotaoDePeca = Exclude<Botao, 'quarto'>;
const ABRE_EM: Record<BotaoDePeca, readonly number[]> = {
  principal: [1, 25, 60], suprema: [1, 40], peito: [1, 40], elmo: [1, 40], botas: [1, 40],
};
export const encaixesDe = (botao: BotaoDePeca, maestria: number): number => ABRE_EM[botao].filter((nivel) => maestria >= nivel).length;

export const BOTOES: readonly BotaoDePeca[] = ['principal', 'suprema', 'peito', 'elmo', 'botas'];

/** De que tecla é cada habilidade, e que família dá a Maestria dela. */
export const DONA_DA_HABILIDADE: Readonly<Record<IdDeHabilidade, { botao: BotaoDePeca; vem: string }>> = (() => {
  const lista: [IdDeHabilidade, { botao: BotaoDePeca; vem: string }][] = [];
  for (const arma of TIPOS_DE_ARMA) {
    for (const linha of ['guardiao', 'cacador', 'arcanista'] as const) {
      const roupa: Equipamento = { arma, peito: linha, elmo: linha, botas: linha };
      for (const botao of BOTOES) {
        const id = habilidadeDoBotao(roupa, botao);
        if (id) lista.push([id, { botao, vem: botao === 'principal' || botao === 'suprema' ? arma : linha }]);
      }
    }
  }
  return Object.fromEntries(lista) as Record<IdDeHabilidade, { botao: BotaoDePeca; vem: string }>;
})();

export type Gravados = Readonly<Partial<Record<IdDeHabilidade, readonly IdDeEntalhe[]>>>;

/** Por que estes entalhes não cabem na habilidade, ou nada se cabem. `maestria` é a da arma ou da linha dela. */
export function problemaDoEncaixe(id: IdDeHabilidade, postos: readonly IdDeEntalhe[], meus: readonly IdDeEntalhe[], maestria: number): string | undefined {
  const { botao } = DONA_DA_HABILIDADE[id];
  const lugares = encaixesDe(botao, maestria);
  if (postos.length > lugares) return `${HABILIDADES[id].nome} só tem ${lugares} ${lugares === 1 ? 'encaixe' : 'encaixes'} agora.`;
  if (new Set(postos).size !== postos.length) return 'O mesmo entalhe não entra duas vezes na mesma habilidade.';
  for (const entalhe of postos) {
    const ficha = FICHAS_DOS_ENTALHES[entalhe];
    if (!meus.includes(entalhe)) return `Você ainda não tem o entalhe ${ficha.nome}.`;
    if (!ficha.cabe(id, botao)) return `${ficha.nome} não serve em ${HABILIDADES[id].nome}.`;
  }
  for (const [a, b] of NAO_COMBINAM) {
    if (postos.includes(a) && postos.includes(b)) return `${FICHAS_DOS_ENTALHES[a].nome} e ${FICHAS_DOS_ENTALHES[b].nome} não ficam juntos.`;
  }
  return undefined;
}
