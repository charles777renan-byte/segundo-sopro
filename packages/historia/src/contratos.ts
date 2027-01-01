import { NOMES_DE_ELITE, TEXTOS_DOS_CONTRATOS, type Missao, type Passo } from './textos.ts';

/** Onde um contrato pode mandar alguém. */
export interface LugarDeContrato {
  mapa: string;
  nomeDoMapa: string;
  farol: string;
  nivel: number;
  acampamentos: readonly { id: string; nome: string; elite: boolean }[];
}

/** A lista muda a cada 6 horas. */
const HORAS = 6;
const CONTRATOS_POR_VEZ = 3;
const PRATA = { cacar: 70, recuperar: 55, investigar: 50, defender: 85 };

export function turnoDe(agora: number): number {
  return Math.floor(agora / (HORAS * 3600e3));
}

/** Os três contratos de agora. O mesmo turno dá sempre os mesmos, para todo mundo. */
export function contratosDoTurno(turno: number, lugares: readonly LugarDeContrato[]): Missao[] {
  let semente = Math.imul(turno, 2654435761) >>> 0;
  const sorte = () => {
    semente = (Math.imul(semente, 1664525) + 1013904223) >>> 0;
    return (semente >>> 8) / 16777216;
  };
  const um = <T>(lista: readonly T[]): T => lista[Math.floor(sorte() * lista.length)]!;
  const acoes = ['cacar', 'recuperar', 'investigar', 'defender'] as const;
  const sobram = [...acoes];
  return Array.from({ length: CONTRATOS_POR_VEZ }, (_, i) => {
    const acao = sobram.splice(Math.floor(sorte() * sobram.length), 1)[0]!;
    const lugar = um(lugares);
    const alvo = um(acao === 'cacar' ? lugar.acampamentos.filter(({ elite }) => elite) : lugar.acampamentos);
    const outro = um(lugar.acampamentos.filter(({ id }) => id !== alvo.id));
    const elite = um(NOMES_DE_ELITE);
    const escrever = (texto: string) => texto.replaceAll('{elite}', elite).replaceAll('{lugar}', `"${alvo.nome}"`).replaceAll('{farol}', lugar.farol);
    const limpar = ({ id, nome }: { id: string; nome: string }): Passo => ({ tipo: 'limpar', alvo: id, texto: `Limpe "${nome}", em ${lugar.nomeDoMapa}` });
    const passos: Record<(typeof acoes)[number], Passo[]> = {
      cacar: [{ ...limpar(alvo), texto: `Derrube ${elite} e quem o segue: "${alvo.nome}", em ${lugar.nomeDoMapa}` }],
      recuperar: [limpar(alvo)],
      investigar: [limpar(alvo)],
      defender: [limpar(alvo), limpar(outro)],
    };
    const nomes = { cacar: `Caçar ${elite}`, recuperar: 'Recuperar o que é de alguém', investigar: 'Descobrir quem sumiu', defender: `Defender o ${lugar.farol}` };
    return {
      id: `contrato-${turno}-${i}`,
      nome: nomes[acao],
      tipo: 'contrato',
      depoisDe: [],
      mapa: lugar.mapa,
      texto: escrever(um(TEXTOS_DOS_CONTRATOS[acao])),
      passos: [...passos[acao], { tipo: 'falar', com: 'corva', texto: 'Receba com Mestra Corva', falas: ['Contrato bom é o que você volta para receber. Toma.'] }],
      premio: { prata: PRATA[acao] + 20 * lugar.nivel, pilhas: { ecoFraco: 2 } },
    } satisfies Missao;
  });
}
