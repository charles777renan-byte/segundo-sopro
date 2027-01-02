import { Group } from 'three';
import {
  ESPADA_LONGA,
  type Evento,
  type IdDeHabilidade,
  type Jogador,
  RESINA,
  type TipoDeInimigo,
} from '@segundo-sopro/sim';
import type { Arte } from './arte/carregar.ts';
import { cor, type Cor } from './arte/cores.ts';
import {
  COLUNAS_DOS_NUMEROS,
  COR_DA_PROVOCACAO,
  CORES_DE_PARTICULA,
  CORES_DO_FOGO,
  desenharAlgarismos,
  desenharCortes,
  desenharEstrelas,
  desenharParticulas,
  desenharPoeira,
  DIRECOES_DO_CORTE,
  EXCLAMACAO,
  LARGURA_DO_ALGARISMO,
  LINHAS_DOS_NUMEROS,
  QUADROS_DA_ESTRELA,
  QUADROS_DA_POEIRA,
  QUADROS_DO_CORTE,
  VARIACOES_DA_POEIRA,
} from './arte/efeitos.ts';
import { quadroDe } from './arte/folha.ts';
import { linhaDaDirecao } from './direcao.ts';
import type { Marcas } from './marcas.ts';
import { criarPassos } from './passos.ts';
import { paraTela, PIXELS_POR_METRO_DE_ALTURA } from './projecao.ts';
import { CAMADA_DOS_NUMEROS, LoteDeSprites } from './sprites.ts';

const MAXIMO_DE_PARTICULAS = 2500;
const MAXIMO_DE_ALGARISMOS = 900;
const MAXIMO_DE_NUVENS = 400;
/** Poucas por vez: a tela não pode piscar em branco. */
const MAXIMO_DE_ESTRELAS = 12;
const DURACAO_DO_CORTE = 0.19;
/** O rastro já aparece aberto, porque o golpe acerta neste instante. */
const COMECO_DO_CORTE = 0.03;
/** O golpe aparece na hora, e o acerto vem do servidor um pouco depois. */
const ESPERA_PELO_ACERTO = 0.08;
const CORTE_GRANDE = { alcance: 2.7, abertura: (170 * Math.PI) / 180 };
const DURACAO_DA_ESTRELA = 0.13;
const DURACAO_DA_NUVEM = 0.45;
/** Quem cai voa um instante antes de bater no chão. */
const TEMPO_ATE_O_CHAO = 0.22;
const DURACAO_DO_NUMERO = 0.65;
const DURACAO_DA_EXPLOSAO = 0.42;
const GRAVIDADE = 14;

const COR = Object.fromEntries(CORES_DE_PARTICULA.map((tom, i) => [tom, i])) as Record<
  (typeof CORES_DE_PARTICULA)[number],
  number
>;

const CORES_DO_ABATE: Record<TipoDeInimigo, readonly number[]> = {
  rato: [COR['#8f8294'], COR['#c4777a'], COR['#fff6d8']],
  espantalho: [COR['#e0b455'], COR['#e0b455'], COR['#8a6a45']],
  arqueiro: [COR['#b45c4e'], COR['#fff6d8'], COR['#8a6a45']],
  rezadeira: [COR['#8f8294'], COR['#fff6d8'], COR['#7fe0d4']],
  lobo: [COR['#fff6d8'], COR['#e0b455'], COR['#8a6a45']],
  capitao: [COR['#b45c4e'], COR['#fff6d8'], COR['#e0b455']],
  sussurro: [COR['#d9f8f1'], COR['#8f8294']],
  choro: [COR['#d9f8f1'], COR['#7fe0d4']],
  carrasco: [COR['#8f8294'], COR['#c4777a'], COR['#fff6d8']],
};

const FOGO = CORES_DO_FOGO.map((tom) => COR[tom]);
const SOPRO = [COR['#7fe0d4'], COR['#d9f8f1']];
const POEIRA = [COR['#e0b455'], COR['#8a6a45']];

