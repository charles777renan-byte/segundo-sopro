import type { Foto, InimigoNaFoto } from '@segundo-sopro/rede';
import {
  ALCANCE_DO_BOTE, CORTE_DO_CARRASCO, custoDe, DT, estaAberto, FICHAS, habilidadeDoBotao, RAIO_DA_EXPLOSAO, RAIO_DA_VINGANCA, RAIO_DAS_CORDAS, RAIO_DO_IMPACTO,
  RAIO_DO_SABRE, RAIO_DO_TEMPORAL, soproMaximo, VELOCIDADE_DA_LAGRIMA, VELOCIDADE_DO_JOGADOR, vidaMaxima, type Arena, type Botao, type Comandos, type IdDeHabilidade, type Jogador, type TipoDeInimigo,
} from '@segundo-sopro/sim';
import { caminhoAte, espacoEm, metrosAte, retaLivre, seVe, type Ponto } from './caminhante.ts';

// Joga como uma pessoa: vê cada aviso um pouco depois, de vez em quando nem vê, erra um pouco a mira e usa
// as habilidades que a roupa lhe dá, cada uma para o que ela serve.

export interface Pericia {
  /** Segundos entre o aviso aparecer e ele perceber. */
  reacao: number;
  /** Parte dos avisos que ele percebe. */
  atencao: number;
  /** Metros que a mira erra em quem está a oito metros. */
  mira: number;
  /** Passos entre uma decisão e outra, e entre uma mudança de rumo e outra. */
  ideias: number;
  rumos: number;
}
export const PERICIAS = {
  novato: { reacao: 0.4, atencao: 0.7, mira: 0.7, ideias: 18, rumos: 12 },
  mediano: { reacao: 0.3, atencao: 0.85, mira: 0.4, ideias: 12, rumos: 7 },
  bom: { reacao: 0.2, atencao: 0.95, mira: 0.15, ideias: 6, rumos: 3 },
} as const satisfies Record<string, Pericia>;

const ANDAR = VELOCIDADE_DO_JOGADOR;
/** Parte da velocidade que sobra para quem ataca sem parar. */
const ANDAR_ATACANDO = 0.62;
const VISTA = 14;
const PARADO = { x: 0, z: 0 };
const DIRECOES: readonly Ponto[] = [PARADO, ...Array.from({ length: 16 }, (_, i) => ({ x: Math.cos((i * Math.PI) / 8), z: Math.sin((i * Math.PI) / 8) }))];
/** Segundos sem ferir ninguém até largar um alvo que ele vê, e um que não vê. */
const TEIMOSIA = { vendo: 4, procurando: 10 };
const PASSOS_IGNORANDO = 300;
/** Que distância ele gosta de ter de cada um, quando luta de longe ou está fugindo. */
const CONFORTO: Record<TipoDeInimigo, number> = { rato: 3.2, sussurro: 3.2, espantalho: 3.6, arqueiro: 1.5, rezadeira: 1, lobo: 4.5, capitao: 4.6, choro: 1.5, carrasco: 5 };
const VELOZ: Partial<Record<Foto['projeteis'][number]['tipo'], number>> = { flecha: 22, brasa: 16, esfera: 13 };

/** Algo que vai ferir quem estiver ali daqui a um tempo. */
interface Perigo {
  falta: number;
  dano: number;
  /** Quantos metros para dentro da área está um ponto. Negativo é fora. */
  dentro(x: number, z: number): number;
}
type Visto = InimigoNaFoto & { longe: number; aVista: boolean };

export interface Pedido {
  arena: Arena;
  /** Aonde ele quer ir quando a luta acabar. */
  destino: Ponto;
  /** Vai atrás de quem ainda não o viu, em vez de só se defender no caminho. */
  caca: boolean;
  /** Onde não quer pisar no meio da luta: os portais. */
  evitar?: readonly Ponto[];
}

const circulo = (cx: number, cz: number, raio: number) => (x: number, z: number) => raio - Math.hypot(x - cx, z - cz);
const faixa = (cx: number, cz: number, dirX: number, dirZ: number, comprimento: number, meia: number) => (x: number, z: number) => {
  const ao = (x - cx) * dirX + (z - cz) * dirZ;
  return ao < -0.5 || ao > comprimento + 0.5 ? -1 : meia - Math.abs((x - cx) * dirZ - (z - cz) * dirX);
};
const entre = (a: Ponto, b: Ponto) => Math.hypot(a.x - b.x, a.z - b.z);

