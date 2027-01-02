import { NUMEROS, type Regra, type Soma } from '@segundo-sopro/sim';
import type { Caminho, Efeito, Ponto, Regiao, TipoDePonto } from './pontos.ts';

// Os textos saem dos mesmos números que as regras usam: a tela nunca promete uma coisa e faz outra.

export const numero = (n: number) => String(Math.round(n * 100) / 100).replace('.', ',');
export const porcento = (n: number) => `${numero(Math.abs(n) * 100)}%`;
export const segundos = (n: number) => `${numero(n)} ${Math.abs(n) >= 2 ? 'segundos' : 'segundo'}`;
export const maior = (n: number) => (n > 0 ? 'maior' : 'menor');
export const mais = (n: number) => (n > 0 ? 'mais' : 'menos');

export const DAS_SOMAS: Record<Soma, (n: number) => string> = {
  area: (n) => `Habilidades em área ficam ${porcento(n)} ${maior(n)}es`,
  danoDePerto: (n) => `${porcento(n)} ${mais(n)} dano em quem está a até ${NUMEROS.danoDePerto.distancia} metros`,
  danoDoFogo: (n) => `Queimando causa ${porcento(n)} ${mais(n)} dano`,
  duracaoDoFogo: (n) => `Queimando dura ${segundos(n)} a mais`,
  critico: (n) => `${porcento(n)} ${mais(n)} chance de crítico`,
  criticoDeLonge: (n) => `${porcento(n)} ${mais(n)} chance de crítico em quem está a mais de ${NUMEROS.criticoDeLonge.distancia} metros`,
  velocidadeDosProjeteis: (n) => `Projéteis ${porcento(n)} ${mais(n)} rápidos`,
  alcanceDosProjeteis: (n) => `Projéteis vão ${porcento(n)} ${mais(n)} longe`,
  recargaDasBotas: (n) => `A recarga das botas fica ${porcento(n)} ${maior(n)}`,
  vida: (n) => `${porcento(n)} ${mais(n)} vida máxima`,
  defesa: (n) => `Você sofre ${porcento(n)} menos dano`,
  defesaDeAvisos: (n) => `Ataques com aviso no chão ferem ${porcento(n)} menos`,
  duracaoDosEstados: (n) => `Queimando, Abalado e Preso duram ${porcento(n)} ${mais(n)}`,
  duracaoDoPeito: (n) => `A habilidade do peito dura ${segundos(n)} a mais`,
  danoDoBasico: (n) => `O ataque básico causa ${porcento(n)} ${mais(n)} dano`,
  ritmoDoBasico: (n) => `O ataque básico fica ${porcento(n)} ${mais(n)} rápido`,
  alcanceDoBasico: (n) => `O alcance do ataque básico fica ${porcento(n)} ${maior(n)}`,
  criticoDoBasico: (n) => `${porcento(n)} ${mais(n)} chance de crítico no ataque básico`,
  danoDaPrincipal: (n) => `A principal causa ${porcento(n)} ${mais(n)} dano`,
  recargaDaPrincipal: (n) => `A recarga da principal fica ${porcento(n)} ${maior(n)}`,
  custoDaPrincipal: (n) => `A principal custa ${porcento(n)} ${mais(n)} Sopro`,
  empurraoDaPrincipal: (n) => (n === 1 ? 'O empurrão da principal dobra' : `O empurrão da principal fica ${porcento(n)} ${maior(n)}`),
  danoDaSuprema: (n) => `A suprema causa ${porcento(n)} ${mais(n)} dano`,
  recargaDaSuprema: (n) => `A recarga da suprema fica ${porcento(n)} ${maior(n)}`,
  areaDaSuprema: (n) => `A área da suprema fica ${porcento(n)} ${maior(n)}`,
  duracaoDaSuprema: (n) => `A suprema dura ${segundos(n)} a mais`,
};

