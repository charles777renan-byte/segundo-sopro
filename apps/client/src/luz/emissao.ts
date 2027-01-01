// O que tem luz própria na arte. As imagens guardam o número da cor de cada pixel, e cada material acende com
// cores só dele: basta conhecer as cores para saber que pixel é vidro aceso, chama ou Sopro, sem arte nova.

export type Chama = 'janela' | 'fogo' | 'antiga' | 'fenda' | 'sopro' | 'olhos';

const hex = (cores: string) => cores.split(' ').map((c) => Number.parseInt(c, 16));

const FAMILIAS: readonly { chama: Chama; forca: number; cores: number[] }[] = [
  { chama: 'janela', forca: 1, cores: hex('dd9338 f5b84c ffd878 fff0b4') },
  { chama: 'janela', forca: 0.6, cores: hex('b8702f') },
  { chama: 'fogo', forca: 1, cores: hex('e08f32 f6b545 ffd56c ffedab f0a63c ffc65a ffe9a0') },
  // O fogo do cajado e as contas do rosário da rezadeira
  { chama: 'fogo', forca: 0.9, cores: hex('c26a16 f09a26 ffc84a fff0a8 eeb03c ffdc6c fff8d2') },
  { chama: 'antiga', forca: 0.85, cores: hex('c08fb8 e0b4bf f6d6a6 ffeebc fffbe6') },
  { chama: 'fenda', forca: 0.9, cores: hex('553386 8a5cc0 c596ee ecd0ff fffaff') },
  { chama: 'sopro', forca: 0.65, cores: hex('2bbcb4 7ef0d6 7fe0d4 e4fff6') },
  { chama: 'olhos', forca: 1, cores: hex('b5b03a e8e45e fbfab4') },
];

const EMISSAO = new Map(FAMILIAS.flatMap(({ chama, forca, cores }) => cores.map((cor) => [cor, { chama, forca }] as const)));
/** O branco da ponta da chama também é luva e véu: só acende em folha que tem o resto da chama. */
const BRANCO_DA_CHAMA = 0xfffbe2;
const CHAMAS = hex('ffd56c ffc65a');

/** Para cada cor da paleta, quanto ela acende e de que luz ela é. */
export function emissaoDe(paleta: readonly number[]): ({ chama: Chama; forca: number } | undefined)[] {
  const temChama = CHAMAS.some((cor) => paleta.includes(cor));
  return paleta.map((cor, i) => (i === 0 ? undefined : cor === BRANCO_DA_CHAMA && temChama ? { chama: 'fogo', forca: 1 } : EMISSAO.get(cor)));
}
