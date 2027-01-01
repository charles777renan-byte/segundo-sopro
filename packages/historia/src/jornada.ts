import { MISSOES, MORADORES, type Missao, type Opcao, type Passo, type Servico } from './textos.ts';

// O diário de cada um: que missões acabaram, em que passo estão as outras e o que foi escolhido. Aqui só
// há contas: recebe um fato e responde o diário novo. Quem guarda e quem entrega o prêmio é o servidor.

export interface Andamento {
  passo: number;
  /** Quanto já foi feito do passo: metros, vezes, ou quais alvos. */
  feito: number;
  alvos?: string[];
}
export interface Jornada {
  feitas: string[];
  andamento: Record<string, Andamento>;
  /** O que foi respondido em cada missão que pergunta. */
  escolhas: Record<string, string>;
  /** Os contratos aceitos: são missões feitas na hora. */
  contratos: Missao[];
}

/** O que aconteceu com alguém e pode mexer no diário. */
export type Fato =
  | { tipo: 'andou'; metros: number }
  /** Com mais de um assunto com a mesma pessoa, vale um por conversa. */
  | { tipo: 'falou'; com: string; opcao?: string | undefined; missao?: string | undefined }
  | { tipo: 'chegou'; alvo: string }
  | { tipo: 'limpou'; alvo: string }
  | { tipo: 'usou'; alvo: string }
  /** O tempo do passo acabou: os alvos se apagam. */
  | { tipo: 'esgotou'; missao: string }
  | { tipo: 'restaurou' | 'vestiu' | 'elite' }
  | { tipo: 'venceuFenda'; nivel: number };

export interface Resultado {
  jornada: Jornada;
  /** Passos que acabaram agora, com o que se lê depois deles. */
  passos: { missao: Missao; passo: Passo }[];
  /** Missões que acabaram agora. */
  acabadas: Missao[];
}

export function jornadaNova(): Jornada {
  return { feitas: [], andamento: {}, escolhas: {}, contratos: [] };
}

/** As que dá para fazer agora, com o passo em que estão. */
export function emAndamento(jornada: Jornada): { missao: Missao; passo: Passo; andamento: Andamento }[] {
  const abertas = MISSOES.filter(({ id, depoisDe }) => !jornada.feitas.includes(id) && depoisDe.every((d) => jornada.feitas.includes(d)));
  return [...abertas, ...jornada.contratos].map((missao) => {
    const andamento = jornada.andamento[missao.id] ?? { passo: 0, feito: 0 };
    return { missao, passo: missao.passos[andamento.passo]!, andamento };
  });
}

export function acontecer(antes: Jornada, fato: Fato): Resultado {
  let jornada = antes;
  const passos: Resultado['passos'] = [];
  const acabadas: Missao[] = [];
  for (const { missao, passo, andamento } of emAndamento(antes)) {
    const novo = avancarPasso(missao, passo, andamento, fato);
    if (!novo) continue;
    jornada = { ...jornada, andamento: { ...jornada.andamento, [missao.id]: novo.andamento } };
    if (fato.tipo === 'falou' && fato.opcao !== undefined && novo.acabou) jornada.escolhas = { ...jornada.escolhas, [missao.id]: fato.opcao };
    if (!novo.acabou) continue;
    passos.push({ missao, passo });
    if (andamento.passo + 1 < missao.passos.length) continue;
    acabadas.push(missao);
    const { [missao.id]: _, ...resto } = jornada.andamento;
    jornada.andamento = resto;
    if (missao.tipo === 'contrato') jornada.contratos = jornada.contratos.filter(({ id }) => id !== missao.id);
    else jornada.feitas = [...jornada.feitas, missao.id];
  }
  return { jornada, passos, acabadas };
}

