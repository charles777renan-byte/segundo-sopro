import { cabe, DEIXA_VOAR, obstaculosPerto, type Arena } from '@segundo-sopro/sim';

/** Metros de cada casa da grade. */
const CASA = 0.5;
/** Um fio mais que o corpo do jogador. */
const FOLGA = 0.5;
const LONGE = 65535;
/** Perto do alvo não importa se aperta: ele pode estar encostado em alguma coisa. */
const COLADO = 4;
const MAIOR_ESPACO = 8;
const VIZINHAS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;

export interface Ponto {
  x: number;
  z: number;
}

/** Um lugar visto de cima: onde dá para pisar e quanto espaço há em volta. */
interface Terreno {
  abertos: Arena['abertos'];
  largura: number;
  fundo: number;
  livre: Uint8Array;
  /** Casas até a parede mais perto, no máximo oito. */
  espaco: Uint8Array;
  campos: Map<number, Campo>;
}
/** Os passos que faltam de cada casa até um alvo. Só cresce até onde alguém precisou. */
interface Campo {
  passos: Uint16Array;
  fila: number[];
  lida: number;
}

const terrenos = new WeakMap<Arena, Terreno>();

function terrenoDe(arena: Arena): Terreno {
  const guardado = terrenos.get(arena);
  if (guardado && guardado.abertos === arena.abertos) return guardado;
  const [largura, fundo] = [Math.ceil((arena.meiaLargura * 2) / CASA), Math.ceil((arena.meiaProfundidade * 2) / CASA)];
  const livre = new Uint8Array(largura * fundo);
  for (let b = 0; b < fundo; b++) {
    for (let a = 0; a < largura; a++) livre[b * largura + a] = Number(cabe({ arena }, (a + 0.5) * CASA - arena.meiaLargura, (b + 0.5) * CASA - arena.meiaProfundidade, FOLGA));
  }
  const espaco = new Uint8Array(largura * fundo).fill(MAIOR_ESPACO);
  const fila: number[] = [];
  livre.forEach((sim, i) => {
    if (!sim) fila.push(i), (espaco[i] = 0);
  });
  for (let lida = 0; lida < fila.length; lida++) {
    const i = fila[lida]!;
    if (espaco[i]! >= MAIOR_ESPACO - 1) continue;
    for (const ali of [i - 1, i + 1, i - largura, i + largura]) {
      if (ali < 0 || ali >= espaco.length || espaco[ali]! <= espaco[i]! + 1) continue;
      espaco[ali] = espaco[i]! + 1;
      fila.push(ali);
    }
  }
  const novo: Terreno = { abertos: arena.abertos, largura, fundo, livre, espaco, campos: new Map() };
  terrenos.set(arena, novo);
  return novo;
}

const limitar = (n: number, ate: number) => Math.max(0, Math.min(ate - 1, n));
function casaDe(arena: Arena, { largura, fundo }: Terreno, x: number, z: number): number {
  return limitar(Math.floor((z + arena.meiaProfundidade) / CASA), fundo) * largura + limitar(Math.floor((x + arena.meiaLargura) / CASA), largura);
}

/** Metros livres em volta de um ponto, até quatro. */
export function espacoEm(arena: Arena, x: number, z: number): number {
  const terreno = terrenoDe(arena);
  return terreno.espaco[casaDe(arena, terreno, x, z)]! * CASA;
}

/** Até onde dá para andar em linha reta, em metros. */
export function retaLivre(arena: Arena, { x, z }: Ponto, dirX: number, dirZ: number, ate: number): number {
  const terreno = terrenoDe(arena);
  for (let anda = CASA; anda <= ate; anda += CASA) {
    if (!terreno.livre[casaDe(arena, terreno, x + dirX * anda, z + dirZ * anda)]) return anda - CASA;
  }
  return ate;
}

/** Se uma flecha passa de um ponto ao outro. */
export function seVe(arena: Arena, de: Ponto, para: Ponto): boolean {
  const longe = Math.hypot(para.x - de.x, para.z - de.z);
  for (let anda = 0.6; anda < longe - 0.4; anda += 0.35) {
    const [x, z] = [de.x + ((para.x - de.x) * anda) / longe, de.z + ((para.z - de.z) * anda) / longe];
    for (const o of obstaculosPerto(arena, x, z)) {
      if (!DEIXA_VOAR.has(o.tipo) && Math.abs(x - o.x) < o.meiaLargura + 0.1 && Math.abs(z - o.z) < o.meiaProfundidade + 0.1) return false;
    }
  }
  return true;
}

