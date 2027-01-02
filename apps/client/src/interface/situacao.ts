import {
  CONSUMIVEIS,
  consumivelDaVez,
  custoDe,
  podePagar,
  habilidadeDoBotao,
  recargaDe,
  RECARGA_DA_POCAO,
  type Botao,
  type Equipamento,
  type Jogador,
} from '@segundo-sopro/sim';

export type BotaoDaBarra = Botao | 'basico' | 'pocao';
const COM_RECARGA: readonly Botao[] = ['principal', 'suprema', 'peito', 'elmo', 'botas'];

export interface Situacao {
  /** Parte da recarga que falta, de 0 a 1. Zero é pronto. */
  falta: number;
  segundos: number;
  /** Quantos usos restam, para o que tem mais de um. */
  cargas: number | undefined;
  /** Falta Sopro ou acabou a poção. */
  apagado: boolean;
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
  const id = habilidadeDoBotao(jogador.equipamento, botao);
  const { cargas, recarga, descanso } = jogador.usos[id];
  // As do peito também esperam o efeito anterior descansar
  const falta = Math.max(cargas > 0 ? 0 : recarga, descanso);
  return {
    falta: Math.min(1, falta / recargaDe(jogador, id)),
    segundos: Math.ceil(falta),
    cargas: jogador.ficha.habilidades[id].cargas > 1 ? cargas : undefined,
    apagado: !podePagar(jogador, custoDe(jogador, id)),
  };
}

/** O que se vê no botão, em palavras, para leitor de tela. */
export function fraseDaSituacao({ segundos, cargas, apagado }: Situacao, botao: BotaoDaBarra): string {
  if (botao === 'pocao' && apagado) return 'acabou';
  const partes = segundos > 0 ? [`recarregando, ${segundos} s`] : apagado ? [] : ['pronto'];
  if (apagado) partes.push('falta Sopro');
  if (cargas !== undefined) partes.push(cargas === 1 ? '1 uso' : `${cargas} usos`);
  return partes.join(', ');
}

/** A roupa em uma palavra. Pela rede ela chega em um objeto novo a cada passo, e comparar o objeto não serve. */
export function chaveDaRoupa({ arma, peito, elmo, botas }: Equipamento): string {
  return `${arma} ${peito} ${elmo} ${botas}`;
}

/** Percebe quando uma habilidade termina de recarregar, para o botão brilhar. */
export function criarVoltas() {
  let roupa = '';
  const esperando = new Set<Botao>();

  return {
    atualizar(jogador: Jogador): readonly Botao[] {
      // Com outra roupa os botões são outros: nada voltou
      const agora = chaveDaRoupa(jogador.equipamento);
      if (agora !== roupa) esperando.clear();
      roupa = agora;
      return COM_RECARGA.filter((botao) => {
        const { cargas, descanso } = jogador.usos[habilidadeDoBotao(jogador.equipamento, botao)];
        const pronto = cargas > 0 && descanso <= 0;
        if (!pronto) esperando.add(botao);
        return pronto && esperando.delete(botao);
      });
    },
    limpar: () => esperando.clear(),
  };
}
