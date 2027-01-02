import { MEIO, RAIO, type XY } from '@segundo-sopro/arte/teia';

// Por onde se olha a mesa. O zoom gruda no mouse, e soltar o arrasto deixa a mesa deslizar um pouco.
// `px` e `py` são pixels da tela de verdade; o resto é em pixels de arte.

/** As barras de cima e de baixo cobrem um pedaço da tela: a mesa inteira cabe acima da de baixo. */
const BARRA = 84;
const PARADAS = [0.5, 0.75, 1, 1.5, 2, 3, 4, 6];

export type Camera = ReturnType<typeof criarCamera>;

export function criarCamera(tela: HTMLCanvasElement, parado: boolean) {
  const agora = { x: MEIO, y: MEIO, zoom: 1 };
  const alvo = { ...agora };
  /** O ponto da mesa que fica preso embaixo do mouse enquanto o zoom anda. */
  let ancora: { px: number; py: number; x: number; y: number } | undefined;
  /** O embalo do arrasto, em pixels de tela por segundo. */
  const embalo = { x: 0, y: 0 };

  const densidade = () => window.devicePixelRatio || 1;
  const inteira = () => Math.min(tela.width, tela.height - BARRA * densidade()) / ((RAIO + 46) * 2);
  const meioDaMesa = (): XY => [MEIO, MEIO + (BARRA * densidade()) / 2 / inteira()];
  /** Os tamanhos em que se para: de tudo à vista até os pixels bem grandes. */
  const paradas = (): number[] =>
    [inteira(), ...PARADAS.map((n) => n * Math.max(1, Math.round(densidade()))).filter((z) => z > inteira() * 1.2 && z <= 3 * densidade() + 0.01)];
  const soltar = () => void (embalo.x = embalo.y = 0);

  function irA([x, y]: XY, zoom: number, pulo = false): void {
    Object.assign(alvo, { x, y, zoom });
    ancora = undefined;
    soltar();
    if (pulo) Object.assign(agora, alvo);
  }
  function zoomPara(zoom: number, px: number, py: number): void {
    alvo.zoom = Math.max(inteira(), Math.min(paradas().at(-1)!, zoom));
    ancora = alvo.zoom <= inteira() * 1.001 ? undefined : { px, py, x: (px - tela.width / 2) / agora.zoom + agora.x, y: (py - tela.height / 2) / agora.zoom + agora.y };
    if (!ancora) [alvo.x, alvo.y] = meioDaMesa();
  }
  const aPartirDe = (zoom: number) => paradas().find((z) => z >= densidade() * zoom) ?? paradas().at(-1)!;

  return {
    agora,
    alvo,
    densidade,
    soltar,
    irA,
    zoomPara,
    /** Perto o bastante para ler os nomes. */
    dePerto: () => aPartirDe(0.99),
    deRegiao: () => aPartirDe(0.7),
    verTudo: (pulo = false) => irA(meioDaMesa(), inteira(), pulo),
    aproximar: (rumo: number) => zoomPara(alvo.zoom * 1.3 ** rumo, tela.width / 2, tela.height / 2),
    multiplicar: (fator: number, px: number, py: number) => zoomPara(alvo.zoom * fator, px, py),

    ajustar(): void {
      tela.width = Math.round(innerWidth * densidade());
      tela.height = Math.round(innerHeight * densidade());
      alvo.zoom = Math.max(inteira(), alvo.zoom);
    },
    /** A mão puxou a mesa. A velocidade dela, alisada, é a que fica quando a mão solta. */
    arrastar(dx: number, dy: number, segundos: number): void {
      ancora = undefined;
      const peso = Math.min(1, segundos * 22);
      for (const [eixo, quanto] of [['x', dx], ['y', dy]] as const) {
        alvo[eixo] = agora[eixo] -= (quanto * densidade()) / agora.zoom;
        embalo[eixo] += ((quanto * densidade()) / segundos - embalo[eixo]) * peso;
      }
    },
    /** Um passo: o embalo perde força, e o zoom gruda no mouse. `rumo` é o das teclas. */
    andar(dt: number, rumo: XY, segurando: boolean): void {
      const k = parado ? 1 : 1 - Math.exp(-dt * 11);
      if (rumo[0] || rumo[1]) {
        const forte = 1 - Math.exp(-dt * 9);
        embalo.x += (-rumo[0] * 1100 * densidade() - embalo.x) * forte;
        embalo.y += (-rumo[1] * 1100 * densidade() - embalo.y) * forte;
      }
      if (!segurando && Math.hypot(embalo.x, embalo.y) > 4) {
        for (const onde of [agora, alvo, ...(ancora ? [ancora] : [])]) {
          onde.x -= (embalo.x * dt) / agora.zoom;
          onde.y -= (embalo.y * dt) / agora.zoom;
        }
        const resta = Math.exp(-dt * 4.2);
        embalo.x *= resta;
        embalo.y *= resta;
      }
      agora.zoom *= (alvo.zoom / agora.zoom) ** k;
      if (Math.abs(alvo.zoom / agora.zoom - 1) < 0.002) agora.zoom = alvo.zoom;
      if (ancora) {
        alvo.x = agora.x = ancora.x - (ancora.px - tela.width / 2) / agora.zoom;
        alvo.y = agora.y = ancora.y - (ancora.py - tela.height / 2) / agora.zoom;
        if (agora.zoom === alvo.zoom) ancora = undefined;
      }
      for (const eixo of ['x', 'y'] as const) {
        alvo[eixo] = Math.max(MEIO - RAIO, Math.min(MEIO + RAIO, alvo[eixo]));
        agora[eixo] += (alvo[eixo] - agora[eixo]) * k;
        if (Math.abs(alvo[eixo] - agora[eixo]) < 0.05) agora[eixo] = alvo[eixo];
      }
    },
    /** De um lugar da página para a mesa, e de volta. */
    naMesa: (px: number, py: number): XY => [(px * densidade() - tela.width / 2) / agora.zoom + agora.x, (py * densidade() - tela.height / 2) / agora.zoom + agora.y],
    naTela: (x: number, y: number): XY => [((x - agora.x) * agora.zoom + tela.width / 2) / densidade(), ((y - agora.y) * agora.zoom + tela.height / 2) / densidade()],
  };
}
