import { Client, type Room } from '@colyseus/sdk';
import type { Comandos } from '@segundo-sopro/sim';
import { ENDERECO, escreverComandos, lerFoto, MENSAGEM, PORTA, SALA, type Foto } from '@segundo-sopro/rede';

export interface Simulado {
  sala: Room;
  /** A última foto que chegou. */
  readonly foto: Foto | undefined;
  readonly fotos: number;
  sair(): Promise<void>;
}

let simulados = 0;

/** Um jogador de mentira: anda em roda, mira no inimigo mais perto e usa tudo o que tem. Fala com o servidor como o jogo. */
export async function entrarSimulado({ porta = PORTA, conjunto = 1 as Comandos['conjunto'], cada = 1000 / 60, conta = `simulado-${++simulados}` } = {}): Promise<Simulado> {
  const sala = await new Client(`http://${ENDERECO}:${porta}`).joinOrCreate(SALA, { conta, arena: true });
  sala.reconnection.enabled = false;
  let foto: Foto | undefined;
  let fotos = 0;
  sala.onMessage(MENSAGEM.foto, (bytes: Uint8Array) => {
    foto = lerFoto(bytes);
    fotos++;
  });
  let numero = 0;
  const inicio = performance.now();
  // O relógio do Windows acorda atrasado: conta quantos comandos já deviam ter ido
  const relogio = setInterval(() => {
    while (foto && numero < (performance.now() - inicio) / cada) {
      numero++;
      sala.sendBytes(MENSAGEM.comandos, escreverComandos([{ numero, comandos: decidir(foto, numero, conjunto) }]));
    }
  }, 4);
  return {
    sala,
    get foto() {
      return foto;
    },
    get fotos() {
      return fotos;
    },
    async sair() {
      clearInterval(relogio);
      await sala.leave();
    },
  };
}

export function decidir({ eu, inimigos }: Foto, numero: number, conjunto: Comandos['conjunto']): Comandos {
  let [perto, alvo] = [Infinity, { x: 0, z: 0 }];
  for (const { x, z } of inimigos) {
    const distancia = Math.hypot(x - eu.x, z - eu.z);
    if (distancia < perto) [perto, alvo] = [distancia, { x, z }];
  }
  const angulo = numero / 90;
  return {
    moverX: Math.sin(angulo),
    moverZ: Math.cos(angulo),
    miraX: alvo.x,
    miraZ: alvo.z,
    atacar: true,
    principal: numero % 40 === 0,
    suprema: numero % 300 === 0,
    peito: numero % 400 === 0,
    elmo: numero % 350 === 0,
    quarto: false,
    presos: 0,
    botas: numero % 200 === 0,
    beber: eu.vida < 50,
    conjunto: numero === 1 ? conjunto : 0,
  };
}
