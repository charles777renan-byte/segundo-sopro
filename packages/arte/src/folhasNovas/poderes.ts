import type { Folha } from '../folhas.ts';
import * as P from '../efeitos/poderes.ts';
import { desenharIconeDePoder, ICONES_DE_PODER, type IconeDePoder } from '../iconesDePoderes.ts';
import { AREA_DO_ICONE } from '../telaDeIcone.ts';

/** O que os poderes deixam no mundo, e o desenho de cada um na barra. */
export const FOLHAS_DE_PODERES: Readonly<Record<string, Folha>> = {
  corvo: {
    area: P.AREA_DO_CORVO,
    animacoes: P.ANIMACOES_DO_CORVO,
    direcoes: 8,
    desenhar: (nome, i, giro) => P.doModelo(P.corvo(nome as keyof typeof P.ANIMACOES_DO_CORVO, i), giro, P.AREA_DO_CORVO),
  },
  semente: {
    area: P.AREA_DA_SEMENTE,
    animacoes: { semente: P.QUADROS_DA_SEMENTE },
    direcoes: 1,
    desenhar: (_, i) => P.daTerra(P.semente(i), P.AREA_DA_SEMENTE),
  },
  espinhos: {
    area: P.AREA_DOS_ESPINHOS,
    animacoes: { brotar: P.QUADROS_DOS_ESPINHOS },
    direcoes: 1,
    desenhar: (_, i) => P.daTerra(P.espinhos(i), P.AREA_DOS_ESPINHOS),
  },
  sino: {
    area: P.AREA_DO_SINO,
    animacoes: P.ANIMACOES_DO_SINO,
    direcoes: 1,
    desenhar: (nome, i) => P.daTerra(P.sino(nome as keyof typeof P.ANIMACOES_DO_SINO, i), P.AREA_DO_SINO),
  },
  gelo: {
    area: P.AREA_DO_GELO,
    animacoes: { gelo: P.QUADROS_DO_GELO },
    direcoes: 1,
    desenhar: (_, i) => P.doModelo(P.gelo(i), 0, P.AREA_DO_GELO),
  },
  lua: { area: P.AREA_DA_LUA, animacoes: { girar: P.QUADROS_DA_LUA }, direcoes: 1, desenhar: (_, i) => P.desenharLua(i) },
  poco: { area: P.AREA_DO_POCO, animacoes: { girar: P.QUADROS_DO_POCO }, direcoes: 1, desenhar: (_, i) => P.desenharPoco(i) },
  jorro: { area: P.AREA_DO_JORRO, animacoes: { subir: P.QUADROS_DO_JORRO }, direcoes: 1, desenhar: (_, i) => P.desenharJorro(i) },
  bafo: {
    area: P.AREA_DO_BAFO,
    animacoes: { um: P.QUADROS_DO_BAFO, dois: P.QUADROS_DO_BAFO, tres: P.QUADROS_DO_BAFO },
    direcoes: 1,
    desenhar: (nome, i) => P.desenharBafo(['um', 'dois', 'tres'].indexOf(nome), i),
  },
  clarao: { area: P.AREA_DO_CLARAO, animacoes: { clarao: P.QUADROS_DO_CLARAO }, direcoes: 1, desenhar: (_, i) => P.desenharClarao(i) },
  iconesDePoderes: {
    area: AREA_DO_ICONE,
    animacoes: Object.fromEntries(ICONES_DE_PODER.map((icone) => [icone, 1])),
    direcoes: 1,
    inteira: true,
    desenhar: (nome) => desenharIconeDePoder(nome as IconeDePoder),
  },
};
