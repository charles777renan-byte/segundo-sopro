import { describe, expect, it } from 'vitest';
import { brilhoDe, DURACAO_DO_DIA, horaEm, misturar, TOM_DE_DIA, tomDaHora } from '../src/luz/hora.ts';

const passos = (quantos: number) => Array.from({ length: quantos }, (_, i) => (i * 24) / quantos);

describe('a hora do dia', () => {
  it('sai do relógio, é a mesma para todos e dá a volta em meia hora', () => {
    expect(DURACAO_DO_DIA).toBe(30 * 60_000);
    const agora = Date.UTC(2027, 0, 1, 15, 7);
    expect(horaEm(agora)).toBe(horaEm(agora));
    expect(horaEm(agora + DURACAO_DO_DIA)).toBeCloseTo(horaEm(agora), 6);
  });

  it('anda sempre para a frente, sem saltos', () => {
    let antes = horaEm(0);
    for (let ms = 1000; ms <= DURACAO_DO_DIA; ms += 1000) {
      const agora = horaEm(ms);
      const andou = (agora - antes + 24) % 24;
      expect(andou).toBeGreaterThan(0);
      expect(andou).toBeLessThan(0.1);
      antes = agora;
    }
  });

  it('a maior parte do tempo é dia claro, e a noite fechada é curta', () => {
    const horas = Array.from({ length: 1800 }, (_, s) => horaEm(s * 1000));
    const minutos = (serve: (hora: number) => boolean) => horas.filter(serve).length / 60;
    expect(minutos((h) => h >= 7.5 && h < 16.5)).toBeGreaterThan(14);
    const noite = minutos((h) => h >= 20 || h < 5);
    expect(noite).toBeGreaterThan(4);
    expect(noite).toBeLessThan(8);
  });
});

describe('a cor de cada hora', () => {
  it('no dia claro não muda nada: é a tarde que o Charles aprovou', () => {
    for (const hora of [9, 12, 15.5]) expect(tomDaHora(hora)).toEqual(TOM_DE_DIA);
    expect(TOM_DE_DIA).toMatchObject({ claro: [1, 1, 1], escuro: [1, 1, 1], aceso: 0, sol: 1 });
  });

  it('muda devagar, também na virada da meia-noite', () => {
    const horas = passos(2400);
    horas.forEach((hora, i) => {
      const [a, b] = [tomDaHora(hora), tomDaHora(horas[(i + 1) % horas.length]!)];
      for (const parte of ['claro', 'escuro'] as const) a[parte].forEach((v, c) => expect(Math.abs(v - b[parte][c]!)).toBeLessThan(0.02));
      expect(Math.abs(a.aceso - b.aceso)).toBeLessThan(0.03);
    });
  });

  it('a noite é azul e a tarde é dourada', () => {
    const [noite, tarde] = [tomDaHora(23), tomDaHora(17.6)];
    expect(noite.claro[2]).toBeGreaterThan(noite.claro[0] * 1.5);
    expect(tarde.claro[0]).toBeGreaterThan(tarde.claro[2] * 1.3);
    expect(noite.aceso).toBe(1);
  });

  it('nunca escurece a ponto de não ver', () => {
    for (const hora of passos(480)) {
      const { claro, escuro } = tomDaHora(hora);
      expect(brilhoDe(claro)).toBeGreaterThan(0.55);
      expect(brilhoDe(escuro)).toBeGreaterThan(0.35);
    }
  });

  it('mistura duas cores sem criar outra lista quando recebe onde pôr', () => {
    const destino: [number, number, number] = [0, 0, 0];
    expect(misturar([0, 0, 0], [1, 2, 4], 0.5, destino)).toBe(destino);
    expect(destino).toEqual([0.5, 1, 2]);
  });
});
