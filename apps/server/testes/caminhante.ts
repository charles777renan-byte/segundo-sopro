import type { Arena } from '@segundo-sopro/sim';
import { cabe, estaAberto } from '@segundo-sopro/sim';

const FOLGA = 0.55;
const LONGE = 65535;

/** Os passos que faltam de cada metro até um lugar, dando a volta em tudo. Guarda os últimos: o alvo muda pouco. */
export function criarCaminhos() {
  const guardados = new Map<string, Uint16Array>();
  let arena: Arena | undefined;
  let abertos: Arena['abertos'];

  function campo(x: number, z: number): { passos: Uint16Array; largura: number; fundo: number } {
    const [largura, fundo] = [Math.ceil(arena!.meiaLargura * 2), Math.ceil(arena!.meiaProfundidade * 2)];
    const [a0, b0] = [Math.floor(x + arena!.meiaLargura), Math.floor(z + arena!.meiaProfundidade)];
    const chave = `${a0},${b0}`;
    let passos = guardados.get(chave);
    if (!passos) {
      if (guardados.size > 12) guardados.clear();
      const livre = (a: number, b: number) =>
        a >= 0 && b >= 0 && a < largura && b < fundo && cabe({ arena: arena! }, a + 0.5 - arena!.meiaLargura, b + 0.5 - arena!.meiaProfundidade, FOLGA);
      passos = new Uint16Array(largura * fundo).fill(LONGE);
      const fila = [b0 * largura + a0];
      passos[fila[0]!] = 0;
      for (let i = 0; i < fila.length; i++) {
        const aqui = fila[i]!;
        const [a, b] = [aqui % largura, Math.floor(aqui / largura)];
        for (const [da, db] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          const ali = (b + db) * largura + a + da;
          // Perto do alvo não importa se aperta: ele pode estar encostado em alguma coisa
          const colado = Math.abs(a + da - a0) < 3 && Math.abs(b + db - b0) < 3;
          if (passos[ali] !== LONGE || !(livre(a + da, b + db) || (colado && a + da >= 0 && a + da < largura))) continue;
          passos[ali] = passos[aqui]! + 1;
          fila.push(ali);
        }
      }
      guardados.set(chave, passos);
    }
    return { passos, largura, fundo };
  }

  /** Para onde andar agora. Sem caminho, responde undefined. */
  return function para(naArena: Arena, de: { x: number; z: number }, alvo: { x: number; z: number }): { x: number; z: number } | undefined {
    if (arena !== naArena || abertos !== naArena.abertos) guardados.clear();
    [arena, abertos] = [naArena, naArena.abertos];
    const { passos, largura, fundo } = campo(alvo.x, alvo.z);
    const [a, b] = [Math.floor(de.x + arena.meiaLargura), Math.floor(de.z + arena.meiaProfundidade)];
    let [melhor, dx, dz] = [passos[b * largura + a] ?? LONGE, 0, 0];
    if (melhor <= 1) return { x: alvo.x - de.x, z: alvo.z - de.z };
    for (let db = -2; db <= 2; db++) {
      for (let da = -2; da <= 2; da++) {
        const [na, nb] = [a + da, b + db];
        if (na < 0 || nb < 0 || na >= largura || nb >= fundo) continue;
        const la = passos[nb * largura + na]!;
        // Um passo longo só vale se o meio também estiver livre
        if (Math.max(Math.abs(da), Math.abs(db)) === 2 && passos[(b + Math.trunc(db / 2)) * largura + a + Math.trunc(da / 2)] === LONGE) continue;
        if (la < melhor) [melhor, dx, dz] = [la, na + 0.5 - arena.meiaLargura - de.x, nb + 0.5 - arena.meiaProfundidade - de.z];
      }
    }
    return dx === 0 && dz === 0 ? undefined : { x: dx, z: dz };
  };
}
export { estaAberto };
