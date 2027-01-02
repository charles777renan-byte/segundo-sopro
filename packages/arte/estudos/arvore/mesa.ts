import { ABERTAS, LIGACOES, REGIOES, type Regiao } from '@segundo-sopro/arvore';
import { desenharCoruja } from '../../src/interface/coruja.ts';
import { CORUJA } from '../../src/interface/medidas.ts';
import { METAIS, PEDRA } from '../../src/interface/pedra.ts';
import { acaso } from '../../src/material.ts';
import { nuvem, ruido } from '../../src/ruido.ts';
import { anguloDaRegiao, CENTROS, fechados, linhaEntre, lugaresDe, TAMANHOS } from './comum.ts';
import { entre, Pano, reduzir, tomDe, tons } from './pano.ts';
import { sinal, type Sinal } from './sinais.ts';

// A Mesa de Pedra: a mesma pedra e o mesmo bronze da barra de habilidades, em uma mesa redonda entalhada.
// O Sopro corre pelos sulcos. Ao lado, a lápide da arma na mão.

const BRONZE = METAIS.bronze;
const TINTAS: Record<Regiao, number[]> = {
  brasa: tons('#2b1d24 #43292c #643e38 #86584a #a87a62'),
  vendaval: tons('#2b2a2c #444238 #68634c #8d8664 #b3ab84'),
  raiz: tons('#1a2529 #27393a #3b5450 #557468 #7c9a84'),
  mare: tons('#1a1c27 #262a37 #353a49 #474d5d'), veu: tons('#1c1926 #292535 #393448 #4b455a'), alvor: tons('#211f29 #302d38 #43404b #575360'),
};
const EMBLEMAS: Record<Regiao, Sinal> = { brasa: 'fogo', vendaval: 'vento', raiz: 'folha', mare: 'gota', veu: 'olho', alvor: 'alvo' };
const RAIO = 490;

function sulco(pano: Pano, a: readonly [number, number], b: readonly [number, number], meia: number, aberto = true): void {
  for (const { x, y, d } of linhaEntre(a, b, meia + 2)) {
    const longe = Math.abs(d);
    if (longe > meia + 0.9) pano.ponto(x, y, aberto ? BRONZE[d < 0 ? 1 : 4]! : PEDRA[d < 0 ? 0 : 3]!);
    else if (longe > meia) pano.ponto(x, y, aberto ? BRONZE[d < 0 ? 0 : 3]! : PEDRA[1]!);
    else pano.ponto(x, y, aberto ? (d < 0 ? 0x07090d : 0x111820) : 0x15131b);
  }
}

