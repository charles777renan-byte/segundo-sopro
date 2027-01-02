/** As cores de destaque da tinta, na ordem das paletas das folhas. A primeira é a que vem desenhada. */
export const TINTAS = ['vendaval', 'veu', 'alvor', 'brasa', 'raiz', 'mare', 'sopro'] as const;
export type Tinta = (typeof TINTAS)[number];
/** O texto do destaque, igual ao das folhas. */
export const COR_DA_TINTA: Readonly<Record<Tinta, number>> = { vendaval: 0x8290ff, veu: 0xd17cf0, alvor: 0xf4d06a, brasa: 0xf09a26, raiz: 0xb9dc62, mare: 0x4f9be8, sopro: 0x2bbcb4 };
export const TINTA = 0x140c1c;
export const PAPEL = 0xfffaec;
