import type { Regra } from '@segundo-sopro/sim';
import type { Acontece, EfeitoDaTeia, Evento, Quando, SomaDaTeia } from './efeitos.ts';

// O que há em cada região da teia. Cada linha é uma roda de pontos: o nome e o efeito do Fruto, e os dois
// números dos Brotos em volta. Dos mais perto do centro aos da borda. Nomes e efeitos são nossos.

/** As nove regiões, na ordem em que dão a volta: as seis correntes do Sopro e as três armas. */
export const REGIOES_DA_TEIA = ['brasa', 'cajado', 'mare', 'alvor', 'veu', 'arco', 'vendaval', 'raiz', 'espada'] as const;
export type RegiaoDaTeia = (typeof REGIOES_DA_TEIA)[number];

export type Numero = readonly [SomaDaTeia, number];
export interface Roda { nome: string; efeitos: readonly EfeitoDaTeia[]; brotos: readonly [Numero, Numero]; final?: true }
export interface Juramento { nome: string; efeitos: readonly EfeitoDaTeia[] }
export interface ConteudoDaRegiao {
  nome: string;
  jeito: string;
  /** Os números dos pontos de estrada. */
  estrada: readonly [Numero, Numero, Numero];
  rodas: readonly Roda[];
  juramentos: readonly [Juramento, Juramento, Juramento];
}

const s = (soma: SomaDaTeia, valor: number, quando?: Quando): EfeitoDaTeia => ({ soma, valor, ...(quando && { quando }) });
const r = (regra: Regra): EfeitoDaTeia => ({ regra });
const ao = (evento: Evento, acontece: Acontece, resto: { cada?: number; espera?: number } = {}): EfeitoDaTeia => ({ ao: evento, acontece, ...resto });
const nova = (id: string, texto: string): EfeitoDaTeia => ({ nova: id, texto });
const roda = (nome: string, efeitos: EfeitoDaTeia | readonly EfeitoDaTeia[], a: Numero, b: Numero): Roda => ({ nome, efeitos: [efeitos].flat() as EfeitoDaTeia[], brotos: [a, b] });
const final = (...resto: Parameters<typeof roda>): Roda => ({ ...roda(...resto), final: true });
const jura = (nome: string, ...efeitos: EfeitoDaTeia[]): Juramento => ({ nome, efeitos });

