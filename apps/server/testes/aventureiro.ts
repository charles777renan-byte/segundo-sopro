import { emAndamento, type Conversa, type Missao, type Passo } from '@segundo-sopro/historia';
import { BASES, custoDeRestaurar, lugarDaMao, MATERIAIS, naBolsa, podeVestir, type Conta, type Item } from '@segundo-sopro/itens';
import { lerFoto, type Foto, type Novidade, type Situacao } from '@segundo-sopro/rede';
import { DT, vidaMaxima, type Comandos } from '@segundo-sopro/sim';
import { PARADO } from '../../../packages/sim/testes/apoio.ts';
import { abrirContas } from '../src/conta/contas.ts';
import { MAPAS } from '../src/mapas.ts';
import { criarMundoAberto } from '../src/mundoAberto.ts';
import { caminhoAte, type Ponto } from './caminhante.ts';
import { criarLutador, PERICIAS } from './lutador.ts';

const FAMILIA_DA_ARMA: Record<string, string> = { espada: 'espadaLonga', arco: 'arco', cajado: 'cajadoDeBrasa' };
const LINHA: Record<string, string> = { espada: 'guardiao', arco: 'cacador', cajado: 'arcanista' };
const APARENCIA = { raca: 'humano', corpo: 0, pele: 2, cabelo: 3, corDoCabelo: 1, barba: 0, orelhas: 0, cauda: 0, pelagem: 0, rosto: 0, olhos: 0, corDosOlhos: 0, marca: 0 } as const;

export function sorteio(s: number): () => number {
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32);
}

/** Uma ida à fenda: quanto levou cada sala, quanto feriu e como acabou. */
export interface Descida {
  nivel: number;
  /** O que ele vestia: vida máxima, dano e resistência. */
  forca: string;
  salas: { nome: string; segundos: number; dano: number }[];
  /** A sala em que caiu. Vazio se venceu. */
  caiu?: string;
  vidaDoChefe?: number;
}

/** De onde veio o golpe deste passo, pelo que se vê nas duas fotos. Serve às medidas. */
function quemFeriu(antes: Foto | undefined, { eu, eventos, inimigos }: Foto): string {
  if (eventos.some(({ tipo }) => tipo === 'sentenca')) return 'sentenca';
  const acabou = antes?.zonas.find(({ tipo, dono, duracao, tempo }) => dono === 0 && tipo !== 'sentenca' && duracao - tempo < 0.03);
  if (acabou) return acabou.tipo;
  for (const evento of eventos) if (evento.tipo === 'impacto' && Math.hypot(evento.x - eu.x, evento.z - eu.z) < evento.raio + 0.6) return evento.raio < 2.2 ? 'espantalho' : 'capitao';
  const mordeu = inimigos.find((i) => i.estado === 'recuperando' && i.tempo < 0.03 && Math.hypot(i.x - eu.x, i.z - eu.z) < 1.4);
  if (mordeu) return mordeu.tipo;
  return antes?.projeteis.some((p) => p.tipo === 'lagrima' && Math.hypot(p.x - eu.x, p.z - eu.z) < 1.2) ? 'lagrima' : 'flecha';
}

