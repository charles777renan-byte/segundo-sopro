import { gravar } from '../arvore/gerar.ts';
import { pintarPecas as pintarVelhas } from '../arvore/pecas.ts';
import { pintarMesa, pintarPecas } from './desenhos.ts';

// SAIDA=pasta node packages/arte/estudos/teia/gerar.ts, e depois montar.ts
gravar('mesa', pintarMesa());
gravar('pecas', pintarPecas());
for (const [nome, pano] of pintarVelhas()) if (nome === 'sinais') gravar(nome, pano);
