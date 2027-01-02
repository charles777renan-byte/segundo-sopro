import { Group, type WebGLRenderer } from 'three';
import { alcanceDoForno, areaDoPoder, DOS_PODERES as N, nivelDaAurora, type Evento, type EventoDePoder, type IdDePoder, type Jogador } from '@segundo-sopro/sim';
import type { EnteNaFoto as Ente } from '@segundo-sopro/rede';
import type { Arte } from '../arte/carregar.ts';
import { quadroDe } from '../arte/folha.ts';
import type { DesenhoDosInimigos } from '../inimigos.ts';
import type { Marcas } from '../marcas.ts';
import { animarHeroi, ROUPA_DO_JEITO, roupaDaArma } from '../quadros.ts';
import type { Vista } from '../rede/vista.ts';
import type { SomDoJogo } from '../som/index.ts';
import { LoteDeSprites } from '../sprites.ts';
import type { Tela } from '../tela.ts';
import { criarFiguras, emTinta, loteEntintado } from './figuras.ts';
import { Motor, type Onde } from './motor/motor.ts';
import type { Receita } from './motor/receita.ts';
import { RECEITAS, RECEITAS_DAS_HABILIDADES } from './motor/receitas.ts';
import { Palco } from './palco.ts';
import type { Intensidade } from './ritmo.ts';
import type { ArteDaTinta } from './tintas.ts';

// Liga o que as regras contam às receitas. O que se vê está em `motor/receitas.ts`; aqui só se diz quando e
// onde. Só dois corpos são desenhados por código: o lobo e a sombra, que trocam ou copiam o de quem joga.

type Momentos<Id extends IdDePoder> = keyof (typeof RECEITAS)[Id]['momentos'] & string;
type DoPoder<T extends EventoDePoder['tipo']> = Extract<EventoDePoder, { tipo: T }>;
/** Os que só dizem onde aconteceu e para que lado. */
type NoPonto = Extract<EventoDePoder, { raio: number }>;

export interface DesenhoDosPoderes {
  grupo: Group;
  limpar(): void;
  /** O dono pode já ter saído: o que ele deixou continua aparecendo. `nosso` é de quem está jogando aqui. */
  ouvir(evento: EventoDePoder, dono?: Jogador, nosso?: boolean): void;
  /** O resto da luta que também vira tinta: as habilidades da arma e da armadura. */
  ouvirLuta(evento: Evento, nosso: boolean): void;
  atualizar(vista: NoDesenho, fracao: number, segundos: number, marcas: Marcas): void;
  /** Depois da cena pronta: nos golpes fortes, a tela vira papel e tinta por um instante. */
  revelar(renderizador: WebGLRenderer): void;
  /** O golpe segura a imagem por um instante. Verdadeiro: não desenhe este quadro. */
  congelado(segundos: number): boolean;
  configurar(opcoes: { tinta: Intensidade }): void;
  /** A tela está toda em papel e tinta agora. */
  readonly telaCheia: boolean;
}
export type NoDesenho = Pick<Vista, 'jogador' | 'outros' | 'inimigos' | 'entes' | 'gelos'>;
/** O que o desenho lembra de cada um, de um quadro para o outro. */
interface Lembrado {
  andou: number;
  nivel: number;
  falouDoForno: boolean;
  animar: ReturnType<typeof animarHeroi>;
}

/** O que cada acontecimento toca: o poder e o momento da receita. */
const DO_EVENTO: { [T in NoPonto['tipo']]: { [Id in IdDePoder]: readonly [Id, Momentos<Id>] }[IdDePoder] } = {
  bicada: ['corvos', 'bicou'], sumiu: ['corvos', 'sumiu'], plantou: ['semente', 'plantou'], brotou: ['semente', 'brotou'], tocou: ['sino', 'tocou'],
  jorro: ['poco', 'jorrou'], batida: ['lua', 'bateu'], pegou: ['lua', 'voltou'], vacuo: ['troca', 'fechou'], quebrou: ['inverno', 'quebrou'],
  congelou: ['inverno', 'congelou'], rachou: ['aurora', 'rachou'], virouLobo: ['pele', 'virou'], virouGente: ['pele', 'voltou'], mordida: ['pele', 'mordeu'], bote: ['pele', 'bote'],
};
const SEGUNDOS_TOCANDO = 0.9;

