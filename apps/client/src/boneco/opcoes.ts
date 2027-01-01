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

// O que só aparece no retrato
export const ROSTOS = ['fino', 'redondo', 'quadrado', 'anguloso', 'suave', 'cansado'] as const;
export const OLHOS = ['abertos', 'puxados', 'caidos', 'firmes'] as const;
export const CORES_DOS_OLHOS = hex('3b2a1e 6b4a2a 8b7a3a 4f7a4a 3f6fa0 6a7f92 6a4a8a 8f2f3f c79a3a 22202a');
export const MARCAS = ['nenhuma', 'corteNaSobrancelha', 'corteNoRosto', 'sardas', 'queimadura', 'tatuagemDeAldeia', 'olhoCego', 'marcaDoFarol'] as const;

/** Um índice fora da lista vira a primeira opção: um personagem antigo nunca deixa de aparecer. */
export const daLista = <T>(lista: readonly T[], i: number): T => lista[i] ?? lista[0]!;
