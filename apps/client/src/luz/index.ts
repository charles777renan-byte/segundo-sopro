import { Color, Group } from 'three';
import type { MapaPronto } from '@segundo-sopro/mapas';
import type { Evento, Jogador } from '@segundo-sopro/sim';
import type { Arte, FolhaAnimada } from '../arte/carregar.ts';
import { POSTES } from '../cenario.ts';
import type { Vista } from '../rede/vista.ts';
import type { Tela } from '../tela.ts';
import { criarBrilhos } from './brilhos.ts';
import { criarClaroes } from './claroes.ts';
import { climaEm, CLIMAS, novoClima, tomDoClima, type NomeDoClima } from './clima.ts';
import { fontesDaArena, fontesDoMapa } from './fontes.ts';
import { horaEm, novoTom, tomDaHora, type Tom, type TomDaCena } from './hora.ts';
import { criarLanternas, lanternasDoMapa } from './lanternas.ts';
import { criarMapaDeLuz } from './mapaDeLuz.ts';
import { CORES_DAS_SOLTAS, criarParticulas } from './particulas.ts';
import { LUZ } from './sombreado.ts';

export { climaPedido } from './clima.ts';

/** O que voa em cada lugar, de 0 a 1, e a cor da névoa de lá. */
interface Ares {
  soltas: keyof typeof CORES_DAS_SOLTAS;
  quantasSoltas: number;
  vagalumes: number;
  nevoa: Readonly<Tom>;
}
const NEVOA: Tom = [0.84, 0.88, 0.93];
const ARES: Readonly<Record<string, Ares>> = {
  halmere: { soltas: 'petalas', quantasSoltas: 0.3, vagalumes: 0.2, nevoa: NEVOA },
  trigais: { soltas: 'palha', quantasSoltas: 0.9, vagalumes: 0.7, nevoa: [0.92, 0.88, 0.82] },
  moinhos: { soltas: 'palha', quantasSoltas: 0.8, vagalumes: 0.45, nevoa: NEVOA },
  bosque: { soltas: 'folhas', quantasSoltas: 1, vagalumes: 1, nevoa: [0.74, 0.84, 0.86] },
  arena: { soltas: 'palha', quantasSoltas: 0.6, vagalumes: 0.4, nevoa: NEVOA },
};

/** Dentro da fenda não há sol nem lua: a luz é das velas e das tochas. */
const TOM_DA_FENDA: Readonly<TomDaCena> = { claro: [0.74, 0.66, 1], escuro: [0.46, 0.37, 0.76], aceso: 1, sol: 0.5 };
const NEVOA_DA_FENDA = { cor: [0.5, 0.4, 0.74] as Tom, forca: 0.62 };

export interface Luz {
  grupo: Group;
  /** Sem mapa é a arena de testes, que só recebe luz quando o endereço pede. */
  entrarEm(mapa: MapaPronto | undefined): void;
  ouvir(evento: Evento, dono: Jogador): void;
  limpar(): void;
  /** Chamar depois de a câmera andar. */
  atualizar(vista: Vista, segundos: number): void;
  /** Troca a hora e o clima, como no endereço. Sem nada, volta a valer o relógio. */
  pedir(pedido: { hora?: number; clima?: NomeDoClima }): void;
  readonly agora: { hora: number; clima: Readonly<ReturnType<typeof novoClima>>; fontes: number };
}

