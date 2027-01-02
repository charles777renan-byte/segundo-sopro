import { furou } from './colisao.ts';
import { FICHAS, surgir, type Inimigo } from './inimigos.ts';
import type { Mundo } from './mundo.ts';
import { marcarVinganca } from './zonas.ts';

/** O que torna um elite diferente do outro. */
export type Modificador = 'vingativo' | 'partido' | 'vampirico' | 'blindado' | 'comandante';
export const MODIFICADORES: Record<Modificador, { nome: string; efeito: string }> = {
  vingativo: { nome: 'Vingativo', efeito: 'Explode 2 segundos depois de cair' },
  partido: { nome: 'Partido', efeito: 'Ao cair, divide-se em dois menores' },
  vampirico: { nome: 'Vampírico', efeito: 'Cura-se com o dano que causa' },
  blindado: { nome: 'Blindado', efeito: 'Só recebe dano cheio pelas costas' },
  comandante: { nome: 'Comandante', efeito: 'Quem está por perto anda mais depressa' },
};
export const TODOS_OS_MODIFICADORES = Object.keys(MODIFICADORES) as Modificador[];

const RAIO_DO_COMANDO = 9;
const DANO_DE_FRENTE = 0.35;
const CURA_DO_VAMPIRO = 6;
/** Cada metade de um elite partido, comparada ao inimigo comum do mesmo tipo. */
const VIDA_DA_METADE = 0.8;

export function comandar({ inimigos }: Mundo, chefe: Inimigo): void {
  for (const outro of inimigos) {
    if (outro !== chefe && Math.hypot(outro.x - chefe.x, outro.z - chefe.z) < RAIO_DO_COMANDO) outro.apressado = 0.2;
  }
}

/** Quanto do golpe passa. A direção é para onde o golpe vai: de frente, ela vem contra o olhar. */
export function aparar({ modificadores, olharX, olharZ }: Inimigo, dirX: number, dirZ: number): number {
  if (!modificadores.includes('blindado') || (dirX === 0 && dirZ === 0)) return 1;
  return dirX * olharX + dirZ * olharZ > 0.25 ? 1 : DANO_DE_FRENTE;
}

export function beberSangue(inimigo: Inimigo, dano: number): void {
  if (!inimigo.modificadores.includes('vampirico') || inimigo.vida <= 0) return;
  inimigo.vida = Math.min(inimigo.vidaMaxima, inimigo.vida + dano * CURA_DO_VAMPIRO);
}

/** O que acontece quando um elite cai. */
export function despedir(mundo: Mundo, inimigo: Inimigo): void {
  const { modificadores, tipo, x, z, casa, alvo } = inimigo;
  if (modificadores.includes('vingativo')) marcarVinganca(mundo, x, z, inimigo.forca);
  if (!modificadores.includes('partido')) return;
  const vida = FICHAS[tipo].vida * mundo.forca.vida * VIDA_DA_METADE;
  for (const lado of [-1, 1]) {
    // Encostado em uma porta, uma metade nasceria do outro lado dela
    const longe = [0.7, 0.35, 0.05].find((d) => !furou(mundo.arena, x, z, x + lado * d, z - lado * d)) ?? 0;
    surgir(mundo, tipo, x + lado * longe, z - lado * longe, { vidaMaxima: vida, casa, alvo, semSaque: true });
  }
}
