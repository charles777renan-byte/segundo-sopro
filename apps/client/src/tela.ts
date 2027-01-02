import { Color, OrthographicCamera, Scene, WebGLRenderer } from 'three';
import { MAIOR_LADO } from '@segundo-sopro/arte/guia';
import { escolherEscala } from './escala.ts';
import { uEscala } from './sprites.ts';

/** Quanto maior, mais colada a câmera fica no personagem. */
const FIRMEZA_DA_CAMERA = 10;
/** Quanto maior, mais rápido o tremor acaba. */
const DURACAO_INVERSA_DO_TREMOR = 14;

export interface Tela {
  cena: Scene;
  /** Leva a câmera até perto do ponto (em pixels de arte). */
  seguir(x: number, y: number, segundos: number): void;
  /** Muda de lugar sem deslizar. */
  irPara(x: number, y: number): void;
  /** O pedaço da cena que aparece agora, em pixels de arte. */
  quadro(): { x: number; y: number; largura: number; altura: number };
  /** Sacode a câmera. A força é em pixels de arte e some em um instante. */
  tremer(forca: number): void;
  /** Um tranco para um lado, que volta. Diz de onde veio o golpe, coisa que tremer não diz. */
  chutar(x: number, y: number): void;
  /** Ponto da cena, em pixels de arte, que está sob uma posição do mouse na página. */
  sobOMouse(paginaX: number, paginaY: number): { x: number; y: number };
  /** O contrário: onde fica na página um ponto da cena. */
  naPagina(x: number, y: number): { x: number; y: number };
  desenhar(): void;
  /** O que se prepara na placa de vídeo antes de cada quadro, como o mapa de luz. */
  antesDeDesenhar(passo: (renderizador: WebGLRenderer) => void): void;
  /** O que se faz com a imagem pronta, antes de ela aparecer. */
  depoisDeDesenhar(passo: (renderizador: WebGLRenderer) => void): void;
  /** O que está na placa de vídeo agora. Serve para achar o que não foi devolvido ao trocar de mapa. */
  naPlaca(): { geometrias: number; texturas: number; programas: number };
}

/** Uma altura desejada menor deixa tudo mais perto. */
export function criarTela(elemento: HTMLCanvasElement, alturaDesejada?: number): Tela {
  const renderizador = new WebGLRenderer({ canvas: elemento, antialias: false, powerPreference: 'high-performance' });
  if (renderizador.capabilities.maxTextureSize < MAIOR_LADO) throw new Error('A placa de vídeo não aceita as imagens do jogo');
  const cena = new Scene();
  // Terra do trigal: é o que aparece entre as hastes depois que o chão desenhado acaba
  cena.background = new Color().setStyle('#7d5a32', '');
  // A profundidade dos sprites vai de -8000 (chão) até alguns milhares: cabe tudo entre a câmera e o fundo
  const camera = new OrthographicCamera(0, 1, 0, -1, 0, 20000);
  camera.position.z = 10000;

  let preparar: ((renderizador: WebGLRenderer) => void) | undefined;
  let acabar: ((renderizador: WebGLRenderer) => void) | undefined;
  let chutes: { x: number; y: number; tempo: number }[] = [];
  let focoX = 0;
  let focoY = 0;
  let tremor = 0;
  let largura = 0;
  let altura = 0;

  function ajustarTamanho(): void {
    renderizador.setPixelRatio(devicePixelRatio);
    renderizador.setSize(innerWidth, innerHeight, false);
    uEscala.value = escolherEscala(elemento.height, alturaDesejada);
    largura = elemento.width / uEscala.value;
    altura = elemento.height / uEscala.value;
    camera.right = largura;
    camera.bottom = -altura;
    camera.updateProjectionMatrix();
    posicionar();
  }

  function posicionar(): void {
    const encaixar = (valor: number) => Math.round(valor * uEscala.value) / uEscala.value;
    const angulo = Math.random() * Math.PI * 2;
    let [dx, dy] = [Math.cos(angulo) * tremor, Math.sin(angulo) * tremor];
    for (const c of chutes) {
      const vale = Math.exp(-9 * c.tempo) * Math.cos(c.tempo * 24);
      dx += c.x * vale;
      dy += c.y * vale;
    }
    camera.position.x = encaixar(focoX - largura / 2 + dx);
    camera.position.y = -encaixar(focoY - altura / 2 + dy);
  }

  addEventListener('resize', ajustarTamanho);
  ajustarTamanho();

  return {
    cena,
    seguir(x, y, segundos) {
      const quanto = 1 - Math.exp(-FIRMEZA_DA_CAMERA * segundos);
      focoX += (x - focoX) * quanto;
      focoY += (y - focoY) * quanto;
      for (const c of chutes) c.tempo += segundos;
      chutes = chutes.filter((c) => c.tempo < 0.6);
      tremor = tremor < 0.2 ? 0 : tremor * Math.exp(-DURACAO_INVERSA_DO_TREMOR * segundos);
      posicionar();
    },
    irPara(x, y) {
      focoX = x;
      focoY = y;
      tremor = 0;
      chutes = [];
      posicionar();
    },
    quadro: () => ({ x: camera.position.x, y: -camera.position.y, largura, altura }),
    tremer: (forca) => (tremor = Math.max(tremor, forca)),
    chutar: (x, y) => void (chutes.length < 8 && chutes.push({ x, y, tempo: 0 })),
    sobOMouse(paginaX, paginaY) {
      return {
        x: camera.position.x + (paginaX / innerWidth) * largura,
        y: -camera.position.y + (paginaY / innerHeight) * altura,
      };
    },
    naPagina: (x, y) => ({ x: ((x - camera.position.x) / largura) * innerWidth, y: ((y + camera.position.y) / altura) * innerHeight }),
    desenhar() {
      preparar?.(renderizador);
      renderizador.render(cena, camera);
      acabar?.(renderizador);
    },
    antesDeDesenhar: (passo) => void (preparar = passo),
    depoisDeDesenhar: (passo) => void (acabar = passo),
    naPlaca: () => ({ geometrias: renderizador.info.memory.geometries, texturas: renderizador.info.memory.textures, programas: renderizador.info.programs?.length ?? 0 }),
  };
}
