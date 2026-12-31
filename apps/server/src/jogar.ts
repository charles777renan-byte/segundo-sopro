import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { PORTA } from '@segundo-sopro/rede';
import { ligar, PROGRESSO } from './servidor.ts';

// O servidor e a página em um processo só: fechar um fecha o outro, e nenhum fica esquecido ligado
try {
  const servidor = await ligar(PORTA, process.env['PROGRESSO'] ?? PROGRESSO);
  // Fechar a janela do terminal no X também guarda o que faltava, como o Ctrl+C
  process.once('SIGHUP', () => void servidor.gracefullyShutdown(true));
  const pagina = await createServer({ root: fileURLToPath(new URL('../../client', import.meta.url)) });
  await pagina.listen();
  pagina.printUrls();
  console.log('  O servidor do jogo está ligado, só para este computador. Para fechar: Ctrl+C\n');
} catch (erro) {
  console.error(`\nNão deu para abrir o jogo: ${erro instanceof Error ? erro.message : erro}`);
  console.error('Se ele já estiver aberto em outra janela, feche a outra primeiro.\n');
  process.exit(1);
}
