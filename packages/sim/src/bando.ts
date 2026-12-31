import { resolverParedes } from './colisao.ts';
import { FICHAS } from './inimigos.ts';
import type { Mundo } from './mundo.ts';

/** Maior que a soma dos dois maiores raios: quem se toca está sempre em casas vizinhas. */
const LADO_DA_CASA = 1.5;
/** Parte da sobreposição desfeita por passo. Menos que tudo, para o bando se acomodar sem tremer. */
const FIRMEZA = 0.6;

/**
 * Afasta quem está sobreposto. Em vez de comparar todos com todos, espalha os inimigos em casas e
 * compara só com as casas vizinhas: com 300, são poucos milhares de contas, e não 45 mil.
 */
export function separarBando({ arena, inimigos, jogadores }: Mundo): void {
  const colunas = Math.ceil((arena.meiaLargura * 2) / LADO_DA_CASA) + 1;
  const linhas = Math.ceil((arena.meiaProfundidade * 2) / LADO_DA_CASA) + 1;
  const primeiro = new Int32Array(colunas * linhas).fill(-1);
  const seguinte = new Int32Array(inimigos.length);
  const colunaDe = (x: number) => limitar(Math.floor((x + arena.meiaLargura) / LADO_DA_CASA), colunas);
  const linhaDe = (z: number) => limitar(Math.floor((z + arena.meiaProfundidade) / LADO_DA_CASA), linhas);

  inimigos.forEach(({ x, z }, i) => {
    const casa = linhaDe(z) * colunas + colunaDe(x);
    seguinte[i] = primeiro[casa]!;
    primeiro[casa] = i;
  });

  inimigos.forEach((a, i) => {
    const coluna = colunaDe(a.x);
    const linha = linhaDe(a.z);
    for (let l = Math.max(0, linha - 1); l <= Math.min(linhas - 1, linha + 1); l++) {
      for (let c = Math.max(0, coluna - 1); c <= Math.min(colunas - 1, coluna + 1); c++) {
        for (let j = primeiro[l * colunas + c]!; j !== -1; j = seguinte[j]!) {
          if (j <= i) continue;
          const b = inimigos[j]!;
          const minima = a.raio + b.raio;
          let dx = b.x - a.x;
          let dz = b.z - a.z;
          let distancia = Math.sqrt(dx * dx + dz * dz);
          if (distancia >= minima) continue;
          if (distancia < 0.001) {
            // No mesmo ponto não há direção: cada par escolhe a sua, sempre a mesma
            distancia = 0.1;
            dx = Math.cos(a.id * 2.4 + b.id) * distancia;
            dz = Math.sin(a.id * 2.4 + b.id) * distancia;
          }
          const falta = ((minima - distancia) / distancia) * FIRMEZA;
          const pesoA = FICHAS[a.tipo].peso;
          const pesoB = FICHAS[b.tipo].peso;
          const parteDeA = pesoB / (pesoA + pesoB);
          a.x -= dx * falta * parteDeA;
          a.z -= dz * falta * parteDeA;
          b.x += dx * falta * (1 - parteDeA);
          b.z += dz * falta * (1 - parteDeA);
        }
      }
    }
  });

  for (const inimigo of inimigos) {
    // O jogador nunca fica preso: é sempre o inimigo que abre espaço
    for (const jogador of jogadores) {
      const dx = inimigo.x - jogador.x;
      const dz = inimigo.z - jogador.z;
      const distancia = Math.hypot(dx, dz);
      const minima = inimigo.raio + jogador.raio;
      if (jogador.vida <= 0 || distancia <= 0.001 || distancia >= minima) continue;
      const falta = ((minima - distancia) / distancia) * FIRMEZA;
      inimigo.x += dx * falta;
      inimigo.z += dz * falta;
    }
    resolverParedes(inimigo, arena);
  }
}

function limitar(valor: number, quantos: number): number {
  return Math.max(0, Math.min(quantos - 1, valor));
}