/** A hora do dia, as luzes e o clima. Só desenho: as regras não sabem que horas são. */
export function criarLuz(tela: Tela, arte: Arte, pedidoDoEndereco: { hora?: number; clima?: NomeDoClima }): Luz {
  const semMovimento = matchMedia('(prefers-reduced-motion: reduce)');
  const uNuvens = { value: 0 };
  const uVento = { value: 0 };
  const uTremor = { value: 1 };
  const mapaDeLuz = criarMapaDeLuz(uNuvens, uVento, uTremor);
  const brilhos = criarBrilhos(uTremor);
  const particulas = criarParticulas(uVento);
  const claroes = criarClaroes(mapaDeLuz);
  const grupo = new Group();
  const lanternas = criarLanternas();
  grupo.add(lanternas.lote.malha, brilhos.grupo, particulas.grupo);
  const fundo = tela.cena.background as Color;
  const fundoDeDia = fundo.clone();
  tela.antesDeDesenhar(mapaDeLuz.desenhar);

  let pedido = pedidoDoEndereco;
  let lugar: string | undefined;
  let hora = 12;
  let fontes = 0;
  const clima = novoClima();
  const tom = novoTom();
  const daHora = novoTom();
  const ligada = () => lugar !== undefined && (lugar !== 'arena' || pedido.hora !== undefined || pedido.clima !== undefined);

  function medirTempo(): Readonly<TomDaCena> {
    if (lugar === 'fenda') {
      Object.assign(clima, { nuvens: 0, cinza: 0, chuva: 0, nevoa: NEVOA_DA_FENDA.forca, vento: 0.1 });
      return TOM_DA_FENDA;
    }
    const agora = Date.now();
    hora = pedido.hora ?? horaEm(agora);
    if (pedido.clima) Object.assign(clima, CLIMAS[pedido.clima]);
    else climaEm(lugar!, agora, clima, hora);
    return tomDoClima(tomDaHora(hora, daHora), clima, tom);
  }

  return {
    grupo,
    entrarEm(mapa) {
      lugar = mapa?.id ?? 'arena';
      claroes.limpar();
      const penduradas = mapa ? lanternasDoMapa(mapa) : [];
      const achadas = mapa ? [...fontesDoMapa(mapa, (nome) => arte[nome as keyof Arte] as FolhaAnimada), ...penduradas] : fontesDaArena(POSTES);
      lanternas.pendurar(penduradas);
      fontes = achadas.length;
      mapaDeLuz.trocarFontes(achadas);
      brilhos.trocarFontes(achadas);
      const naFenda = lugar === 'fenda';
      particulas.vestir((ARES[lugar] ?? ARES['halmere']!).soltas, naFenda ? 'cinzas' : 'vagalumes', naFenda);
    },
    ouvir: (evento, dono) => void (ligada() && claroes.ouvir(evento, dono)),
    limpar: claroes.limpar,
    pedir: (novo) => void (pedido = novo),
    get agora() {
      return { hora, clima, fontes };
    },
    atualizar(vista, segundos) {
      const vale = ligada();
      grupo.visible = vale;
      LUZ.uLuzLigada.value = vale ? 1 : 0;
      if (!vale) {
        fundo.copy(fundoDeDia);
        LUZ.uMolhado.value = 0;
        LUZ.uSol.value = 1;
        return;
      }
      const { claro, escuro, aceso, sol } = medirTempo();
      const naFenda = lugar === 'fenda';
      const ares = ARES[lugar!] ?? ARES['halmere']!;
      const calmo = semMovimento.matches;
      uTremor.value = calmo ? 0 : 1;
      uNuvens.value = clima.nuvens * (1 - 0.55 * aceso);
      uVento.value += segundos * (0.35 + clima.vento) * 0.0075;
      LUZ.uRelogioDaLuz.value += segundos;
      LUZ.uTomClaro.value.fromArray(claro);
      LUZ.uTomEscuro.value.fromArray(escuro);
      LUZ.uAceso.value = aceso;
      LUZ.uLua.value = naFenda ? 0 : Math.min(1, Math.max(0, (0.95 - claro[0]) * 2.2)) * aceso;
      LUZ.uSol.value = sol;
      LUZ.uMolhado.value = clima.chuva;
      LUZ.uCeu.value.set(0.66 * claro[0], 0.76 * claro[1], 0.95 * claro[2]);
      const bruma = naFenda ? NEVOA_DA_FENDA.cor : ares.nevoa;
      LUZ.uNevoa.value.set(bruma[0], bruma[1], bruma[2], clima.nevoa);
      fundo.setRGB(fundoDeDia.r * claro[0], fundoDeDia.g * claro[1], fundoDeDia.b * claro[2]);

      const quadro = tela.quadro();
      mapaDeLuz.enquadrar(quadro.x, quadro.y, quadro.largura, quadro.altura);
      claroes.atualizar(vista, aceso, segundos);
      const seco = 1 - clima.chuva;
      particulas.atualizar(
        quadro,
        clima.chuva * (calmo ? 0.35 : 1),
        (naFenda ? 0 : ares.quantasSoltas * (0.45 + 0.55 * clima.vento) * (1 - 0.6 * clima.chuva)) * (calmo ? 0.3 : 1),
        (naFenda ? 0.55 : ares.vagalumes * seco * Math.max(0, aceso * 1.6 - 0.6)) * (calmo ? 0.4 : 1),
      );
    },
  };
}
