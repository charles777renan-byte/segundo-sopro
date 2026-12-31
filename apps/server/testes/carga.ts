// Prova de carga: dois jogadores simulados na mesma luta com 150 inimigos, em um servidor só dela.
// Rodar com: npm run carga
import { monitorEventLoopDelay } from 'node:perf_hooks';
import { MENSAGEM } from '@segundo-sopro/rede';
import { ligar } from '../src/servidor.ts';
import { entrarSimulado } from './simulado.ts';

const PORTA_DA_CARGA = 25671;
const SEGUNDOS = 30;
const esperar = (ms: number) => new Promise((pronto) => setTimeout(pronto, ms));

const servidor = await ligar(PORTA_DA_CARGA);
const a = await entrarSimulado({ porta: PORTA_DA_CARGA, conjunto: 1 });
a.sala.send(MENSAGEM.recomecar, 150);
const b = await entrarSimulado({ porta: PORTA_DA_CARGA, conjunto: 3 });
await esperar(6000);

const demora = monitorEventLoopDelay({ resolution: 1 });
demora.enable();
const gasto = process.cpuUsage();
const [passo, fotos, inicio] = [a.foto!.passo, b.fotos, performance.now()];
let vistos = 0;
for (let i = 0; i < SEGUNDOS; i++) {
  await esperar(1000);
  vistos += a.foto!.inimigos.length;
}
const segundos = (performance.now() - inicio) / 1000;
const { user, system } = process.cpuUsage(gasto);
console.log({
  jogadoresNaLuta: a.foto!.jogadores.length,
  inimigosEmMedia: Math.round(vistos / SEGUNDOS),
  passosPorSegundo: +((a.foto!.passo - passo) / segundos).toFixed(1),
  fotosPorSegundoDoSegundoJogador: +((b.fotos - fotos) / segundos).toFixed(1),
  abatidos: a.foto!.abatidos,
  // Inclui os dois jogadores simulados, que rodam no mesmo processo
  processador: `${Math.round(((user + system) / 1e6 / segundos) * 100)}% de um núcleo`,
  maiorTravada: `${(demora.max / 1e6).toFixed(1)} ms`,
});
await Promise.all([a.sair(), b.sair()]);
await servidor.gracefullyShutdown(false);
process.exit(0);