export const TEIA: Record<RegiaoDaTeia, ConteudoDaRegiao> = {
  brasa: {
    nome: 'Brasa',
    jeito: 'Fogo, explosões e luta de perto',
    estrada: [['area', 0.02], ['danoDoFogo', 0.03], ['danoDePerto', 0.02]],
    rodas: [
      roda('Faísca', r('faisca'), ['danoDoFogo', 0.06], ['duracaoDoFogo', 0.3]),
      roda('Lenha seca', s('duracaoDoFogo', 2), ['duracaoDoFogo', 0.4], ['danoDoFogo', 0.05]),
      roda('Calor de perto', s('danoDePerto', 0.12), ['danoDePerto', 0.04], ['vida', 0.01]),
      roda('Fagulha', r('fagulha'), ['danoDoFogo', 0.06], ['area', 0.03]),
      roda('Cinza quente', r('cinzaQuente'), ['duracaoDoFogo', 0.3], ['soproMaximo', 0.02]),
      roda('Fornalha', s('area', 0.15), ['area', 0.04], ['danoDaPrincipal', 0.03]),
      roda('Roda de cinzas', ao('derrubarQueimando', { explode: 0.4, raio: 2 }), ['area', 0.04], ['danoDoFogo', 0.06]),
      roda('Febre', s('dano', 0.2, 'alvoQueimando'), ['duracaoDoFogo', 0.4], ['dano', 0.02]),
      roda('Fole', ao('suprema', { soma: 'danoDoFogo', valor: 0.5, tempo: 6 }), ['danoDaSuprema', 0.05], ['danoDoFogo', 0.06]),
      roda('Roda apertada', s('danoDePerto', 0.25, 'cercado'), ['danoDePerto', 0.04], ['defesa', 0.01]),
      roda('Vela curta', s('ritmoDoBasico', 0.25, 'vidaBaixa'), ['ritmoDoBasico', 0.03], ['danoDoFogo', 0.05]),
      roda('Fogo nos pés', ao('botas', { estado: 'queimando', raio: 2.5 }), ['recargaDasBotas', -0.03], ['duracaoDoFogo', 0.3]),
      roda('Estopim', ao('principal', { explode: 0.8, raio: 2.5 }, { cada: 4 }), ['danoDaPrincipal', 0.05], ['area', 0.04]),
      roda('Forja', ao('acertar', { soma: 'danoDoBasico', valor: 0.05, tempo: 4, ate: 6 }), ['danoDoBasico', 0.05], ['danoDePerto', 0.04]),
    ],
    juramentos: [
      jura('Pira', r('pira')),
      jura('Corpo em brasa', r('corpoEmBrasa')),
      jura('Fogo de palha', nova('fogoDePalha', 'Queimando causa todo o dano em um terço do tempo. O seu fogo nunca passa de um inimigo a outro')),
    ],
  },
  cajado: {
    nome: 'Cajado de Brasa',
    jeito: 'Só vale com o cajado na mão',
    estrada: [['danoDaPrincipal', 0.03], ['soproMaximo', 0.02], ['area', 0.02]],
    rodas: [
      roda('Estouro', r('estouro'), ['danoDoBasico', 0.05], ['area', 0.03]),
      roda('Esfera pesada', r('esferaPesada'), ['danoDaPrincipal', 0.05], ['area', 0.04]),
      roda('Brasa dupla', r('brasaDupla'), ['danoDoBasico', 0.05], ['ritmoDoBasico', 0.04]),
      roda('Calor guardado', r('calorGuardado'), ['soproMaximo', 0.03], ['ritmoDoBasico', 0.04]),
      roda('Estilhaços', r('estilhacos'), ['danoDaPrincipal', 0.05], ['recargaDaPrincipal', -0.04]),
      roda('Muralha larga', s('areaDaSuprema', 0.25), ['areaDaSuprema', 0.05], ['danoDaSuprema', 0.05]),
      roda('Fogo teimoso', s('duracaoDaSuprema', 1), ['recargaDaSuprema', -0.04], ['danoDaSuprema', 0.05]),
      roda('Rescaldo', r('rescaldo'), ['danoDoFogo', 0.06], ['danoDaPrincipal', 0.05]),
      roda('Passagem', r('passagem'), ['velocidade', 0.01], ['areaDaSuprema', 0.05]),
      final('Brasa viva', r('brasaViva'), ['danoDoBasico', 0.06], ['recargaDaPrincipal', -0.04]),
      roda('Cinzel quente', ao('derrubarQueimando', { recarga: 'suprema', menos: 0.5 }), ['recargaDaSuprema', -0.04], ['danoDoFogo', 0.06]),
      final('Estouro na hora', r('estouroNaHora'), ['danoDaPrincipal', 0.06], ['custoDaPrincipal', -0.05]),
      roda('Lareira', s('defesa', 0.15, 'depoisDaSuprema'), ['defesa', 0.01], ['duracaoDaSuprema', 0.3]),
      final('Duas muralhas', r('duasMuralhas'), ['danoDaSuprema', 0.06], ['areaDaSuprema', 0.05]),
    ],
    juramentos: [
      jura('Vela única', nova('velaUnica', 'A Esfera guarda só uma carga e causa 80% mais dano')),
      jura('Cera derretida', nova('ceraDerretida', 'As habilidades do cajado gastam vida no lugar do Sopro, e causam 30% mais dano')),
      jura('Fogo manso', nova('fogoManso', 'A brasa atravessa todos os inimigos. Ela não explode e não deixa ninguém Queimando')),
    ],
  },
  mare: {
    nome: 'Maré',
    jeito: 'Sopro, recargas e ritmo',
    estrada: [['soproMaximo', 0.02], ['recargaDaPrincipal', -0.02], ['recargaDaSuprema', -0.02]],
    rodas: [
      roda('Maré cheia', s('soproMaximo', 0.15), ['soproMaximo', 0.03], ['soproPorSegundo', 0.2]),
      roda('Vazante', ao('principal', { soma: 'soproPorSegundo', valor: 2, tempo: 3 }), ['custoDaPrincipal', -0.04], ['soproPorSegundo', 0.2]),
      roda('Preamar', s('dano', 0.15, 'soproCheio'), ['soproMaximo', 0.03], ['dano', 0.02]),
      roda('Correnteza', s('recarga', -0.08), ['recargaDaPrincipal', -0.04], ['recargaDasBotas', -0.03]),
      roda('Poço fundo', ao('beber', { sopro: 30 }), ['pocoes', 0.05], ['soproMaximo', 0.03]),
      roda('Onda que volta', ao('derrubar', { recarga: 'principal', menos: 0.2 }), ['recargaDaPrincipal', -0.04], ['danoDaPrincipal', 0.05]),
      roda('Água parada', s('soproPorSegundo', 3, 'parado'), ['soproPorSegundo', 0.2], ['defesa', 0.01]),
      roda('Gota a gota', ao('acertar', { sopro: 6 }, { cada: 5 }), ['ritmoDoBasico', 0.03], ['soproMaximo', 0.03]),
      roda('Represa', s('defesa', 0.12, 'soproCheio'), ['defesa', 0.01], ['soproPorSegundo', 0.2]),
      roda('Ressaca', ao('suprema', { recarga: 'principal', menos: 4 }), ['recargaDaSuprema', -0.04], ['danoDaSuprema', 0.05]),
      roda('Lua nova', s('custoDaPrincipal', -0.4, 'soproBaixo'), ['custoDaPrincipal', -0.04], ['soproPorSegundo', 0.2]),
      roda('Cheia grande', s('recargaDaSuprema', -0.15), ['recargaDaSuprema', -0.04], ['areaDaSuprema', 0.05]),
      roda('Fundo do mar', ao('peito', { sopro: 25 }), ['recargaDoPeito', -0.04], ['soproMaximo', 0.03]),
      roda('Sete ondas', ao('principal', { recarga: 'suprema', menos: 5 }, { cada: 7 }), ['recargaDaPrincipal', -0.04], ['recargaDaSuprema', -0.04]),
    ],
    juramentos: [
      jura('Mar sem fundo', nova('marSemFundo', 'Seu Sopro máximo dobra. Ele não volta mais sozinho: só por golpes, poções e pontos da teia')),
      jura('Tudo é maré', s('recarga', -0.25), s('dano', -0.2)),
      jura('Água salgada', nova('aguaSalgada', 'Sem Sopro, as habilidades gastam vida. Você recupera metade do Sopro por segundo')),
    ],
  },
  alvor: {
    nome: 'Alvor',
    jeito: 'Cura, luz e inimigos expostos',
    estrada: [['cura', 0.02], ['vida', 0.01], ['pocoes', 0.03]],
    rodas: [
      roda('Primeira luz', s('pocoes', 0.25), ['pocoes', 0.05], ['vida', 0.02]),
      roda('Orvalho', ao('derrubar', { cura: 4 }, { cada: 5 }), ['cura', 0.04], ['vida', 0.02]),
      roda('Mão estendida', ao('beber', { soma: 'defesa', valor: 0.2, tempo: 5 }), ['pocoes', 0.05], ['defesa', 0.01]),
      roda('Luz que fere', s('dano', 0.2, 'alvoAbalado'), ['dano', 0.02], ['duracaoDosEstados', 0.04]),
      roda('Sino da manhã', ao('elmo', { cura: 10 }), ['recargaDoElmo', -0.04], ['cura', 0.04]),
      roda('Manto claro', [s('duracaoDoPeito', 1), s('recargaDoPeito', -0.1)], ['recargaDoPeito', -0.04], ['duracaoDoPeito', 0.3]),
      roda('Vigília', s('defesa', 0.12, 'vidaCheia'), ['defesa', 0.01], ['cura', 0.04]),
      roda('Aurora', s('dano', 0.15, 'vidaCheia'), ['dano', 0.02], ['vida', 0.02]),
      roda('Luz da janela', s('cura', 0.5, 'vidaBaixa'), ['cura', 0.04], ['pocoes', 0.05]),
      roda('Campo aberto', s('area', 0.2, 'semDano'), ['area', 0.03], ['cura', 0.04]),
      roda('Voto de sal', ao('peito', { estado: 'abalado', raio: 4 }), ['recargaDoPeito', -0.04], ['duracaoDosEstados', 0.05]),
      roda('Sol no trigo', ao('suprema', { cura: 15 }), ['recargaDaSuprema', -0.04], ['cura', 0.04]),
      roda('Pão e água', [s('vida', 0.04), s('soproMaximo', 0.06)], ['vida', 0.02], ['soproMaximo', 0.03]),
      roda('Ouro velho', ao('peito', { soma: 'dano', valor: 0.2, tempo: 5 }), ['duracaoDoPeito', 0.3], ['dano', 0.02]),
    ],
    juramentos: [
      jura('Luz emprestada', nova('luzEmprestada', 'A cura que sobra vira um escudo, até 40. Você não dá mais críticos')),
      jura('Mãos limpas', s('cura', 0.6), s('dano', -0.15)),
      jura('Ainda não', nova('aindaNao', 'Uma vez a cada 60 segundos, um golpe que derrubaria você deixa 1 de vida. Sua vida máxima é 20% menor')),
    ],
  },
  veu: {
    nome: 'Véu',
    jeito: 'Marcas, sombras e golpes pelas costas',
    estrada: [['danoCritico', 0.03], ['recargaDoElmo', -0.02], ['dano', 0.01]],
    rodas: [
      roda('Pelas costas', s('dano', 0.25, 'pelasCostas'), ['dano', 0.02], ['velocidade', 0.01]),
      roda('Quem não viu', s('defesa', 0.1, 'semDano'), ['defesa', 0.01], ['recargaDoElmo', -0.04]),
      roda('Golpe de misericórdia', s('dano', 0.3, 'alvoFraco'), ['dano', 0.02], ['danoCritico', 0.05]),
      roda('Sombra curta', ao('botas', { soma: 'critico', valor: 0.3, tempo: 1.5 }), ['recargaDasBotas', -0.03], ['critico', 0.01]),
      roda('Nome riscado', ao('elmo', { soma: 'dano', valor: 0.25, tempo: 5 }), ['recargaDoElmo', -0.04], ['dano', 0.02]),
      roda('Passos de gato', s('recargaDoElmo', -0.2), ['recargaDoElmo', -0.04], ['velocidade', 0.01]),
      roda('Névoa baixa', ao('levarDano', { soma: 'velocidade', valor: 0.25, tempo: 2 }, { espera: 5 }), ['velocidade', 0.01], ['defesa', 0.01]),
      roda('Ferida aberta', s('danoCritico', 0.4, 'alvoAbalado'), ['danoCritico', 0.05], ['duracaoDosEstados', 0.04]),
      roda('Mão leve', ao('derrubar', { soma: 'critico', valor: 0.02, tempo: 6, ate: 6 }), ['critico', 0.01], ['ritmoDoBasico', 0.03]),
      roda('Fio no escuro', s('critico', 0.12, 'sozinho'), ['critico', 0.01], ['danoCritico', 0.05]),
      roda('Falsa retirada', s('danoDaPrincipal', 0.35, 'depoisDasBotas'), ['danoDaPrincipal', 0.05], ['recargaDasBotas', -0.03]),
      roda('Ladrão de fôlego', ao('critico', { sopro: 1 }), ['critico', 0.01], ['soproMaximo', 0.03]),
      roda('Corvo de guerra', s('dano', 0.15, 'alvoForte'), ['dano', 0.02], ['danoCritico', 0.05]),
      roda('Véu rasgado', ao('elmo', { explode: 1, raio: 3 }), ['recargaDoElmo', -0.04], ['area', 0.04]),
    ],
    juramentos: [
      jura('Um só nome', s('dano', 0.4, 'sozinho'), nova('umSoNome', 'Com mais de um inimigo por perto, você causa 15% menos dano')),
      jura('Sem rosto', nova('semRosto', 'Depois de 3 segundos sem levar dano, o próximo golpe causa o triplo. Levar dano deixa você 1 segundo sem dar críticos')),
      jura('Vidro', s('dano', 0.35), s('vida', -0.3)),
    ],
  },
  arco: {
    nome: 'Arco',
    jeito: 'Só vale com o arco na mão',
    estrada: [['velocidadeDosProjeteis', 0.03], ['danoDoBasico', 0.03], ['criticoDoBasico', 0.01]],
    rodas: [
      roda('Tiro andando', r('tiroAndando'), ['ritmoDoBasico', 0.04], ['velocidade', 0.01]),
      roda('Leque fechado', r('lequeFechado'), ['danoDaPrincipal', 0.05], ['velocidadeDosProjeteis', 0.05]),
      roda('Corda tensa', r('cordaTensa'), ['danoDoBasico', 0.05], ['alcanceDosProjeteis', 0.05]),
      roda('Ponta fina', s('criticoDoBasico', 0.06), ['criticoDoBasico', 0.015], ['danoCritico', 0.05]),
      roda('Sete pontas', r('setePontas'), ['danoDaPrincipal', 0.05], ['recargaDaPrincipal', -0.04]),
      roda('Nuvem larga', s('areaDaSuprema', 0.2), ['areaDaSuprema', 0.05], ['danoDaSuprema', 0.05]),
      roda('Chuva longa', [s('duracaoDaSuprema', 0.6), ao('derrubar', { recarga: 'suprema', menos: 0.3 })], ['duracaoDaSuprema', 0.3], ['recargaDaSuprema', -0.04]),
      roda('Boa mira', r('boaMira'), ['critico', 0.01], ['recargaDaPrincipal', -0.04]),
      roda('Olho do temporal', r('olhoDoTemporal'), ['danoDaSuprema', 0.05], ['critico', 0.01]),
      final('Flecha perfeita', r('flechaPerfeita'), ['danoDoBasico', 0.06], ['criticoDoBasico', 0.015]),
      roda('Pena pesada', s('danoDoBasico', 0.3, 'alvoLonge'), ['alcanceDosProjeteis', 0.05], ['danoDoBasico', 0.05]),
      final('Flechas que voltam', r('flechasQueVoltam'), ['danoDaPrincipal', 0.06], ['velocidadeDosProjeteis', 0.05]),
      roda('Tiro de partida', ao('botas', { soma: 'danoDoBasico', valor: 0.6, tempo: 1.5 }), ['recargaDasBotas', -0.03], ['danoDoBasico', 0.05]),
      final('Nuvem viva', r('nuvemViva'), ['danoDaSuprema', 0.06], ['areaDaSuprema', 0.05]),
    ],
    juramentos: [
      jura('Uma flecha só', nova('umaFlechaSo', 'A Flecha dividida solta uma flecha só, com o dano de quatro, que atravessa todos')),
      jura('Corda curta', nova('cordaCurta', 'Suas flechas vão metade da distância e causam 45% mais dano')),
      jura('Aljava de Sopro', nova('aljavaDeSopro', 'O ataque básico gasta 3 de Sopro e solta três flechas. Sem Sopro, você não atira')),
    ],
  },
  vendaval: {
    nome: 'Vendaval',
    jeito: 'Movimento, projéteis e crítico',
    estrada: [['critico', 0.005], ['velocidade', 0.01], ['ritmoDoBasico', 0.02]],
    rodas: [
      roda('Rajada', r('rajada'), ['duracaoDosEstados', 0.05], ['danoDaPrincipal', 0.05]),
      roda('Pé leve', r('peLeve'), ['recargaDasBotas', -0.03], ['velocidade', 0.01]),
      roda('Olho atento', s('criticoDeLonge', 0.08), ['critico', 0.01], ['alcanceDosProjeteis', 0.05]),
      roda('Folha solta', s('velocidade', 0.08), ['velocidade', 0.01], ['recargaDasBotas', -0.03]),
      roda('Golpe de ar', r('golpeDeAr'), ['critico', 0.01], ['duracaoDosEstados', 0.05]),
      roda('Pés inquietos', s('recargaDasBotas', -0.2), ['recargaDasBotas', -0.04], ['velocidade', 0.01]),
      roda('Vento nas costas', [s('velocidadeDosProjeteis', 0.2), s('alcanceDosProjeteis', 0.2)], ['velocidadeDosProjeteis', 0.06], ['alcanceDosProjeteis', 0.05]),
      roda('Asa de andorinha', ao('critico', { recarga: 'botas', menos: 0.3 }), ['critico', 0.01], ['recargaDasBotas', -0.03]),
      roda('Vento de través', s('critico', 0.1, 'correndo'), ['critico', 0.01], ['velocidade', 0.01]),
      roda('Rasto', ao('botas', { soma: 'ritmoDoBasico', valor: 0.3, tempo: 3 }), ['ritmoDoBasico', 0.04], ['recargaDasBotas', -0.03]),
      roda('Redemoinho de penas', s('danoCritico', 0.25), ['danoCritico', 0.06], ['critico', 0.01]),
      roda('Abertura', s('critico', 0.25, 'alvoCheio'), ['critico', 0.01], ['danoDoBasico', 0.05]),
      roda('Fôlego de quem corre', s('soproPorSegundo', 2, 'correndo'), ['soproPorSegundo', 0.2], ['velocidade', 0.01]),
      roda('Tufão', ao('abalar', { explode: 0.4, raio: 2 }), ['area', 0.04], ['duracaoDosEstados', 0.05]),
    ],
    juramentos: [
      jura('Sem parar', r('semParar')),
      jura('Tudo ou nada', r('tudoOuNada')),
      jura('Pena ao vento', s('velocidade', 0.2), s('ritmoDoBasico', 0.15), s('vida', -0.25)),
    ],
  },
  raiz: {
    nome: 'Raiz',
    jeito: 'Vida, defesa e prender inimigos',
    estrada: [['vida', 0.015], ['defesa', 0.005], ['duracaoDosEstados', 0.03]],
    rodas: [
      roda('Laço', r('laco'), ['duracaoDosEstados', 0.05], ['vida', 0.02]),
      roda('Casca grossa', s('defesaDeAvisos', 0.15), ['defesaDeAvisos', 0.03], ['defesa', 0.01]),
      roda('Seiva', r('seiva'), ['vida', 0.02], ['cura', 0.04]),
      roda('Tronco firme', s('vida', 0.08), ['vida', 0.02], ['defesa', 0.01]),
      roda('Muro vivo', s('duracaoDoPeito', 1.5), ['duracaoDoPeito', 0.3], ['recargaDoPeito', -0.04]),
      roda('Meu chão', r('meuChao'), ['defesa', 0.01], ['vida', 0.02]),
      roda('Raiz funda', s('dano', 0.2, 'alvoPreso'), ['duracaoDosEstados', 0.05], ['dano', 0.02]),
      roda('Espinheiro', ao('levarDano', { estado: 'preso', raio: 2 }, { espera: 6 }), ['duracaoDosEstados', 0.05], ['defesa', 0.01]),
      roda('Casca ferida', s('defesa', 0.18, 'vidaBaixa'), ['defesa', 0.01], ['cura', 0.04]),
      roda('Carvalho velho', [s('vida', 0.05), s('defesa', 0.03), s('velocidade', -0.03)], ['vida', 0.03], ['defesa', 0.01]),
      roda('Pedra no rio', s('defesa', 0.12, 'cercado'), ['defesa', 0.01], ['danoDePerto', 0.04]),
      roda('Troco', ao('levarDano', { explode: 0.8, raio: 2.5 }, { espera: 3 }), ['defesa', 0.01], ['area', 0.04]),
      roda('Mão de jardineiro', ao('derrubar', { cura: 8 }, { cada: 10 }), ['cura', 0.04], ['vida', 0.02]),
      roda('Terra batida', s('areaDaSuprema', 0.25, 'parado'), ['areaDaSuprema', 0.05], ['vida', 0.02]),
    ],
    juramentos: [
      jura('Plantado', r('plantado')),
      jura('Última seiva', r('ultimaSeiva')),
      jura('Pedra viva', s('defesa', 0.25), s('velocidade', -0.2)),
    ],
  },
  espada: {
    nome: 'Espada longa',
    jeito: 'Só vale com a espada na mão',
    estrada: [['danoDoBasico', 0.03], ['danoDePerto', 0.02], ['ritmoDoBasico', 0.02]],
    rodas: [
      roda('Fio longo', s('alcanceDoBasico', 0.15), ['danoDoBasico', 0.05], ['alcanceDoBasico', 0.03]),
      roda('Passo largo', r('passoLargo'), ['danoDaPrincipal', 0.05], ['recargaDaPrincipal', -0.04]),
      roda('Volta inteira', r('voltaInteira'), ['danoDoBasico', 0.05], ['ritmoDoBasico', 0.04]),
      roda('Contra-corte', r('contraCorte'), ['ritmoDoBasico', 0.04], ['defesaDeAvisos', 0.03]),
      roda('Embalo', r('embalo'), ['recargaDaPrincipal', -0.04], ['danoDaPrincipal', 0.05]),
      roda('Pés livres', r('pesLivres'), ['recargaDaSuprema', -0.04], ['velocidade', 0.01]),
      roda('Peso', s('empurraoDaPrincipal', 1), ['danoDaPrincipal', 0.05], ['vida', 0.02]),
      roda('Redemoinho', r('redemoinho'), ['areaDaSuprema', 0.05], ['danoDaSuprema', 0.05]),
      roda('Oitavo golpe', r('oitavoGolpe'), ['danoDaSuprema', 0.05], ['recargaDaSuprema', -0.04]),
      final('Lâmina de Sopro', r('laminaDeSopro'), ['danoDoBasico', 0.06], ['ritmoDoBasico', 0.04]),
      roda('Colheita', s('danoDoBasico', 0.25, 'cercado'), ['danoDoBasico', 0.05], ['danoDePerto', 0.04]),
      final('Ida e volta', r('idaEVolta'), ['danoDaPrincipal', 0.06], ['custoDaPrincipal', -0.05]),
      roda('Duelo', s('danoDoBasico', 0.3, 'sozinho'), ['criticoDoBasico', 0.015], ['danoDoBasico', 0.05]),
      final('Dança sem fim', r('dancaSemFim'), ['danoDaSuprema', 0.06], ['areaDaSuprema', 0.05]),
    ],
    juramentos: [
      jura('Lâmina pesada', s('danoDoBasico', 0.7), s('ritmoDoBasico', -0.35)),
      jura('Guarda baixa', s('ritmoDoBasico', 0.3), s('danoDoBasico', 0.1), nova('guardaBaixa', 'Você sofre 20% mais dano')),
      jura('Último baile', nova('ultimoBaile', 'A Dança das lâminas não gasta Sopro e recarrega na metade do tempo. Cada uso tira 15% da sua vida')),
    ],
  },
};
