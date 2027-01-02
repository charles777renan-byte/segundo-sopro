import { gravar } from '../arvore/gerar.ts';
import { pintarPecas as pintarVelhas } from '../arvore/pecas.ts';
import { pintarMesa, pintarPecas } from './desenhos.ts';
import { TEMAS } from './medidas.ts';

// SAIDA=pasta node packages/arte/estudos/teia/gerar.ts, e depois montar.ts
for (const tema of TEMAS) {
  gravar(`mesa-${tema}`, pintarMesa(tema));
  gravar(`pecas-${tema}`, pintarPecas(tema));
}
for (const [nome, pano] of pintarVelhas()) if (nome === 'sinais') gravar(nome, pano);