/** Onda de choque que se abre no chão quando a habilidade começa. */
const ONDAS: Partial<Record<IdDeHabilidade, { cor: Cor; raio: number; duracao: number }>> = {
  muralha: { cor: cor('#b4c2cf'), raio: 1.8, duracao: 0.3 },
  provocar: { cor: cor(COR_DA_PROVOCACAO), raio: 11, duracao: 0.45 },
  instinto: { cor: cor('#ffc23d'), raio: 1.8, duracao: 0.3 },
  barreira: { cor: cor('#7fe0d4'), raio: 1.8, duracao: 0.3 },
  recuperar: { cor: cor('#7fe0d4'), raio: 2.6, duracao: 0.4 },
};
const COR_DA_EXPLOSAO = cor('#ffc84a');
const COR_DA_RESINA = cor('#e0b455');
const RESINA_NO_AR = [COR['#e0b455'], COR['#8a6a45'], COR['#fff0a8']];

interface Onda {
  x: number;
  z: number;
  raio: number;
  duracao: number;
  tempo: number;
  cor: Cor;
}

interface Particula {
  x: number;
  z: number;
  altura: number;
  velX: number;
  velZ: number;
  subida: number;
  gravidade: number;
  resta: number;
  cor: number;
}

interface Numero {
  x: number;
  y: number;
  /** Colunas da folha de algarismos. */
  texto: number[];
  linha: number;
  tempo: number;
}

interface Corte {
  x: number;
  z: number;
  linha: number;
  grande: boolean;
  lado: number;
  paraBaixo: boolean;
  tempo: number;
}

interface Estrela {
  x: number;
  y: number;
  critico: boolean;
  tempo: number;
}

interface Explosao {
  x: number;
  y: number;
  tempo: number;
}

interface Nuvem {
  x: number;
  z: number;
  velX: number;
  velZ: number;
  variacao: number;
  /** Negativo é espera. */
  tempo: number;
}

export interface Efeitos {
  grupo: Group;
  ouvir(evento: Evento, jogador: Jogador): void;
  limpar(): void;
  /** Solta fagulhas em volta de um ponto. Uma quantidade quebrada vira chance. */
  faiscas(quantas: number, x: number, z: number, altura: number, espalha: number): void;
  /** O mesmo, com a cor do Sopro e paradas no ar. */
  brilho(quantas: number, x: number, z: number, altura: number): void;
  /** A Lâmina de Sopro neste quadro: o arco do corte, solto da espada. */
  lamina(x: number, z: number, velX: number, velZ: number): void;
  atualizar(jogador: Jogador, segundos: number, marcas: Marcas): void;
}

/** O quadro em que o arco está inteiro. */
const QUADRO_DA_LAMINA = 2;