export function pintarMesa(): Pano {
  const { largura, altura } = TAMANHOS.mesa;
  const pano = new Pano(largura, altura);
  const [cx, cy] = CENTROS.mesa.tronco;
  // O chão da sala: lajes escuras, com a luz da mesa por cima
  pano.pintar((x, y) => {
    const fila = Math.floor(y / 62);
    const [lx, ly] = [(x + (fila % 2) * 58) % 116, y % 62];
    const laje = acaso(Math.floor((x + (fila % 2) * 58) / 116), fila, 3);
    const luz = Math.max(0, 1 - Math.hypot(x - cx, y - cy) / 1000);
    if (lx < 2 || ly < 2) return 0x0a0910;
    return tomDe(tons('#0f0d16 #171420 #201c2b #2b2637 #383146'), 0.1 + luz * 0.34 + laje * 0.16 + (ruido(x / 7, y / 6, 5) - 0.5) * 0.26 + (lx < 4 || ly < 4 ? 0.13 : 0), x, y);
  });
  // Sombra e espessura da mesa
  pano.pintar((x, y, antes) => {
    const d = Math.hypot(x - cx - 8, y - cy - 30);
    return d < RAIO + 26 ? entre(antes, 0x040308, d < RAIO + 14 ? 0.85 : 0.5) : undefined;
  });
  pano.pintar((x, y) => {
    const [u, v] = [x + 0.5 - cx, y + 0.5 - cy];
    const r = Math.hypot(u, v);
    if (r > RAIO) {
      if (Math.hypot(u, v - 20) <= RAIO && v > 0) return tomDe(PEDRA.slice(0, 4), 0.36 - (v - Math.sqrt(Math.max(0, RAIO ** 2 - u * u))) / 60 + ruido(x / 9, y / 4, 6) * 0.3, x, y);
      return undefined;
    }
    const a = Math.atan2(v, u);
    const luz = (-u - v * 1.3) / r / 1.64;
    // O aro de bronze, com rebites
    if (r > RAIO - 22) {
      const f = RAIO - r;
      if (f < 1.5 || f > 20.5) return BRONZE[0];
      const volta = ((a / (Math.PI * 2)) * 72 + 72) % 1;
      const rebite = Math.hypot((volta - 0.5) * 42, f - 11);
      if (rebite < 4.2) return BRONZE[rebite > 3.2 ? 0 : u + v < 0 || volta < 0.5 ? 5 : 3];
      const relevo = f < 4 ? 0.3 : f > 18 ? -0.3 : 0;
      return tomDe(BRONZE.slice(1, 5), 0.42 + luz * 0.34 + relevo + (ruido(a * 40, r / 4, 8) - 0.5) * 0.22, x, y);
    }
    if (r > RAIO - 27) return PEDRA[r > RAIO - 24 ? 0 : 3];
    // Seis fatias
    let regiao: Regiao = 'brasa';
    let perto = 9;
    for (const qual of REGIOES) {
      const d = Math.abs(Math.atan2(Math.sin(a - anguloDaRegiao('mesa', qual)), Math.cos(a - anguloDaRegiao('mesa', qual))));
      if (d < perto) [perto, regiao] = [d, qual];
    }
    const daBorda = (Math.PI / 6 - perto) * r;
    if (r > 46 && daBorda < 2.5) return daBorda < 1 ? 0x0b0a10 : PEDRA[1];
    const aberta = (ABERTAS as readonly Regiao[]).includes(regiao);
    const grao = nuvem(x / 34, y / 30, 21 + REGIOES.indexOf(regiao)) * 0.55 + ruido(x / 3, y / 3, 27) * 0.2 + acaso(x >> 1, y >> 1, 28) * 0.1;
    const rachada = Math.abs(ruido(x / 120, y / 120, 31) + (ruido(x / 14, y / 14, 32) - 0.5) * 0.12 - 0.5) < (aberta ? 0.0022 : 0.006);
    if (rachada) return 0x100e16;
    return tomDe(TINTAS[regiao], 0.14 + grao * 0.72 + luz * 0.1 + Math.max(0, 1 - r / 500) * 0.12 + (daBorda < 5 ? 0.12 : 0), x, y);
  }, [cx - RAIO - 2, cy - RAIO - 2, cx + RAIO + 2, cy + RAIO + 24]);
  // Um anel de runas no meio do caminho de cada fatia, e o emblema dela
  for (const raio of [128, 276]) {
    pano.pintar((x, y, antes) => {
      const f = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) - raio;
      return Math.abs(f) < 1.2 ? entre(antes, f < 0 ? 0x08070c : 0xe8d8b8, f < 0 ? 0.55 : 0.2) : undefined;
    }, [cx - 300, cy - 300, cx + 300, cy + 300]);
  }
  // Um medalhão no aro para cada corrente
  for (const regiao of REGIOES) {
    const a = anguloDaRegiao('mesa', regiao);
    const aberta = (ABERTAS as readonly Regiao[]).includes(regiao);
    const metal = aberta ? BRONZE : METAIS.ferro;
    const [mx, my] = [Math.round(cx + Math.cos(a) * (RAIO - 10)), Math.round(cy + Math.sin(a) * (RAIO - 10))];
    pano.pintar((x, y) => {
      const [u, v] = [x + 0.5 - mx, y + 0.5 - my];
      const d = Math.hypot(u, v);
      if (d > 27) return undefined;
      if (d > 25.5 || (d < 21 && d > 19.5)) return metal[0];
      if (d >= 21) return metal[u + v < 0 ? 4 : 2];
      return tomDe(TINTAS[regiao], 0.3 - (u + v) / 90 + ruido(x / 5, y / 5, 61) * 0.2, x, y);
    }, [mx - 28, my - 28, mx + 28, my + 28]);
    sinal(EMBLEMAS[regiao]).forEach((n, i) => {
      if (!n) return;
      const cor = aberta ? [0, 0xcf9a45, 0xfffbe0][n]! : [0, 0x565464, 0x8f8b97][n]!;
      for (const [p, q] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) pano.ponto(mx - 12 + (i % 12) * 2 + p, my - 12 + Math.floor(i / 12) * 2 + q, cor);
    });
  }

  // A lápide da arma
  const [gx, gy] = CENTROS.mesa.galho;
  const [x0, x1, y0, y1] = [gx - 218, gx + 218, 118, gy + 74];
  const noTopo = (x: number) => y0 + ((x - gx) / 218) ** 2 * 64;
  pano.pintar((x, y, antes) => (x > x0 + 10 && x < x1 + 18 && y > noTopo(Math.min(x1, x - 8)) + 24 && y < y1 + 30 ? entre(antes, 0x040308, 0.75) : undefined));
  pano.pintar((x, y) => {
    if (x < x0 || x > x1 || y < noTopo(x)) return undefined;
    if (y > y1) return y < y1 + 20 ? tomDe(PEDRA.slice(0, 4), 0.5 - (y - y1) / 50 + ruido(x / 9, y / 4, 6) * 0.25, x, y) : undefined;
    const f = Math.min(x - x0, x1 - x, y1 - y, (y - noTopo(x)) * 0.9);
    const naLuz = x - x0 < 9 || y - noTopo(x) < 9;
    if (f < 1.5) return BRONZE[0];
    if (f < 8) return tomDe(BRONZE.slice(1, 5), naLuz ? 0.68 : 0.32, x, y);
    if (f < 9.5) return BRONZE[0];
    if (f < 12) return PEDRA[naLuz ? 1 : 4];
    const grao = nuvem(x / 30, y / 24, 51) * 0.6 + ruido(x / 3, y / 3, 52) * 0.25;
    if (Math.abs(ruido(x / 130, y / 130, 53) + (ruido(x / 14, y / 14, 54) - 0.5) * 0.12 - 0.5) < 0.002) return 0x100e16;
    return tomDe(tons('#1c2130 #2a3146 #3a435d #4e5976 #6a7591'), 0.12 + grao * 0.7, x, y);
  }, [x0, y0, x1 + 1, y1 + 21]);
  for (const s of [-1, 1]) {
    pano.pintar((x, y, antes) => (Math.abs(x - gx - s * 68) < 1 && y > 262 && y < gy - 126 ? entre(antes, x > gx + s * 68 ? 0xffffff : 0, 0.3) : undefined), [x0, 240, x1, gy]);
  }
  const area = { ...CORUJA, ancoraX: CORUJA.largura / 2, ancoraY: CORUJA.altura };
  pano.colar(desenharCoruja('esquerda'), area, x0 + 20, 176);
  pano.colar(desenharCoruja('direita'), area, x1 - 20, 176);

  const lugares = lugaresDe('mesa');
  for (const [a, b] of LIGACOES) if (!/^(arco|cajado)/.test(a)) sulco(pano, lugares.get(a)!, lugares.get(b)!, 3);
  // Os sulcos das fechadas: gastos, sem bronze
  const meus = new Map(fechados('mesa').map(({ id, lugar }) => [id, lugar]));
  for (const regiao of ['mare', 'veu', 'alvor']) {
    for (const [a, b] of LIGACOES) {
      const [de, para] = [meus.get(a.replace('brasa', regiao)) ?? (a === 'tronco.comeco' ? CENTROS.mesa.tronco : undefined), meus.get(b.replace('brasa', regiao))];
      if (a.startsWith('tronco') && b.includes('brasa') && de && para) sulco(pano, de, para, 2, false);
    }
  }
  for (const { lugar: [x, y], tipo } of fechados('mesa')) {
    const r = { broto: 7, fruto: 13, juramento: 18, final: 16 }[tipo];
    pano.pintar((a, b) => {
      const d = Math.hypot(a + 0.5 - x, b + 0.5 - y);
      return d > r ? undefined : d > r - 2 ? PEDRA[a + b < x + y ? 0 : 3] : tomDe(PEDRA.slice(0, 3), 0.3 + ruido(a / 4, b / 4, 71) * 0.5, a, b);
    }, [x - r, y - r, x + r + 1, y + r + 1]);
  }
  // Hera velha por cima das fechadas: ali ainda não se mexe
  const HERA = tons('#10161a #1a2726 #273a33 #395342 #547356');
  for (const [i, regiao] of (['mare', 'veu', 'alvor'] as const).entries()) {
    for (let fio = 0; fio < 9; fio++) {
      let a = anguloDaRegiao('mesa', regiao) + (fio / 8 - 0.5) * 0.98;
      let r = RAIO - 22;
      const ate = 210 + acaso(fio, i, 81) * 170;
      for (let n = 0; r > ate; n++) {
        const [x, y] = [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
        pano.pintar((p, q) => (Math.hypot(p + 0.5 - x, q + 0.5 - y) < 1.8 ? HERA[1] : undefined), [x - 3, y - 3, x + 3, y + 3]);
        if (n % 3 === 0) {
          const [fx, fy, t] = [x + (acaso(n, fio, 82) - 0.5) * 20, y + (acaso(n, fio, 83) - 0.5) * 16, 4 + acaso(n, fio, 84) * 4];
          pano.pintar((p, q) => {
            const d = Math.hypot((p - fx) / t, (q - fy) / (t * 0.75));
            return d > 1 ? undefined : d > 0.72 ? HERA[0] : HERA[p - fx + (q - fy) < -0.5 ? 4 : 3 - (n % 2)];
          }, [fx - t - 1, fy - t, fx + t + 1, fy + t]);
        }
        a += (ruido(n / 9, fio, 85 + i) - 0.5) * 0.045;
        r -= 4;
      }
    }
  }
  return reduzir(pano);
}
