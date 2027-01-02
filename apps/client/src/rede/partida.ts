import { ARENA_DE_HALMERE, type Arena, type Build, type Cintos, type Comandos, type Conjuntos, type Evento } from '@segundo-sopro/sim';
import type { ComandoNumerado, Foto } from '@segundo-sopro/rede';
import { criarPrevisao, type Previsao } from './previsao.ts';
import { criarVista, mostrar, parar, type Vista } from './vista.ts';

/** Fotos guardadas além disto são atraso demais: pula direto para perto da última. */
const MUITO_ATRASO = 15;
/** Uma aba escondida não desenha, mas continua recebendo. Um segundo guardado basta. */
const MAXIMO_GUARDADO = 60;
/** Com tantas fotos na fila, anda dobrado até alcançar. */
const ATRASADO = 3;
/** Se sobrou foto por tantos passos seguidos, dá para andar mais perto do servidor. */
const PASSOS_ATE_ENCURTAR = 30;

export interface PartidaRemota {
  /** Vazia até a primeira foto chegar. */
  readonly vista: Vista | undefined;
  /** Pela última foto, que chega mesmo com o jogo pausado. */
  readonly sozinho: boolean;
  /** O que as teclas 1, 2 e 3 vestem, para trocar na hora. */
  vestir(conjuntos: Conjuntos): void;
  /** O que a árvore de quem joga muda. */
  crescer(build: Build): void;
  /** O que está em cada botão, nos três conjuntos. */
  escolher(cintos: Cintos): void;
  /** As paredes do mapa em que a partida com este número acontece. Vem antes da primeira foto dela. */
  mudarDeMapa(partida: number, arena: Arena): void;
  receber(foto: Foto): void;
  /** Um passo do relógio do navegador. Responde o que mostrar agora. */
  passar(comandos: Comandos): Evento[];
}

/** O lado do navegador: adianta o próprio jogador e mostra o resto pelas fotos, uma por passo. */
export function criarPartidaRemota({
  enviar,
  aoTrocar,
  arena = ARENA_DE_HALMERE,
}: {
  enviar: (comandos: ComandoNumerado[]) => void;
  /** Começou outra partida, ou o jogador foi para outro mapa: o que estava na tela não vale mais. */
  aoTrocar: () => void;
  arena?: Arena;
}): PartidaRemota {
  let vista: Vista | undefined;
  let previsao: Previsao;
  let partida = 0;
  let fila: Foto[] = [];
  let ultima: Foto | undefined;
  let sobrando = 0;
  let conjuntos: Conjuntos | undefined;
  let build: Build | undefined;
  let cintos: Cintos | undefined;
  let sozinho = true;
  let proximo: { partida: number; arena: Arena } | undefined;

  /** Mostra a próxima foto, e mais de uma se a vista ficou para trás. */
  function andar(naTela: Vista): Evento[] {
    let quantas = Math.min(1, fila.length);
    sobrando = fila.length > 1 ? sobrando + 1 : 0;
    if (fila.length > MUITO_ATRASO) quantas = fila.length - 1;
    else if (fila.length >= ATRASADO || sobrando >= PASSOS_ATE_ENCURTAR) quantas = 2;
    if (quantas > 1) sobrando = 0;
    if (quantas === 0) parar(naTela);
    const eventos: Evento[] = [];
    for (const foto of fila.splice(0, quantas)) {
      mostrar(naTela, foto);
      eventos.push(...foto.eventos.filter((evento) => !previsao.jaMostrado(evento, foto.ultimoComando)));
      previsao.esquecer(foto.ultimoComando);
    }
    return eventos;
  }

  return {
    get vista() {
      return vista;
    },

    get sozinho() {
      return sozinho;
    },

    vestir(novos) {
      conjuntos = novos;
      if (vista) previsao.guardar(novos);
    },

    crescer(nova) {
      build = nova;
      if (vista) previsao.crescer(nova);
    },

    escolher(novos) {
      cintos = novos;
      if (vista) previsao.escolher(novos);
    },

    mudarDeMapa: (qual, nova) => void (proximo = { partida: qual, arena: nova }),

    receber(foto) {
      sozinho = foto.jogadores.length < 2;
      const outroMapa = proximo?.partida === foto.partida ? proximo.arena : undefined;
      if (outroMapa) {
        arena = outroMapa;
        proximo = undefined;
      }
      if (foto.abertos.join() !== (arena.abertos ?? []).join()) arena.abertos = foto.abertos;
      if (!vista) {
        previsao = criarPrevisao(arena, foto.eu);
        if (conjuntos) previsao.guardar(conjuntos);
        if (build) previsao.crescer(build);
        if (cintos) previsao.escolher(cintos);
        vista = criarVista(arena, foto);
        partida = foto.partida;
        return;
      }
      if (foto.partida !== partida) {
        partida = foto.partida;
        fila = [];
        if (outroMapa) {
          // Paredes novas pedem uma previsão nova, mas os comandos continuam a mesma conta
          previsao = criarPrevisao(arena, foto.eu, previsao.numero);
          if (conjuntos) previsao.guardar(conjuntos);
          if (build) previsao.crescer(build);
          if (cintos) previsao.escolher(cintos);
        }
        // Uma vista nova: os números dos inimigos recomeçam, e um deslizaria até o lugar do outro
        vista = criarVista(arena, foto);
        aoTrocar();
      } else {
        fila.push(foto);
        if (fila.length > MAXIMO_GUARDADO) fila.shift();
      }
      ultima = foto;
    },

    passar(comandos) {
      if (!vista) return [];
      if (ultima) previsao.conferir(ultima.eu, ultima.ultimoComando);
      ultima = undefined;
      const mostrar: Evento[] = [];
      const adiantou = previsao.podeAdiantar;
      if (adiantou) {
        const { comando, eventos } = previsao.passar(comandos);
        enviar([comando]);
        mostrar.push(...eventos);
      }
      mostrar.push(...andar(vista));
      // O mesmo objeto do começo ao fim da partida: o desenho lembra de quem já viu
      Object.assign(vista.jogador, previsao.ver());
      if (!adiantou) Object.assign(vista.jogador, { xAnterior: vista.jogador.x, zAnterior: vista.jogador.z });
      return mostrar;
    },
  };
}
