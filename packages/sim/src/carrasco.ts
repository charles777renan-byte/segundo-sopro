import { cabe } from './acampamentos.ts';
import { FICHAS, surgir, type Inimigo, type Visao } from './inimigos.ts';
import { frear, irPara, mudarDeEstado, olharPara } from './locomocao.ts';
import type { Mundo } from './mundo.ts';
import { sortear } from './sorteio.ts';
import { apagarAmeacas, marcarCordas, marcarCorte, marcarSentenca } from './zonas.ts';

/** O que ele prepara, pelo número guardado em `golpe`. */
export const GOLPES_DO_CARRASCO = { corte: 0, sentenca: 1, cordas: 2, plateia: 3 } as const;
const PREPARO = [0.95, 3, 1.2, 1.2] as const;
const RECUPERACAO = [0.9, 1.6, 0.8, 0.6] as const;
const LONGE_PARA_AS_CORDAS = 5.5;
const INTERVALO_DA_PLATEIA = 30;
const PRIMEIRA_PLATEIA = 14;
const SUSSURROS = 12;
const MAXIMO_DE_SUSSURROS = 24;
const RAIO_DA_PLATEIA = 10.5;
/** De quantos em quantos golpes vem a Sentença. */
const RITMO_DA_SENTENCA = 3;

/** O chefe da Fenda de Caça. Todo golpe dele aparece antes no chão; só a Sentença pede um pilar. */
export function agirComoCarrasco(carrasco: Inimigo, mundo: Mundo, visao: Visao): void {
  const { jogador, distancia } = visao;
  const { golpe } = carrasco;
  const { sentenca, corte, cordas, plateia } = GOLPES_DO_CARRASCO;
  switch (carrasco.estado) {
    case 'preparando':
      frear(carrasco);
      if (golpe === sentenca) olharPara(carrasco, jogador.x, jogador.z);
      if (carrasco.tempo < PREPARO[golpe]!) return;
      if (golpe === plateia) chamarPlateia(mundo, carrasco);
      return mudarDeEstado(carrasco, 'recuperando');
    case 'recuperando':
      frear(carrasco);
      if (carrasco.tempo < RECUPERACAO[golpe]!) return;
      carrasco.recarga = 0.4 + sortear(mundo) * 0.7;
      return mudarDeEstado(carrasco, 'perseguindo');
    default: {
      if (carrasco.fase === 0) {
        // Primeira vez que ele vê alguém: a plateia ainda demora
        carrasco.fase = 1;
        carrasco.espera = PRIMEIRA_PLATEIA;
      }
      const andar = () => (distancia > 2.4 ? irPara(carrasco, visao.x, visao.z, FICHAS.carrasco.velocidade) : frear(carrasco));
      if (carrasco.recarga > 0) return andar();
      if (carrasco.espera <= 0) return preparar(carrasco, plateia);
      if (carrasco.fase % RITMO_DA_SENTENCA === 0) {
        preparar(carrasco, sentenca, jogador);
        for (const alvo of marcados(mundo, carrasco, jogador.id)) marcarSentenca(mundo, carrasco, alvo, carrasco.vida <= carrasco.vidaMaxima / 2);
        return;
      }
      if (distancia < FICHAS.carrasco.alcance) {
        preparar(carrasco, corte, jogador);
        return marcarCorte(mundo, carrasco);
      }
      if (distancia > LONGE_PARA_AS_CORDAS) {
        preparar(carrasco, cordas, jogador);
        return marcarCordas(mundo, carrasco, jogador, sortear(mundo) * Math.PI);
      }
      return andar();
    }
  }
}

function preparar(carrasco: Inimigo, golpe: number, para?: { x: number; z: number }): void {
  carrasco.golpe = golpe;
  carrasco.fase++;
  if (para) olharPara(carrasco, para.x, para.z);
  mudarDeEstado(carrasco, 'preparando');
}

/** Um jogador; com um quinto da vida, dois de uma vez, se houver. */
function marcados({ jogadores }: Mundo, { vida, vidaMaxima }: Inimigo, primeiro: number): number[] {
  const outro = vida <= vidaMaxima / 5 ? jogadores.find((j) => j.id !== primeiro && j.vida > 0) : undefined;
  return outro ? [primeiro, outro.id] : [primeiro];
}

function chamarPlateia(mundo: Mundo, carrasco: Inimigo): void {
  carrasco.espera = INTERVALO_DA_PLATEIA;
  const vivos = mundo.inimigos.filter(({ tipo }) => tipo === 'sussurro').length;
  for (let i = 0; i < Math.min(SUSSURROS, MAXIMO_DE_SUSSURROS - vivos); i++) {
    const angulo = (i / SUSSURROS) * Math.PI * 2;
    const [x, z] = [carrasco.larX + Math.cos(angulo) * RAIO_DA_PLATEIA, carrasco.larZ + Math.sin(angulo) * RAIO_DA_PLATEIA];
    if (!cabe(mundo, x, z, 0.4)) continue;
    surgir(mundo, 'sussurro', x, z, { semSaque: true, alvo: carrasco.alvo });
    mundo.eventos.push({ tipo: 'levantou', x, z });
  }
}

/** Ele não morre: larga o machado, e a plateia some. */
export function render(mundo: Mundo, carrasco: Inimigo, autor: number): void {
  const { x, z } = carrasco;
  Object.assign(carrasco, { vida: 1, velX: 0, velZ: 0, queimando: 0, marcado: 0 });
  mudarDeEstado(carrasco, 'rendido');
  mundo.abatidos++;
  apagarAmeacas(mundo);
  for (const { x: ondeX, z: ondeZ } of mundo.inimigos.filter((i) => i !== carrasco)) mundo.eventos.push({ tipo: 'levantou', x: ondeX, z: ondeZ });
  // Trocada depois do passo: quem chamou ainda percorre a lista antiga
  mundo.inimigos.splice(0, mundo.inimigos.length, carrasco);
  mundo.eventos.push({ tipo: 'rendeu', jogador: autor, x, z });
}
