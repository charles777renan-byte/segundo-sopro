import { Group } from 'three';
import { DURACAO_DA_PROVOCACAO, FICHAS, type Evento } from '@segundo-sopro/sim';
import type { InimigoNaFoto } from '@segundo-sopro/rede';
import type { Arte, FolhaAnimada } from '../arte/carregar.ts';
import { pixelsDoQuadro } from '../arte/folha.ts';
import { desenharSombra } from '../arte/sombra.ts';
import { linhaDaDirecao } from '../direcao.ts';
import { Passadas } from '../passadas.ts';
import type { Pincel } from '../poderes/pincel.ts';
import { paraTela, PIXELS_POR_METRO_DE_ALTURA as ALTO } from '../projecao.ts';
import { colunaDoDesertor, colunaDoEspantalho, colunaDoRato, DIRECOES, quadroDoCaido } from '../quadros.ts';
import { caidoDe, colunaDoLobo } from '../quadrosDeInimigos.ts';
import { CAMADA_DAS_SOMBRAS, LoteDeSprites } from '../sprites.ts';

// O bando da amostra. As regras dizem onde cada um está; aqui se mostra o golpe no corpo dele: ele para no
// lugar, treme, muda de cor, sobe, cai ou se parte. Nada disso muda a luta: no jogo com servidor vale igual.

const GRAVIDADE = 24;
export const VULTOS = { tinta: '#140c1c', papel: '#fffaec', frio: '#7f8fb8', luz: '#e2e9ff' } as const;
export type Vulto = keyof typeof VULTOS;
/** Escrita como método: as colunas do jogo pedem o inimigo inteiro, e só leem o que também vem na foto. */
type Coluna = { de(i: InimigoNaFoto, relogio: number, andou: number): number }['de'];
type Tipo = 'rato' | 'lobo' | 'espantalho' | 'arqueiro';

interface Pose { x: number; z: number; quadro: number; variante: number; tipo: Tipo }
/** O que o golpe faz com o corpo. Os tempos são em segundos. */
export interface Golpe {
  /** Fica parado onde estava. */
  para?: number;
  treme?: number;
  /** Metros por segundo para cima. */
  sobe?: number;
  vulto?: Vulto;
  tempoDoVulto?: number;
}
interface Corpo extends Pose {
  id: number;
  foraX: number;
  foraZ: number;
  alto: number;
  velAlto: number;
  para: number;
  treme: number;
  vulto: Vulto | undefined;
  resta: number;
  visto: boolean;
}
export interface Caido extends Pose {
  velX: number;
  velZ: number;
  alto: number;
  velAlto: number;
  tempo: number;
  espera: number;
  vulto: Vulto | undefined;
  /** Parte-se em dois por uma linha com este ângulo na tela. */
  corte: number | undefined;
  linha: number;
  dura: number;
  quicou: boolean;
}
export type Queda = Partial<Pick<Caido, 'espera' | 'vulto' | 'corte' | 'dura'>> & { empurra?: number; sobe?: number };

export class Bando {
  readonly grupo = new Group();
  readonly corpos = new Map<number, Corpo>();
  caidos: Caido[] = [];
  /** Como cai quem a luta derrubar agora. */
  aoCair: (evento: Extract<Evento, { tipo: 'abate' }>) => Queda = () => ({});
  aoPousar: (caido: Caido) => void = () => {};
  /** Todos viram silhueta neste quadro. */
  todos: Vulto | undefined;
  private readonly passadas = new Passadas();
  private relogio = 0;
  private readonly tipos: Record<Tipo, { folha: FolhaAnimada; lote: LoteDeSprites; sombra: LoteDeSprites; vultos: Record<Vulto, LoteDeSprites>; coluna: Coluna; caido(tempo: number): number }>;
  private readonly pedacos = new Map<string, Uint8ClampedArray>();
  private readonly pincel: Pincel;

  constructor(arte: Arte, pincel: Pincel) {
    this.pincel = pincel;
    const tipo = (folha: FolhaAnimada, sombra: number, coluna: Coluna, caido: (tempo: number) => number) => {
      const lote = new LoteDeSprites(folha, 160);
      const vultos = Object.fromEntries(Object.entries(VULTOS).map(([nome, cor]) => {
        const vulto = lote.criarVultos(cor, 160);
        vulto.malha.renderOrder = 7;
        return [nome, vulto];
      })) as Record<Vulto, LoteDeSprites>;
      const daSombra = new LoteDeSprites(desenharSombra(sombra), 160, { transparente: true });
      this.grupo.add(lote.malha, daSombra.malha, ...Object.values(vultos).map((v) => v.malha));
      return { folha, lote, sombra: daSombra, vultos, coluna, caido };
    };
    this.tipos = {
      rato: tipo(arte.rato, 16, colunaDoRato, quadroDoCaido('rato')),
      lobo: tipo(arte.lobo, 20, colunaDoLobo, caidoDe('lobo')),
      espantalho: tipo(arte.espantalho, 24, colunaDoEspantalho, quadroDoCaido('espantalho')),
      arqueiro: tipo(arte.desertor, 16, colunaDoDesertor, quadroDoCaido('desertor')),
    };
  }

