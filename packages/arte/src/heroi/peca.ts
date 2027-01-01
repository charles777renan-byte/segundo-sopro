import type { Modelo } from '../modelo.ts';
import type { Esqueleto } from './esqueleto.ts';
import type { Pose } from './poses.ts';

/** Uma peça de roupa, ou uma parte do corpo, que se põe sozinha em cima do esqueleto. */
export type Vestir = (modelo: Modelo, corpo: Esqueleto, pose: Pose) => void;