function avancarPasso(missao: Missao, passo: Passo, andamento: Andamento, fato: Fato): { andamento: Andamento; acabou: boolean } | undefined {
  const seguinte = { andamento: { passo: andamento.passo + 1, feito: 0 }, acabou: true };
  const contar = (quanto: number, total: number) => {
    const feito = andamento.feito + quanto;
    return feito >= total ? seguinte : { andamento: { ...andamento, feito }, acabou: false };
  };
  switch (passo.tipo) {
    case 'andar':
      return fato.tipo === 'andou' ? contar(fato.metros, passo.quantos) : undefined;
    case 'falar': {
      if (fato.tipo !== 'falou' || fato.com !== passo.com || (fato.missao !== undefined && fato.missao !== missao.id)) return undefined;
      // Com uma pergunta aberta, só a resposta encerra a conversa
      if (passo.opcoes && !passo.opcoes.some(({ id }) => id === fato.opcao)) return undefined;
      return seguinte;
    }
    case 'chegar':
      return fato.tipo === 'chegou' && fato.alvo === passo.alvo ? seguinte : undefined;
    case 'limpar':
      return fato.tipo === 'limpou' && fato.alvo === passo.alvo ? seguinte : undefined;
    case 'usar': {
      if (fato.tipo === 'esgotou') return fato.missao === missao.id && andamento.feito > 0 ? { andamento: { passo: andamento.passo, feito: 0 }, acabou: false } : undefined;
      if (fato.tipo !== 'usou') return undefined;
      const todos = passo.alvos ?? [passo.alvo!];
      const alvos = andamento.alvos ?? [];
      if (!todos.includes(fato.alvo) || alvos.includes(fato.alvo)) return undefined;
      if (alvos.length + 1 >= todos.length) return seguinte;
      return { andamento: { ...andamento, feito: alvos.length + 1, alvos: [...alvos, fato.alvo] }, acabou: false };
    }
    case 'restaurar':
      return fato.tipo === 'restaurou' ? contar(1, passo.quantos) : undefined;
    case 'vestir':
      return fato.tipo === 'vestiu' ? contar(1, passo.quantos) : undefined;
    case 'elite':
      return fato.tipo === 'elite' ? contar(1, passo.quantos) : undefined;
    case 'fenda':
      return fato.tipo === 'venceuFenda' && fato.nivel >= passo.nivel ? seguinte : undefined;
  }
}

/** Se usar isto agora serve para alguma missão. */
export function podeUsar(jornada: Jornada, alvo: string): boolean {
  return emAndamento(jornada).some(
    ({ passo, andamento }) => passo.tipo === 'usar' && (passo.alvos ?? [passo.alvo]).includes(alvo) && !andamento.alvos?.includes(alvo),
  );
}

export interface Conversa {
  com: string;
  falas: string[];
  opcoes: Opcao[];
  servico?: Servico;
  /** A missão de que a conversa faz parte: terminar de ouvir conta. */
  missao?: string;
}

/** O que alguém tem a dizer agora. O número escolhe entre as falas de um dia comum. */
export function conversar(jornada: Jornada, com: string, vez = 0): Conversa | undefined {
  const morador = MORADORES.find(({ id }) => id === com);
  if (!morador) return undefined;
  const servico = morador.servico ? { servico: morador.servico } : {};
  for (const { missao, passo } of emAndamento(jornada)) {
    if (passo.tipo === 'falar' && passo.com === com) return { com, falas: passo.falas ?? [], opcoes: passo.opcoes ?? [], missao: missao.id, ...servico };
  }
  const mudou = morador.depois?.findLast(
    ({ missao, escolha }) => jornada.feitas.includes(missao) && (escolha === undefined || jornada.escolhas[missao] === escolha),
  );
  const falas = mudou?.falas ?? morador.falas;
  return { com, falas: [falas[vez % falas.length]!], opcoes: [], ...servico };
}

/** O que se ouve depois de responder a uma pergunta. */
export function respostaDe(jornada: Jornada, com: string, opcao: string): string[] {
  for (const { passo } of emAndamento(jornada)) if (passo.tipo === 'falar' && passo.com === com) return passo.respostas?.[opcao] ?? [];
  return [];
}
