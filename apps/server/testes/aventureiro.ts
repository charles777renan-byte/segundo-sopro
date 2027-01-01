import { emAndamento, type Conversa, type Missao, type Passo } from '@segundo-sopro/historia';
import { BASES, custoDeRestaurar, MATERIAIS, naBolsa, podeVestir, type Conta } from '@segundo-sopro/itens';
import { lerFoto, type Foto, type Novidade, type Situacao } from '@segundo-sopro/rede';
import { DT, type Comandos, type Mundo } from '@segundo-sopro/sim';
import { PARADO } from '../../../packages/sim/testes/apoio.ts';
import { abrirContas } from '../src/conta/contas.ts';
import { MAPAS } from '../src/mapas.ts';
import { criarMundoAberto } from '../src/mundoAberto.ts';
import { criarCaminhos } from './caminhante.ts';

const APARENCIA = { raca: 'humano', corpo: 0, pele: 2, cabelo: 3, corDoCabelo: 1, barba: 0, orelhas: 0, cauda: 0, pelagem: 0, rosto: 0, olhos: 0, corDosOlhos: 0, marca: 0 } as const;

export function sorteio(s: number): () => number {
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32);
}

interface Alvo {
  x: number;
  z: number;
}

/** Joga pelo servidor de verdade, com relógio de mentira: anda, luta, conversa, colhe e segue o diário. */
export function criarAventureiro(semente: number, { arma = 'arco' } = {}) {
  const contas = abrirContas(':memory:', sorteio(semente));
  const numero = contas.entrar(`aventura-${semente}`);
  let sementes = semente;
  const mundo = criarMundoAberto(contas, { sorte: sorteio(semente + 1), semente: () => ++sementes * 7919, relogio: () => 1.8e12 });
  const caminho = criarCaminhos();
  let foto!: Foto;
  let conta!: Conta;
  let situacao!: Situacao;
  let agora = 100;
  let comandos = 0;
  let parado = 0;
  let pedidos = 0;
  let [vidas, mudouEm] = [0, 0];
  let fotos = 0;
  const visto = { novidades: [] as Novidade[], avisos: [] as string[], quedas: 0, mapas: [] as string[], conversas: [] as Conversa[], vazias: [] as readonly number[], maiorFoto: 0 };
  const id = mundo.entrar(numero, {
    foto: (bytes) => {
      foto = lerFoto(bytes);
      fotos++;
      visto.maiorFoto = Math.max(visto.maiorFoto, bytes.length);
    },
    mapa: (m) => visto.mapas.push(m.id),
    situacao: (s) => (situacao = s),
    novidade: (n) => visto.novidades.push(n),
    coletas: (v) => (visto.vazias = v),
    gente: () => {},
    conta: (c) => (conta = c),
    achados: () => {},
    aviso: (a) => visto.avisos.push(a),
  });

  const onde = () => mundo.ver(id)!;
  const fazer = (pedido: Parameters<typeof mundo.interagir>[1]) => mundo.interagir(id, pedido);

  function passar(quais: Partial<Comandos> = {}): void {
    agora += DT;
    mundo.receber(id, [{ numero: ++comandos, comandos: { ...PARADO, miraX: foto.eu.x + foto.eu.olharX, miraZ: foto.eu.z + foto.eu.olharZ, ...quais } }], agora);
  }
  const esperar = (segundos: number) => {
    for (let i = 0; i < segundos / DT; i++) passar();
  };

  function rumo(alvo: Alvo): Partial<Comandos> {
    const d = caminho(onde().mundo.arena, foto.eu, alvo) ?? { x: alvo.x - foto.eu.x, z: alvo.z - foto.eu.z };
    const longe = Math.max(0.01, Math.hypot(d.x, d.z));
    // Preso em uma quina: um passo de lado, um pouco para cada lado
    const andou = Math.hypot(foto.eu.x - foto.eu.xAnterior, foto.eu.z - foto.eu.zAnterior);
    parado = andou < 0.01 ? parado + 1 : Math.max(0, parado - 0.25);
    if (parado > 8) {
      const lado = comandos % 160 < 80 ? 1 : -1;
      return { moverX: (-d.z / longe) * lado, moverZ: (d.x / longe) * lado };
    }
    return { moverX: d.x / longe, moverZ: d.z / longe };
  }

  /** Um passo de luta: atira no mais perto, foge do que está colado e sai de cima dos avisos. */
  function lutar(mundoDele: Mundo, destino: Alvo): boolean {
    const { eu, inimigos, zonas } = foto;
    const vivos = inimigos.filter((i) => i.estado !== 'rendido').map((i) => ({ ...i, longe: Math.hypot(i.x - eu.x, i.z - eu.z) })).sort((a, b) => a.longe - b.longe);
    const perto = vivos[0];
    if (!perto || perto.longe > 15) return false;
    // Sem acertar ninguém há um tempo, tem alguma coisa no meio: vai até lá
    const somaDasVidas = vivos.reduce((soma, { vida }) => soma + vida, 0) + vivos.length * 1000;
    if (somaDasVidas !== vidas) [vidas, mudouEm] = [somaDasVidas, comandos];
    if (comandos - mudouEm > 150 && perto.longe > 1.6) {
      passar({ ...rumo(perto), miraX: perto.x, miraZ: perto.z, atacar: true });
      return true;
    }
    let [fx, fz] = [0, 0];
    // De espada, fica no alcance do braço e só recua quando está cercado ou ferido
    const deEspada = eu.equipamento.arma === 'espada';
    const colados = vivos.filter((i) => i.longe < 2.6).length;
    const folga = !deEspada ? 6.5 : colados > 5 || eu.vida < 35 ? 5 : 0;
    for (const { x, z, longe } of vivos) {
      if (longe > folga) continue;
      const peso = (folga - longe) / Math.max(0.3, longe);
      fx += (eu.x - x) * peso;
      fz += (eu.z - z) * peso;
    }
    const fugirDe = (x: number, z: number, raio: number, peso = 9) => {
      const d = Math.hypot(eu.x - x, eu.z - z);
      if (d < raio + 0.8) [fx, fz] = [fx + ((eu.x - x) / Math.max(0.2, d)) * peso, fz + ((eu.z - z) / Math.max(0.2, d)) * peso];
    };
    for (const z of zonas) {
      if (z.dono !== 0) continue;
      if (z.tipo === 'sentenca') {
        const lado = (eu.x - z.x) * z.dirZ - (eu.z - z.z) * z.dirX;
        if (Math.abs(lado) < 2.4) [fx, fz] = [fx + z.dirZ * Math.sign(lado || 1) * 14, fz - z.dirX * Math.sign(lado || 1) * 14];
      } else fugirDe(z.x, z.z, z.tipo === 'corte' ? 5 : 2.7);
    }
    for (const i of vivos) if (i.estado === 'preparando' && (i.tipo === 'espantalho' || i.tipo === 'capitao')) fugirDe(i.alvoX, i.alvoZ, 2.6);
    // Longe de tudo, chega um pouco mais perto do alvo para acertar
    if (fx === 0 && fz === 0 && perto.longe > (deEspada ? 1.7 : 9)) ({ moverX: fx = 0, moverZ: fz = 0 } = rumo(perto));
    const forca = Math.hypot(fx, fz);
    let [moverX, moverZ] = forca > 0 ? [fx / forca, fz / forca] : [0, 0];
    // Encurralado, escorrega para o lado, na direção do destino
    const bate = (x: number, z: number) => caminho(mundoDele.arena, { x: eu.x + x * 1.2, z: eu.z + z * 1.2 }, destino) === undefined;
    if (forca > 0 && bate(moverX, moverZ)) {
      const volta = comandos % 240 < 120 ? 1 : -1;
      [moverX, moverZ] = bate(-moverZ * volta, moverX * volta) ? [moverZ * volta, -moverX * volta] : [-moverZ * volta, moverX * volta];
    }
    const cercado = vivos.filter((i) => i.longe < 4).length;
    passar({
      moverX, moverZ, miraX: perto.x, miraZ: perto.z, atacar: true,
      principal: comandos % 30 === 0, suprema: comandos % 50 === 0 && vivos.length > 4, peito: cercado > 2 && comandos % 20 === 0,
      elmo: comandos % 90 === 0, botas: cercado > 1 && comandos % 15 === 0, beber: eu.vida < 55 && comandos % 10 === 0,
    });
    return true;
  }

  /** Cuida de cair e de lutar. Responde se já gastou o passo. */
  function cuidar(destino: Alvo): boolean {
    if (foto.eu.vida <= 0) {
      visto.quedas++;
      esperar(1);
      const volta = fazer({ tipo: 'levantar' });
      if (!volta.ok) throw new Error(volta.porque);
      passar();
      return true;
    }
    return lutar(onde().mundo, destino);
  }

  /** Anda até o lugar, lutando no caminho. Falso se mudou de mapa ou demorou demais. */
  function irAte(alvo: Alvo, chegar = 2, segundos = 240): boolean {
    const noMapa = visto.mapas.length;
    for (let i = 0; i < segundos / DT; i++) {
      if (visto.mapas.length !== noMapa) return false;
      if (Math.hypot(alvo.x - foto.eu.x, alvo.z - foto.eu.z) < chegar) return true;
      if (!cuidar(alvo)) passar(rumo(alvo));
    }
    return false;
  }

  /** Luta por um tempo, indo atrás de quem ficou longe. Falso se não há ninguém à vista. */
  function brigar(segundos: number): boolean {
    for (let i = 0; i < segundos / DT; i++) {
      const alvo = foto.inimigos.filter(({ estado }) => estado !== 'rendido').sort((a, b) => Math.hypot(a.x - foto.eu.x, a.z - foto.eu.z) - Math.hypot(b.x - foto.eu.x, b.z - foto.eu.z))[0];
      if (!alvo) return i > 0;
      if (!cuidar(alvo)) passar(rumo(alvo));
    }
    return true;
  }

  const ROTAS: Record<string, Record<string, keyof typeof MAPAS>> = {
    trigais: { halmere: 'halmere', bosque: 'halmere', moinhos: 'moinhos' },
    moinhos: { halmere: 'halmere', bosque: 'halmere', trigais: 'trigais' },
    bosque: { halmere: 'halmere', trigais: 'halmere', moinhos: 'halmere' },
    halmere: { trigais: 'trigais', moinhos: 'moinhos', bosque: 'bosque' },
  };
  function viajar(destino: string): void {
    for (let i = 0; i < 12; i++) {
      const { mapa } = onde();
      if (mapa!.id === destino) return;
      const portal = mapa!.id === 'fenda' ? mapa!.portais[0]! : mapa!.portais.find(({ para }) => para === ROTAS[mapa!.id]![destino])!;
      irAte(portal, 0.3);
      passar();
    }
    throw new Error(`não chegou a ${destino}: está em ${onde().mapa!.id} (${foto.eu.x.toFixed(1)}, ${foto.eu.z.toFixed(1)})`);
  }

  function certo<T extends { ok: boolean }>(resposta: T): T {
    if (!resposta.ok) throw new Error(`recusado: ${(resposta as unknown as { porque: string }).porque}`);
    return resposta;
  }

  function falarCom(com: string, opcao?: string): void {
    const mapa = Object.values(MAPAS).find(({ moradores }) => moradores.some((m) => m.id === com))!;
    for (let i = 0; i < 6; i++) {
      viajar(mapa.id);
      if (irAte(mapa.moradores.find((m) => m.id === com)!, 2.6)) break;
    }
    const falou = certo(fazer({ tipo: 'falar', com }));
    if (falou.ok && falou.conversa) visto.conversas.push(falou.conversa);
    certo(fazer({ tipo: 'ouvi', com, ...(opcao !== undefined && { opcao }) }));
    passar();
  }

  function aoPonto(alvo: string, chegar = 2): void {
    const mapa = Object.values(MAPAS).find(({ pontos }) => pontos.some((p) => p.id === alvo))!;
    for (let i = 0; i < 8; i++) {
      viajar(mapa.id);
      if (irAte(mapa.pontos.find((p) => p.id === alvo)!, chegar)) return;
    }
    throw new Error(`não chegou ao ponto ${alvo}`);
  }

  function limpar(alvo: string, acabou: () => boolean): void {
    const mapa = Object.values(MAPAS).find(({ acampamentos }) => acampamentos.some((a) => a.id === alvo))!;
    const qual = mapa.acampamentos.findIndex((a) => a.id === alvo);
    const lugar = mapa.acampamentos[qual]!;
    for (let i = 0; i < 40 && !acabou(); i++) {
      viajar(mapa.id);
      const restam = onde().mundo.inimigos.filter((inimigo) => inimigo.casa === qual);
      if (!brigar(2)) irAte(restam[0] ?? lugar, 5, 30);
      esperar(0.3);
    }
    if (!acabou()) throw new Error(`não limpou ${alvo}`);
  }

  function colherAlgo(tipo: string, quantos: number): void {
    const mapa = Object.values(MAPAS).find(({ coletas }) => coletas.some((c) => c.tipo === tipo))!;
    for (let i = 0; i < 30 && (conta.pilhas[tipo] ?? 0) < quantos; i++) {
      viajar(mapa.id);
      const livres = mapa.coletas.map((c, qual) => ({ ...c, qual })).filter((c) => c.tipo === tipo && !visto.vazias.includes(c.qual));
      if (livres.length === 0) return;
      livres.sort((a, b) => Math.hypot(a.x - foto.eu.x, a.z - foto.eu.z) - Math.hypot(b.x - foto.eu.x, b.z - foto.eu.z));
      if (!irAte(livres[0]!, 1.9)) continue;
      fazer({ tipo: 'colher', qual: livres[0]!.qual });
      for (let p = 0; p < 75 && foto.eu.vida > 0; p++) passar();
    }
  }

  function restaurar(acabou: () => boolean): void {
    for (let i = 0; i < 20 && !acabou(); i++) {
      const item = naBolsa(conta).find((x) => x.quebrada && podeVestir({ ...x, quebrada: false }, conta.maestrias));
      if (!item) throw new Error('não há relíquia para restaurar');
      const { prata, materiais } = custoDeRestaurar(item);
      const { material } = BASES[item.base]!;
      const falta = (m: string) => Math.max(0, materiais[m]! - (conta.pilhas[m] ?? 0));
      if (MAPAS.trigais.coletas.some((c) => c.tipo === material) && falta(material) > 0) colherAlgo(material, materiais[material]!);
      const aComprar = falta(material);
      const doMonstro = Object.keys(materiais).find((m) => MATERIAIS[m]!.tipo === 'deMonstro')!;
      if (falta(doMonstro) > 0 || conta.prata < prata + aComprar * MATERIAIS[material]!.preco!) {
        // Mais uma volta nos trigais
        const lugar = MAPAS.trigais.acampamentos[i % 3]!;
        const antes = conta.pilhas[doMonstro] ?? 0;
        limpar(lugar.id, () => (conta.pilhas[doMonstro] ?? 0) > antes + 2 || (onde().mapa!.id === 'trigais' && onde().mundo.acampamentos[i % 3]!.limpoEm > 0));
        continue;
      }
      viajar('halmere');
      irAte(MAPAS.halmere.moradores.find((m) => m.id === 'gorete')!, 2.6);
      if (aComprar > 0) certo(mundo.pedir(id, `compra-${comandos}`, { tipo: 'comprar', id: material, quantos: aComprar }));
      certo(mundo.pedir(id, `restaura-${comandos}`, { tipo: 'restaurar', item: item.id }));
    }
  }

  /** O que qualquer um faria antes de descer: conserta, restaura e veste o que achou, e leva poção. */
  function prepararSe(): void {
    viajar('halmere');
    for (let i = 0; i < 4 && !irAte(MAPAS.halmere.moradores.find((m) => m.id === 'gorete')!, 2.6); i++) viajar('halmere');
    const pedir = (pedido: Parameters<typeof mundo.pedir>[2]) => mundo.pedir(id, `preparo-${++pedidos}`, pedido).ok;
    pedir({ tipo: 'consertarTudo' });
    const { conjunto } = foto.eu;
    for (const item of naBolsa(conta)) {
      if (!podeVestir({ ...item, quebrada: false }, conta.maestrias)) continue;
      const { lugar, familia } = BASES[item.base]!;
      const usado = conta.itens.find((x) => x.id === conta.vestidos[conjunto][lugar]);
      const daMinha = lugar === 'arma' ? familia === BASES[conta.itens.find((x) => x.id === conta.vestidos[conjunto].arma)!.base]!.familia : true;
      const valor = (x: typeof item) => BASES[x.base]!.grau * 2 + ['comum', 'incomum', 'rara'].indexOf(x.raridade);
      if (!daMinha || (usado && valor(item) <= valor(usado))) continue;
      if (item.quebrada) {
        const { materiais } = custoDeRestaurar(item);
        for (const [m, n] of Object.entries(materiais)) {
          const falta = n - (conta.pilhas[m] ?? 0);
          if (falta > 0 && MATERIAIS[m]!.preco) pedir({ tipo: 'comprar', id: m, quantos: falta });
        }
        if (!pedir({ tipo: 'restaurar', item: item.id })) continue;
      }
      pedir({ tipo: 'vestir', conjunto, item: item.id });
    }
    const falta = 5 - (conta.pilhas['pocaoVermelha'] ?? 0);
    if (falta > 0) pedir({ tipo: 'comprar', id: 'pocaoVermelha', quantos: falta });
    pedir({ tipo: 'escolher', consumivel: 'pocaoVermelha' });
  }

  function vencerFenda(nivel: 1 | 2 | 3, acabou: () => boolean): void {
    for (let vez = 0; vez < 14 && !acabou(); vez++) {
      prepararSe();
      viajar('trigais');
      fazer({ tipo: 'descansar' });
      if (!irAte(MAPAS.trigais.pontos.find(({ tipo }) => tipo === 'fenda')!, 4)) continue;
      // Quem não vai bem de vida descansa antes
      certo(fazer({ tipo: 'entrarNaFenda', nivel }));
      passar();
      for (let i = 0; i < 400 && onde().mapa!.id === 'fenda' && !acabou(); i++) {
        const { mundo: m } = onde();
        const sala = m.salas.find(({ estado }) => estado !== 'limpa');
        if (!sala) break;
        if (sala.tipo === 'escolha' && !sala.escolha) {
          const fonte = onde().mapa!.pontos.find((p) => p.id === (foto.eu.vida < 70 ? 'fonte' : 'bau'))!;
          if (irAte(fonte, 2.2, 20)) certo(fazer({ tipo: 'usar', alvo: fonte.id }));
          passar();
        } else if (!brigar(2)) irAte(sala, 1.5, 12);
      }
      if (onde().mapa!.id === 'fenda' && acabou()) {
        const fim = onde().mapa!.pontos.find((p) => p.id === 'fim')!;
        irAte(fim, 2, 30);
        certo(fazer({ tipo: 'usar', alvo: 'fim' }));
        passar();
      }
    }
    if (!acabou()) throw new Error(`não venceu a fenda ${nivel}`);
  }

  /** Faz um passo do diário. */
  function cumprir(missao: Missao, passo: Passo, escolhas: Record<string, string>): void {
    const indice = missao.passos.indexOf(passo);
    const acabou = () => {
      const { jornada } = situacao;
      return jornada.feitas.includes(missao.id) || (jornada.andamento[missao.id]?.passo ?? 0) > indice;
    };
    switch (passo.tipo) {
      case 'andar': for (let i = 0; i < 400 && !acabou(); i++) passar({ moverZ: i % 120 < 60 ? 1 : -1 }); break;
      case 'falar': falarCom(passo.com, passo.opcoes ? (escolhas[missao.id] ?? passo.opcoes[0]!.id) : undefined); break;
      case 'chegar': aoPonto(passo.alvo, 2.5); for (let i = 0; i < 30; i++) passar(); break;
      case 'limpar': limpar(passo.alvo, acabou); break;
      case 'usar':
        for (let vez = 0; vez < 8 && !acabou(); vez++) {
          for (const alvo of passo.alvos ?? [passo.alvo!]) {
            if (acabou()) break;
            aoPonto(alvo, 1.8);
            fazer({ tipo: 'usar', alvo });
            passar();
          }
        }
        break;
      case 'restaurar': restaurar(acabou); break;
      case 'vestir': {
        const item = naBolsa(conta).find((x) => !x.quebrada && x.raridade !== 'comum')!;
        certo(mundo.pedir(id, `veste-${comandos}`, { tipo: 'vestir', conjunto: foto.eu.conjunto, item: item.id }));
        break;
      }
      case 'fenda': vencerFenda(passo.nivel, acabou); break;
      case 'elite': break;
    }
    if (!acabou()) throw new Error(`o passo "${passo.texto}" não acabou`);
  }

  return {
    id, mundo, contas, visto, fazer, passar, esperar, brigar, irAte, viajar, falarCom, cumprir, limpar, colherAlgo, onde,
    get foto() { return foto; },
    get conta() { return conta; },
    get situacao() { return situacao; },
    fotos: () => fotos,
    segundos: () => agora - 100,
    numero,
    criar: (raca: 'humano' | 'kharu' = 'humano') =>
      certo(fazer({ tipo: 'criar', personagem: { nome: 'Ana Júlia', aparencia: { ...APARENCIA, raca }, origem: 'cacador', bencao: 'fome' } })),
    /** Segue o Ato 1 até o fim. Responde quanto tempo de jogo levou cada missão. */
    jogarAto1(escolha = 'verdade'): { missao: string; segundos: number }[] {
      const tempos: { missao: string; segundos: number }[] = [];
      for (let i = 0; i < 60; i++) {
        const atual = emAndamento(situacao.jornada).find(({ missao }) => missao.tipo === 'ato1');
        if (!atual) return tempos;
        const antes = agora;
        cumprir(atual.missao, atual.passo, { acordar: arma, nome: escolha });
        const ultimo = tempos.at(-1);
        if (ultimo?.missao === atual.missao.id) ultimo.segundos += agora - antes;
        else tempos.push({ missao: atual.missao.id, segundos: agora - antes });
      }
      throw new Error('o Ato 1 não acabou');
    },
  };
}
