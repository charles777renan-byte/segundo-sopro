import { ENDERECO, PORTA } from '@segundo-sopro/rede';
import { ligar, PROGRESSO } from './servidor.ts';

await ligar(PORTA, PROGRESSO);
console.log(`Servidor do Segundo Sopro ligado em ${ENDERECO}:${PORTA}, só para este computador.`);
