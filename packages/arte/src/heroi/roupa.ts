import type { Equipamento, Linha, TipoDeArma } from '@segundo-sopro/sim';
import { Modelo } from '../modelo.ts';
import { botasDoArcanista, chapeuDoArcanista, tunicaDoArcanista } from './arcanista.ts';
import { arcoLongo, cajadoDeBrasa, espadaLonga } from './armas.ts';
import { botasDoCacador, capuzDoCacador, gibaoDoCacador } from './cacador.ts';
import { CABELO_INTEIRO, cabeca, cachecol, calca } from './corpo.ts';
import { montar, type Esqueleto } from './esqueleto.ts';
import { botasDoGuardiao, casacoDoGuardiao, testeiraDoGuardiao } from './guardiao.ts';
import type { Pose } from './poses.ts';

type Vestir = (modelo: Modelo, corpo: Esqueleto, pose: Pose) => void;

const BOTAS: Record<Linha, Vestir> = {
  guardiao: botasDoGuardiao,
  cacador: botasDoCacador,
  arcanista: botasDoArcanista,
};
const PEITOS: Record<Linha, Vestir> = {
  guardiao: casacoDoGuardiao,
  cacador: gibaoDoCacador,
  arcanista: tunicaDoArcanista,
};
const ELMOS: Record<Linha, { cabelo: typeof CABELO_INTEIRO; vestir: Vestir }> = {
  guardiao: { cabelo: CABELO_INTEIRO, vestir: testeiraDoGuardiao },
  cacador: { cabelo: ['franja', 'costeletas'], vestir: capuzDoCacador },
  arcanista: { cabelo: ['franja', 'costeletas', 'atras'], vestir: chapeuDoArcanista },
};
const ARMAS: Record<TipoDeArma, Vestir> = {
  espada: (m, corpo) => espadaLonga(m, corpo.arma),
  arco: (m, corpo, pose) => arcoLongo(m, corpo, pose),
  cajado: (m, corpo) => cajadoDeBrasa(m, corpo.arma),
};

/** "Você é o que veste": cada peça do equipamento desenha a parte dela. */
export function vestir({ arma, peito, elmo, botas }: Equipamento, pose: Pose): Modelo {
  const modelo = new Modelo();
  const corpo = montar(pose);
  calca(modelo, corpo);
  BOTAS[botas](modelo, corpo, pose);
  PEITOS[peito](modelo, corpo, pose);
  cachecol(modelo, corpo, pose);
  cabeca(modelo, corpo, pose, ELMOS[elmo].cabelo);
  ELMOS[elmo].vestir(modelo, corpo, pose);
  ARMAS[arma](modelo, corpo, pose);
  return modelo;
}
