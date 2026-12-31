import { ACO, LATAO } from './armas.ts';
import { assar, criarFolha, pintar, type Folha } from './assador.ts';
import { cor, tons } from './cores.ts';

export const DIRECOES_DO_ESCUDO = 16;
export const QUADROS_DA_BOLHA = 8;

const AZUL = tons('#1d3563', '#2f5896', '#5f8fcc');

/** Os escudos que giram em volta de quem usa a Muralha. */
export function desenharEscudos(): Folha {
  const folha = criarFolha(28, 30, DIRECOES_DO_ESCUDO, 1, 14, 22);
  for (let direcao = 0; direcao < DIRECOES_DO_ESCUDO; direcao++) {
    const giro = (direcao * Math.PI * 2) / DIRECOES_DO_ESCUDO;
    assar(
      folha,
      direcao,
      0,
      [
        { forma: 'caixa', centro: [0, 0.42, 0], meia: [0.26, 0.26, 0.04], tons: ACO },
        { forma: 'caixa', centro: [0, 0.44, 0.03], meia: [0.18, 0.2, 0.04], tons: AZUL },
        { forma: 'caixa', centro: [0, 0.12, 0], meia: [0.16, 0.08, 0.04], tons: ACO },
        { forma: 'esfera', centro: [0, 0.44, 0.08], meia: [0.08, 0.08, 0.04], tons: LATAO },
      ],
      { giro, contorno: cor('#1c1722') },
    );
  }
  return folha;
}

/** A Barreira de Sopro: uma bolha com um brilho que passeia pela borda. */
export function desenharBolha(): Folha {
  const [rx, ry] = [23, 25];
  const [largura, altura] = [rx * 2 + 2, ry * 2 + 2];
  const folha = criarFolha(largura, altura, QUADROS_DA_BOLHA, 1, largura / 2, altura - 6);
  const [borda, dentro, brilho] = ['#74d6c8', '#7fe0d4', '#f2fffb'].map(cor);
  for (let q = 0; q < QUADROS_DA_BOLHA; q++) {
    const fase = (q * Math.PI * 2) / QUADROS_DA_BOLHA;
    for (let py = 0; py < altura; py++) {
      for (let px = 0; px < largura; px++) {
        const x = (px + 0.5 - largura / 2) / rx;
        const y = (py + 0.5 - altura / 2) / ry;
        const distancia = Math.hypot(x, y);
        if (distancia > 1) continue;
        const volta = Math.cos(Math.atan2(y, x) - fase);
        const naBorda = distancia > 0.93;
        const tom = naBorda ? (volta > 0.75 ? brilho : borda) : dentro;
        const opacidade = naBorda ? 235 : distancia > 0.8 ? 90 : 38;
        pintar(folha, q * largura + px, py, tom!, opacidade);
      }
    }
  }
  return folha;
}
