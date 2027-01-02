import { describe, expect, it } from 'vitest';
import { CLIMAS, climaEm, climaPedido, DURACAO_DO_CLIMA, tomDoClima } from '../src/luz/clima.ts';
import { brilhoDe, horaEm, tomDaHora } from '../src/luz/hora.ts';

const INICIO = Date.UTC(2027, 0, 1);
const LUGARES = ['halmere', 'trigais', 'moinhos', 'bosque'] as const;

describe('o clima', () => {
  it('é o mesmo para todos no mesmo instante, e não o mesmo em todo lugar', () => {
    expect(climaEm('bosque', INICIO)).toEqual(climaEm('bosque', INICIO));
    const quais = (lugar: string) => Array.from({ length: 60 }, (_, i) => climaEm(lugar, INICIO + (i + 0.5) * DURACAO_DO_CLIMA).chuva).join();
    expect(quais('bosque')).not.toBe(quais('halmere'));
  });

  it('muda devagar', () => {
    for (const lugar of LUGARES) {
      let antes = climaEm(lugar, INICIO);
      let [salto, menor, maior] = [0, 1, 0];
      for (let s = 1; s < 3600 * 3; s++) {
        const agora = climaEm(lugar, INICIO + s * 1000);
        for (const parte of ['nuvens', 'cinza', 'chuva', 'nevoa', 'vento'] as const) {
          salto = Math.max(salto, Math.abs(agora[parte] - antes[parte]));
          menor = Math.min(menor, agora[parte]);
          maior = Math.max(maior, agora[parte]);
        }
        antes = agora;
      }
      expect(salto).toBeLessThan(0.04);
      expect(menor).toBeGreaterThanOrEqual(0);
      expect(maior).toBeLessThanOrEqual(1);
    }
  });

  it('todo mapa tem céu aberto na maior parte do tempo e chuva de vez em quando', () => {
    for (const lugar of LUGARES) {
      const dias = Array.from({ length: 800 }, (_, i) => climaEm(lugar, INICIO + (i + 0.5) * DURACAO_DO_CLIMA));
      const parte = (serve: (c: (typeof dias)[number]) => boolean) => dias.filter(serve).length / dias.length;
      expect(parte((c) => c.chuva > 0.5)).toBeGreaterThan(0.05);
      expect(parte((c) => c.chuva > 0.5)).toBeLessThan(0.3);
      expect(parte((c) => c.cinza < 0.3)).toBeGreaterThan(0.4);
    }
  });

  it('a névoa é mais comum no Bosque e ao amanhecer', () => {
    const media = (lugar: string, serve: (hora: number) => boolean) => {
      const nevoas = Array.from({ length: 6000 }, (_, i) => INICIO + i * 37_000).filter((ms) => serve(horaEm(ms))).map((ms) => climaEm(lugar, ms).nevoa);
      return nevoas.reduce((a, b) => a + b, 0) / nevoas.length;
    };
    const sempre = () => true;
    expect(media('bosque', sempre)).toBeGreaterThan(media('halmere', sempre) * 2);
    expect(media('trigais', (h) => h > 5 && h < 7)).toBeGreaterThan(media('trigais', (h) => h > 10 && h < 16) * 2);
  });

  it('o endereço pode pedir um clima e uma hora, e recusa o que não existe', () => {
    expect(climaPedido(new URLSearchParams('hora=22&clima=chuva'))).toEqual({ hora: 22, clima: 'chuva' });
    expect(climaPedido(new URLSearchParams('hora=5,5'))).toEqual({ hora: 5.5 });
    expect(climaPedido(new URLSearchParams('hora=99&clima=neve'))).toEqual({});
    expect(climaPedido(new URLSearchParams('hora='))).toEqual({});
  });

  it('mesmo na noite de chuva ainda se vê', () => {
    for (const clima of Object.values(CLIMAS)) {
      for (let hora = 0; hora < 24; hora += 0.25) {
        const { claro, escuro } = tomDoClima(tomDaHora(hora), clima);
        expect(brilhoDe(claro)).toBeGreaterThan(0.5);
        expect(brilhoDe(escuro)).toBeGreaterThan(0.33);
      }
    }
  });
});