  limpar(): void {
    this.corpos.clear();
    this.caidos = [];
    this.todos = undefined;
  }

  pertoDe(x: number, z: number, raio = 1.2): Corpo | undefined {
    let [achado, menor]: [Corpo | undefined, number] = [undefined, raio];
    for (const c of this.corpos.values()) {
      const longe = Math.hypot(c.x - c.foraX - x, c.z - c.foraZ - z);
      if (longe < menor) [achado, menor] = [c, longe];
    }
    return achado;
  }

  bater(c: Corpo | undefined, { para = 0, treme = 0, sobe = 0, vulto, tempoDoVulto = 0.08 }: Golpe): void {
    if (!c) return;
    c.para = Math.max(c.para, para);
    c.treme = Math.max(c.treme, treme);
    if (sobe > 0 && FICHAS[c.tipo].peso < 3) c.velAlto = Math.max(c.velAlto, sobe);
    if (vulto) Object.assign(c, { vulto, resta: tempoDoVulto });
  }

  ouvir(evento: Evento): void {
    if (evento.tipo !== 'abate') return;
    const corpo = this.pertoDe(evento.x, evento.z, 2);
    const tipo = evento.inimigo as Tipo;
    const linha = linhaDaDirecao(evento.olharX, evento.olharZ, DIRECOES);
    const { empurra = 5, sobe = 2.6, espera = 0, vulto, corte, dura = 0.75 } = this.aoCair(evento);
    const peso = Math.sqrt(FICHAS[tipo].peso);
    const pose = corpo ?? { x: evento.x, z: evento.z, quadro: linha * this.tipos[tipo].folha.porDirecao, variante: 0 };
    this.caidos.push({
      tipo, x: pose.x, z: pose.z, quadro: pose.quadro, variante: pose.variante, linha, velX: (evento.dirX * empurra) / peso, velZ: (evento.dirZ * empurra) / peso,
      alto: corpo?.alto ?? 0, velAlto: sobe / peso, tempo: 0, espera, vulto, corte, dura, quicou: false,
    });
    if (corpo) this.corpos.delete(corpo.id);
  }

  /** Solta quem esperava, vivo ou caído. */
  soltar(comoCai: (c: Caido) => Queda, doVivo: Golpe): { caidos: Caido[]; vivos: Corpo[] } {
    const caidos = this.caidos.filter((c) => c.espera > 50);
    for (const c of caidos) {
      const { empurra, sobe, ...resto } = comoCai(c);
      const longe = Math.hypot(c.velX, c.velZ) || 1;
      if (empurra !== undefined) Object.assign(c, { velX: (c.velX / longe) * empurra, velZ: (c.velZ / longe) * empurra });
      Object.assign(c, { espera: 0, vulto: undefined, ...(sobe !== undefined && { velAlto: sobe }), ...resto });
    }
    const vivos = [...this.corpos.values()].filter((c) => c.para > 50);
    for (const c of vivos) {
      Object.assign(c, { para: 0, vulto: undefined, resta: 0 });
      this.bater(c, doVivo);
    }
    return { caidos, vivos };
  }

  atualizar(inimigos: readonly InimigoNaFoto[], fracao: number, segundos: number, sinal: (i: InimigoNaFoto, x: number, z: number) => void): void {
    this.relogio += segundos;
    for (const t of Object.values(this.tipos)) for (const l of [t.lote, t.sombra, ...Object.values(t.vultos)]) l.limpar();
    for (const c of this.corpos.values()) c.visto = false;
    for (const i of inimigos) {
      const tipo = i.tipo as Tipo;
      const t = this.tipos[tipo];
      if (!t) continue;
      const [x, z] = [i.xAnterior + (i.x - i.xAnterior) * fracao, i.zAnterior + (i.z - i.zAnterior) * fracao];
      let c = this.corpos.get(i.id);
      if (!c) this.corpos.set(i.id, (c = { id: i.id, tipo, x, z, quadro: 0, variante: i.id % t.folha.paletas.length, foraX: 0, foraZ: 0, alto: 0, velAlto: 0, para: 0, treme: 0, vulto: undefined, resta: 0, visto: true }));
      c.visto = true;
      const { andou, linha = 0 } = this.passadas.seguir(i, x, z, DIRECOES, segundos);
      if (c.para > 0) {
        // Parado no golpe: o que as regras já o moveram fica guardado, e é devolvido depois
        c.para -= segundos;
        Object.assign(c, { foraX: c.x - x, foraZ: c.z - z });
      } else {
        const volta = Math.exp(-13 * segundos);
        c.foraX *= volta;
        c.foraZ *= volta;
        [c.x, c.z] = [x + c.foraX, z + c.foraZ];
        c.velAlto -= GRAVIDADE * segundos;
        c.alto += c.velAlto * segundos;
        if (c.alto <= 0) [c.alto, c.velAlto] = [0, 0];
        c.quadro = linha * t.folha.porDirecao + t.coluna(i, this.relogio, andou);
      }
      c.treme = Math.max(0, c.treme - segundos * 26);
      c.resta -= segundos;
      if (c.resta <= 0) c.vulto = undefined;
      this.por(c, c.alto, i.clarao > 0 && !c.vulto ? 0.6 : 0, this.todos ?? c.vulto, c.treme);
      sinal(i, c.x, c.z);
      if (i.provocado > DURACAO_DA_PROVOCACAO) continue;
    }
    for (const c of this.corpos.values()) if (!c.visto) this.corpos.delete(c.id);
    this.passadas.esquecerQuemSaiu(inimigos.length);
    for (const c of this.caidos) this.cair(c, segundos);
    this.caidos = this.caidos.filter((c) => c.tempo < c.dura);
    for (const t of Object.values(this.tipos)) for (const l of [t.lote, t.sombra, ...Object.values(t.vultos)]) l.enviar();
  }

