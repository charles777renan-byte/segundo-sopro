import { Group } from 'three';
import { ehAmeaca } from '@segundo-sopro/sim';
import type { ZonaNaFoto } from '@segundo-sopro/rede';
import type { Arte } from './arte/carregar.ts';
import { cor } from './arte/cores.ts';
import { quadroDe } from './arte/folha.ts';
import type { Efeitos } from './efeitos.ts';
import type { Marcas } from './marcas.ts';
import { paraTela, PIXELS_POR_METRO_DE_ALTURA } from './projecao.ts';
import type { Vista } from './rede/vista.ts';
import { LoteDeSprites } from './sprites.ts';

const COR_DO_TEMPORAL = cor('#2bbcb4');
const FLECHAS_POR_SEGUNDO = 70;
const ALTURA_DA_NUVEM = 9;
const DURACAO_DA_DESCIDA = 0.2;
/** Tempo em que a flecha fica fincada no chão. */
const DURACAO_FINCADA = 0.45;
const ESPACO_ENTRE_LABAREDAS = 0.42;

interface FlechaCaindo {
  x: number;
  z: number;
  tempo: number;
  /** Para que lado ela fica torta ao fincar. */
  torta: number;
}

export interface DesenhoDasZonas {
  grupo: Group;
  limpar(): void;
  atualizar(vista: Pick<Vista, 'zonas'>, fracao: number, segundos: number, marcas: Marcas, efeitos: Efeitos): void;
}

/** As áreas que as habilidades deixam no chão: temporal de flechas e muralha de chamas. */
export function criarZonas(arte: Pick<Arte, 'chuva' | 'labaredas'>): DesenhoDasZonas {
  const flechas = new LoteDeSprites(arte.chuva, 160, { luz: 'propria' });
  const labaredas = new LoteDeSprites(arte.labaredas, 160, { luz: 'propria' });
  const grupo = new Group();
  grupo.add(flechas.malha, labaredas.malha);
  let caindo: FlechaCaindo[] = [];
  let relogio = 0;
  let sobra = 0;

  function chover({ x, z, raio, tempo, duracao }: ZonaNaFoto, segundos: number, marcas: Marcas): void {
    marcas.cerco(x, z, raio, relogio, COR_DO_TEMPORAL, 0.3);
    // Para um pouco antes do fim: a última flecha chega ao chão junto com o último dano
    if (tempo > duracao - DURACAO_DA_DESCIDA) return;
    for (sobra += segundos * FLECHAS_POR_SEGUNDO; sobra >= 1; sobra--) {
      const angulo = Math.random() * Math.PI * 2;
      const distancia = Math.sqrt(Math.random()) * raio;
      const torta = Math.floor(Math.random() * 3);
      caindo.push({ x: x + Math.sin(angulo) * distancia, z: z + Math.cos(angulo) * distancia, tempo: 0, torta });
    }
  }

  function queimar(zona: ZonaNaFoto, fracao: number, segundos: number, efeitos: Efeitos): void {
    const { dirX, dirZ, tempo, duracao } = zona;
    const x = zona.xAnterior + (zona.x - zona.xAnterior) * fracao;
    const z = zona.zAnterior + (zona.z - zona.zAnterior) * fracao;
    // Abre do meio para as pontas e fecha do mesmo jeito
    const aberta = zona.raio * Math.min(1, tempo / 0.2, (duracao - tempo) / 0.3);
    const metade = Math.floor(aberta / ESPACO_ENTRE_LABAREDAS);
    for (let i = -metade; i <= metade; i++) {
      const lado = i * ESPACO_ENTRE_LABAREDAS;
      // Duas fileiras desencontradas parecem uma parede só
      const recuo = i % 2 ? 0.3 : -0.3;
      const [px, pz] = [x + dirZ * lado + dirX * recuo, z - dirX * lado + dirZ * recuo];
      const tela = paraTela(px, pz);
      labaredas.por(tela.x, tela.y, quadroDe(arte.labaredas, 'alta', relogio * 15 + i * 2.6 + 60), tela.y);
      efeitos.faiscas(segundos * 7, px, pz, 1, 0.4);
    }
  }

  /** O fogo que a Esfera deixa: labaredas baixas espalhadas pelo círculo, sempre nos mesmos lugares. */
  function arder({ id, x, z, raio, tempo, duracao }: ZonaNaFoto, segundos: number, efeitos: Efeitos): void {
    const quantas = Math.round(9 * Math.min(1, (duracao - tempo) / 0.4));
    for (let i = 0; i < quantas; i++) {
      const angulo = i * 2.4 + id;
      const longe = raio * 0.85 * Math.sqrt((i + 0.5) / 9);
      const [px, pz] = [x + Math.sin(angulo) * longe, z + Math.cos(angulo) * longe];
      const tela = paraTela(px, pz);
      labaredas.por(tela.x, tela.y, quadroDe(arte.labaredas, 'alta', relogio * 13 + i * 2.6), tela.y);
      efeitos.faiscas(segundos * 3, px, pz, 0.6, 0.3);
    }
  }

  return {
    grupo,
    limpar: () => (caindo = []),
    atualizar(vista, fracao, segundos, marcas, efeitos) {
      relogio += segundos;
      flechas.limpar();
      labaredas.limpar();
      for (const zona of vista.zonas) {
        // As dos inimigos são avisos, e quem os desenha é `avisos.ts`
        if (ehAmeaca(zona.tipo)) continue;
        if (zona.tipo === 'temporal') chover(zona, segundos, marcas);
        else if (zona.tipo === 'rescaldo') arder(zona, segundos, efeitos);
        else queimar(zona, fracao, segundos, efeitos);
      }
      for (const flecha of caindo) {
        flecha.tempo += segundos;
        const altura = ALTURA_DA_NUVEM * Math.max(0, 1 - flecha.tempo / DURACAO_DA_DESCIDA);
        const { x, y } = paraTela(flecha.x, flecha.z);
        const quadro = altura > 0 ? quadroDe(arte.chuva, 'caindo') : quadroDe(arte.chuva, 'fincada', flecha.torta);
        flechas.por(x, y - altura * PIXELS_POR_METRO_DE_ALTURA, quadro, y);
      }
      caindo = caindo.filter((f) => f.tempo < DURACAO_DA_DESCIDA + DURACAO_FINCADA);
      flechas.enviar();
      labaredas.enviar();
    },
  };
}
