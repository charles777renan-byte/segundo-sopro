import { ENDERECO, PORTA } from '@segundo-sopro/rede';
import { ligar } from './servidor.ts';

await ligar();
console.log(`Servidor do Segundo Sopro ligado em ${ENDERECO}:${PORTA}, só para este computador.`);
