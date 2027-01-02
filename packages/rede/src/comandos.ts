import type { Comandos } from '@segundo-sopro/sim';
import { Escritor, Leitor } from './bytes.ts';

/** O número diz ao navegador até onde o servidor já foi. Cresce de um em um. */
export interface ComandoNumerado {
  numero: number;
  comandos: Comandos;
}

const BOTOES = ['atacar', 'principal', 'suprema', 'peito', 'elmo', 'botas', 'beber', 'quarto'] as const;
const DO_CONJUNTO = BOTOES.length;
/** Depois dos dois bits do conjunto, os botões de poder que estão presos: cinco. */
const DOS_PRESOS = DO_CONJUNTO + 2;
const CINCO_BITS = 31;
const PASSO_DO_MOVIMENTO = 32767;
/** Mira mais longe do que isto não muda nada, e protege as contas. */
const MIRA_MAXIMA = 1000;
/** Mais do que isto em uma mensagem não é um navegador atrasado: é outra coisa. */
export const MAXIMO_POR_MENSAGEM = 16;
const TAMANHO_DO_COMANDO = 14;

export function escreverComandos(lista: readonly ComandoNumerado[]): Uint8Array {
  const escritor = new Escritor(5 + lista.length * TAMANHO_DO_COMANDO);
  escritor.u32(lista[0]?.numero ?? 0);
  escritor.byte(lista.length);
  for (const { comandos } of lista) {
    let botoes = (comandos.conjunto << DO_CONJUNTO) | ((comandos.presos & CINCO_BITS) << DOS_PRESOS);
    BOTOES.forEach((botao, i) => (botoes |= Number(comandos[botao]) << i));
    escritor.u16(botoes);
    // Duas teclas juntas passam de 1, e um número que não cabe daria a volta e viraria o lado contrário
    const cabe = PASSO_DO_MOVIMENTO / Math.max(1, Math.abs(comandos.moverX), Math.abs(comandos.moverZ));
    escritor.u16(Math.round(comandos.moverX * cabe) & 0xffff);
    escritor.u16(Math.round(comandos.moverZ * cabe) & 0xffff);
    escritor.f32(comandos.miraX);
    escritor.f32(comandos.miraZ);
  }
  return escritor.pronto();
}

/**
 * Lê o que veio de um navegador, sem confiar nele. Número estranho vira zero ou para no limite.
 * Mensagem cortada, comprida demais ou com sobra não vale nada.
 */
export function lerComandos(bytes: Uint8Array): ComandoNumerado[] {
  if (bytes.length < 5) return [];
  const leitor = new Leitor(bytes);
  const primeiro = leitor.u32();
  const quantos = leitor.byte();
  if (quantos > MAXIMO_POR_MENSAGEM || leitor.sobra !== quantos * TAMANHO_DO_COMANDO) return [];
  return Array.from({ length: quantos }, (_, i) => {
    const botoes = leitor.u16();
    const moverX = movimento(leitor.u16());
    const moverZ = movimento(leitor.u16());
    const comandos = {
      moverX,
      moverZ,
      miraX: mira(leitor.f32()),
      miraZ: mira(leitor.f32()),
      conjunto: ((botoes >> DO_CONJUNTO) & 3) as Comandos['conjunto'],
      presos: (botoes >> DOS_PRESOS) & CINCO_BITS,
      ...Object.fromEntries(BOTOES.map((botao, b) => [botao, Boolean((botoes >> b) & 1)])),
    } as Comandos;
    return { numero: primeiro + i, comandos };
  });
}

/** O mesmo arredondamento da viagem. O navegador adianta com isto, para dar igual ao servidor. */
export function arredondar(comandos: Comandos): Comandos {
  return lerComandos(escreverComandos([{ numero: 0, comandos }]))[0]!.comandos;
}

function movimento(cru: number): number {
  const comSinal = cru > PASSO_DO_MOVIMENTO ? cru - 65536 : cru;
  return Math.max(-1, comSinal / PASSO_DO_MOVIMENTO);
}

function mira(valor: number): number {
  if (!Number.isFinite(valor)) return 0;
  return Math.max(-MIRA_MAXIMA, Math.min(MIRA_MAXIMA, valor));
}
