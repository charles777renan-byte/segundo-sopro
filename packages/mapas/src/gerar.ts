import { cabe, sortear, type Arena, type TipoDeObstaculo } from '@segundo-sopro/sim';
import { blocos, type Retangulo } from './blocos.ts';
import { chegadas, codificar, type Grade } from './grade.ts';
import { CENAS, OBJETOS } from './objetos.ts';
import { RUIDO } from './ruido.ts';
import { BEIRADA, TERRENOS, type MapaPronto, type Objeto, type Planta, type Terreno, type TipoDeColeta } from './tipos.ts';

const LADO_DO_MATO = 2;
/** Faixa de mato em volta do mapa inteiro. */
const CERCO = 7;
const RAIO_DO_PORTAL = 5;
const RAIO_DO_PONTO = 5;
/** Folga em volta de cada objeto, para ninguém ficar preso entre dois. */
const ENTRE_OBJETOS = 1.25;
const CORPO = 0.5;

/** Transforma a planta em mapa pronto. A mesma planta dá sempre o mesmo mapa. */
export function gerarMapa(planta: Planta): MapaPronto {
  const { largura, fundo } = planta;
  const sorte = { semente: planta.semente };
  const acaso = () => sortear(sorte);
  const entre = (de: number, ate: number) => de + acaso() * (ate - de);
  const um = <T>(lista: readonly T[]): T => lista[Math.floor(acaso() * lista.length)]!;
  const ruido = RUIDO(planta.semente);

  // --- O chão -----------------------------------------------------------------------------------
  const chao: Grade = { colunas: largura, linhas: fundo, casas: new Uint8Array(largura * fundo) };
  const numero = (terreno: Terreno) => TERRENOS.indexOf(terreno);
  const em = (x: number, z: number): Terreno => TERRENOS[chao.casas[limitar(z, fundo) * largura + limitar(x, largura)]!]!;
  const pintar = (terreno: Terreno, dentro: (x: number, z: number) => boolean) => {
    const n = numero(terreno);
    for (let z = 0; z < fundo; z++) for (let x = 0; x < largura; x++) if (dentro(x + 0.5, z + 0.5)) chao.casas[z * largura + x] = n;
  };
  const tremer = (x: number, z: number) => (ruido(x / 3.1, z / 3.1) - 0.5) * 1.6;

  pintar(planta.chao, () => true);
  planta.manchas?.forEach(({ terreno, tamanho, parte }, i) =>
    pintar(terreno, (x, z) => ruido(x / tamanho + 40 * i + 7, z / tamanho - 23 * i) > 1 - parte));

  const caminhos = planta.caminhos.map((caminho) => ({ ...caminho, longe: distanciaAoCaminho(caminho.pontos) }));
  // Quem ficou longe de todos os caminhos ganha uma trilha até o mais perto
  for (const { x, z, raio = RAIO_DO_PONTO } of [...planta.pontos, ...planta.acampamentos]) {
    const perto = pontoMaisPerto(planta.caminhos.map(({ pontos }) => pontos), x, z);
    if (!perto || Math.hypot(perto[0] - x, perto[1] - z) < raio) continue;
    const pontos = [[x, z], perto] as const;
    caminhos.push({ largura: 2.6, terreno: planta.casario ? 'calcada' : planta.chao, pontos: [...pontos], longe: distanciaAoCaminho(pontos) });
  }
  /** Metros até o que precisa ficar aberto. Negativo é dentro. */
  const aberto = [
    ...caminhos.map(({ largura: l, longe }) => (x: number, z: number) => longe(x, z) - l / 2),
    ...(planta.clareiras ?? []).map(redondo),
    ...planta.acampamentos.map(({ x, z, raio }) => redondo({ x, z, raio: raio + 2.5 })),
    ...planta.pontos.map(({ x, z, raio = RAIO_DO_PONTO }) => redondo({ x, z, raio })),
    ...planta.portais.map(({ x, z }) => redondo({ x, z, raio: RAIO_DO_PORTAL })),
    ...planta.moradores.map(({ x, z }) => redondo({ x, z, raio: 3 })),
  ];
  const ateOAberto = (x: number, z: number) => Math.min(...aberto.map((longe) => longe(x, z)));

  const obstaculos: MapaPronto['obstaculos'] = [];
  const objetos: Objeto[] = [];
  const tipos: string[] = [];
  const ocupados: Retangulo[] = [];
  const bloquear = (tipo: TipoDeObstaculo, { x, z, largura: l, fundo: f }: Retangulo) =>
    obstaculos.push([tipo, redondar(x - largura / 2), redondar(z - fundo / 2), redondar(l / 2), redondar(f / 2)]);

  function por(tipo: string, x: number, z: number, quadro?: number): void {
    const ficha = OBJETOS[tipo];
    if (!ficha) throw new Error(`${planta.id}: não existe o objeto "${tipo}"`);
    if (!tipos.includes(tipo)) tipos.push(tipo);
    const qual = ficha.mexe || ficha.predio ? 0 : (quadro ?? Math.floor(acaso() * ficha.quadros));
    objetos.push([tipos.indexOf(tipo), qual, redondar(x - largura / 2), redondar(z - fundo / 2)]);
    if (ficha.largura === 0) return;
    const lugar = { x, z, largura: ficha.largura, fundo: ficha.fundo };
    ocupados.push(lugar);
    if (x > 0 && z > 0 && x < largura && z < fundo) bloquear(ficha.obstaculo, lugar);
  }
  const livre = (tipo: string, x: number, z: number, folga = ENTRE_OBJETOS): boolean => {
    const { largura: l, fundo: f } = OBJETOS[tipo]!;
    return !ocupados.some((o) => Math.abs(o.x - x) < (o.largura + l) / 2 + folga && Math.abs(o.z - z) < (o.fundo + f) / 2 + folga);
  };

  // --- O mato, em blocos ------------------------------------------------------------------------
  const colunasDoMato = Math.ceil(largura / LADO_DO_MATO);
  const linhasDoMato = Math.ceil(fundo / LADO_DO_MATO);
  const mato = new Uint8Array(colunasDoMato * linhasDoMato);
  if (planta.mato) {
    const { tipo, tamanho, parte } = planta.mato;
    for (let l = 0; l < linhasDoMato; l++) {
      for (let c = 0; c < colunasDoMato; c++) {
        const [x, z] = [(c + 0.5) * LADO_DO_MATO, (l + 0.5) * LADO_DO_MATO];
        const daBeirada = Math.min(x, z, largura - x, fundo - z);
        const fechado = daBeirada < CERCO || ruido(x / tamanho, z / tamanho) > 1 - parte;
        if (fechado && ateOAberto(x, z) + tremer(x, z) > LADO_DO_MATO * 0.75) mato[l * colunasDoMato + c] = 1;
      }
    }
    tirarSozinhos(mato, colunasDoMato, linhasDoMato);
    pintar(tipo, (x, z) => mato[Math.floor(z / LADO_DO_MATO) * colunasDoMato + Math.floor(x / LADO_DO_MATO)] === 1);
  }
  const noMato = (x: number, z: number) =>
    x < 0 || z < 0 || x >= largura || z >= fundo
      ? planta.mato !== undefined
      : mato[Math.floor(z / LADO_DO_MATO) * colunasDoMato + Math.floor(x / LADO_DO_MATO)] === 1;

  // --- Caminhos, clareiras e rios por cima ------------------------------------------------------
  for (const { x, z, raio, terreno } of planta.clareiras ?? []) pintar(terreno, (a, b) => Math.hypot(a - x, b - z) + tremer(a, b) < raio);
  const pisos = new Set<Terreno>(['calcada', 'praca', 'tabua']);
  for (const { largura: l, terreno, longe } of caminhos) {
    pintar(terreno, (x, z) => longe(x, z) + (pisos.has(terreno) ? 0 : tremer(x, z) * 0.7) < l / 2);
  }
  for (const { largura: l, pontos, pontes } of planta.rios ?? []) {
    const longe = distanciaAoCaminho(pontos);
    const naPonte = (x: number, z: number) => pontes.some((p) => Math.abs(x - p.x) < p.largura / 2 && Math.abs(z - p.z) < p.fundo / 2);
    pintar('lama', (x, z) => em(Math.floor(x), Math.floor(z)) !== 'tabua' && longe(x, z) + tremer(x, z) * 0.5 < l / 2 + 1.2);
    pintar('agua', (x, z) => longe(x, z) + tremer(x, z) * 0.5 < l / 2);
    pintar('tabua', naPonte);
  }

  // --- O que foi posto à mão --------------------------------------------------------------------
  for (const { tipo, x, z, quadro } of planta.objetos) por(tipo, x, z, quadro);
  for (const { tipo, de: [x0, z0], ate: [x1, z1] } of planta.muros ?? []) {
    const aoLongoDeX = z0 === z1;
    const metros = Math.round(Math.abs(aoLongoDeX ? x1 - x0 : z1 - z0));
    const grossura = { muralha: 1, cerca: 0.3, muro: 0.8 }[tipo];
    for (let m = 0; m < metros; m++) {
      const [x, z] = aoLongoDeX ? [Math.min(x0, x1) + m + 0.5, z0] : [x0, Math.min(z0, z1) + m + 0.5];
      por(`${tipo}${aoLongoDeX ? 'X' : 'Z'}`, x, z);
    }
    const inteiro = { x: (x0 + x1) / 2, z: (z0 + z1) / 2, largura: aoLongoDeX ? metros : grossura, fundo: aoLongoDeX ? grossura : metros };
    bloquear(tipo === 'cerca' ? 'cerca' : 'parede', inteiro);
    ocupados.push(inteiro);
  }
  for (const { x, z, eixo, fechado } of planta.portais) por(`portal${fechado ? 'Fechado' : ''}${eixo === 'z' ? 'Z' : ''}`, x, z);
  for (const { tipo, x, z } of planta.pontos) if (tipo === 'fenda') por('fenda', x, z);
  for (const { x, z, cena } of planta.acampamentos) for (const [tipo, dx, dz] of CENAS[cena ?? ''] ?? []) por(tipo, x + dx, z + dz);

  // --- Casas ao longo das ruas ------------------------------------------------------------------
  const reservado = [
    ...planta.pontos.map(({ x, z, raio = RAIO_DO_PONTO }) => redondo({ x, z, raio })),
    ...planta.portais.map(({ x, z }) => redondo({ x, z, raio: RAIO_DO_PORTAL + 1 })),
    ...planta.moradores.map(({ x, z }) => redondo({ x, z, raio: 2 })),
    ...caminhos.map(({ largura: l, longe }) => (x: number, z: number) => longe(x, z) - l / 2),
  ];
  const ateOReservado = (x: number, z: number) => Math.min(...reservado.map((longe) => longe(x, z)));
  const dentroDosMuros = (x: number, z: number, folga: number) =>
    x > CERCO + 1 + folga && z > CERCO + 1 + folga && x < largura - CERCO - 1 - folga && z < fundo - CERCO - 1 - folga;
  if (planta.casario) {
    const { casas, enfeites } = planta.casario;
    for (const { largura: l, pontos } of caminhos) {
      for (let i = 1; i < pontos.length; i++) {
        const [[ax, az], [bx, bz]] = [pontos[i - 1]!, pontos[i]!];
        const comprido = Math.hypot(bx - ax, bz - az);
        const [dx, dz] = [(bx - ax) / comprido, (bz - az) / comprido];
        for (const lado of [-1, 1]) {
          for (let m = 2; m < comprido - 2; m += 1.5) {
            const casa = um(casas);
            const ficha = OBJETOS[casa]!;
            const recuo = l / 2 + (Math.abs(dz) * ficha.largura + Math.abs(dx) * ficha.fundo) / 2 + entre(0.8, 1.6);
            const [x, z] = [meio(ax + dx * m - dz * lado * recuo), meio(az + dz * m + dx * lado * recuo)];
            const cantos = [-1, 0, 1].flatMap((a) => [-1, 0, 1].map((b) => ateOReservado(x + (a * ficha.largura) / 2, z + (b * ficha.fundo) / 2)));
            if (Math.min(...cantos) < 0.6 || !livre(casa, x, z, 1.7) || !dentroDosMuros(x, z, 4.5)) continue;
            por(casa, x, z);
            for (let e = 0; e < 2; e++) {
              const enfeite = um(enfeites);
              // Do lado da porta, encostado na parede
              const [ex, ez] = acaso() < 0.5
                ? [x + ficha.largura / 2 + 0.8, z + entre(-0.4, 0.4) * ficha.fundo]
                : [x + entre(-0.4, 0.4) * ficha.largura, z + ficha.fundo / 2 + 0.8];
              const { largura: el, fundo: ef } = OBJETOS[enfeite]!;
              const naParede = { x: ex, z: ez };
              const folgado = !ocupados.some((o) => (o.x !== x || o.z !== z) && Math.abs(o.x - ex) < (o.largura + el) / 2 + 1.1 && Math.abs(o.z - ez) < (o.fundo + ef) / 2 + 1.1);
              if (folgado && ateOReservado(ex, ez) > 0.7) por(enfeite, naParede.x, naParede.z);
            }
          }
        }
      }
    }
  }

  // --- Cenas pelo caminho -----------------------------------------------------------------------
  const marcos = [...planta.acampamentos, ...planta.pontos, ...planta.portais].map(({ x, z }) => ({ x, z }));
  if (planta.cenas) {
    const { nomes, distancia } = planta.cenas;
    let ultima = '';
    for (let tentativa = 0; tentativa < 2500; tentativa++) {
      const [x, z] = [entre(16, largura - 16), entre(16, fundo - 16)];
      const perto = ateOAberto(x, z);
      if (perto < 2.2 || perto > 7 || marcos.some((m) => Math.hypot(m.x - x, m.z - z) < distancia)) continue;
      if (em(Math.floor(x), Math.floor(z)) === 'agua') continue;
      const nome = um(nomes.filter((n) => n !== ultima));
      const cena = CENAS[nome]!;
      if (!cena.every(([tipo, dx, dz]) => livre(tipo, x + dx, z + dz))) continue;
      ultima = nome;
      marcos.push({ x, z });
      // A cena abre o seu lugar no mato e liga com o caminho
      abrirNoMato(x, z, 4.5);
      for (const [tipo, dx, dz] of cena) por(tipo, x + dx, z + dz);
    }
  }
  function abrirNoMato(x: number, z: number, raio: number): void {
    for (let l = 0; l < linhasDoMato; l++) {
      for (let c = 0; c < colunasDoMato; c++) {
        if (Math.hypot((c + 0.5) * LADO_DO_MATO - x, (l + 0.5) * LADO_DO_MATO - z) >= raio || !mato[l * colunasDoMato + c]) continue;
        mato[l * colunasDoMato + c] = 0;
        const n = numero(planta.chao);
        for (let a = 0; a < LADO_DO_MATO; a++) {
          for (let b = 0; b < LADO_DO_MATO; b++) {
            const [cx, cz] = [c * LADO_DO_MATO + b, l * LADO_DO_MATO + a];
            if (cx < largura && cz < fundo) chao.casas[cz * largura + cx] = n;
          }
        }
      }
    }
  }

  // --- Árvores do mato e objetos soltos ---------------------------------------------------------
  const { arvores } = planta.mato ?? {};
  if (arvores) {
    const passo = 2.3;
    for (let z = -BEIRADA; z < fundo + BEIRADA; z += passo) {
      for (let x = -BEIRADA; x < largura + BEIRADA; x += passo) {
        const [ax, az] = [x + entre(0, 1.3), z + entre(0, 1.3)];
        if (!noMato(ax, az)) continue;
        // Só o desenho: quem para o corpo é o bloco de mato
        const tipo = um(arvores);
        if (!tipos.includes(tipo)) tipos.push(tipo);
        objetos.push([tipos.indexOf(tipo), Math.floor(acaso() * OBJETOS[tipo]!.quadros), redondar(ax - largura / 2), redondar(az - fundo / 2)]);
      }
    }
  }
  for (const { objetos: lista, cada } of planta.solto ?? []) {
    const quantos = Math.round(((largura + 2 * BEIRADA) * (fundo + 2 * BEIRADA)) / cada);
    for (let i = 0; i < quantos; i++) {
      const [x, z] = [entre(-BEIRADA, largura + BEIRADA), entre(-BEIRADA, fundo + BEIRADA)];
      const tipo = um(lista);
      const dentro = x > 0 && z > 0 && x < largura && z < fundo;
      if (noMato(x, z) || ateOAberto(x, z) < 1.2 || !livre(tipo, x, z, OBJETOS[tipo]!.largura ? ENTRE_OBJETOS : 0.2)) continue;
      if (dentro && (['agua', 'calcada', 'praca', 'tabua'] as Terreno[]).includes(em(Math.floor(x), Math.floor(z)))) continue;
      por(tipo, x, z);
    }
  }

  // --- O que para o corpo -----------------------------------------------------------------------
  for (const r of blocos(mato, colunasDoMato, linhasDoMato, (v) => v === 1)) {
    const x1 = Math.min(largura, (r.x + r.largura) * LADO_DO_MATO);
    const z1 = Math.min(fundo, (r.z + r.fundo) * LADO_DO_MATO);
    const [x0, z0] = [r.x * LADO_DO_MATO, r.z * LADO_DO_MATO];
    bloquear(planta.mato!.tipo === 'trigal' ? 'trigo' : 'objeto', { x: (x0 + x1) / 2, z: (z0 + z1) / 2, largura: x1 - x0, fundo: z1 - z0 });
  }
  const agua = numero('agua');
  for (const r of blocos(chao.casas, largura, fundo, (v) => v === agua)) {
    bloquear('agua', { x: r.x + r.largura / 2, z: r.z + r.fundo / 2, largura: r.largura, fundo: r.fundo });
  }

  const arena: Arena = {
    meiaLargura: largura / 2,
    meiaProfundidade: fundo / 2,
    obstaculos: obstaculos.map(([tipo, x, z, meiaLargura, meiaProfundidade]) => ({ tipo: tipo as TipoDeObstaculo, x, z, meiaLargura, meiaProfundidade })),
  };

  // --- Coletas, só onde se chega a pé -----------------------------------------------------------
  const portais = planta.portais.map(({ para, x, z, eixo, fechado = false }) => {
    const paraDentro = eixo === 'z' ? { x: x < largura / 2 ? 3.6 : -3.6, z: 0 } : { x: 0, z: z < fundo / 2 ? 3.6 : -3.6 };
    return {
      para, eixo, fechado, x: redondar(x - largura / 2), z: redondar(z - fundo / 2),
      chegadaX: redondar(x + paraDentro.x - largura / 2), chegadaZ: redondar(z + paraDentro.z - fundo / 2),
    };
  });
  const { chega } = chegadas(arena, portais[0]!.chegadaX, portais[0]!.chegadaZ);
  const coletas: MapaPronto['coletas'] = [];
  for (const [tipo, quantos] of Object.entries(planta.coletas) as [TipoDeColeta, number][]) {
    let faltam = quantos;
    for (let tentativa = 0; tentativa < 20000 && faltam > 0; tentativa++) {
      const [x, z] = [redondar(entre(14, largura - 14) - largura / 2), redondar(entre(14, fundo - 14) - fundo / 2)];
      if (!cabe({ arena }, x, z, CORPO + 0.8) || !chega(x, z)) continue;
      const daqui = { x: x + largura / 2, z: z + fundo / 2 };
      if (caminhos.some(({ largura: l, longe }) => longe(daqui.x, daqui.z) < l / 2 + 1)) continue;
      if (planta.portais.some((p) => Math.hypot(p.x - daqui.x, p.z - daqui.z) < 12)) continue;
      if (coletas.some((c) => Math.hypot(c.x - x, c.z - z) < 16)) continue;
      coletas.push({ tipo, x, z });
      faltam--;
    }
    if (faltam > 0) throw new Error(`${planta.id}: não achei lugar para ${faltam} de ${tipo}`);
  }

  const noCentro = <T extends { x: number; z: number }>(coisa: T): T => ({ ...coisa, x: redondar(coisa.x - largura / 2), z: redondar(coisa.z - fundo / 2) });
  return {
    id: planta.id,
    nome: planta.nome,
    nivel: planta.nivel,
    seguro: planta.seguro ?? false,
    largura,
    fundo,
    chao: codificar(chao.casas),
    fora: planta.mato?.tipo ?? planta.chao,
    tipos,
    objetos,
    obstaculos,
    portais,
    pontos: planta.pontos.map(({ id, nome, x, z, tipo }) => noCentro({ id, nome, x, z, tipo })),
    acampamentos: planta.acampamentos.map(({ id, nome, x, z, raio, inimigos, elites = 0, tipoDoElite }) =>
      noCentro({ id, nome, x, z, raio, inimigos, elites, ...(tipoDoElite ? { tipoDoElite } : {}) })),
    coletas,
    moradores: planta.moradores.map(noCentro),
  };
}