/** Só aparência: nada daqui muda o jogo, então pode usar sorteio comum. */
export function criarEfeitos(arte: Pick<Arte, 'explosao'>): Efeitos {
  const cortesPequenos = new LoteDeSprites(desenharCortes(ESPADA_LONGA.alcance, ESPADA_LONGA.abertura), 20, { porCima: 1 });
  const cortesGrandes = new LoteDeSprites(desenharCortes(CORTE_GRANDE.alcance, CORTE_GRANDE.abertura), 8, { porCima: 1 });
  const loteDeParticulas = new LoteDeSprites(desenharParticulas(), MAXIMO_DE_PARTICULAS, { porCima: 4 });
  const loteDeAlgarismos = new LoteDeSprites(desenharAlgarismos(), MAXIMO_DE_ALGARISMOS, { porCima: 6 });
  const loteDeEstrelas = new LoteDeSprites(desenharEstrelas(), MAXIMO_DE_ESTRELAS, { porCima: 3 });
  loteDeEstrelas.malha.name = 'estrelas';
  const loteDeExplosoes = new LoteDeSprites(arte.explosao, 8, { luz: 'propria' });
  loteDeExplosoes.malha.name = 'explosoes';
  const loteDeNuvens = new LoteDeSprites(desenharPoeira(), MAXIMO_DE_NUVENS, { porCima: 2, luz: 'personagem' });
  const daEspada = [cortesPequenos, cortesGrandes, loteDeEstrelas];
  const lotes = [...daEspada, loteDeExplosoes, loteDeNuvens, loteDeParticulas, loteDeAlgarismos];
  const grupo = new Group();
  grupo.add(...lotes.map((lote) => lote.malha));
  const contarPassos = criarPassos();

  let cortes: Corte[] = [];
  let laminas: { x: number; z: number; dirX: number; dirZ: number }[] = [];
  let particulas: Particula[] = [];
  let numeros: Numero[] = [];
  let ondas: Onda[] = [];
  let estrelas: Estrela[] = [];
  let nuvens: Nuvem[] = [];
  let explosoes: Explosao[] = [];

  function espirrar(
    quantas: number,
    { x, z }: { x: number; z: number },
    cores: readonly number[],
    { dirX = 0, dirZ = 0, forca = 4, subida = 3, altura = 0.5, gravidade = GRAVIDADE, duracao = 0.45 } = {},
  ): void {
    for (let i = 0; i < quantas && particulas.length < MAXIMO_DE_PARTICULAS; i++) {
      const angulo = Math.random() * Math.PI * 2;
      const espalha = Math.random() * forca * 0.6;
      const frente = Math.random() * forca;
      particulas.push({
        x,
        z,
        altura: altura * (0.6 + Math.random() * 0.8),
        velX: dirX * frente + Math.cos(angulo) * espalha,
        velZ: dirZ * frente + Math.sin(angulo) * espalha,
        subida: subida * (0.4 + Math.random() * 0.8),
        gravidade,
        resta: duracao * (0.6 + Math.random() * 0.6),
        cor: cores[i % cores.length]!,
      });
    }
  }

  function empoeirar(x: number, z: number, velX = 0, velZ = 0, espera = 0): void {
    if (nuvens.length >= MAXIMO_DE_NUVENS) return;
    const variacao = Math.floor(Math.random() * VARIACOES_DA_POEIRA);
    nuvens.push({ x, z, velX, velZ, variacao, tempo: -espera });
  }

  function numerar(
    { x, z }: { x: number; z: number },
    quanto: number,
    tipo: keyof typeof LINHAS_DOS_NUMEROS,
    altura: number,
  ): void {
    const tela = paraTela(x, z);
    const texto = [...String(Math.round(quanto))].map(Number);
    if (tipo === 'critico') texto.push(EXCLAMACAO);
    numeros.push({
      x: tela.x + (Math.random() - 0.5) * 15,
      y: tela.y - altura * PIXELS_POR_METRO_DE_ALTURA,
      texto,
      linha: LINHAS_DOS_NUMEROS[tipo],
      tempo: 0,
    });
  }

  return {
    grupo,
    ouvir(evento, jogador) {
      switch (evento.tipo) {
        case 'golpe': {
          const { x, z, dirX, dirZ, alcance } = evento;
          // Só a espadada comum vai e volta; as habilidades cortam sempre para o mesmo lado
          const lado = jogador.acao?.id === 'basico' ? evento.lado : 0;
          const linha = linhaDaDirecao(dirX, dirZ, DIRECOES_DO_CORTE);
          const grande = alcance > ESPADA_LONGA.alcance;
          cortes.push({ x, z, linha, grande, lado, paraBaixo: dirX + dirZ >= 0, tempo: COMECO_DO_CORTE });
          return;
        }
        case 'acerto': {
          const { dirX, dirZ, dano, critico, queimadura } = evento;
          if (queimadura) {
            espirrar(2, evento, FOGO, { forca: 1, gravidade: 0 });
            return numerar(evento, dano, 'fogo', 1);
          }
          // Só nos golpes separados. A Dança e as áreas acertam sem parar, e a tela piscaria
          const golpe = jogador.acao?.id === 'basico' || jogador.acao?.id === 'corteQueAvanca';
          const daEspada = golpe && cortes.some((c) => c.tempo <= COMECO_DO_CORTE + ESPERA_PELO_ACERTO);
          if (daEspada && estrelas.length < MAXIMO_DE_ESTRELAS) {
            const tela = paraTela(evento.x, evento.z);
            estrelas.push({ x: tela.x, y: tela.y, critico, tempo: 0 });
          }
          const quantas = critico ? 16 : 7;
          espirrar(quantas, evento, [COR['#fff6d8'], COR['#fff6d8'], COR['#c4777a']], { dirX, dirZ, forca: 7 });
          return numerar(evento, dano, critico ? 'critico' : 'dano', critico ? 1.5 : 1);
        }
        case 'abate': {
          const { x, z, dirX, dirZ } = evento;
          for (const s of [-1, 1]) {
            empoeirar(x + dirX * 0.6, z + dirZ * 0.6, dirX - dirZ * s, dirZ + dirX * s, TEMPO_ATE_O_CHAO);
          }
          return espirrar(16, evento, CORES_DO_ABATE[evento.inimigo], { dirX, dirZ, forca: 5, subida: 5 });
        }
        case 'impacto':
          for (let i = 0; i < 12; i++) {
            const [a, b] = [Math.sin((i * Math.PI) / 6), Math.cos((i * Math.PI) / 6)];
            empoeirar(evento.x + a * 0.6, evento.z + b * 0.6, a * 5, b * 5);
          }
          return espirrar(30, evento, POEIRA, { forca: 9, subida: 4, altura: 0.1 });
        case 'explosao': {
          const { x, z, raio } = evento;
          espirrar(45, evento, FOGO, { forca: 9, subida: 5 });
          explosoes.push({ ...paraTela(x, z), tempo: 0 });
          return void ondas.push({ x, z, raio, duracao: 0.25, tempo: 0, cor: COR_DA_EXPLOSAO });
        }
        case 'reacao': {
          const { qual, x, z, paraX, paraZ, raio } = evento;
          switch (qual) {
            case 'salto':
            case 'fagulha':
              // Uma linha de fagulhas mostra de onde o fogo veio
              for (let i = 1; i <= 8; i++) {
                const t = i / 8;
                espirrar(2, { x: x + (paraX - x) * t, z: z + (paraZ - z) * t }, FOGO, { forca: 0.6, altura: 0.7 + Math.sin(t * Math.PI) * 0.8, subida: 0.5, gravidade: -1 });
              }
              return;
            case 'estouro':
              espirrar(30, evento, FOGO, { forca: 7, subida: 5 });
              explosoes.push({ ...paraTela(x, z), tempo: 0 });
              return void ondas.push({ x, z, raio, duracao: 0.25, tempo: 0, cor: COR_DA_EXPLOSAO });
            case 'parede':
              for (const s of [-1, 1]) empoeirar(x, z, s * 2, -s * 2);
              return espirrar(14, evento, [COR['#fff6d8'], COR['#8f8294']], { forca: 5, subida: 4, altura: 0.6 });
            case 'raizes':
              for (let i = 0; i < 14; i++) {
                const angulo = (i * Math.PI) / 7;
                espirrar(4, { x: x + Math.sin(angulo) * raio * 0.8, z: z + Math.cos(angulo) * raio * 0.8 }, POEIRA, { forca: 1, subida: 5, altura: 0.1 });
              }
              return void ondas.push({ x, z, raio, duracao: 0.35, tempo: 0, cor: cor('#9be58a') });
            case 'escudo':
              espirrar(14, evento, SOPRO, { forca: 2, altura: 0.9, gravidade: -1 });
              return;
            case 'brasas':
              // Fogo baixo que se espalha pelo chão: menor do que um estouro, que fere
              for (let i = 0; i < 12; i++) {
                const angulo = (i * Math.PI) / 6;
                espirrar(3, { x: x + Math.sin(angulo) * raio * 0.7, z: z + Math.cos(angulo) * raio * 0.7 }, FOGO, { forca: 1.2, subida: 2.5, altura: 0.1, gravidade: -1 });
              }
              return void ondas.push({ x, z, raio, duracao: 0.3, tempo: 0, cor: COR_DA_EXPLOSAO });
            case 'abalo':
              for (let i = 0; i < 12; i++) {
                const [a, b] = [Math.sin((i * Math.PI) / 6), Math.cos((i * Math.PI) / 6)];
                empoeirar(x + a * raio * 0.4, z + b * raio * 0.4, a * 4, b * 4);
              }
              ondas.push({ x, z, raio, duracao: 0.35, tempo: 0, cor: cor('#e8d9b0') });
          }
          return;
        }
        case 'estilhaco': {
          if (evento.projetil === 'lagrima') return espirrar(8, evento, SOPRO, { forca: 3, altura: 0.8 });
          if (evento.projetil === 'onda') return espirrar(18, evento, SOPRO, { forca: 3, altura: 0.5, gravidade: 0 });
          const deFogo = evento.projetil === 'brasa';
          return espirrar(4, evento, deFogo ? FOGO : [COR['#fff6d8'], COR['#8a6a45']], { forca: 3, altura: 0.8 });
        }
        case 'habilidade': {
          const { id, x, z } = evento;
          const onda = ONDAS[id];
          if (onda) ondas.push({ x, z, tempo: 0, ...onda });
          if (id === 'carga' || id === 'rolamento') espirrar(14, evento, POEIRA, { forca: 4, altura: 0.1 });
          if (id === 'barreira' || id === 'recuperar') {
            espirrar(26, evento, SOPRO, { forca: 2.5, altura: 0.6, gravidade: -2, duracao: 0.7 });
          }
          if (id === 'teleporte') {
            for (const ponta of [evento, jogador]) espirrar(22, ponta, SOPRO, { forca: 3, altura: 0.9, gravidade: -1 });
          }
          return;
        }
        case 'levantou':
          for (const s of [-1, 1]) empoeirar(evento.x, evento.z, s * 1.4, -s * 1.4);
          return espirrar(14, evento, [COR['#d9f8f1'], COR['#8f8294']], { forca: 1.5, altura: 0.2, gravidade: -2, duracao: 0.7 });
        case 'trompa':
          return void ondas.push({ x: evento.x, z: evento.z, raio: 9, duracao: 1.4, tempo: 0, cor: cor('#e8d9ff') });
        case 'calou':
          return espirrar(20, evento, [COR['#fff6d8'], COR['#e0b455']], { forca: 4, altura: 2 });
        case 'sentenca': {
          const { x, z, dirX, dirZ } = evento;
          for (let i = 1; i < 20; i++) {
            empoeirar(x + dirX * i * 1.2, z + dirZ * i * 1.2, dirZ * 2, -dirX * 2);
            empoeirar(x + dirX * i * 1.2, z + dirZ * i * 1.2, -dirZ * 2, dirX * 2);
            espirrar(4, { x: x + dirX * i * 1.2, z: z + dirZ * i * 1.2 }, POEIRA, { forca: 4, subida: 5, altura: 0.1 });
          }
          return;
        }
        case 'quebrou':
          for (let i = 0; i < 8; i++) empoeirar(evento.x, evento.z, Math.sin(i * 0.8) * 4, Math.cos(i * 0.8) * 4);
          return espirrar(50, evento, [COR['#fff6d8'], COR['#8f8294']], { forca: 7, subida: 6, altura: 1.5 });
        case 'rendeu':
          return void ondas.push({ x: evento.x, z: evento.z, raio: 12, duracao: 1.2, tempo: 0, cor: COR_DA_EXPLOSAO });
        case 'consumo': {
          const { consumivel, x, z } = evento;
          if (consumivel === 'bombaDeResina') {
            espirrar(50, evento, RESINA_NO_AR, { forca: 6, subida: 5, altura: 0.3 });
            return void ondas.push({ x, z, raio: RESINA.raio, duracao: 0.35, tempo: 0, cor: COR_DA_RESINA });
          }
          const cores = consumivel === 'pocaoDeSopro' ? SOPRO : consumivel === 'oleoDeBrasa' ? FOGO : [COR['#fff6d8']];
          return espirrar(18, evento, cores, { forca: 1.4, altura: 0.8, gravidade: -1, duracao: 0.7 });
        }
        case 'troca':
          return espirrar(20, jogador, SOPRO, { forca: 2, altura: 0.9, gravidade: -1 });
        case 'sopro':
          return numerar(evento, evento.quanto, 'sopro', 2);
        case 'absorvido':
          espirrar(8, evento, SOPRO, { altura: 0.9 });
          return numerar(evento, evento.dano, 'sopro', 2);
        case 'cura':
          espirrar(24, evento, [COR['#9be58a'], COR['#fff6d8']], { forca: 1.6, altura: 0.6, gravidade: -2, duracao: 0.8 });
          return numerar(evento, evento.quanto, 'cura', 2);
        case 'ferido':
          espirrar(10, evento, [COR['#c8473f'], COR['#fff6d8']], { altura: 0.9 });
          return numerar(evento, evento.dano, 'ferido', 2);
        case 'queda':
          // O Sopro deixa o corpo e sobe devagar
          return espirrar(110, evento, SOPRO, {
            forca: 1.6,
            subida: 3.2,
            altura: 0.9,
            gravidade: -0.6,
            duracao: 1.8,
          });
      }
    },
    limpar() {
      cortes = [];
      particulas = [];
      numeros = [];
      ondas = [];
      estrelas = [];
      nuvens = [];
      explosoes = [];
    },
    faiscas(quantas, x, z, altura, espalha) {
      const inteiras = Math.floor(quantas) + (Math.random() < quantas % 1 ? 1 : 0);
      for (let i = 0; i < inteiras; i++) {
        const lugar = { x: x + (Math.random() - 0.5) * espalha * 2, z: z + (Math.random() - 0.5) * espalha * 2 };
        espirrar(1, lugar, [FOGO[Math.floor(Math.random() * FOGO.length)]!], { forca: 0.6, subida: 1.2, altura, gravidade: -1 });
      }
    },
    brilho(quantas, x, z, altura) {
      const inteiras = Math.floor(quantas) + (Math.random() < quantas % 1 ? 1 : 0);
      if (inteiras > 0) espirrar(inteiras, { x, z }, SOPRO, { forca: 0.4, subida: 0.5, altura, gravidade: 0, duracao: 0.25 });
    },
    lamina(x, z, velX, velZ) {
      const longe = Math.hypot(velX, velZ) || 1;
      laminas.push({ x, z, dirX: velX / longe, dirZ: velZ / longe });
    },
    atualizar(jogador, segundos, marcas) {
      const { x: noX, z: noZ, velX, velZ, impulso } = jogador;
      const { passos, arrasto } = contarPassos(jogador, segundos);
      // A poeira do passo fica para trás de quem corre
      for (let i = 0; i < passos; i++) empoeirar(noX - velX * 0.03, noZ - velZ * 0.03, -velX * 0.08, -velZ * 0.08);
      for (let i = 0; i < arrasto && impulso; i++) {
        const lado = Math.random() < 0.5 ? -0.12 : 0.12;
        empoeirar(noX, noZ, -impulso.velZ * lado, impulso.velX * lado);
      }

      for (const onda of ondas) {
        onda.tempo += segundos;
        const quanto = Math.min(1, onda.tempo / onda.duracao);
        // Abre depressa e perde força no fim
        const raio = onda.raio * (1 - (1 - quanto) ** 2);
        marcas.anel(onda.x, onda.z, raio, 0.05 + 0.2 * (1 - quanto), 0.9 * (1 - quanto), onda.cor);
      }
      ondas = ondas.filter((o) => o.tempo < o.duracao);

      cortesPequenos.limpar();
      cortesGrandes.limpar();
      for (const corte of cortes) {
        corte.tempo += segundos;
        const quadro = Math.floor((corte.tempo / DURACAO_DO_CORTE) * QUADROS_DO_CORTE);
        if (quadro < 0 || quadro >= QUADROS_DO_CORTE) continue;
        const { x, y } = paraTela(corte.x, corte.z);
        const coluna = corte.linha * QUADROS_DO_CORTE * 2 + corte.lado * QUADROS_DO_CORTE + quadro;
        // Golpe para baixo passa na frente do jogador; para cima, passa atrás dele
        (corte.grande ? cortesGrandes : cortesPequenos).por(x, y, coluna, corte.paraBaixo ? y + 60 : y - 1);
      }
      for (const { x, z, dirX, dirZ } of laminas) {
        // O arco é desenhado em volta de quem corta: aqui esse centro anda atrás da lâmina
        const tela = paraTela(x - dirX * ESPADA_LONGA.alcance * 0.85, z - dirZ * ESPADA_LONGA.alcance * 0.85);
        cortesPequenos.por(tela.x, tela.y, linhaDaDirecao(dirX, dirZ, DIRECOES_DO_CORTE) * QUADROS_DO_CORTE * 2 + QUADRO_DA_LAMINA, tela.y + 60);
      }
      laminas = [];
      cortes = cortes.filter((c) => c.tempo < DURACAO_DO_CORTE);
      cortesPequenos.enviar();
      cortesGrandes.enviar();

      loteDeEstrelas.limpar();
      for (const estrela of estrelas) {
        const quadro = Math.floor((estrela.tempo / DURACAO_DA_ESTRELA) * QUADROS_DA_ESTRELA);
        const linha = estrela.critico ? QUADROS_DA_ESTRELA : 0;
        const y = estrela.y - 0.55 * PIXELS_POR_METRO_DE_ALTURA;
        loteDeEstrelas.por(estrela.x, y, linha + quadro, estrela.y + 12);
        estrela.tempo += segundos;
      }
      estrelas = estrelas.filter((e) => e.tempo < DURACAO_DA_ESTRELA);
      loteDeEstrelas.enviar();

      loteDeExplosoes.limpar();
      for (const explosao of explosoes) {
        const quantos = arte.explosao.animacoes.explosao![1]!;
        const instante = (explosao.tempo / DURACAO_DA_EXPLOSAO) * quantos;
        loteDeExplosoes.por(explosao.x, explosao.y, quadroDe(arte.explosao, 'explosao', instante), explosao.y + 20);
        explosao.tempo += segundos;
      }
      explosoes = explosoes.filter((e) => e.tempo < DURACAO_DA_EXPLOSAO);
      loteDeExplosoes.enviar();

      loteDeNuvens.limpar();
      for (const nuvem of nuvens) {
        const esperando = nuvem.tempo < 0;
        nuvem.tempo += segundos;
        if (esperando) continue;
        const quadro = Math.floor((nuvem.tempo / DURACAO_DA_NUVEM) * QUADROS_DA_POEIRA);
        if (quadro >= QUADROS_DA_POEIRA) continue;
        nuvem.x += nuvem.velX * segundos;
        nuvem.z += nuvem.velZ * segundos;
        const { x, y } = paraTela(nuvem.x, nuvem.z);
        loteDeNuvens.por(x, y, nuvem.variacao * QUADROS_DA_POEIRA + quadro, y - 2);
      }
      nuvens = nuvens.filter((n) => n.tempo < DURACAO_DA_NUVEM);
      loteDeNuvens.enviar();

      loteDeParticulas.limpar();
      for (const p of particulas) {
        p.resta -= segundos;
        p.x += p.velX * segundos;
        p.z += p.velZ * segundos;
        p.subida -= p.gravidade * segundos;
        p.altura += p.subida * segundos;
        if (p.altura < 0) {
          p.altura = 0;
          p.subida *= -0.35;
          p.velX *= 0.5;
          p.velZ *= 0.5;
        }
        const { x, y } = paraTela(p.x, p.z);
        loteDeParticulas.por(x, y - p.altura * PIXELS_POR_METRO_DE_ALTURA, p.cor, y + 2);
      }
      particulas = particulas.filter((p) => p.resta > 0);
      loteDeParticulas.enviar();

      loteDeAlgarismos.limpar();
      for (const n of numeros) {
        n.tempo += segundos;
        // Sobe rápido, para e some
        const subida = 21 * (1 - Math.exp(-7 * n.tempo));
        const passo = LARGURA_DO_ALGARISMO - 1;
        const comeco = n.x - (n.texto.length * passo) / 2;
        n.texto.forEach((algarismo, i) => {
          const quadro = n.linha * COLUNAS_DOS_NUMEROS + algarismo;
          loteDeAlgarismos.por(comeco + i * passo, n.y - subida, quadro, CAMADA_DOS_NUMEROS);
        });
      }
      numeros = numeros.filter((n) => n.tempo < DURACAO_DO_NUMERO);
      loteDeAlgarismos.enviar();
    },
  };
}
