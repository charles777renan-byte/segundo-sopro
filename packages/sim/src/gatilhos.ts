import { armaDe } from './armas.ts';
import { LIMITES, NUMEROS, type Momento } from './build.ts';
import { DT } from './constantes.ts';
import { curar } from './consumiveis.ts';
import { cortarRecarga, devolverSopro } from './dano.ts';
import type { Botao, IdDeHabilidade } from './equipamento.ts';
import { forcaDe, novoUso, type Ficha } from './ficha.ts';
import { vidaMaxima, type Jogador } from './jogador.ts';
import type { Mundo } from './mundo.ts';
import { ehPoder, noBotao, type Escolha } from './poderes/cinto.ts';
import { origemDe } from './poderes/estado.ts';
import { gruposDe, podeRepetir } from './poderes/grupos.ts';

// "Ao fazer isto, acontece aquilo": os pontos da árvore que esperam um momento da luta. O que fere ou deixa
// um estado vai para a fila das reações, e uma reação nunca solta outra.

export interface EstadoDoGatilho {
  /** Quantas vezes já contou para a próxima. */
  conta: number;
  /** Segundos até poder acontecer de novo. */
  espera: number;
  /** Segundos que o número maior ainda dura, e quantas vezes ele somou. */
  resta: number;
  vezes: number;
}
/** Estes acontecem muitas vezes por segundo no meio de uma horda. */
const FREQUENTES: ReadonlySet<Momento> = new Set<Momento>(['derrubar', 'derrubarQueimando', 'acertar', 'critico']);

/** `onde` é o inimigo, quando há um. `deReacao` é o que uma explosão ou um estouro causaram. */
export function disparar(mundo: Mundo, jogador: Jogador, ao: Momento, { onde = jogador, deReacao = false, usado }: { onde?: { x: number; z: number }; deReacao?: boolean; usado?: { id: Escolha; nivel: number } } = {}): void {
  const { gatilhos, somas } = jogador.ficha;
  for (let i = 0; i < gatilhos.length; i++) {
    const { ao: quando, acontece, cada = 1, espera = 0 } = gatilhos[i]!;
    if (quando !== ao || jogador.vida <= 0) continue;
    const fere = 'explode' in acontece || 'estado' in acontece;
    if (fere && deReacao) continue;
    if ('repete' in acontece && (!usado || !podeRepetir(usado.id))) continue;
    const estado = (jogador.gatilhos[i] ??= { conta: 0, espera: 0, resta: 0, vezes: 0 });
    if (estado.espera > 0 || ++estado.conta < cada) continue;
    estado.conta = 0;
    estado.espera = espera;
    const { x, z } = onde;
    if ('cura' in acontece) curar(mundo, jogador, acontece.cura);
    else if ('sopro' in acontece) FREQUENTES.has(ao) && cada === 1 ? devolverSopro(mundo, jogador, acontece.sopro) : devolverSopro(mundo, jogador, acontece.sopro, true);
    else if ('recarga' in acontece) {
      const quanto = FREQUENTES.has(ao) ? Math.min(acontece.menos, jogador.folgaDeRecarga) : acontece.menos;
      if (FREQUENTES.has(ao)) jogador.folgaDeRecarga -= quanto;
      const qual = noBotao(jogador, acontece.recarga);
      if (qual) cortarRecarga(jogador, qual, quanto);
    } else if ('repete' in acontece) {
      if (usado) repetir(mundo, jogador, usado, acontece.repete);
    } else if ('explode' in acontece) {
      const dano = armaDe(jogador.equipamento.arma).dano * acontece.explode * (1 + somas.danoDoBasico);
      mundo.reacoes.push({ tipo: 'explosao', autor: jogador.id, x, z, raio: acontece.raio, dano });
    } else if ('estado' in acontece) mundo.reacoes.push({ tipo: 'estado', autor: jogador.id, x, z, raio: acontece.raio, estado: acontece.estado });
    else {
      estado.vezes = Math.min(acontece.ate ?? 1, estado.vezes + 1);
      estado.resta = acontece.tempo;
    }
  }
}

/** Depois de usar o que está em um botão: o que a teia dá ao botão e ao grupo vale para o que estiver nele. */
export function aposUsar(mundo: Mundo, jogador: Jogador, botao: Botao, id: Escolha, nivel = 0): void {
  if (botao === 'suprema') {
    jogador.aposSuprema = NUMEROS.quando.suprema;
    if (jogador.ficha.tem.has('ultimoBaile')) jogador.vida = Math.max(1, jogador.vida - vidaMaxima(jogador) * NUMEROS.ultimoBaile.vida);
  }
  const usado = { id, nivel };
  if (botao !== 'quarto') disparar(mundo, jogador, botao, { usado });
  for (const grupo of gruposDe(id)) disparar(mundo, jogador, grupo, { usado });
}

/** O mesmo poder outra vez, de onde ele saiu, um instante depois. */
function repetir(mundo: Mundo, jogador: Jogador, { id, nivel }: { id: Escolha; nivel: number }, fator: number): void {
  const { depois } = NUMEROS.repete;
  if (ehPoder(id)) return void mundo.poderes.repetidos.push({ resta: depois, dono: jogador.id, poder: id, nivel, origem: origemDe(jogador, fator) });
  const habilidade: IdDeHabilidade = id;
  const { olharX: dirX, olharZ: dirZ, equipamento: { arma } } = jogador;
  const uso = novoUso();
  // Quem ainda está no meio do golpe termina antes
  const resta = Math.max(depois, jogador.acao?.id === id ? jogador.acao.duracao : 0);
  jogador.ecos.push({ acao: { id: habilidade, arma, tempo: 0, duracao: 0, passo: 1, etapas: [0], etapa: 0, dirX, dirZ, uso }, forca: { ...forcaDe(jogador, habilidade, uso), fator }, resta });
}

export function passarGatilhos(jogador: Jogador): void {
  jogador.folgaDeRecarga = jogador.ficha.gatilhos.length > 0 ? Math.min(LIMITES.recargaPorSegundo, jogador.folgaDeRecarga + LIMITES.recargaPorSegundo * DT) : 0;
  for (const i in jogador.gatilhos) {
    const estado = jogador.gatilhos[i]!;
    estado.espera = Math.max(0, estado.espera - DT);
    estado.resta = Math.max(0, estado.resta - DT);
    if (estado.resta === 0) estado.vezes = 0;
    if (estado.resta === 0 && estado.espera === 0 && estado.conta === 0) delete jogador.gatilhos[i];
  }
}

/** A roupa ou a build mudou: fica a conta dos gatilhos que continuam no mesmo lugar. */
export function manterGatilhos(jogador: Jogador, antes: Ficha): void {
  for (const i in jogador.gatilhos) if (antes.gatilhos[i]?.id !== jogador.ficha.gatilhos[i]?.id) delete jogador.gatilhos[i];
}