const redondar = (n: number) => Math.round(n * 100) / 100;
const meio = (n: number) => Math.round(n * 2) / 2;
const limitar = (n: number, quantos: number) => Math.max(0, Math.min(quantos - 1, n));
const redondo = ({ x, z, raio }: { x: number; z: number; raio: number }) => (a: number, b: number) => Math.hypot(a - x, b - z) - raio;

type Linha = readonly (readonly [number, number])[];

function pontoMaisPerto(linhas: readonly Linha[], x: number, z: number): readonly [number, number] | undefined {
  let melhor: readonly [number, number] | undefined;
  let menor = Infinity;
  for (const pontos of linhas) {
    for (let i = 1; i < pontos.length; i++) {
      const [[ax, az], [bx, bz]] = [pontos[i - 1]!, pontos[i]!];
      const [dx, dz] = [bx - ax, bz - az];
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
      const distancia = Math.hypot(x - ax - dx * t, z - az - dz * t);
      if (distancia >= menor) continue;
      menor = distancia;
      melhor = [ax + dx * t, az + dz * t];
    }
  }
  return melhor;
}

function distanciaAoCaminho(pontos: Linha): (x: number, z: number) => number {
  return (x, z) => {
    const perto = pontoMaisPerto([pontos], x, z);
    return perto ? Math.hypot(perto[0] - x, perto[1] - z) : Infinity;
  };
}

/** Tira do mato as casas soltas e fecha os buracos de uma casa só: as duas coisas parecem sujeira. */
function tirarSozinhos(casas: Uint8Array, colunas: number, linhas: number): void {
  const antes = casas.slice();
  const vale = (c: number, l: number) => (c < 0 || l < 0 || c >= colunas || l >= linhas ? 1 : antes[l * colunas + c]!);
  for (let l = 0; l < linhas; l++) {
    for (let c = 0; c < colunas; c++) {
      const lados = vale(c - 1, l) + vale(c + 1, l) + vale(c, l - 1) + vale(c, l + 1);
      if (lados === 0) casas[l * colunas + c] = 0;
    }
  }
}
