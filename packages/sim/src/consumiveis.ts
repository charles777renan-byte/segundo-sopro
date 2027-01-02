import { NUMEROS } from './build.ts';
import { extra } from './condicoes.ts';
import { ganharSopro } from './dano.ts';
import { mudarDeEstado } from './locomocao.ts';
import type { Mundo } from './mundo.ts';
import { pontoDaMira, soproMaximo, vidaMaxima, type Jogador } from './jogador.ts';

export type IdDeConsumivel =
  | 'pocaoVermelha' | 'pocaoDeSopro' | 'oleoDeBrasa' | 'bombaDeResina' | 'ensopadoDeHalmere' | 'paoDeSal';

export interface FichaDeConsumivel {
  nome: string;
  /** Segundos até poder usar outra coisa na tecla F. */
  recarga: number;
  /** Segundos que o efeito dura. Zero é na hora. */
  duracao: number;
}

export const CONSUMIVEIS: Record<IdDeConsumivel, FichaDeConsumivel> = {
  pocaoVermelha: { nome: 'Poção vermelha', recarga: 20, duracao: 0 },
  pocaoDeSopro: { nome: 'Poção de Sopro', recarga: 20, duracao: 0 },
  oleoDeBrasa: { nome: 'Óleo de Brasa', recarga: 2, duracao: 300 },
  bombaDeResina: { nome: 'Bomba de resina', recarga: 8, duracao: 0 },
  ensopadoDeHalmere: { nome: 'Ensopado de Halmere', recarga: 2, duracao: 1800 },
  paoDeSal: { nome: 'Pão de sal', recarga: 2, duracao: 1800 },
};

const CURA = 60;
const SOPRO = 60;
export const RESINA = { alcance: 10, raio: 3, segundos: 3 };

/** O que a tecla F usa agora. Sem nada da bolsa escolhido, é a poção do Farol. */
export function consumivelDaVez({ consumivel, guardados }: Jogador): IdDeConsumivel | undefined {
  return guardados > 0 ? consumivel : undefined;
}

/** Usa o que foi escolhido na bolsa. Responde se gastou: com a vida cheia, a poção continua guardada. */
export function consumir(mundo: Mundo, jogador: Jogador, id: IdDeConsumivel): boolean {
  let { x, z } = jogador;
  const aindaDura = { oleoDeBrasa: jogador.oleo, ensopadoDeHalmere: jogador.ensopado, paoDeSal: jogador.pao }[id as string] ?? 0;
  if (aindaDura > 0) return false;
  switch (id) {
    case 'pocaoVermelha':
      if (!curar(mundo, jogador, CURA * parteDaPocao(jogador))) return false;
      break;
    case 'pocaoDeSopro':
      if (jogador.sopro >= soproMaximo(jogador) - 1) return false;
      ganharSopro(mundo, jogador, SOPRO);
      break;
    case 'oleoDeBrasa':
      jogador.oleo = CONSUMIVEIS[id].duracao;
      break;
    case 'ensopadoDeHalmere':
      jogador.ensopado = CONSUMIVEIS[id].duracao;
      break;
    case 'paoDeSal':
      jogador.pao = CONSUMIVEIS[id].duracao;
      break;
    case 'bombaDeResina':
      ({ x, z } = pontoDaMira(jogador, RESINA.alcance));
      for (const inimigo of mundo.inimigos) {
        if (Math.hypot(inimigo.x - x, inimigo.z - z) > RESINA.raio + inimigo.raio) continue;
        inimigo.atordoado = Math.max(inimigo.atordoado, RESINA.segundos);
        // Larga o golpe que preparava: senão ele sairia depois, sem aviso
        mudarDeEstado(inimigo, 'perseguindo');
      }
      break;
  }
  jogador.guardados--;
  jogador.recargaDaPocao = CONSUMIVEIS[id].recarga;
  mundo.eventos.push({ tipo: 'consumo', jogador: jogador.id, consumivel: id, x, z });
  return true;
}

/** Dois Juramentos mexem nas poções: um corta a cura pela metade, o outro não deixa curar. */
export function parteDaPocao({ ficha: { tem, somas } }: Jogador): number {
  if (tem.has('ultimaSeiva')) return 0;
  return (1 + somas.pocoes) * (tem.has('corpoEmBrasa') ? NUMEROS.corpoEmBrasa.pocoes : 1);
}

/** Responde se havia o que curar. */
export function curar({ eventos }: Mundo, jogador: Jogador, cura: number): boolean {
  const falta = vidaMaxima(jogador) - jogador.vida;
  if (cura <= 0) return false;
  const inteira = cura * (jogador.atributos.curaRecebida + extra(jogador, 'cura'));
  const virouEscudo = jogador.ficha.tem.has('luzEmprestada') && guardarALuz(jogador, inteira - Math.max(0, falta));
  // Trocar de roupa e voltar deixa a vida um fio abaixo do máximo: isso não é estar ferido
  if (falta < 0.01) return virouEscudo;
  const quanto = Math.min(inteira, falta);
  jogador.vida += quanto;
  eventos.push({ tipo: 'cura', jogador: jogador.id, x: jogador.x, z: jogador.z, quanto });
  return true;
}

/** Luz emprestada: a cura que sobra vira escudo. Responde se coube algum. */
function guardarALuz(jogador: Jogador, sobra: number): boolean {
  const { escudo, tempo } = NUMEROS.luzEmprestada;
  const cabe = Math.min(sobra, escudo - jogador.barreira);
  if (cabe <= 0) return false;
  jogador.barreira += cabe;
  jogador.tempoDaBarreira = Math.max(jogador.tempoDaBarreira, tempo);
  return true;
}
