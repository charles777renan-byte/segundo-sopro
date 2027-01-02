/** Quanto maior, mais colada a câmera fica no personagem. */
const FIRMEZA_DA_CAMERA = 10;
/** Quanto a câmera se afasta do pixel em que está antes de passar ao vizinho: sem isto, na divisa, ela treme. */
const FOLGA = 0.75;

/**
 * Para onde a câmera olha, em pixels de arte. Personagem e câmera param em pixels inteiros da tela. Se cada um
 * arredondasse a própria posição, um pularia antes do outro, e o personagem tremeria enquanto corre. Por isso
 * o que se arredonda aqui é a distância entre os dois.
 */
export function criarFoco() {
  const novo = () => ({ alvo: 0, atraso: 0, distancia: undefined as number | undefined });
  let [x, y] = [novo(), novo()];
  let escalaDeAntes = 0;

  function andar(eixo: typeof x, alvo: number, quanto: number): void {
    eixo.atraso = (eixo.atraso + alvo - eixo.alvo) * (1 - quanto);
    eixo.alvo = alvo;
  }
  function cantoDe(eixo: typeof x, tamanho: number, escala: number): number {
    const distancia = (eixo.atraso + tamanho / 2) * escala;
    if (eixo.distancia === undefined || Math.abs(distancia - eixo.distancia) > FOLGA) eixo.distancia = Math.round(distancia);
    // O mesmo arredondamento de `sprites.ts`
    return (Math.floor(eixo.alvo * escala + 0.5) - eixo.distancia) / escala;
  }
  return {
    /** Desliza até perto do ponto. */
    seguir(alvoX: number, alvoY: number, segundos: number): void {
      const quanto = 1 - Math.exp(-FIRMEZA_DA_CAMERA * segundos);
      andar(x, alvoX, quanto);
      andar(y, alvoY, quanto);
    },
    /** Muda de lugar sem deslizar. */
    irPara(alvoX: number, alvoY: number): void {
      [x, y] = [novo(), novo()];
      [x.alvo, y.alvo] = [alvoX, alvoY];
    },
    /** O canto de cima e da esquerda do que aparece, sempre em um pixel inteiro da tela. */
    canto(largura: number, altura: number, escala: number): { x: number; y: number } {
      if (escala !== escalaDeAntes) x.distancia = y.distancia = undefined;
      escalaDeAntes = escala;
      return { x: cantoDe(x, largura, escala), y: cantoDe(y, altura, escala) };
    },
  };
}
