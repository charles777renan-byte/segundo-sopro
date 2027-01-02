import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { rolldown } from 'rolldown';

// Junta o código e as imagens em um arquivo só, que abre com dois cliques:
//   SAIDA=pasta node packages/arte/estudos/arvore/gerar.ts grande mesa ilhas pecas
//   SAIDA=pasta node packages/arte/estudos/arvore/montar.ts
const SAIDA = process.env['SAIDA']!;
const aqui = (nome: string) => fileURLToPath(new URL(nome, import.meta.url));
const pacote = await rolldown({ input: aqui('pagina.ts') });
const { output } = await pacote.generate({ format: 'esm' });
const imagens: Record<string, string> = {};
for (const nome of ['grande', 'mesa', 'ilhas', 'pecas-grande', 'pecas-mesa', 'pecas-ilhas', 'sinais', 'armas']) {
  imagens[nome] = `data:image/png;base64,${readFileSync(`${SAIDA}/${nome}.png`).toString('base64')}`;
}
imagens['jogo'] = `data:image/jpeg;base64,${readFileSync(aqui('jogo.jpg')).toString('base64')}`;
const html = readFileSync(aqui('pagina.html'), 'utf8')
  .replace('/*IMAGENS*/{}', () => JSON.stringify(imagens))
  .replace('/*CODIGO*/', () => output[0].code.replaceAll('</script', '<\\/script'));
writeFileSync(`${SAIDA}/index.html`, html);
console.log(`index.html, ${Math.round(html.length / 1024)} kB`);
