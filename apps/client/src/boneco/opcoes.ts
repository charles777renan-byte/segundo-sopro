// As opções da tela de criação, na ordem de `docs/conteudo/aparencia.json`. Um teste confere se as duas
// listas continuam iguais.

const hex = (cores: string): readonly number[] => cores.split(' ').map((cor) => Number.parseInt(cor, 16));

export const PELES = hex('f6d7c3 eabf9f d9a47c c08457 a0673f 7d4a2c 5b3420 3e2417');
export const CORES_DO_CABELO = hex('17131a 3a2620 6b3f24 9c6a35 d2a24c efe0b0 8a2f24 c4583a 6e6a72 d8d6dc 2f4a7a 5b3f86 3f6e4a b5688a');

/** O fim do nome da camada de cada opção. */
export const CABELOS = [
  'raspado',
  'curtoSimples',
  'curtoEspetado',
  'franjaReta',
  'franjaDeLado',
  'tigela',
  'onduladoCurto',
  'cacheadoCheio',
  'crespoRedondo',
  'trancasRente',
  'raboBaixo',
  'raboAlto',
  'coque',
  'duasTrancas',
  'longoLiso',
  'longoOndulado',
  'longoMeiaPresa',
  'moicano',
] as const;
export const BARBAS = [undefined, 'porFazer', 'bigode', 'cavanhaque', 'cheia', 'longa'] as const;
export const ORELHAS = ['lobo', 'onca', 'lebre', 'raposa'] as const;
export const CAUDAS = ['cheia', 'fina', 'curta'] as const;
export const PELAGENS = ['lisa', 'pintada', 'listrada', 'pontaEscura', 'mesclada', 'claraNoRosto'] as const;

/** Um índice fora da lista vira a primeira opção: um personagem antigo nunca deixa de aparecer. */
export const daLista = <T>(lista: readonly T[], i: number): T => lista[i] ?? lista[0]!;