function campoAte(terreno: Terreno, alvo: number): Campo {
  const { campos, largura, fundo } = terreno;
  let campo = campos.get(alvo);
  if (campo) return campo;
  if (campos.size > 16) campos.clear();
  campo = { passos: new Uint16Array(largura * fundo).fill(LONGE), fila: [alvo], lida: 0 };
  campo.passos[alvo] = 0;
  campos.set(alvo, campo);
  return campo;
}

/** Cresce o campo até ele chegar à casa. Falso se não há caminho. */
function crescer({ largura, fundo, livre }: Terreno, campo: Campo, alvo: number, ate: number): boolean {
  const { passos, fila } = campo;
  const [a0, b0] = [alvo % largura, Math.floor(alvo / largura)];
  while (passos[ate] === LONGE && campo.lida < fila.length) {
    const i = fila[campo.lida++]!;
    const [a, b] = [i % largura, Math.floor(i / largura)];
    for (const [da, db] of VIZINHAS) {
      const [na, nb] = [a + da, b + db];
      if (na < 0 || nb < 0 || na >= largura || nb >= fundo) continue;
      const ali = nb * largura + na;
      const colado = Math.abs(na - a0) < COLADO && Math.abs(nb - b0) < COLADO;
      if (passos[ali] !== LONGE || !(livre[ali] || colado)) continue;
      passos[ali] = passos[i]! + 1;
      fila.push(ali);
    }
  }
  return passos[ate] !== LONGE;
}

/** Para onde andar agora, dando a volta em tudo. Sem caminho, responde undefined. */
export function caminhoAte(arena: Arena, de: Ponto, alvo: Ponto): Ponto | undefined {
  const terreno = terrenoDe(arena);
  const { largura, livre } = terreno;
  const fim = casaDe(arena, terreno, alvo.x, alvo.z);
  let aqui = casaDe(arena, terreno, de.x, de.z);
  // Encostado na parede, a casa em que ele está pode não servir: parte da livre mais perto
  if (!livre[aqui]) {
    let menor = Infinity;
    const meu = aqui;
    for (let db = -3; db <= 3; db++) {
      for (let da = -3; da <= 3; da++) {
        const ali = meu + db * largura + da;
        const longe = da * da + db * db;
        if (livre[ali] && longe < menor) [menor, aqui] = [longe, ali];
      }
    }
  }
  const campo = campoAte(terreno, fim);
  if (!crescer(terreno, campo, fim, aqui)) return undefined;
  const { passos } = campo;
  if (passos[aqui]! <= 2) return { x: alvo.x - de.x, z: alvo.z - de.z };

  const centro = (i: number): Ponto => ({ x: ((i % largura) + 0.5) * CASA - arena.meiaLargura, z: (Math.floor(i / largura) + 0.5) * CASA - arena.meiaProfundidade });
  // Desce o campo alguns metros e corta a curva até o ponto mais longe que se alcança em linha reta
  let melhor = centro(aqui);
  let i = aqui;
  for (let n = 1; n <= 20 && passos[i]! > 0; n++) {
    let seguinte = i;
    const diagonais = [i - largura - 1, i - largura + 1, i + largura - 1, i + largura + 1].filter((d) => {
      const dx = (d % largura) - (i % largura);
      return Math.abs(dx) === 1 && livre[i + dx] && livre[d - dx];
    });
    for (const ali of [...diagonais, i - 1, i + 1, i - largura, i + largura]) if ((passos[ali] ?? LONGE) < passos[seguinte]!) seguinte = ali;
    if (seguinte === i) break;
    i = seguinte;
    if (n !== 1 && n % 3 !== 0 && passos[i]! > 0) continue;
    const ponto = centro(i);
    const longe = Math.hypot(ponto.x - de.x, ponto.z - de.z);
    if (n > 2 && retaLivre(arena, de, (ponto.x - de.x) / longe, (ponto.z - de.z) / longe, longe) < longe - CASA) break;
    melhor = ponto;
  }
  return { x: melhor.x - de.x, z: melhor.z - de.z };
}

/** Metros a pé até lá, mais ou menos. */
export function metrosAte(arena: Arena, de: Ponto, alvo: Ponto): number {
  const terreno = terrenoDe(arena);
  const fim = casaDe(arena, terreno, alvo.x, alvo.z);
  const campo = campoAte(terreno, fim);
  const aqui = casaDe(arena, terreno, de.x, de.z);
  return crescer(terreno, campo, fim, aqui) ? campo.passos[aqui]! * CASA : Infinity;
}
