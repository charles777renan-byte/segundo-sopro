import { HABILIDADES, habilidadeDoBotao, RECARGA_DA_POCAO, type Botao, type Jogador } from '@segundo-sopro/sim';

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
    const { pocoes, recargaDaPocao } = jogador;
    return {
      falta: recargaDaPocao / RECARGA_DA_POCAO,
      segundos: Math.ceil(recargaDaPocao),
      cargas: pocoes,
      apagado: pocoes === 0,
    };
  }
  const id = habilidadeDoBotao(jogador.equipamento, botao);
  const ficha = HABILIDADES[id];
  const { cargas, recarga } = jogador.usos[id];
  const falta = cargas > 0 ? 0 : recarga;
  return {
    falta: falta / ficha.recarga,
    segundos: Math.ceil(falta),
    cargas: ficha.cargas > 1 ? cargas : undefined,
    apagado: jogador.sopro < ficha.custo,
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

/** Percebe quando uma habilidade termina de recarregar, para o botão brilhar. */
export function criarVoltas() {
  let roupa: Jogador['equipamento'] | undefined;
  const esperando = new Set<Botao>();

  return {
    atualizar(jogador: Jogador): readonly Botao[] {
      // Com outra roupa os botões são outros: nada voltou
      if (jogador.equipamento !== roupa) esperando.clear();
      roupa = jogador.equipamento;
      return COM_RECARGA.filter((botao) => {
        const pronto = jogador.usos[habilidadeDoBotao(jogador.equipamento, botao)].cargas > 0;
        if (!pronto) esperando.add(botao);
        return pronto && esperando.delete(botao);
      });
    },
    limpar: () => esperando.clear(),
  };
}
