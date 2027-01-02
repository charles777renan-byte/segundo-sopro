import { cabe, type Arena } from '@segundo-sopro/sim';

export interface Grade {
  colunas: number;
  linhas: number;
  casas: Uint8Array;
}

/** Corridas de casas iguais: uma letra e, se houver mais de uma, quantas. */
export function codificar(casas: Uint8Array): string {
  let texto = '';
  for (let i = 0; i < casas.length; ) {
    let quantas = 1;
    while (i + quantas < casas.length && casas[i + quantas] === casas[i]) quantas++;
    texto += String.fromCharCode(97 + casas[i]!) + (quantas > 1 ? quantas : '');
    i += quantas;
  }
  return texto;
}

export function decodificar(texto: string, total: number): Uint8Array<ArrayBuffer> {
  const casas = new Uint8Array(total);
  let i = 0;
  for (const [, letra, quantas] of texto.matchAll(/([a-z])(\d*)/g)) {
    const ate = i + Number(quantas || 1);
    casas.fill(letra!.charCodeAt(0) - 97, i, ate);
    i = ate;
  }
  if (i !== total) throw new Error(`O chão tem ${i} casas e devia ter ${total}`);
  return casas;
}

const PASSO = 0.5;
/** Um pouco mais que o corpo do jogador. */
const CORPO = 0.5;

/** Anda por todo o lugar a partir de um ponto e responde aonde dá para chegar. */
export function chegadas(arena: Arena, x: number, z: number): { chega(x: number, z: number, folga?: number): boolean; metros: number } {
  const colunas = Math.floor((arena.meiaLargura * 2) / PASSO);
  const linhas = Math.floor((arena.meiaProfundidade * 2) / PASSO);
  const casaDe = (a: number, b: number) =>
    Math.max(0, Math.min(linhas - 1, Math.floor((b + arena.meiaProfundidade) / PASSO))) * colunas +
    Math.max(0, Math.min(colunas - 1, Math.floor((a + arena.meiaLargura) / PASSO)));
  const visto = new Uint8Array(colunas * linhas);
  const fila = [casaDe(x, z)];
  visto[fila[0]!] = 1;
  for (let lida = 0; lida < fila.length; lida++) {
    const i = fila[lida]!;
    const [c, l] = [i % colunas, Math.floor(i / colunas)];
    for (const [dc, dl] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const [nc, nl] = [c + dc, l + dl];
      if (nc < 0 || nl < 0 || nc >= colunas || nl >= linhas || visto[nl * colunas + nc]) continue;
      if (!cabe({ arena }, (nc + 0.5) * PASSO - arena.meiaLargura, (nl + 0.5) * PASSO - arena.meiaProfundidade, CORPO)) continue;
      visto[nl * colunas + nc] = 1;
      fila.push(nl * colunas + nc);
    }
  }
  return {
    metros: fila.length * PASSO * PASSO,
    /** A folga é a distância de onde já se alcança: conversa-se com alguém sem pisar nele. */
    chega(a, b, folga = 0) {
      if (folga === 0) return visto[casaDe(a, b)] === 1;
      for (let angulo = 0; angulo < 16; angulo++) {
        for (const r of [0, folga / 2, folga]) if (visto[casaDe(a + Math.cos((angulo * Math.PI) / 8) * r, b + Math.sin((angulo * Math.PI) / 8) * r)]) return true;
      }
      return false;
    },
  };
}