const N = NUMEROS;
export const DAS_REGRAS: Record<Regra, string> = {
  faisca: 'Sua principal deixa Queimando quem ela acerta',
  fagulha: 'Quem morre Queimando passa o fogo ao inimigo mais perto, uma vez',
  cinzaQuente: `Derrubar quem está Queimando devolve ${N.cinzaQuente.sopro} de Sopro`,
  pira: `Queimando causa o dobro do dano. Seus golpes diretos causam ${porcento(N.pira.diretos)} menos`,
  corpoEmBrasa: `Inimigos a até ${numero(N.corpoEmBrasa.raio)} metros ficam Queimando. Poções curam só metade`,
  rajada: 'Sua principal deixa Abalado quem ela acerta',
  peLeve: `Depois de usar as botas, você anda ${porcento(N.peLeve.velocidade)} mais rápido por ${segundos(N.peLeve.tempo)}`,
  golpeDeAr: 'Críticos deixam o inimigo Abalado',
  semParar: `Correr sem parar aumenta o dano aos poucos, até ${porcento(N.semParar.dano)} mais depois de ${segundos(N.semParar.subida)}. Parado há ${segundos(N.semParar.espera)}, ${porcento(N.semParar.parado)} menos`,
  tudoOuNada: `Críticos causam o triplo, e não o dobro. Os outros golpes causam ${porcento(N.tudoOuNada.outros)} menos`,
  laco: 'Sua principal deixa Preso o primeiro inimigo que acerta',
  seiva: `Depois de ${segundos(N.seiva.espera)} sem levar dano, recupera ${porcento(N.seiva.porSegundo)} da vida por segundo`,
  meuChao: `Parado há ${segundos(N.meuChao.espera)}, você sofre ${porcento(N.meuChao.defesa)} menos dano`,
  plantado: `As botas não movem mais você: prendem os inimigos a até ${numero(N.plantado.raio)} metros por ${segundos(N.plantado.preso)}. Você sofre ${porcento(N.plantado.defesa)} menos dano`,
  ultimaSeiva: `Cada inimigo derrubado cura ${N.ultimaSeiva.cura} de vida, até ${N.ultimaSeiva.porSegundo} por segundo. Poções não curam mais`,
  voltaInteira: 'O terceiro golpe acerta em toda a volta',
  contraCorte: `Acertar quem prepara um ataque devolve ${N.contraCorte.sopro} de Sopro`,
  laminaDeSopro: `O terceiro golpe solta uma onda que vai ${N.laminaDeSopro.alcance} metros`,
  passoLargo: `O Corte que avança vai ${N.passoLargo.metros} metro a mais`,
  embalo: `Derrubar ${N.embalo.derrubados} ou mais com o Corte que avança reduz a recarga dele à metade`,
  idaEVolta: `Apertar de novo em até ${segundos(N.idaEVolta.tempo)} repete o corte para o outro lado, sem custo`,
  pesLivres: 'Na Dança, você anda na velocidade normal',
  redemoinho: 'Cada golpe da Dança puxa os inimigos um pouco',
  oitavoGolpe: 'A Dança tem um golpe a mais',
  dancaSemFim: `Na Dança, cada ${N.dancaSemFim.cada} derrubados somam um golpe, até ${N.dancaSemFim.maximo} no total`,
  cordaTensa: `Cada terceira flecha atravessa ${N.cordaTensa.atravessa} inimigos a mais`,
  tiroAndando: 'Atirar quase não freia você',
  flechaPerfeita: `Depois de ${segundos(N.flechaPerfeita.espera)} sem atirar, a próxima flecha causa o dobro e atravessa todos`,
  lequeFechado: 'A Flecha dividida abre só metade',
  setePontas: `A Flecha dividida solta ${N.setePontas.flechas} flechas a mais, e cada uma causa ${porcento(N.setePontas.dano)} menos dano`,
  boaMira: `Cada crítico da Flecha dividida corta ${segundos(N.boaMira.recarga)} da recarga dela, até ${segundos(N.boaMira.maximo)}`,
  flechasQueVoltam: 'As flechas da Flecha dividida voltam a você e ferem de novo, com metade do dano',
  olhoDoTemporal: `Você tem ${porcento(N.olhoDoTemporal.critico)} mais chance de crítico em quem está dentro do Temporal`,
  nuvemViva: 'O Temporal segue a sua mira, devagar',
  brasaDupla: 'Cada quarto tiro sai em dobro',
  estouro: `A brasa fere também quem está a até ${N.estouro.raio} metro do alvo`,
  calorGuardado: `Cada acerto da brasa devolve ${N.calorGuardado.sopro} de Sopro`,
  brasaViva: `Acertar com a brasa quem está Queimando corta ${segundos(N.brasaViva.recarga)} da recarga da Esfera`,
  esferaPesada: `A Esfera tem ${porcento(N.esferaPesada.area)} mais raio e voa mais devagar`,
  estilhacos: `A explosão da Esfera solta ${N.estilhacos.brasas} brasas`,
  rescaldo: `A Esfera deixa fogo no chão por ${segundos(N.rescaldo.tempo)}`,
  estouroNaHora: `Apertar de novo explode a Esfera no ar, com ${porcento(N.estouroNaHora.dano)} mais dano`,
  passagem: `Atravessar a Muralha de chamas deixa você ${porcento(N.passagem.velocidade)} mais rápido por ${segundos(N.passagem.tempo)}`,
  duasMuralhas: `Outra Muralha de chamas sai para trás, e cada uma causa ${porcento(N.duasMuralhas.dano)} do dano`,
};