export function criarLutador({ sorte = Math.random, pericia = PERICIAS.mediano }: { sorte?: () => number; pericia?: Pericia } = {}) {
  /** O que ele já viu: quando começou e em que passo ele percebe. */
  const avisos = new Map<string, { desde: number; quando: number }>();
  const ignorados = new Map<number, number>();
  const aVista = new Map<number, boolean>();
  let passo = 0;
  let alvo: number | undefined;
  let rumo: Ponto = PARADO;
  let urgente = false;
  let erro: Ponto = PARADO;
  /** Há quantas ideias o alvo está escondido, e de onde dá para acertá-lo. */
  let escondido = 0;
  let mirante: Ponto | undefined;
  let oAbrigo: Ponto | undefined;
  let [vidas, mudouEm] = [0, 0];

  /** O tempo diz há quanto o aviso existe; sem ele, começou quando apareceu. */
  function notou(chave: string, tempo?: number): boolean {
    const desde = passo - (tempo ?? 0) / DT;
    let aviso = avisos.get(chave);
    if (!aviso || (tempo !== undefined && Math.abs(aviso.desde - desde) > 4)) {
      if (avisos.size > 500) avisos.clear();
      aviso = { desde, quando: sorte() < pericia.atencao ? desde + pericia.reacao / DT : Infinity };
      avisos.set(chave, aviso);
    }
    return passo >= aviso.quando;
  }

  function verPerigos({ eu, inimigos, zonas, projeteis }: Foto): Perigo[] {
    const perigos: Perigo[] = [];
    const por = (falta: number, dano: number, dentro: Perigo['dentro']) => perigos.push({ falta: Math.max(0, falta), dano, dentro });
    for (const i of inimigos) {
      const bote = i.estado === 'atacando' && i.tipo === 'lobo';
      if (i.estado !== 'preparando' && !bote) continue;
      const falta = bote ? 0 : FICHAS[i.tipo].preparo - i.tempo;
      const viu = bote || notou(`i${i.id}`, i.tempo);
      if (!viu) continue;
      const longe = entre(i, eu);
      if (i.tipo === 'espantalho') por(falta, 26, circulo(i.alvoX, i.alvoZ, RAIO_DO_IMPACTO + 0.15));
      if (i.tipo === 'capitao') por(falta, 24, circulo(i.alvoX, i.alvoZ, RAIO_DO_SABRE + eu.raio + 0.15));
      // As linhas seguem quem foge até quase o fim: antes de travarem, sair do lugar não adianta
      if (i.tipo === 'lobo' && falta < 0.3) por(falta + longe / 13, 14, faixa(i.x, i.z, i.olharX, i.olharZ, ALCANCE_DO_BOTE, 1.15));
      if (i.tipo === 'arqueiro' && falta < 0.3) por(falta + longe / 13, 11, faixa(i.x, i.z, i.olharX, i.olharZ, 20, 0.75));
      if (i.tipo === 'choro' && falta < 0.25) por(falta + longe / VELOCIDADE_DA_LAGRIMA, 14, faixa(i.x, i.z, i.olharX, i.olharZ, 12, 0.95));
    }
    for (const p of projeteis) {
      if (p.dono !== 0) continue;
      const rapidez = Math.hypot(p.velX, p.velZ);
      const ao = ((eu.x - p.x) * p.velX + (eu.z - p.z) * p.velZ) / rapidez;
      if (ao < 0 || ao > 14 || !notou(`p${p.id}`)) continue;
      por(ao / rapidez, 12, faixa(p.x, p.z, p.velX / rapidez, p.velZ / rapidez, 14, p.tipo === 'lagrima' ? 0.95 : 0.75));
    }
    for (const z of zonas) {
      if (z.dono !== 0 || z.tipo === 'sentenca' || !notou(`z${z.id}`, z.tempo)) continue;
      const falta = z.duracao - z.tempo;
      if (z.tipo === 'vinganca') por(falta, 24, circulo(z.x, z.z, RAIO_DA_VINGANCA + eu.raio + 0.15));
      if (z.tipo === 'cordas') por(falta, 30, circulo(z.x, z.z, RAIO_DAS_CORDAS + eu.raio + 0.15));
      if (z.tipo !== 'corte') continue;
      const { alcance, abertura } = CORTE_DO_CARRASCO;
      por(falta, 20, (x, y) => {
        const [dx, dz] = [x - z.x, y - z.z];
        const longe = Math.max(0.01, Math.hypot(dx, dz));
        const deLado = (dx * z.dirX + dz * z.dirZ) / longe < Math.cos(abertura / 2 + 0.1);
        return deLado && longe > FICHAS.carrasco.raio + 0.6 ? -1 : alcance + eu.raio + 0.15 - longe;
      });
    }
    return perigos;
  }

  function verInimigos({ eu, inimigos }: Foto): Visto[] {
    return inimigos
      .filter(({ estado }) => estado !== 'rendido')
      .map((i): Visto => ({ ...i, longe: entre(i, eu), aVista: aVista.get(i.id) ?? false }))
      .filter(({ longe }) => longe < VISTA + 4)
      .sort((a, b) => a.longe - b.longe);
  }

  function escolherAlvo(eu: Jogador, vivos: readonly Visto[], { arena, caca }: Pedido): void {
    const deEspada = eu.equipamento.arma === 'espada';
    aVista.clear();
    let menor = Infinity;
    const antes = alvo;
    alvo = undefined;
    for (const i of vivos) {
      i.aVista = i.longe < VISTA && seVe(arena, eu, i);
      aVista.set(i.id, i.aVista);
      const quieto = i.estado === 'vigiando' || i.estado === 'voltando';
      if ((ignorados.get(i.id) ?? 0) > passo || (quieto && !caca)) continue;
      let nota = i.longe + (i.aVista ? 0 : 12) + (quieto ? 4 : 0) + (i.id === antes ? -1 : 0) + Math.min(3, i.vida / 120);
      if (i.estado === 'cantando' || i.estado === 'tocando') nota -= 7;
      if (!deEspada && ['arqueiro', 'choro', 'rezadeira'].includes(i.tipo) && vivos[0]!.longe > 3.5) nota -= 3;
      if (nota < menor) [menor, alvo] = [nota, i.id];
    }
  }

  /** O ponto livre mais perto de onde se acerta quem está escondido atrás de algo. */
  function acharMirante(arena: Arena, eu: Jogador, oAlvo: Ponto): Ponto | undefined {
    let menor = Infinity;
    let melhor: Ponto | undefined;
    for (const raio of eu.equipamento.arma === 'espada' ? [1.2, 1.7] : [1.5, 3, 5, 7]) {
      for (let a = 0; a < 24; a++) {
        const ponto = { x: oAlvo.x + Math.cos((a * Math.PI) / 12) * raio, z: oAlvo.z + Math.sin((a * Math.PI) / 12) * raio };
        if (espacoEm(arena, ponto.x, ponto.z) <= 0 || !seVe(arena, ponto, oAlvo)) continue;
        const longe = metrosAte(arena, eu, ponto);
        if (longe < menor) [menor, melhor] = [longe, ponto];
      }
    }
    return melhor;
  }

  /** O ponto atrás de um pilar que se alcança antes, contado de quem vai bater. */
  function atrasDoPilar(arena: Arena, eu: Ponto, { x, z }: Ponto, falta: number): Ponto | undefined {
    let melhor: Ponto | undefined;
    let menor = falta * ANDAR * 0.95 + 0.6;
    arena.obstaculos.forEach((o, i) => {
      if (o.tipo !== 'pilar' || estaAberto(arena, i)) return;
      const longe = Math.hypot(o.x - x, o.z - z);
      const ponto = { x: o.x + ((o.x - x) / longe) * 1.8, z: o.z + ((o.z - z) / longe) * 1.8 };
      const anda = entre(ponto, eu);
      if (anda < menor && longe > 2) [menor, melhor] = [anda, ponto];
    });
    return melhor;
  }

  function escolherRumo(eu: Jogador, vivos: readonly Visto[], perigos: readonly Perigo[], oAlvo: Visto | undefined, abrigo: Ponto | undefined, { arena, destino, caca, evitar = [] }: Pedido): void {
    const dentroAgora = perigos.filter((p) => p.dentro(eu.x, eu.z) > -0.2);
    urgente = dentroAgora.some((p) => (p.dentro(eu.x, eu.z) + 0.3) / (ANDAR * ANDAR_ATACANDO) > p.falta - 0.2) || (abrigo !== undefined && entre(abrigo, eu) > 0.6);
    const velocidade = ANDAR * (urgente ? 1 : ANDAR_ATACANDO);
    const deEspada = eu.equipamento.arma === 'espada';
    const ferido = eu.vida < vidaMaxima(eu) * 0.3;
    const acordados = vivos.filter(({ estado, longe }) => estado !== 'vigiando' && estado !== 'voltando' && longe < 9);
    const mantemDistancia = !deEspada || ferido || acordados.filter(({ longe }) => longe < 2.6).length > 6;

    // Para onde ele queria ir, se nada o impedisse
    let quer: Ponto | undefined;
    let forca = 6;
    if (abrigo) [quer, forca] = [entre(abrigo, eu) > 0.35 ? caminhoAte(arena, eu, abrigo) : PARADO, 40];
    else if (oAlvo && !oAlvo.aVista) quer = caminhoAte(arena, eu, mirante ?? oAlvo);
    else if (oAlvo && deEspada && !ferido && oAlvo.longe > 1.5 + oAlvo.raio) [quer, forca] = [caminhoAte(arena, eu, oAlvo), 9];
    if (quer && quer !== PARADO) {
      const n = Math.max(0.01, Math.hypot(quer.x, quer.z));
      quer = { x: quer.x / n, z: quer.z / n };
    }

    let menor = Infinity;
    let melhor = PARADO;
    for (const dir of DIRECOES) {
      const livre = dir === PARADO ? 0 : retaLivre(arena, eu, dir.x, dir.z, 5);
      const em = (segundos: number) => {
        const anda = Math.min(velocidade * segundos, livre);
        return { x: eu.x + dir.x * anda, z: eu.z + dir.z * anda };
      };
      let doPerigo = 0;
      for (const { falta, dano, dentro } of perigos) {
        const p = em(Math.max(0.05, falta));
        const fundo = dentro(p.x, p.z);
        if (fundo > 0) doPerigo += dano * (1 + fundo * 0.5);
        else if (fundo > -0.3) doPerigo += dano * 0.1;
      }
      const logo = em(0.5);
      let custo = doPerigo + sorte() * 0.3 + 0.6 * (1 - (dir.x * rumo.x + dir.z * rumo.z));
      if (mantemDistancia) {
        for (const i of acordados) {
          const conforto = CONFORTO[i.tipo] + (i.elite ? 0.6 : 0);
          const dele = i.estado === 'perseguindo' ? { x: i.x + i.velX * 0.35, z: i.z + i.velZ * 0.35 } : i;
          const aperto = Math.max(0, conforto - entre(logo, dele)) / conforto;
          custo += aperto * aperto * (i.raio > 0.45 ? 14 : 7);
        }
        custo += Math.max(0, 2.5 - espacoEm(arena, logo.x, logo.z)) * 1.6;
        if (dir !== PARADO && livre < 2) custo += 2;
      }
      if (deEspada) {
        // Com o bando todo de um lado só, a espada alcança todos e ninguém morde as costas
        const colados = acordados.filter((i) => entre(logo, i) < 3.5);
        if (colados.length >= 3) {
          const [x, z] = [colados.reduce((t, i) => t + (i.x - logo.x) / Math.max(0.3, entre(logo, i)), 0), colados.reduce((t, i) => t + (i.z - logo.z) / Math.max(0.3, entre(logo, i)), 0)];
          custo += 8 * (1 - Math.hypot(x, z) / colados.length);
        }
      }
      if (quer) custo += forca * (quer === PARADO ? Number(dir !== PARADO) : dir === PARADO ? 0.7 : (1 - (dir.x * quer.x + dir.z * quer.z)) / 2);
      else if (oAlvo) custo += Math.max(0, entre(logo, oAlvo) - (deEspada && !ferido ? 1.5 + oAlvo.raio : 8.5)) * (deEspada ? 3 : 1.5);
      if (caca) custo += Math.max(0, entre(logo, destino) - 22) * 0.6;
      for (const ponto of evitar) custo += Math.max(0, 5 - entre(logo, ponto)) * 30 + (entre(logo, ponto) < 2.5 ? 500 : 0);
      if (custo >= menor) continue;
      [menor, melhor] = [custo, dir];
    }
    rumo = melhor;
  }

  /** O centro do maior grupo perto da mira de uma habilidade, e quantos ele pega. */
  function grupo(vivos: readonly Visto[], raio: number, alcance: number): { x: number; z: number; quantos: number; vida: number } {
    let melhor = { x: 0, z: 0, quantos: 0, vida: 0 };
    for (const centro of vivos.slice(0, 14)) {
      if (!centro.aVista || centro.longe > alcance) continue;
      const pegos = vivos.filter((i) => entre(i, centro) < raio + i.raio);
      const vida = pegos.reduce((soma, i) => soma + Math.min(i.vida, 150), 0);
      if (vida > melhor.vida) melhor = { x: centro.x, z: centro.z, quantos: pegos.length, vida };
    }
    return melhor;
  }

  /** Para que lado dá um salto: espaço livre, longe deles e, se vem um golpe em linha, para fora dela. */
  function saida(eu: Jogador, acordados: readonly Visto[], daLinha: Ponto | undefined, { arena, evitar = [] }: Pedido): Ponto {
    let melhor = DIRECOES[1]!;
    let maior = -Infinity;
    const n = daLinha ? Math.max(0.01, entre(daLinha, eu)) : 1;
    for (const dir of DIRECOES.slice(1)) {
      const livre = retaLivre(arena, eu, dir.x, dir.z, 4);
      const ali = { x: eu.x + dir.x * livre, z: eu.z + dir.z * livre };
      let nota = livre + espacoEm(arena, ali.x, ali.z) * 0.5 + Math.min(5, ...acordados.map((i) => entre(i, ali)));
      if (daLinha) nota += (5 * Math.abs(dir.x * (eu.z - daLinha.z) - dir.z * (eu.x - daLinha.x))) / n;
      if (evitar.some((ponto) => entre(ponto, ali) < 5 || entre(ponto, eu) < 3)) nota -= 50;
      if (nota > maior) [maior, melhor] = [nota, dir];
    }
    return melhor;
  }

  /** Qual habilidade vale a pena agora, e para onde mirar. */
  function habilidade(eu: Jogador, vivos: readonly Visto[], perigos: readonly Perigo[], oAlvo: Visto | undefined, sentenca: number, abrigado: boolean, pedido: Pedido): { botao: Botao; mira?: Ponto; foge?: Ponto; defende?: boolean } | undefined {
    const livres = (['botas', 'peito', 'elmo', 'suprema', 'principal'] as const).map((botao) => ({ botao, id: habilidadeDoBotao(eu.equipamento, botao) })).filter(({ id }) => {
      return eu.usos[id].cargas > 0 && eu.sopro >= custoDe(eu, id);
    });
    const tem = (id: IdDeHabilidade) => livres.find((h) => h.id === id)?.botao;
    const ocupado = eu.acao !== undefined || eu.impulso !== undefined;
    const acordados = vivos.filter(({ estado }) => estado !== 'vigiando' && estado !== 'voltando');
    const quantos = (raio: number) => acordados.filter((i) => i.longe < raio + i.raio).length;
    const aperto = perigos.some((p) => p.falta < 0.28 && p.dano >= 11 && p.dentro(eu.x + rumo.x * p.falta * ANDAR, eu.z + rumo.z * p.falta * ANDAR) > 0);
    const naLinha = sentenca < 0.14;
    const deEspada = eu.equipamento.arma === 'espada';
    const grande = oAlvo && (oAlvo.vida > 200 || (oAlvo.elite && oAlvo.vida > 90)) ? oAlvo : undefined;
    const noMeio = acordados.find(({ longe }) => longe < 6) ?? oAlvo;
    const vida = eu.vida / vidaMaxima(eu);

    // Escapar. O rolamento segue os pés; o teleporte e a carga, a mira
    // Com a Sentença vindo, as botas ficam guardadas para ela
    if (!eu.impulso && (naLinha || (sentenca === Infinity && !abrigado && (aperto || (!deEspada && quantos(1.6) >= 3))))) {
      const foge = saida(eu, acordados, naLinha ? noMeio : undefined, pedido);
      const mira = { x: eu.x + foge.x * 6, z: eu.z + foge.z * 6 };
      for (const id of ['rolamento', 'teleporte', 'carga'] as const) {
        const botao = tem(id);
        if (botao && !(id === 'carga' && !aperto && !naLinha)) return { botao, mira, foge };
      }
    }
    const muralha = tem('muralha');
    if (muralha && eu.muralha <= 0 && (aperto || sentenca < 0.3 || quantos(2.6) >= 4 || (vida < 0.5 && quantos(4) >= 2) || (grande && quantos(4) > 0))) return { botao: muralha, defende: true };
    const barreira = tem('barreira');
    if (barreira && eu.barreira <= 0 && (aperto || sentenca < 0.3 || (quantos(7) >= 3 && vida < 0.9) || (vida < 0.6 && quantos(9) > 0))) return { botao: barreira, defende: true };
    const recuperar = tem('recuperar');
    if (recuperar && eu.sopro < soproMaximo(eu) - 50) return { botao: recuperar };
    if (!oAlvo) return undefined;
    const instinto = tem('instinto');
    if (instinto && eu.sopro > 40 && oAlvo.aVista && (grande || quantos(9) >= 6)) return { botao: instinto };
    const marcar = tem('marcar');
    if (marcar && oAlvo.aVista && oAlvo.longe < 14 && oAlvo.marcado <= 0) return { botao: marcar, mira: oAlvo };
    const provocar = tem('provocar');
    if (provocar && deEspada && acordados.filter(({ tipo, longe }) => tipo === 'arqueiro' && longe < 10.5 && longe > 4).length >= 2) return { botao: provocar };
    if (ocupado || !oAlvo.aVista) return undefined;

    const folgado = !urgente && perigos.every((p) => p.falta > 0.6 || p.dentro(eu.x, eu.z) < -0.3);
    if (!folgado) return undefined;
    const danca = tem('danca');
    if (danca && (quantos(2.3) >= 4 || (grande && grande.longe < 2.2 + grande.raio))) return { botao: danca };
    const corte = tem('corteQueAvanca');
    if (corte && oAlvo.longe < 4.2 && (oAlvo.longe > 1.8 || quantos(2.6) >= 2 || grande)) return { botao: corte, mira: oAlvo };
    const carga = tem('carga');
    if (carga && deEspada && oAlvo.longe > 4 && oAlvo.longe < 7.5 && vida > 0.5) return { botao: carga, mira: oAlvo };
    const temporal = tem('temporal');
    if (temporal) {
      const { x, z, quantos: pega } = grupo(acordados, RAIO_DO_TEMPORAL, 12);
      if (pega >= 5) return { botao: temporal, mira: { x, z } };
      if (grande && grande.longe < 11) return { botao: temporal, mira: grande };
    }
    const chamas = tem('chamas');
    if (chamas && (acordados.filter(({ longe, aVista: ve }) => ve && longe < 8).length >= 5 || (grande && grande.longe < 7))) return { botao: chamas, mira: grande ?? oAlvo };
    const esfera = tem('esfera');
    if (esfera) {
      const { x, z, quantos: pega } = grupo(acordados, RAIO_DA_EXPLOSAO, 11);
      if (pega >= 2) return { botao: esfera, mira: { x, z } };
      if (oAlvo.vida > 40 && oAlvo.longe < 11) return { botao: esfera, mira: adiante(eu, oAlvo, VELOZ.esfera!) };
    }
    const dividida = tem('flechaDividida');
    if (dividida && oAlvo.longe < 11 && (quantos(10) >= 2 || oAlvo.vida > 60)) return { botao: dividida, mira: adiante(eu, oAlvo, 22) };
    return undefined;
  }

  /** De espada, o lado em que o golpe pega mais gente, sem deixar o alvo de fora. */
  function maisCheio(eu: Ponto, oAlvo: Visto, vivos: readonly Visto[]): Ponto {
    const perto = vivos.filter(({ longe }) => longe < 2.5);
    const angulo = (i: Ponto) => Math.atan2(i.x - eu.x, i.z - eu.z);
    const afasta = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
    let [melhor, mais] = [angulo(oAlvo), 0];
    for (const i of perto) {
      const meio = angulo(i);
      if (afasta(meio, angulo(oAlvo)) > 1) continue;
      const pega = perto.filter((outro) => afasta(angulo(outro), meio) < 1.1).length;
      if (pega > mais) [melhor, mais] = [meio, pega];
    }
    return { x: eu.x + Math.sin(melhor) * 2, z: eu.z + Math.cos(melhor) * 2 };
  }

  /** Mira um pouco à frente de quem anda. */
  function adiante(eu: Ponto, i: Visto, velocidade: number): Ponto {
    const t = (entre(eu, i) / velocidade) * 0.8;
    const desvio = entre(eu, i) / 8;
    return { x: i.x + i.velX * t + erro.x * desvio, z: i.z + i.velZ * t + erro.z * desvio };
  }

  return {
    /** Um passo de luta. Sem ninguém para enfrentar nem do que fugir, responde undefined. */
    lutar(foto: Foto, pedido: Pedido): Partial<Comandos> | undefined {
      passo++;
      const { eu } = foto;
      const { arena } = pedido;
      const pensa = passo % pericia.ideias === 0;
      const vivos = verInimigos(foto);
      const perigos = verPerigos(foto);
      // Três segundos de uma linha no chão: esta ninguém deixa de ver
      const sentenca = foto.zonas.find(({ tipo, dono, tempo }) => tipo === 'sentenca' && dono === 0 && tempo > pericia.reacao * 2);
      if (pensa || !vivos.some(({ id }) => id === alvo)) escolherAlvo(eu, vivos, pedido);
      if (pensa) {
        const agora = vivos.find(({ id }) => id === alvo);
        escondido = agora && !agora.aVista && agora.longe < 8 ? escondido + 1 : 0;
        mirante = escondido * pericia.ideias > 60 ? acharMirante(arena, eu, agora!) : undefined;
      }
      if (pensa) erro = { x: (sorte() + sorte() - 1) * pericia.mira, z: (sorte() + sorte() - 1) * pericia.mira };
      let oAlvo = vivos.find(({ id }) => id === alvo);

      // Sem ferir ninguém há um tempo, este alvo não está dando certo
      const soma = vivos.reduce((total, { vida }) => total + vida, 0) + vivos.length * 1000;
      if (soma < vidas || !oAlvo) mudouEm = passo;
      vidas = soma;
      if (oAlvo && (passo - mudouEm) * DT > (oAlvo.aVista ? TEIMOSIA.vendo : TEIMOSIA.procurando)) {
        ignorados.set(oAlvo.id, passo + PASSOS_IGNORANDO);
        mudouEm = passo;
        oAlvo = alvo = undefined;
      }
      if (!oAlvo && perigos.length === 0 && !sentenca) return undefined;

      const falta = sentenca ? sentenca.duracao - sentenca.tempo : Infinity;
      const abrigo = sentenca && atrasDoPilar(arena, eu, sentenca, falta);
      if (passo % pericia.rumos === 0) escolherRumo(eu, vivos, perigos, oAlvo, abrigo, pedido);
      oAbrigo = abrigo;
      const guardado = abrigo !== undefined && entre(abrigo, eu) < 1;

      const deEspada = eu.equipamento.arma === 'espada';
      const mira = oAlvo && deEspada && oAlvo.longe < 2.6 ? maisCheio(eu, oAlvo, vivos) : oAlvo ? adiante(eu, oAlvo, deEspada ? 1000 : VELOZ[eu.equipamento.arma === 'arco' ? 'flecha' : 'brasa']!) : { x: eu.x + eu.olharX, z: eu.z + eu.olharZ };
      const ideia = habilidade(eu, vivos, perigos, oAlvo, guardado ? Infinity : falta, guardado, pedido);
      const noAlcance = oAlvo !== undefined && oAlvo.aVista && (!deEspada || oAlvo.longe < 2.1 + oAlvo.raio + 0.1);
      const usa = pensa || ideia?.foge || ideia?.defende ? ideia : undefined;
      const para = usa?.mira ?? mira;
      return {
        moverX: (usa?.foge ?? rumo).x, moverZ: (usa?.foge ?? rumo).z, miraX: para.x, miraZ: para.z,
        atacar: noAlcance && !urgente && !usa?.foge,
        beber: eu.vida < vidaMaxima(eu) * 0.5 && eu.recargaDaPocao <= 0,
        ...(usa && { [usa.botao]: true }),
      };
    },
    /** Ele acabou de mudar de lugar: o que via não vale mais. */
    esquecer(): void {
      avisos.clear();
      ignorados.clear();
      alvo = undefined;
      rumo = PARADO;
    },
    estado: () => ({ alvo, rumo, urgente, abrigo: oAbrigo }),
  };
}
