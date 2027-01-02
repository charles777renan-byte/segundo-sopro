import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { rolldown } from 'rolldown';

// Junta o código e as imagens em um arquivo só: SAIDA=pasta node packages/arte/estudos/teia/montar.ts
const SAIDA = process.env['SAIDA']!;
const aqui = (nome: string) => fileURLToPath(new URL(nome, import.meta.url));
const { output } = await (await rolldown({ input: aqui('pagina.ts') })).generate({ format: 'esm' });
const imagens = Object.fromEntries(['mesa', 'pecas', 'sinais'].map((nome) => [nome, `data:image/png;base64,${readFileSync(`${SAIDA}/${nome}.png`).toString('base64')}`]));
const html = readFileSync(aqui('pagina.html'), 'utf8')
  .replace('/*IMAGENS*/{}', () => JSON.stringify(imagens))
  .replace('/*CODIGO*/', () => output[0].code.replaceAll('</script', '<\\/script'));
writeFileSync(`${SAIDA}/index.html`, html);
console.log(`index.html, ${Math.round(html.length / 1024)} kB`);