  private cair(c: Caido, segundos: number): void {
    if (c.espera > 0) {
      c.espera -= segundos;
      return this.por(c, c.alto, 0, this.todos ?? c.vulto, 0);
    }
    c.tempo += segundos;
    if (c.corte !== undefined) return this.partir(c);
    c.velAlto -= GRAVIDADE * segundos;
    c.alto += c.velAlto * segundos;
    const freio = Math.exp(-(c.alto > 0 ? 1.2 : 7) * segundos);
    c.x += c.velX * segundos;
    c.z += c.velZ * segundos;
    c.velX *= freio;
    c.velZ *= freio;
    if (c.alto <= 0) {
      if (!c.quicou && c.velAlto < -4) {
        c.quicou = true;
        this.aoPousar(c);
        c.velAlto *= -0.28;
      } else c.velAlto = 0;
      c.alto = 0;
    } else c.dura = Math.max(c.dura, c.tempo + 0.35);
    if (c.dura - c.tempo < 0.3 && Math.floor(c.tempo * 24) % 2) return;
    const t = this.tipos[c.tipo];
    c.quadro = c.linha * t.folha.porDirecao + t.caido(c.alto > 0.15 ? 0.12 : Math.max(0.3, c.tempo));
    this.por(c, c.alto, 0, this.todos ?? (c.tempo < 0.1 || this.sempre(c) ? c.vulto : undefined), 0);
  }
  /** A tinta mancha até o fim; as outras cores são só do instante do golpe. */
  private sempre = (c: Caido): boolean => c.vulto === 'tinta';

  private por(p: Pose, alto: number, clarao: number, vulto: Vulto | undefined, treme: number): void {
    const t = this.tipos[p.tipo];
    const tela = paraTela(p.x, p.z);
    const x = tela.x + (treme > 0 ? Math.round((Math.random() - 0.5) * 2 * treme) : 0);
    const y = tela.y - alto * ALTO;
    if (vulto) t.vultos[vulto].por(x, y, p.quadro, tela.y + 0.1, 1);
    t.lote.por(x, y, p.quadro, tela.y, clarao, p.variante);
    if (this.todos !== 'papel') t.sombra.por(tela.x, tela.y, 0, CAMADA_DAS_SOMBRAS);
  }

  /** As duas metades escorregam ao longo do corte e se desfazem em pontos. */
  private partir(c: Caido): void {
    const { folha } = this.tipos[c.tipo];
    const chave = `${c.tipo}/${c.quadro}/${c.variante}`;
    let pixels = this.pedacos.get(chave);
    if (!pixels) {
      if (this.pedacos.size > 300) this.pedacos.clear();
      this.pedacos.set(chave, (pixels = pixelsDoQuadro(folha, c.quadro, c.variante)));
    }
    const { larguraDoQuadro: l, alturaDoQuadro: a, ancoraX, ancoraY } = folha;
    const p = paraTela(c.x, c.z);
    const [cos, sen] = [Math.cos(c.corte!), Math.sin(c.corte!)];
    const t = c.tempo / c.dura;
    const anda = 15 * (1 - (1 - t) ** 3);
    const meio = ancoraY - a * 0.42;
    for (let b = 0; b < a; b++) for (let d = 0; d < l; d++) {
      const i = (b * l + d) * 4;
      if (!pixels[i + 3]) continue;
      const [x, y] = [d - ancoraX, b - ancoraY];
      const lado = (y + meio * 0.6) * cos - x * sen;
      const s = lado > 0 ? 1 : -1;
      const beira = Math.abs(lado) < 2;
      const cor = beira || t < 0.12 ? 0xffffff : (pixels[i]! << 16) | (pixels[i + 1]! << 8) | pixels[i + 2]!;
      this.pincel.ponto(p.x + x + cos * anda * s - sen * s * anda * 0.28, p.y - c.alto * ALTO + y + sen * anda * s + cos * s * anda * 0.28 + t * t * 10, cor, t < 0.35 ? 1 : 1.45 - t * 1.45);
    }
  }
}
