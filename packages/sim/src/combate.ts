import { ESPADA_LONGA, type Arma } from './armas.ts';
import type { Comandos } from './comandos.ts';
import { CURA_DA_POCAO, DT, RECARGA_DA_POCAO, VIDA_DO_JOGADOR } from './constantes.ts';
import { FICHAS, type Inimigo } from './inimigos.ts';
import { mudarDeEstado } from './locomocao.ts';
import type { Mundo } from './mundo.ts';

/** Um clique dado um pouco antes de o golpe acabar vale para o golpe seguinte. */
const MEMORIA_DO_CLIQUE = 0.15;
const TEMPO_ATORDOADO = 0.2;
/** Deste peso para cima, um golpe comum não interrompe o inimigo. */
const PESO_FIRME = 3;
/** Tempo em que o inimigo aparece branco depois de um golpe. */
const DURACAO_DO_CLARAO = 0.1;
/** Colado no jogador, o ângulo não quer dizer nada: o golpe acerta. */
const DISTANCIA_COLADA = 0.5;

/** O ataque básico: começa, acerta em um instante só e termina. */
export function avancarGolpe(mundo: Mundo, comandos: Comandos): void {
  const { jogador } = mundo;
  const arma = ESPADA_LONGA;
  jogador.pedidoDeGolpe = comandos.atacar ? MEMORIA_DO_CLIQUE : Math.max(0, jogador.pedidoDeGolpe - DT);

  if (jogador.golpe) {
    const antes = jogador.golpe.tempo;
    jogador.golpe.tempo += DT;
    if (antes < arma.instante && jogador.golpe.tempo >= arma.instante) acertarNoArco(mundo, arma);
    if (jogador.golpe.tempo < arma.duracao - DT / 2) return;
    jogador.golpe = undefined;
  }
  if (jogador.pedidoDeGolpe <= 0) return;

  jogador.pedidoDeGolpe = 0;
  jogador.ladoDoGolpe = jogador.ladoDoGolpe ? 0 : 1;
  const { x, z, olharX: dirX, olharZ: dirZ, ladoDoGolpe: lado } = jogador;
  jogador.golpe = { tempo: 0, dirX, dirZ };
  mundo.eventos.push({ tipo: 'golpe', x, z, dirX, dirZ, lado });
}

function acertarNoArco(mundo: Mundo, arma: Arma): void {
  const { jogador } = mundo;
  const { dirX, dirZ } = jogador.golpe!;
  const limite = Math.cos(arma.abertura / 2);
  // De trás para a frente, porque quem cai sai da lista
  for (let i = mundo.inimigos.length - 1; i >= 0; i--) {
    const inimigo = mundo.inimigos[i]!;
    const dx = inimigo.x - jogador.x;
    const dz = inimigo.z - jogador.z;
    const distancia = Math.hypot(dx, dz);
    if (distancia > arma.alcance + inimigo.raio) continue;
    const colado = distancia < DISTANCIA_COLADA;
    if (!colado && (dx * dirX + dz * dirZ) / distancia < limite) continue;
    ferirInimigo(mundo, inimigo, arma, colado ? dirX : dx / distancia, colado ? dirZ : dz / distancia);
  }
}

function ferirInimigo(mundo: Mundo, inimigo: Inimigo, arma: Arma, dirX: number, dirZ: number): void {
  const { x, z, tipo, olharX, olharZ } = inimigo;
  inimigo.vida -= arma.dano;
  mundo.eventos.push({ tipo: 'acerto', x, z, dirX, dirZ, dano: arma.dano });
  if (inimigo.vida <= 0) {
    mundo.inimigos.splice(mundo.inimigos.indexOf(inimigo), 1);
    mundo.abatidos++;
    mundo.eventos.push({ tipo: 'abate', inimigo: tipo, x, z, dirX, dirZ, olharX, olharZ });
    return;
  }
  const { peso } = FICHAS[tipo];
  inimigo.clarao = DURACAO_DO_CLARAO;
  if (peso >= PESO_FIRME) return;
  inimigo.velX = (dirX * arma.empurrao) / peso;
  inimigo.velZ = (dirZ * arma.empurrao) / peso;
  inimigo.atordoado = Math.max(inimigo.atordoado, TEMPO_ATORDOADO);
  mudarDeEstado(inimigo, 'perseguindo');
}

export function ferirJogador(mundo: Mundo, dano: number): void {
  const { jogador } = mundo;
  if (jogador.vida <= 0) return;
  if (!mundo.imortal) jogador.vida = Math.max(0, jogador.vida - dano);
  const { x, z } = jogador;
  mundo.eventos.push({ tipo: 'ferido', x, z, dano });
  if (jogador.vida > 0) return;
  jogador.golpe = undefined;
  jogador.velX = jogador.velZ = 0;
  mundo.eventos.push({ tipo: 'queda', x, z });
}

export function avancarPocao({ jogador, eventos }: Mundo, comandos: Comandos): void {
  jogador.recargaDaPocao = Math.max(0, jogador.recargaDaPocao - DT);
  const falta = VIDA_DO_JOGADOR - jogador.vida;
  if (!comandos.beber || falta <= 0 || jogador.pocoes <= 0 || jogador.recargaDaPocao > 0) return;
  const quanto = Math.min(CURA_DA_POCAO, falta);
  jogador.pocoes--;
  jogador.vida += quanto;
  jogador.recargaDaPocao = RECARGA_DA_POCAO;
  eventos.push({ tipo: 'cura', x: jogador.x, z: jogador.z, quanto });
}