/** Joga pelo servidor de verdade, com relógio de mentira: anda, luta, conversa, colhe e segue o diário. */
export function criarAventureiro(semente: number, { arma = 'arco', pericia = 'mediano' as keyof typeof PERICIAS } = {}) {
  const contas = abrirContas(':memory:', sorteio(semente));
  const numero = contas.entrar(`aventura-${semente}`);
  let sementes = semente;
  const mundo = criarMundoAberto(contas, { sorte: sorteio(semente + 1), semente: () => ++sementes * 7919, relogio: () => 1.8e12 });
  const lutador = criarLutador({ sorte: sorteio(semente + 2), pericia: PERICIAS[pericia] });
  let foto!: Foto;
  let conta!: Conta;
  let situacao!: Situacao;
  let agora = 100;
  let comandos = 0;
  let parado = 0;
  let pedidos = 0;
  let fotos = 0;
  let dano = 0;
  const visto = { novidades: [] as Novidade[], avisos: [] as string[], quedas: 0, ondeCaiu: [] as string[], fendas: [] as Descida[], danos: {} as Record<string, number>, mapas: [] as string[], conversas: [] as Conversa[], vazias: [] as readonly number[], maiorFoto: 0 };
  const id = mundo.entrar(numero, {
    foto: (bytes) => {
      const antes = foto as Foto | undefined;
      foto = lerFoto(bytes);
      for (const evento of foto.eventos) {
        if (evento.tipo !== 'ferido' || evento.jogador !== foto.eu.id) continue;
        dano += evento.dano;
        const fonte = `${onde().mapa!.id}${onde().mapa!.nivel}:${quemFeriu(antes, foto)}`;
        visto.danos[fonte] = (visto.danos[fonte] ?? 0) + evento.dano;
      }
      fotos++;
      visto.maiorFoto = Math.max(visto.maiorFoto, bytes.length);
    },
    mapa: (m) => visto.mapas.push(m.id),
    situacao: (s) => (situacao = s),
    novidade: (n) => visto.novidades.push(n),
    coletas: (v) => (visto.vazias = v),
    gente: () => {},
    conta: (c) => (conta = c),
    arvore: () => {},
    poderes: () => {},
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

  function rumo(alvo: Ponto): Partial<Comandos> {
    const d = caminhoAte(onde().mundo.arena, foto.eu, alvo) ?? { x: alvo.x - foto.eu.x, z: alvo.z - foto.eu.z };
    const longe = Math.max(0.01, Math.hypot(d.x, d.z));
    // Preso em uma quina: um passo de lado, um pouco para cada lado
    const andou = Math.hypot(foto.eu.x - foto.eu.xAnterior, foto.eu.z - foto.eu.zAnterior);
    parado = andou < 0.01 ? parado + 1 : Math.max(0, parado - 0.25);
    const [dx, dz] = [d.x / longe, d.z / longe];
    const olhar = { miraX: foto.eu.x + dx * 5, miraZ: foto.eu.z + dz * 5 };
    if (parado <= 8) return { moverX: dx, moverZ: dz, ...olhar };
    const lado = comandos % 160 < 80 ? 1 : -1;
    return { moverX: -dz * lado, moverZ: dx * lado, ...olhar };
  }

  /** As poções do Farol vêm primeiro; quando acabam, abre a bolsa e escolhe as vermelhas. */
  function cuidarDasPocoes(): void {
    const { eu } = foto;
    if (eu.pocoes > 0 || eu.guardados > 0 || (conta.pilhas['pocaoVermelha'] ?? 0) === 0 || eu.vida > vidaMaxima(eu) * 0.6) return;
    mundo.pedir(id, `bolsa-${++pedidos}`, { tipo: 'escolher', consumivel: 'pocaoVermelha' });
  }

  /** Cuida de cair e de lutar. Responde se já gastou o passo. */
  function cuidar(destino: Ponto, caca: boolean): boolean {
    if (foto.eu.vida <= 0) {
      visto.quedas++;
      visto.ondeCaiu.push(onde().mapa!.id);
      esperar(1);
      const volta = fazer({ tipo: 'levantar' });
      if (!volta.ok) throw new Error(volta.porque);
      lutador.esquecer();
      passar();
      return true;
    }
    cuidarDasPocoes();
    const { mapa, mundo: m } = onde();
    const evitar = mapa!.portais.filter((p) => Math.hypot(p.x - destino.x, p.z - destino.z) > 1);
    const luta = lutador.lutar(foto, { arena: m.arena, destino, caca, evitar });
    if (!luta) return false;
    passar(luta);
    return true;
  }

  /** Anda até o lugar, defendendo-se no caminho. Falso se mudou de mapa ou demorou demais. */
  function irAte(alvo: Ponto, chegar = 2, segundos = 240): boolean {
    const noMapa = visto.mapas.length;
    for (let i = 0; i < segundos / DT; i++) {
      if (visto.mapas.length !== noMapa) return false;
      if (Math.hypot(alvo.x - foto.eu.x, alvo.z - foto.eu.z) < chegar) return true;
      if (!cuidar(alvo, false)) passar(rumo(alvo));
    }
    return false;
  }

  /** Luta por um tempo, indo atrás de quem está à vista. Falso se não há ninguém. */
  function brigar(segundos: number, lugar: Ponto = foto.eu): boolean {
    const noMapa = visto.mapas.length;
    const centro = { x: lugar.x, z: lugar.z };
    for (let i = 0; i < segundos / DT; i++) {
      if (visto.mapas.length !== noMapa) return true;
      const longe = (a: Ponto) => Math.hypot(a.x - foto.eu.x, a.z - foto.eu.z);
      const alvo = foto.inimigos.filter((a) => a.estado !== 'rendido' && longe(a) < 30).sort((a, b) => longe(a) - longe(b))[0];
      if (!alvo) return i > 0;
      if (!cuidar(centro, true)) passar(rumo(alvo));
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
      if (!brigar(2, lugar)) irAte(restam[0] ?? lugar, 5, 30);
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

  /** De outra linha viriam habilidades de outro jeito de lutar: só os acessórios servem a qualquer um. */
  function serve({ base }: Item): boolean {
    const { lugar, familia } = BASES[base]!;
    if (lugar === 'capa' || lugar === 'amuleto' || lugar === 'anel') return true;
    return familia === (lugar === 'arma' ? FAMILIA_DA_ARMA : LINHA)[arma];
  }

  function restaurar(acabou: () => boolean): void {
    for (let i = 0; i < 20 && !acabou(); i++) {
      // Entre as quebradas, a que pede menos do que só cai de monstro; no empate, a que ele vai usar
      const faltaDeMonstro = (x: Item) =>
        Object.entries(custoDeRestaurar(x).materiais).reduce((soma, [m, n]) => soma + (MATERIAIS[m]!.tipo === 'deMonstro' ? Math.max(0, n - (conta.pilhas[m] ?? 0)) : 0), 0);
      const [item] = naBolsa(conta)
        .filter((x) => x.quebrada && podeVestir({ ...x, quebrada: false }, conta.maestrias))
        .sort((a, b) => faltaDeMonstro(a) - faltaDeMonstro(b) || Number(serve(b)) - Number(serve(a)));
      if (!item) throw new Error('não há relíquia para restaurar');
      const { prata, materiais } = custoDeRestaurar(item);
      const { material } = BASES[item.base]!;
      const falta = (m: string) => Math.max(0, materiais[m]! - (conta.pilhas[m] ?? 0));
      if (MAPAS.trigais.coletas.some((c) => c.tipo === material) && falta(material) > 0) colherAlgo(material, materiais[material]!);
      const aComprar = falta(material);
      const doMonstro = Object.keys(materiais).find((m) => MATERIAIS[m]!.tipo === 'deMonstro')!;
      if (falta(doMonstro) > 0 || conta.prata < prata + aComprar * MATERIAIS[material]!.preco!) {
        // Mais uma volta nos trigais
        const lugar = MAPAS.trigais.acampamentos[i % 6]!;
        const antes = conta.pilhas[doMonstro] ?? 0;
        limpar(lugar.id, () => (conta.pilhas[doMonstro] ?? 0) > antes + 2 || (onde().mapa!.id === 'trigais' && onde().mundo.acampamentos[i % 6]!.limpoEm > 0));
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
    const { mao } = foto.eu;
    for (const item of naBolsa(conta)) {
      if (!podeVestir({ ...item, quebrada: false }, conta.maestrias)) continue;
      const { lugar } = BASES[item.base]!;
      const usado = conta.itens.find((x) => x.id === conta.vestidos[lugar === 'arma' ? lugarDaMao(mao) : lugar]);
      const valor = (x: typeof item) => BASES[x.base]!.grau * 2 + ['comum', 'incomum', 'rara'].indexOf(x.raridade);
      if (!serve(item) || (usado && valor(item) <= valor(usado))) continue;
      if (item.quebrada) {
        const { materiais } = custoDeRestaurar(item);
        for (const [m, n] of Object.entries(materiais)) {
          const falta = n - (conta.pilhas[m] ?? 0);
          if (falta > 0 && MATERIAIS[m]!.preco) pedir({ tipo: 'comprar', id: m, quantos: falta });
        }
        if (!pedir({ tipo: 'restaurar', item: item.id })) continue;
      }
      pedir({ tipo: 'vestir', mao, item: item.id });
    }
    const falta = 5 - (conta.pilhas['pocaoVermelha'] ?? 0);
    if (falta > 0) pedir({ tipo: 'comprar', id: 'pocaoVermelha', quantos: falta });
    // Com uma poção da bolsa escolhida, as três do Farol não saem: a bolsa fica para depois delas
    pedir({ tipo: 'escolher', consumivel: undefined });
  }

  /** Uma ida à fenda, até vencer, cair ou desistir. */
  function descer(nivel: 1 | 2 | 3): Descida {
    const { vidaMaxima: vida, dano: bate, resistencia } = foto.eu.atributos;
    const descida: Descida = { nivel, forca: `vida ${vida}, dano ×${bate.toFixed(2)}, resistência ${Math.round(resistencia * 100)}%`, salas: [] };
    visto.fendas.push(descida);
    certo(fazer({ tipo: 'entrarNaFenda', nivel }));
    passar();
    const noMapa = visto.mapas.length;
    const fim = agora + 900;
    while (agora < fim) {
      const { mundo: m, mapa } = onde();
      const sala = m.salas.find(({ estado }) => estado !== 'limpa');
      if (!sala) {
        irAte(mapa!.pontos.find((p) => p.id === 'fim')!, 2, 30);
        certo(fazer({ tipo: 'usar', alvo: 'fim' }));
        passar();
        return descida;
      }
      let aqui = descida.salas.at(-1);
      if (aqui?.nome !== sala.nome) descida.salas.push((aqui = { nome: sala.nome, segundos: 0, dano: 0 }));
      const [antes, ferida] = [agora, dano];
      if (sala.tipo === 'escolha' && !sala.escolha) {
        const fonte = mapa!.pontos.find((p) => p.id === (foto.eu.vida < vidaMaxima(foto.eu) * 0.75 || foto.eu.pocoes < 2 ? 'fonte' : 'bau'))!;
        if (irAte(fonte, 2.2, 20)) certo(fazer({ tipo: 'usar', alvo: fonte.id }));
        passar();
      } else if (!brigar(0.5, sala)) {
        irAte(sala, 1.5, 3);
        passar();
      }
      const chefe = m.inimigos.find(({ tipo }) => tipo === 'carrasco');
      if (chefe) descida.vidaDoChefe = Math.round(chefe.vida);
      aqui!.segundos += agora - antes;
      aqui!.dano += dano - ferida;
      if (visto.mapas.length !== noMapa) {
        descida.caiu = sala.nome;
        return descida;
      }
    }
    throw new Error(`a fenda ${nivel} não acabou: ${JSON.stringify(descida)}`);
  }

  function vencerFenda(nivel: 1 | 2 | 3, acabou: () => boolean): void {
    for (let vez = 0; vez < 14 && !acabou(); vez++) {
      prepararSe();
      viajar('trigais');
      if (irAte(MAPAS.trigais.pontos.find(({ tipo }) => tipo === 'farol')!, 4)) fazer({ tipo: 'descansar' });
      if (irAte(MAPAS.trigais.pontos.find(({ tipo }) => tipo === 'fenda')!, 4)) descer(nivel);
    }
    if (!acabou()) throw new Error(`não venceu a fenda ${nivel}`);
  }

  /** Faz um passo do diário. */
  function cumprir(missao: Missao, passo: Passo, escolhas: Record<string, string>): void {
    const indice = missao.passos.indexOf(passo);
    const acabou = () => {
      const { jornada } = situacao;
      if (missao.tipo === 'contrato' && !jornada.contratos.some(({ id: dele }) => dele === missao.id)) return true;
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
        const inteiras = naBolsa(conta).filter((x) => !x.quebrada && x.raridade !== 'comum');
        const item = inteiras.find(serve) ?? inteiras[0]!;
        certo(mundo.pedir(id, `veste-${comandos}`, { tipo: 'vestir', mao: foto.eu.mao, item: item.id }));
        break;
      }
      case 'fenda': vencerFenda(passo.nivel, acabou); break;
      case 'elite': break;
    }
    if (!acabou()) throw new Error(`o passo "${passo.texto}" não acabou`);
  }

  /** Cumpre os passos das missões que servem, na ordem do diário, até não sobrar nenhuma. */
  function seguir(serve: (missao: Missao) => boolean, escolhas: Record<string, string> = {}): { missao: string; segundos: number }[] {
    const tempos: { missao: string; segundos: number }[] = [];
    for (let i = 0; i < 60; i++) {
      const atual = emAndamento(situacao.jornada).find(({ missao }) => serve(missao));
      if (!atual) return tempos;
      const antes = agora;
      cumprir(atual.missao, atual.passo, escolhas);
      const ultimo = tempos.at(-1);
      if (ultimo?.missao === atual.missao.id) ultimo.segundos += agora - antes;
      else tempos.push({ missao: atual.missao.id, segundos: agora - antes });
    }
    throw new Error('a missão não acabou');
  }

  return {
    id, mundo, contas, visto, fazer, passar, esperar, brigar, irAte, viajar, falarCom, cumprir, limpar, colherAlgo, onde, descer, prepararSe,
    get foto() { return foto; },
    get conta() { return conta; },
    get situacao() { return situacao; },
    fotos: () => fotos,
    segundos: () => agora - 100,
    numero,
    lutador,
    criar: (raca: 'humano' | 'kharu' = 'humano') =>
      certo(fazer({ tipo: 'criar', personagem: { nome: 'Ana Júlia', aparencia: { ...APARENCIA, raca }, origem: 'cacador', bencao: 'fome' } })),
    /** Segue o Ato 1 até o fim. Responde quanto tempo de jogo levou cada missão. */
    jogarAto1: (escolha = 'verdade') => seguir(({ tipo }) => tipo === 'ato1', { acordar: arma, nome: escolha }),
    /** Faz uma missão que já está aberta, até o prêmio. */
    fazerMissao(missao: string): number {
      if (!emAndamento(situacao.jornada).some((m) => m.missao.id === missao)) throw new Error(`"${missao}" ainda não abriu`);
      return seguir(({ id: dela }) => dela === missao)[0]!.segundos;
    },
    /** Aceita um contrato com Mestra Corva e volta para receber. */
    fazerContrato(): Missao {
      prepararSe();
      viajar('halmere');
      irAte(MAPAS.halmere.moradores.find((m) => m.id === 'corva')!, 2.6);
      const contrato = situacao.ofertas[0]!;
      certo(fazer({ tipo: 'aceitar', contrato: contrato.id }));
      seguir(({ id: dele }) => dele === contrato.id);
      return contrato;
    },
  };
}