export function textoDoEfeito(efeito: Efeito): string {
  return 'regra' in efeito ? DAS_REGRAS[efeito.regra] : DAS_SOMAS[efeito.soma](efeito.valor);
}
export const textoDoPonto = ({ efeitos }: Ponto): string => `${efeitos.map(textoDoEfeito).join('. ')}.`;

export const NOMES_DAS_REGIOES: Record<Regiao, string> = {
  brasa: 'Brasa', vendaval: 'Vendaval', raiz: 'Raiz', mare: 'Maré', veu: 'Véu', alvor: 'Alvor',
};
export const JEITO_DAS_REGIOES: Record<Regiao, string> = {
  brasa: 'Área, explosões e dano contínuo',
  vendaval: 'Movimento, projéteis e crítico',
  raiz: 'Vida, defesa e prender inimigos',
  mare: 'Ritmo: Sopro, recargas e lentidão',
  veu: 'Enganar: marcas, sombras e golpes pelas costas',
  alvor: 'Cura, grupo e inimigos expostos',
};
export const NOMES_DOS_CAMINHOS: Record<Caminho, string> = { basico: 'Ataque básico', principal: 'Principal', suprema: 'Suprema' };
export const NOMES_DOS_TIPOS: Record<TipoDePonto, string> = { broto: 'Broto', fruto: 'Fruto', final: 'Fruto final', juramento: 'Juramento' };

export const semAcento = (texto: string) => texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
/** Palavras que a pessoa usa e os textos não. */
export const TAMBEM: Readonly<Record<string, string>> = { fogo: 'queimando', esquiva: 'botas', pulo: 'botas', cura: 'vida', defesa: 'sofre' };

/** A busca da tela: pelo nome, pelo efeito ou pela região. */
export function combina(ponto: Ponto, busca: string): boolean {
  const pedido = semAcento(busca.trim());
  if (!pedido) return false;
  const texto = semAcento(`${ponto.nome} ${textoDoPonto(ponto)} ${ponto.ramo} ${NOMES_DOS_TIPOS[ponto.tipo]}`);
  return texto.includes(pedido) || (TAMBEM[pedido] !== undefined && texto.includes(TAMBEM[pedido]));
}
