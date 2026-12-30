import { Color, OrthographicCamera, Scene, WebGLRenderer } from 'three';
import { uEscala } from './sprites.ts';

/** Altura da vista em pixels de arte. A escala é sempre inteira, então o valor real fica perto disto. */
const ALTURA_DESEJADA = 360;
const ESCALA_MINIMA = 2;
/** Quanto maior, mais colada a câmera fica no personagem. */
const FIRMEZA_DA_CAMERA = 10;

export interface Tela {
  cena: Scene;
  /** Leva a câmera até perto do ponto (em pixels de arte). */
  seguir(x: number, y: number, segundos: number): void;
  /** Ponto da cena, em pixels de arte, que está sob uma posição do mouse na página. */
  sobOMouse(paginaX: number, paginaY: number): { x: number; y: number };
  desenhar(): void;
}

export function criarTela(elemento: HTMLCanvasElement): Tela {
  const renderizador = new WebGLRenderer({ canvas: elemento, antialias: false, powerPreference: 'high-performance' });
  const cena = new Scene();
  cena.background = new Color('#8f7434');
  // A profundidade dos sprites vai de -8000 (chão) até alguns milhares: cabe tudo entre a câmera e o fundo
  const camera = new OrthographicCamera(0, 1, 0, -1, 0, 20000);
  camera.position.z = 10000;

  let focoX = 0;
  let focoY = 0;
  let largura = 0;
  let altura = 0;

  function ajustarTamanho(): void {
    renderizador.setPixelRatio(devicePixelRatio);
    renderizador.setSize(innerWidth, innerHeight, false);
    uEscala.value = Math.max(ESCALA_MINIMA, Math.round(elemento.height / ALTURA_DESEJADA));
    largura = elemento.width / uEscala.value;
    altura = elemento.height / uEscala.value;
    camera.right = largura;
    camera.bottom = -altura;
    camera.updateProjectionMatrix();
    posicionar();
  }

  function posicionar(): void {
    const encaixar = (valor: number) => Math.round(valor * uEscala.value) / uEscala.value;
    camera.position.x = encaixar(focoX - largura / 2);
    camera.position.y = -encaixar(focoY - altura / 2);
  }

  addEventListener('resize', ajustarTamanho);
  ajustarTamanho();

  return {
    cena,
    seguir(x, y, segundos) {
      const quanto = 1 - Math.exp(-FIRMEZA_DA_CAMERA * segundos);
      focoX += (x - focoX) * quanto;
      focoY += (y - focoY) * quanto;
      posicionar();
    },
    sobOMouse(paginaX, paginaY) {
      return {
        x: camera.position.x + (paginaX / innerWidth) * largura,
        y: -camera.position.y + (paginaY / innerHeight) * altura,
      };
    },
    desenhar: () => renderizador.render(cena, camera),
  };
}
