import { resolverParedes, type Corpo } from './colisao.ts';
import { ferirJogador } from './combate.ts';
import { DT } from './constantes.ts';
import { proximoPonto } from './mapa.ts';
import type { Mundo } from './mundo.ts';

export type TipoDeInimigo = 'rato';

export interface FichaDeInimigo {
  vida: number;
  raio: number;
  velocidade: number;
  dano: number;
  /** Distância em que ele para e se prepara para atacar. */
  alcance: number;
  /** Tempo do aviso antes do ataque. */
  preparo: number;
  duracaoDoBote: number;
  velocidadeDoBote: number;
  /** Tempo parado depois do ataque: é a chance de o jogador revidar. */
  recuperacao: number;
}

export const FICHAS: Record<TipoDeInimigo, FichaDeInimigo> = {
  rato: {
    vida: 22,
    raio: 0.38,
    velocidade: 5,
    dano: 8,
    alcance: 1.8,
    preparo: 0.35,
    duracaoDoBote: 0.22,
    velocidadeDoBote: 9,
    recuperacao: 0.7,
  },
};

export type EstadoDeInimigo = 'perseguindo' | 'preparando' | 'atacando' | 'recuperando';

export interface Inimigo extends Corpo {
  id: number;
  tipo: TipoDeInimigo;
  xAnterior: number;
  zAnterior: number;
  velX: number;
  velZ: number;
  olharX: number;
  olharZ: number;
  vida: number;
  estado: EstadoDeInimigo;
  /** Segundos no estado atual. */
  tempo: number;
  /** Segundos que faltam para se recompor de um golpe recebido. */
  atordoado: number;
}

/** Quanto maior, mais rápido ele muda de direção. */
const AGILIDADE = 9;
/** Quanto do empurrão se perde por segundo. */
const ATRITO = 9;
const FOLGA_DA_MORDIDA = 0.12;

export function surgir(mundo: Mundo, tipo: TipoDeInimigo, x: number, z: number): Inimigo {
  const { vida, raio } = FICHAS[tipo];
  const inimigo: Inimigo = {
    id: mundo.proximoId++,
    tipo,
    x,
    z,
    raio,
    xAnterior: x,
    zAnterior: z,
    velX: 0,
    velZ: 0,
    olharX: 0,
    olharZ: 1,
    vida,
    estado: 'perseguindo',
    tempo: 0,
    atordoado: 0,
  };
  mundo.inimigos.push(inimigo);
  return inimigo;
}

export function avancarInimigo(inimigo: Inimigo, mundo: Mundo): void {
  inimigo.xAnterior = inimigo.x;
  inimigo.zAnterior = inimigo.z;
  inimigo.tempo += DT;
  if (inimigo.atordoado > 0) {
    inimigo.atordoado -= DT;
    frear(inimigo);
  } else {
    agir(inimigo, mundo);
  }
  inimigo.x += inimigo.velX * DT;
  inimigo.z += inimigo.velZ * DT;
  resolverParedes(inimigo, mundo.arena);
}

function agir(inimigo: Inimigo, mundo: Mundo): void {
  const ficha = FICHAS[inimigo.tipo];
  const { jogador } = mundo;
  const dx = jogador.x - inimigo.x;
  const dz = jogador.z - inimigo.z;
  const distancia = Math.hypot(dx, dz);

  switch (inimigo.estado) {
    case 'perseguindo': {
      if (jogador.vida <= 0) return frear(inimigo);
      const destino = proximoPonto(mundo.mapa, inimigo.x, inimigo.z, jogador.x, jogador.z);
      if (destino.direto && distancia < ficha.alcance) return mudarDeEstado(inimigo, 'preparando');
      return irPara(inimigo, destino.x, destino.z, ficha.velocidade);
    }

    case 'preparando':
      frear(inimigo);
      if (distancia > 0) olharPara(inimigo, dx / distancia, dz / distancia);
      if (inimigo.tempo < ficha.preparo) return;
      // A direção trava aqui: quem saiu da frente durante o aviso escapa
      inimigo.velX = inimigo.olharX * ficha.velocidadeDoBote;
      inimigo.velZ = inimigo.olharZ * ficha.velocidadeDoBote;
      return mudarDeEstado(inimigo, 'atacando');

    case 'atacando':
      if (distancia < inimigo.raio + jogador.raio + FOLGA_DA_MORDIDA) {
        ferirJogador(mundo, ficha.dano);
        inimigo.velX = inimigo.velZ = 0;
        return mudarDeEstado(inimigo, 'recuperando');
      }
      if (inimigo.tempo >= ficha.duracaoDoBote) mudarDeEstado(inimigo, 'recuperando');
      return;

    case 'recuperando':
      frear(inimigo);
      if (inimigo.tempo >= ficha.recuperacao) mudarDeEstado(inimigo, 'perseguindo');
      return;
  }
}

export function mudarDeEstado(inimigo: Inimigo, estado: EstadoDeInimigo): void {
  inimigo.estado = estado;
  inimigo.tempo = 0;
}

function irPara(inimigo: Inimigo, x: number, z: number, velocidade: number): void {
  const dx = x - inimigo.x;
  const dz = z - inimigo.z;
  const distancia = Math.hypot(dx, dz) || 1;
  const quanto = Math.min(1, AGILIDADE * DT);
  inimigo.velX += ((dx / distancia) * velocidade - inimigo.velX) * quanto;
  inimigo.velZ += ((dz / distancia) * velocidade - inimigo.velZ) * quanto;
  const rapidez = Math.hypot(inimigo.velX, inimigo.velZ);
  if (rapidez > 0.1) olharPara(inimigo, inimigo.velX / rapidez, inimigo.velZ / rapidez);
}

function frear(inimigo: Inimigo): void {
  const resto = Math.max(0, 1 - ATRITO * DT);
  inimigo.velX *= resto;
  inimigo.velZ *= resto;
}

function olharPara(inimigo: Inimigo, x: number, z: number): void {
  inimigo.olharX = x;
  inimigo.olharZ = z;
}
