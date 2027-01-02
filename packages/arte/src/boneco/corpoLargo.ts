import type { Esqueleto } from '../heroi/esqueleto.ts';
import type { Vestir } from '../heroi/peca.ts';
import { Modelo, type Peca } from '../modelo.ts';
import { rumo, som, vez } from '../vetores.ts';
import type { Camada } from './camadas.ts';

// O corpo B é o mesmo desenho com ombros mais afastados e tudo um pouco mais grosso. As mãos não saem do
// lugar: armas e capas servem nos dois.

const OMBRO = 0.024;
const COTOVELO = 0.02;
const GROSSURA = 1.13;

function abrirOsBracos(c: Esqueleto): Esqueleto {
  const fora = (s: number, quanto: number) => rumo(c.peito, [s * quanto, 0, 0]);
  return {
    ...c,
    ombE: som(c.ombE, fora(1, OMBRO)),
    ombD: som(c.ombD, fora(-1, OMBRO)),
    cotE: som(c.cotE, fora(1, COTOVELO)),
    cotD: som(c.cotD, fora(-1, COTOVELO)),
  };
}

function engrossar(p: Peca): Peca {
  // Correias, botões e panos soltos ficam do mesmo tamanho; empurrar a correia já é trabalho do tronco
  if (p.forma === 'caixa') return p;
  if (p.forma === 'cone') {
    if (Math.max(p.ra, p.rb) < 0.03) return p;
    return { ...p, ra: p.ra * GROSSURA, rb: p.rb * GROSSURA, a2: p.l2 - ((p.ra - p.rb) * GROSSURA) ** 2, raio: p.raio * GROSSURA };
  }
  const [x, y, z] = p.raios;
  return { ...p, raios: [x * GROSSURA, y, z * (1 + (GROSSURA - 1) * 0.5)], raio: p.raio * GROSSURA };
}

const noLargo =
  (desenhar: Vestir): Vestir =>
  (m, c, pose) => {
    const fino = new Modelo();
    desenhar(fino, abrirOsBracos(c), pose);
    const antes = m.grupos.length;
    m.grupos.push(...fino.grupos);
    for (const p of fino.pecas) {
      const larga = engrossar(p);
      // O que é fino fica na superfície: anda para fora junto com o peito que engrossou
      const aFrente = larga === p && p.forma === 'cone' ? som(p.a, vez(c.peito.z, 0.008)) : undefined;
      m.pecas.push({ ...larga, ...(aFrente ? { a: aFrente } : {}), grupo: p.grupo + antes } as Peca);
    }
    m.carimbos.push(...fino.carimbos);
  };

export function alargar({ partes, ...resto }: Camada): Camada {
  return {
    ...resto,
    partes: Object.fromEntries(Object.entries(partes).map(([nome, p]) => [nome, { ...p, desenhar: noLargo(p.desenhar) }])),
  };
}
