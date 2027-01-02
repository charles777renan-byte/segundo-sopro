import {
  CONSUMIVEIS,
  consumivelDaVez,
  custoDe,
  podePagar,
  combina,
  ehPoder,
  fichaDoPoder,
  HABILIDADES,
  noBotao,
  recargaDe,
  RECARGA_DA_POCAO,
  type Botao,
  type Equipamento,
  type Escolha,
  type Jogador,
} from '@segundo-sopro/sim';

export type BotaoDaBarra = Botao | 'basico' | 'pocao';
const COM_RECARGA: readonly Botao[] = ['principal', 'suprema', 'peito', 'elmo', 'quarto', 'botas'];

export interface Situacao {
  /** Parte da recarga que falta, de 0 a 1. Zero é pronto. */
  falta: number;
  segundos: number;
  /** Quantos usos restam, para o que tem mais de um. */
  cargas: number | undefined;
  /** Falta Sopro ou acabou a poção. */
  apagado: boolean;
  /** Uma aura, uma forma ou uma sombra que está valendo agora, ou um poder que está sendo segurado. */
  ligado?: boolean;
}

const VAZIO: Situacao = { falta: 0, segundos: 0, cargas: undefined, apagado: true };

/** Quantos usos restam, e quanto falta para o próximo. */
function usoDe({ usos, poderes, ficha }: Jogador, id: Escolha): { cargas: number; recarga: number; descanso: number } {
  if (!ehPoder(id)) return usos[id];
  return { ...(poderes.usos[id] ?? { cargas: ficha.poderes[id].cargas, recarga: 0 }), descanso: 0 };
}

function estaLigado({ poderes }: Jogador, id: Escolha): boolean {
  return (id === 'inverno' && poderes.inverno) || (id === 'pele' && poderes.lobo > 0) || (id === 'sombra' && poderes.sombra > 0) || poderes.segurando?.poder === id;
}

export function situacaoDoBotao(jogador: Jogador, botao: BotaoDaBarra): Situacao {
  if (botao === 'basico') return { falta: 0, segundos: 0, cargas: undefined, apagado: false };
  if (botao === 'pocao') {
    const { pocoes, recargaDaPocao, guardados } = jogador;
    const daBolsa = consumivelDaVez(jogador);
    const cargas = daBolsa ? guardados : pocoes;
    return {
      falta: Math.min(1, recargaDaPocao / (daBolsa ? CONSUMIVEIS[daBolsa].recarga : RECARGA_DA_POCAO)),
      segundos: Math.ceil(recargaDaPocao),
      cargas,
      apagado: cargas === 0,
    };
  }
  const id = noBotao(jogador, botao);
  if (!id) return VAZIO;
  const { cargas, recarga, descanso } = usoDe(jogador, id);
  // Um lobo só tem a esquiva e a volta; e com outra arma na mão o poder não sai
  const naoSai = !combina(id, jogador.equipamento.arma) || (jogador.poderes.lobo > 0 && botao !== 'botas' && id !== 'pele');
  // As do peito também esperam o efeito anterior descansar
  const falta = Math.max(cargas > 0 ? 0 : recarga, descanso);
  return {
    falta: Math.min(1, falta / recargaDe(jogador, id)),
    segundos: Math.ceil(falta),
    cargas: (ehPoder(id) ? jogador.ficha.poderes[id] : jogador.ficha.habilidades[id]).cargas > 1 ? cargas : undefined,
    apagado: naoSai || (!podePagar(jogador, custoDe(jogador, id)) && !estaLigado(jogador, id)),
    ...(estaLigado(jogador, id) && { ligado: true }),
  };
}

/** O que se vê no botão, em palavras, para leitor de tela. */
export function fraseDaSituacao({ segundos, cargas, apagado, ligado }: Situacao, botao: BotaoDaBarra): string {
  if (botao === 'pocao' && apagado) return 'acabou';
  if (ligado) return 'ligado';
  const partes = segundos > 0 ? [`recarregando, ${segundos} s`] : apagado ? [] : ['pronto'];
  if (apagado) partes.push('falta Sopro');
  if (cargas !== undefined) partes.push(cargas === 1 ? '1 uso' : `${cargas} usos`);
  return partes.join(', ');
}

/** A roupa em uma palavra. Pela rede ela chega em um objeto novo a cada passo, e comparar o objeto não serve. */
export function chaveDaRoupa({ arma, peito, elmo, botas }: Equipamento): string {
  return `${arma} ${peito} ${elmo} ${botas}`;
}

/** A roupa e o que está em cada botão. */
export const chaveDosBotoes = (jogador: Jogador): string => `${chaveDaRoupa(jogador.equipamento)} ${COM_RECARGA.map((botao) => noBotao(jogador, botao)).join(' ')}`;

/** O que se lê de preço e de espera de uma habilidade ou de um poder. */
export function precoEEspera(jogador: Jogador, id: Escolha): string[] {
  const escrever = (n: number) => new Intl.NumberFormat('pt-BR').format(Math.round(n * 10) / 10);
  const custo = custoDe(jogador, id);
  const porSegundo = ehPoder(id) ? fichaDoPoder(id).porSegundo : 0;
  const cargas = ehPoder(id) ? fichaDoPoder(id).cargas : HABILIDADES[id].cargas;
  return [
    custo > 0 ? `${escrever(custo)} de Sopro${porSegundo ? ` e mais ${escrever(porSegundo)} por segundo` : ''}` : 'Sem custo',
    `${escrever(recargaDe(jogador, id))} s de recarga${cargas > 1 ? `, e guarda ${cargas} usos` : ''}`,
  ];
}

/** Percebe quando uma habilidade termina de recarregar, para o botão brilhar. */
export function criarVoltas() {
  let roupa = '';
  const esperando = new Set<Botao>();

  return {
    atualizar(jogador: Jogador): readonly Botao[] {
      // Com outra roupa os botões são outros: nada voltou
      const agora = chaveDosBotoes(jogador);
      if (agora !== roupa) esperando.clear();
      roupa = agora;
      return COM_RECARGA.filter((botao) => {
        const id = noBotao(jogador, botao);
        if (!id) return false;
        const { cargas, descanso } = usoDe(jogador, id);
        const pronto = cargas > 0 && descanso <= 0;
        if (!pronto) esperando.add(botao);
        return pronto && esperando.delete(botao);
      });
    },
    limpar: () => esperando.clear(),
  };
}
