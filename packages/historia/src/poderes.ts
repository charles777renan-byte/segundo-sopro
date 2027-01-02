import {
  BOTAO_GRANDE, BOTOES_DE_PODER, combina, ehGrande, ehPoder, habilidadeDoBotao, HABILIDADES_DE_ACHAR, nomeDaEscolha,
  type BotaoDePoder, type Cinto, type Cintos, type Corrente, type Equipamento, type Escolha, type Jeito, type TipoDeArma,
} from '@segundo-sopro/sim';
import poderes from '../textos/poderes.json' with { type: 'json' };

// Os poderes de alguém: os que já achou, os que estão nos botões e o que se lê sobre cada um. O que eles
// fazem na luta fica nas regras; quem decide e guarda é o servidor.

export interface TextoDePoder {
  tipo: string;
  faz: string;
  truque: string;
  /** A pista de quem ainda não o achou. */
  onde: string;
}
/** O Charles pode reescrever tudo em `textos/poderes.json`. */
export const TEXTOS_DOS_PODERES = poderes as Readonly<Record<string, TextoDePoder>>;
export const DA_CORRENTE: Readonly<Record<Corrente, string>> = { brasa: 'Brasa', mare: 'Maré', vendaval: 'Vendaval', raiz: 'Raiz', veu: 'Véu', alvor: 'Alvor' };
export const DO_JEITO: Readonly<Record<Jeito, string>> = { toque: 'Aperte', segurar: 'Segure o botão', carregar: 'Segure e solte', ligar: 'Aperte para ligar e desligar' };

/** O que o servidor conta dos poderes de alguém. */
export interface PoderesDaConta {
  achados: readonly Escolha[];
  /** Os das teclas 1, 2 e 3. */
  cintos: Cintos;
}

const ehEscolha = (valor: unknown): valor is Escolha => typeof valor === 'string' && (ehPoder(valor) || (HABILIDADES_DE_ACHAR as readonly string[]).includes(valor));

/** Por que este poder não fica neste botão, ou nada se fica. */
export function problemaNoBotao(id: Escolha, botao: BotaoDePoder, arma: TipoDeArma, achados: readonly Escolha[]): string | undefined {
  const nome = nomeDaEscolha(id);
  if (!achados.includes(id)) return `Você ainda não achou ${nome}.`;
  if (!combina(id, arma)) return `${nome} não combina com esta arma.`;
  if (ehGrande(id) && botao !== BOTAO_GRANDE) return `${nome} é um poder grande: só cabe na tecla Q.`;
  if (!ehGrande(id) && botao === BOTAO_GRANDE) return `${nome} não é um poder grande: escolha outra tecla.`;
  return undefined;
}

export function problemaDoCinto(cinto: Cinto, arma: TipoDeArma, achados: readonly Escolha[]): string | undefined {
  const postos = new Set<Escolha>();
  for (const botao of BOTOES_DE_PODER) {
    const id = cinto[botao];
    if (!id) continue;
    if (postos.has(id)) return `${nomeDaEscolha(id)} já está em outra tecla.`;
    postos.add(id);
    const problema = problemaNoBotao(id, botao, arma, achados);
    if (problema) return problema;
  }
  return undefined;
}

/** O cinto com este poder neste botão. Se ele estava em outro, os dois trocam de lugar quando dá. */
export function porNoBotao(cinto: Cinto, botao: BotaoDePoder, id: Escolha | undefined): Cinto {
  const novo: Partial<Record<BotaoDePoder, Escolha | null>> = { ...cinto };
  const saiu = cinto[botao];
  delete novo[botao];
  if (!id) return novo;
  const deOnde = BOTOES_DE_PODER.find((b) => cinto[b] === id);
  if (deOnde) {
    delete novo[deOnde];
    if (saiu && deOnde !== botao) novo[deOnde] = saiu;
  }
  novo[botao] = id;
  return novo;
}

/** Quem acaba de achar um poder já o recebe na tecla, se ela está livre: a habilidade vai para a dela, e o resto, para o C ou o Q. */
export function encaixar(cinto: Cinto, id: Escolha, roupa: Equipamento): Cinto {
  const daPeca = BOTOES_DE_PODER.find((botao) => botao !== 'quarto' && habilidadeDoBotao(roupa, botao) === id);
  const botao = ehPoder(id) ? (ehGrande(id) ? BOTAO_GRANDE : 'quarto') : daPeca;
  if (!botao || cinto[botao] || !combina(id, roupa.arma) || BOTOES_DE_PODER.some((b) => cinto[b] === id)) return cinto;
  return { ...cinto, [botao]: id };
}

/** Os botões de um conjunto, todos de uma vez. */
export interface PedidoDosPoderes {
  tipo: 'escolher';
  conjunto: 1 | 2 | 3;
  cinto: Cinto;
}

/** Lê um pedido sem confiar em nada. O que não faz sentido vira `undefined`. */
export function lerPedidoDosPoderes(valor: unknown): PedidoDosPoderes | undefined {
  if (typeof valor !== 'object' || valor === null) return undefined;
  const { tipo, conjunto, cinto } = valor as Record<string, unknown>;
  if (tipo !== 'escolher' || (conjunto !== 1 && conjunto !== 2 && conjunto !== 3)) return undefined;
  const lido = lerCinto(cinto);
  return lido && { tipo, conjunto, cinto: lido };
}

function lerCinto(valor: unknown): Cinto | undefined {
  if (typeof valor !== 'object' || valor === null || Array.isArray(valor)) return undefined;
  const cinto: Partial<Record<BotaoDePoder, Escolha>> = {};
  for (const [botao, id] of Object.entries(valor)) {
    if (!(BOTOES_DE_PODER as readonly string[]).includes(botao) || !ehEscolha(id)) return undefined;
    cinto[botao as BotaoDePoder] = id;
  }
  return cinto;
}

/** O que estava guardado, sem o que não existe mais. */
export function arrumarCintos(valor: unknown): Cintos {
  const um = (i: number): Cinto => {
    const guardado = Array.isArray(valor) ? (valor[i] as Record<string, unknown> | undefined) : undefined;
    return Object.fromEntries(BOTOES_DE_PODER.filter((b) => ehEscolha(guardado?.[b])).map((b) => [b, guardado![b]]));
  };
  return [um(0), um(1), um(2)];
}
