export interface Retangulo {
  x: number;
  z: number;
  largura: number;
  fundo: number;
}

/** Junta casas vizinhas em retângulos: em vez de milhares de obstáculos, algumas centenas. */
export function blocos(casas: Uint8Array, colunas: number, linhas: number, conta: (valor: number) => boolean): Retangulo[] {
  const usada = new Uint8Array(casas.length);
  const livres = (i: number) => conta(casas[i]!) && !usada[i];
  const prontos: Retangulo[] = [];
  for (let z = 0; z < linhas; z++) {
    for (let x = 0; x < colunas; x++) {
      if (!livres(z * colunas + x)) continue;
      let largura = 1;
      while (x + largura < colunas && livres(z * colunas + x + largura)) largura++;
      let fundo = 1;
      const linhaLivre = (l: number) => {
        for (let c = x; c < x + largura; c++) if (!livres(l * colunas + c)) return false;
        return true;
      };
      while (z + fundo < linhas && linhaLivre(z + fundo)) fundo++;
      for (let l = z; l < z + fundo; l++) usada.fill(1, l * colunas + x, l * colunas + x + largura);
      prontos.push({ x, z, largura, fundo });
    }
  }
  return prontos;
}
