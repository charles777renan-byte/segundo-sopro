import type { EfeitoDaTeia, PontoDaTeia, SomaDaTeia } from '@segundo-sopro/arvore';
import type { Sinal } from '../arvore/sinais.ts';
import { DOS_PONTOS } from '../arvore/sinais.ts';

// O sinal de cada Fruto sai do que ele faz: quem aprende um desenho reconhece os outros.
const DAS_SOMAS: Record<SomaDaTeia, Sinal> = {
  area: 'area', danoDePerto: 'punho', danoDoFogo: 'fogo', duracaoDoFogo: 'tempo', critico: 'alvo', criticoDeLonge: 'olho', velocidadeDosProjeteis: 'seta', alcanceDosProjeteis: 'seta',
  recargaDasBotas: 'bota', vida: 'coracao', defesa: 'escudo', defesaDeAvisos: 'escudo', duracaoDosEstados: 'laco', duracaoDoPeito: 'escudo', danoDoBasico: 'espada', ritmoDoBasico: 'espada',
  alcanceDoBasico: 'espada', criticoDoBasico: 'alvo', danoDaPrincipal: 'raio', recargaDaPrincipal: 'tempo', custoDaPrincipal: 'gota', empurraoDaPrincipal: 'punho', danoDaSuprema: 'raio',
  recargaDaSuprema: 'tempo', areaDaSuprema: 'area', duracaoDaSuprema: 'tempo', dano: 'punho', danoCritico: 'alvo', velocidade: 'bota', soproPorSegundo: 'gota', soproMaximo: 'gota',
  recarga: 'tempo', recargaDoPeito: 'escudo', recargaDoElmo: 'olho', cura: 'coracao', pocoes: 'coracao',
};
function doEfeito(efeito: EfeitoDaTeia): Sinal {
  if ('regra' in efeito || 'nova' in efeito) return 'chama';
  if ('soma' in efeito) return efeito.quando === 'alvoQueimando' ? 'fogo' : efeito.quando === 'alvoPreso' ? 'laco' : efeito.quando === 'pelasCostas' ? 'olho' : DAS_SOMAS[efeito.soma];
  const a = efeito.acontece;
  if ('cura' in a) return 'coracao';
  if ('sopro' in a) return 'gota';
  if ('recarga' in a) return 'tempo';
  if ('explode' in a) return 'raio';
  if ('estado' in a) return a.estado === 'queimando' ? 'fogo' : a.estado === 'preso' ? 'laco' : 'vento';
  return DAS_SOMAS[a.soma];
}
export const sinalDoPonto = (p: PontoDaTeia): Sinal | undefined => (p.tipo === 'broto' ? undefined : (DOS_PONTOS[p.nome] ?? doEfeito(p.efeitos[0]!)));