/** Tudo o que os poderes mostram. Só lê as regras: nada daqui muda a luta. */
export function criarDesenhoDosPoderes(arte: Arte, tela: Tela, tintas: ArteDaTinta, { inimigos, som }: { inimigos?: DesenhoDosInimigos; som?: SomDoJogo } = {}): DesenhoDosPoderes {
  const palco = new Palco(tintas, tela, inimigos);
  if (som) palco.som = som;
  criarFiguras(palco, arte);
  const motor = new Motor(palco);
  const receitas: Readonly<Record<IdDePoder, Receita>> = RECEITAS;
  const grupo = new Group();
  grupo.add(palco.grupo);

  const lobo = loteEntintado(palco, emTinta(arte.lobo, 'sopro', 0.5, 0.86), 4);
  const pegadasDoLobo = new LoteDeSprites(arte.lobo, 30, { luz: 'propria' }).criarVultos('#140c1c', 30);
  palco.acrescentar(pegadasDoLobo);
  const atrasadas = Object.values(ROUPA_DO_JEITO).map((linha) => {
    const corpo = new LoteDeSprites(arte[linha], 4, { luz: 'propria' });
    const daqui = { linha, contorno: corpo.criarVultos('#fffaec', 20), borda: corpo.criarVultos('#d17cf0', 20), corpo: corpo.criarVultos('#140c1c', 4) };
    palco.acrescentar(daqui.contorno, daqui.borda, daqui.corpo);
    return daqui;
  });

  /** Há quanto tempo cada sino tocou. */
  const tocando = new Map<string, number>();
  let pegadas: { x: number; y: number; quadro: number; camada: number; tempo: number }[] = [];
  const caminhos = new Map<number, { x: number; y: number }[]>();
  const lembrados = new Map<number, Lembrado>();
  const lembrar = (id: number): Lembrado => {
    let dele = lembrados.get(id);
    if (!dele) lembrados.set(id, (dele = { andou: 0, nivel: 0, falouDoForno: false, animar: animarHeroi(arte) }));
    return dele;
  };
  let saltos = { ultimo: -9, quantos: 0 };
  const chave = (x: number, z: number) => `${x.toFixed(1)},${z.toFixed(1)}`;

  function ouvir(evento: EventoDePoder, dono: Jogador | undefined): void {
    switch (evento.tipo) {
      case 'usou': return comecou(evento, dono);
      case 'naoDeu': return;
      case 'feixe': return motor.tocar(RECEITAS.aurora, 'soltou', { ...evento, raio: evento.comprimento });
      case 'salto':
        // Os saltos chegam um por passo: a conta atravessa os passos e recomeça quando o raio descansa
        if (palco.relogio - saltos.ultimo > 0.25) saltos.quantos = 0;
        saltos = { ultimo: palco.relogio, quantos: saltos.quantos + 1 };
        return motor.tocar(RECEITAS.fio, 'saltou', { ...evento, vez: saltos.quantos });
      default: {
        const [poder, momento] = DO_EVENTO[evento.tipo];
        if (evento.tipo === 'tocou') tocando.set(chave(evento.x, evento.z), 0);
        // Na Lua, o raio é quantas vezes ela já bateu
        const onde: Onde = evento.tipo === 'batida' ? { ...evento, raio: 0, vez: evento.raio } : evento.tipo === 'tocou' ? { ...evento, raio: evento.raio || N.sino.raio } : evento;
        motor.tocar(receitas[poder], momento, onde);
      }
    }
  }
  function comecou({ poder, x, z, dirX, dirZ, nivel, daSombra }: DoPoder<'usou'>, quem: Jogador | undefined): void {
    motor.tocar(receitas[poder], 'usou', {
      x, z, dirX, dirZ, nivel, ...(daSombra && { cor: 'veu' as const }),
      ...(poder === 'inverno' && { raio: N.inverno.raio * (quem ? areaDoPoder(quem, 'inverno') : 1) }),
      ...(poder === 'troca' && quem && { paraX: quem.x, paraZ: quem.z }),
    });
  }

  // --- O que dura --------------------------------------------------------------------------------------

  function manterEnte(e: Ente, x: number, z: number, segundos: number, vivos: NoDesenho['inimigos'], luas: Set<number>): void {
    const aqui: Onde = { x, z, tempo: e.tempo, duracao: e.duracao, id: e.id, raio: e.raio, area: e.area };
    const manter = (poder: IdDePoder, fase: string, mais: Partial<Onde> = {}) => motor.manter(receitas[poder], fase, { ...aqui, ...mais }, segundos);
    switch (e.tipo) {
      case 'corvo': {
        const mergulha = e.fase === 1;
        return manter('corvos', mergulha ? 'mergulha' : 'voa', { dirX: e.velX, dirZ: e.velZ, altura: mergulha ? 0.95 : 2 + Math.sin(palco.relogio * 2.4 + e.id) * 0.2 });
      }
      case 'semente': {
        const voo = e.tempo / N.semente.voo;
        // O gatilho não cresce com a área: o cerco mostra onde pisar, e isso é das regras
        if (voo >= 1) return manter('semente', e.fase === 2 ? 'acorda' : 'dorme', { area: 1 });
        return manter('semente', 'voa', { x: e.deX + (x - e.deX) * voo, z: e.deZ + (z - e.deZ) * voo, altura: 1 - voo + Math.sin(voo * Math.PI) * 1.9 });
      }
      case 'sino': {
        const onde = chave(x, z);
        const tocou = tocando.get(onde) ?? SEGUNDOS_TOCANDO;
        tocando.set(onde, tocou + segundos);
        if (e.tempo <= segundos * 1.5) motor.tocar(RECEITAS.sino, 'chegou', aqui);
        if (e.tempo < 0.3) return manter('sino', 'chega');
        return tocou < SEGUNDOS_TOCANDO ? manter('sino', 'balanca', { tempo: tocou }) : manter('sino', 'espera');
      }
      case 'onda': return manter('sino', 'onda');
      case 'racha': return manter('aurora', 'racha', { x: e.x + e.velX, z: e.z + e.velZ, paraX: e.x + e.velX * e.deX, paraZ: e.z + e.velZ * e.deX });
      case 'poco': {
        // Abre, gira e se fecha: o tamanho é das regras, e a receita só diz como é por dentro
        const abre = 1 - (1 - Math.min(1, e.tempo / 0.25)) ** 3;
        const fecha = Math.min(1, Math.max(0, (e.duracao - e.tempo) / 0.28));
        return manter('poco', 'gira', { raio: e.raio * (0.15 + 0.85 * abre) * (0.35 + 0.65 * fecha) });
      }
      case 'lua': {
        luas.add(e.id);
        const caminho = caminhos.get(e.id) ?? [];
        caminhos.set(e.id, caminho);
        const { x: px, y: py } = palco.ponto(x, z, 0.8);
        caminho.unshift({ x: px, y: py });
        if (caminho.length > 11) caminho.pop();
        return manter('lua', 'voa', { caminho });
      }
      case 'vacuo': return manter('troca', 'puxa');
      case 'fio': {
        // Perto de soltar, pisca
        if (!e.fase || (e.duracao - e.tempo < 0.4 && Math.floor(palco.relogio * 8) % 2)) return;
        const presos = e.amarrados.flatMap((id) => vivos.find((i) => i.id === id) ?? []);
        presos.forEach((i, k) => {
          const outro = presos[k + 1];
          manter('fio', 'preso', { x: i.x, z: i.z });
          if (outro) manter('fio', e.espera > 0 ? 'lacoForte' : 'laco', { x: i.x, z: i.z, paraX: outro.x, paraZ: outro.z, id: i.id });
        });
      }
    }
  }

  function soprar(x: number, z: number, dirX: number, dirZ: number, tempo: number, segundos: number, area: number, mais: Partial<Onde> = {}): void {
    motor.manter(RECEITAS.forno, 'sopra', { x, z, dirX, dirZ, tempo, raio: alcanceDoForno(tempo) * area, ...mais }, segundos);
  }

  function manterQuem(quem: Jogador, x: number, z: number, segundos: number): void {
    const { inverno, segurando, sombra, lobo: resta } = quem.poderes;
    const dele = lembrar(quem.id);
    const { olharX: dirX, olharZ: dirZ } = quem;
    if (inverno) motor.manter(RECEITAS.inverno, 'frio', { x, z, raio: N.inverno.raio * areaDoPoder(quem, 'inverno') }, segundos);
    if (segurando?.poder === 'forno') {
      soprar(x, z, dirX, dirZ, segurando.tempo, segundos, areaDoPoder(quem, 'forno'));
      if (!dele.falouDoForno && segurando.tempo > 0.5) motor.tocar(RECEITAS.forno, 'cresceu', { x, z, dirX, dirZ });
      dele.falouDoForno = segurando.tempo > 0.5;
    } else dele.falouDoForno = false;
    if (segurando?.poder === 'aurora') {
      const nivel = nivelDaAurora(segurando.tempo);
      const mira: Onde = { x, z, dirX, dirZ, nivel, raio: N.aurora.alcance[nivel]!, largura: N.aurora.largura[nivel]! * areaDoPoder(quem, 'aurora') };
      if (nivel > dele.nivel) motor.tocar(RECEITAS.aurora, 'subiu', mira);
      motor.manter(RECEITAS.aurora, 'carrega', mira, segundos);
      dele.nivel = nivel;
    } else dele.nivel = 0;
    if (sombra > 0) desenharASombra(quem, dele, segundos);
    if (resta > 0) correrDeLobo(quem, dele, x, z, segundos);
  }

  // --- Os dois corpos ----------------------------------------------------------------------------------

  function correrDeLobo(jogador: Jogador, dele: Lembrado, x: number, z: number, segundos: number): void {
    const { bote } = jogador.poderes;
    const p = palco.ponto(x, z);
    const rapido = Math.hypot(jogador.velX, jogador.velZ) * (1 + N.pele.velocidade);
    dele.andou += rapido * segundos;
    const olhar = bote ? { x: bote.dirX, z: bote.dirZ } : rapido > 0.5 ? { x: jogador.velX, z: jogador.velZ } : { x: jogador.olharX, z: jogador.olharZ };
    const pulo = bote && bote.tempo < N.pele.bote ? Math.sin((bote.tempo / N.pele.bote) * Math.PI) * 14 : 0;
    const quadro = bote
      ? quadroDe(arte.lobo, 'bote', Math.min(arte.lobo.animacoes.bote![1]! - 1, bote.tempo / 0.14), olhar)
      : quadroDe(arte.lobo, rapido > 0.5 ? 'correr' : 'parado', rapido > 0.5 ? (dele.andou / 3.1) * arte.lobo.animacoes.correr![1]! : palco.relogio * 4, olhar);
    lobo(p.x, p.y - pulo, quadro, p.y);
    if (rapido > 4 || bote) pegadas.push({ x: p.x, y: p.y - pulo, quadro, camada: p.y - 3, tempo: 0 });
    // Parado, a tinta pinga menos; perto do fim, ela escorre
    motor.manter(RECEITAS.pele, 'corre', { x, z, fartura: (rapido > 1 ? 1 : 0.3) * (jogador.poderes.lobo < 2 ? 2 : 1) }, segundos);
  }

  const fantasma: Partial<Jogador> = {};
  function desenharASombra(jogador: Jogador, dele: Lembrado, segundos: number): void {
    const meu = jogador.poderes;
    if (!meu.atrasada) return;
    const { x, z, dirX, dirZ, velX, velZ, acao, forno } = meu.atrasada;
    const p = palco.ponto(x, z);
    const quem = atrasadas.find(({ linha }) => linha === roupaDaArma(jogador.equipamento.arma))!;
    Object.assign(fantasma, jogador, { olharX: dirX, olharZ: dirZ, velX, velZ, acao: acao?.arma === jogador.equipamento.arma ? acao : undefined, impulso: undefined, vida: 1 });
    const quadro = dele.animar(fantasma as Jogador, segundos);
    for (const [a, b] of [[2, 0], [-2, 0], [0, 2], [0, -2]] as const) quem.contorno.por(p.x + a, p.y + b, quadro, p.y - 1, 1);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) quem.borda.por(p.x + a, p.y + b, quadro, p.y - 0.6, 1);
    quem.corpo.por(p.x, p.y, quadro, p.y, 1);
    motor.manter(RECEITAS.sombra, 'escorre', { x, z }, segundos);
    if (forno >= 0) soprar(x, z, dirX, dirZ, forno, segundos, areaDoPoder(jogador, 'forno'), { cor: 'veu' });
  }

  return {
    grupo,
    limpar() {
      palco.limpar();
      tocando.clear();
      pegadas = [];
      caminhos.clear();
      lembrados.clear();
      saltos = { ultimo: -9, quantos: 0 };
    },
    ouvir(evento, dono, nosso = true) {
      palco.nosso = nosso;
      ouvir(evento, dono);
      palco.nosso = true;
    },
    ouvirLuta(evento, nosso) {
      palco.nosso = nosso;
      if (evento.tipo === 'habilidade') {
        const r = (RECEITAS_DAS_HABILIDADES as Readonly<Record<string, Receita>>)[evento.id];
        const mira = evento.id === 'temporal' || evento.id === 'marcar' ? { paraX: evento.alvoX, paraZ: evento.alvoZ } : {};
        if (r) motor.tocar(r, 'usou', { x: evento.x, z: evento.z, dirX: evento.dirX, dirZ: evento.dirZ, ...mira });
      } else if (evento.tipo === 'explosao') motor.tocar(RECEITAS_DAS_HABILIDADES.esfera, 'estourou', { x: evento.x, z: evento.z, dirZ: 1, raio: evento.raio });
      palco.nosso = true;
    },
    atualizar({ jogador: eu, outros, inimigos: vivos, entes, gelos: presos }, fracao, segundos, marcas) {
      palco.comecar(segundos);
      motor.marcas = marcas;
      const entre = (a: number, b: number) => a + (b - a) * fracao;
      const luas = new Set<number>();
      for (const e of entes) {
        palco.nosso = e.dono === eu.id;
        manterEnte(e, entre(e.xAnterior, e.x), entre(e.zAnterior, e.z), segundos, vivos, luas);
      }
      for (const id of caminhos.keys()) if (!luas.has(id)) caminhos.delete(id);
      for (const { id, resta } of presos) {
        const preso = vivos.find((i) => i.id === id);
        if (preso) motor.manter(RECEITAS.inverno, resta < 0.5 ? 'racha' : 'gelo', { x: entre(preso.xAnterior, preso.x), z: entre(preso.zAnterior, preso.z), tempo: N.inverno.gelo - resta, id }, segundos);
      }
      for (const quem of [eu, ...outros]) {
        if (quem.vida <= 0) continue;
        palco.nosso = quem === eu;
        manterQuem(quem, entre(quem.xAnterior, quem.x), entre(quem.zAnterior, quem.z), segundos);
      }
      palco.nosso = true;
      for (const g of pegadas) {
        g.tempo += segundos;
        if (g.tempo < 0.2) pegadasDoLobo.por(g.x, g.y, g.quadro, g.camada, 0.5 * (1 - g.tempo / 0.2));
      }
      pegadas = pegadas.filter((g) => g.tempo < 0.2);
      palco.acabar(segundos);
      marcas.avisosPorCima(palco.avisos);
    },
    revelar: (renderizador) => palco.revelar(renderizador),
    congelado: (segundos) => palco.congelado(segundos),
    get telaCheia() {
      return palco.telaCheia;
    },
    configurar({ tinta }) {
      palco.ritmo.intensidade = tinta;
    },
  };
}
