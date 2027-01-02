// Sons feitos na hora, sem arquivo nenhum: batidas, ruído e notas. Secos, de papel e madeira, como a tinta.

export type Som =
  | 'traco' | 'carimbo' | 'taiko' | 'rasgo'
  | 'bico' | 'crocito' | 'madeira' | 'sino' | 'fogo' | 'uivo' | 'mordida' | 'agua' | 'redemoinho' | 'gelo' | 'vidro' | 'sussurro' | 'estalo' | 'escudo';

const aleatorio = new WeakMap<BaseAudioContext, AudioBuffer>();
function ruidoDe(c: BaseAudioContext): AudioBuffer {
  const pronto = aleatorio.get(c);
  if (pronto) return pronto;
  const buffer = c.createBuffer(1, c.sampleRate, c.sampleRate);
  const dados = buffer.getChannelData(0);
  for (let i = 0; i < dados.length; i++) dados[i] = Math.random() * 2 - 1;
  aleatorio.set(c, buffer);
  return buffer;
}

/** Toca um som em uma saída. Separado do jogo para dar para medir sem caixa de som. */
export function tocar(c: BaseAudioContext, saida: AudioNode, som: Som, quando: number, forca = 1): void {
  const volume = (pico: number, sobe: number, dura: number, atraso = 0) => {
    const g = c.createGain();
    const t = quando + atraso;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, pico * forca), t + sobe);
    g.gain.exponentialRampToValueAtTime(0.0001, t + sobe + dura);
    g.connect(saida);
    return g;
  };
  const nota = (tipo: OscillatorType, de: number, ate: number, pico: number, dura: number, atraso = 0, sobe = 0.003) => {
    const o = c.createOscillator();
    o.type = tipo;
    o.frequency.setValueAtTime(de, quando + atraso);
    o.frequency.exponentialRampToValueAtTime(ate, quando + atraso + dura);
    o.connect(volume(pico, sobe, dura, atraso));
    o.start(quando + atraso);
    o.stop(quando + atraso + sobe + dura + 0.05);
  };
  const ar = (filtro: BiquadFilterType, de: number, ate: number, q: number, pico: number, dura: number, atraso = 0, sobe = 0.003) => {
    const fonte = c.createBufferSource();
    fonte.buffer = ruidoDe(c);
    fonte.loop = true;
    const f = c.createBiquadFilter();
    f.type = filtro;
    f.Q.value = q;
    f.frequency.setValueAtTime(de, quando + atraso);
    f.frequency.exponentialRampToValueAtTime(ate, quando + atraso + dura);
    fonte.connect(f).connect(volume(pico, sobe, dura, atraso));
    fonte.start(quando + atraso, Math.random());
    fonte.stop(quando + atraso + sobe + dura + 0.05);
  };
  switch (som) {
    // Os quatro da amostra que o Charles escolheu
    case 'traco': return ar('bandpass', 1400, 5200, 1.4, 0.34, 0.11, 0, 0.02);
    case 'carimbo':
      ar('bandpass', 2400, 700, 0.9, 0.6, 0.06);
      return nota('triangle', 210, 74, 0.55, 0.11);
    case 'taiko':
      nota('sine', 168, 44, 1, 0.5);
      nota('triangle', 330, 90, 0.4, 0.09);
      return ar('lowpass', 2600, 240, 0.8, 0.55, 0.12);
    case 'rasgo':
      ar('bandpass', 700, 6200, 1, 0.6, 0.28, 0, 0.03);
      return ar('highpass', 4200, 7000, 0.7, 0.22, 0.2, 0.05);
    // Um timbre para cada poder, feito das mesmas coisas
    case 'bico':
      ar('bandpass', 3200, 1500, 3, 0.3, 0.04);
      return nota('square', 720, 380, 0.07, 0.05);
    case 'crocito':
      for (const d of [0, 0.16]) {
        nota('sawtooth', 640, 410, 0.16, 0.12, d, 0.012);
        ar('bandpass', 1500, 900, 2.4, 0.42, 0.13, d, 0.01);
      }
      return;
    case 'madeira':
      for (const [d, f] of [[0, 520], [0.03, 390], [0.055, 610], [0.09, 330]] as const) nota('triangle', f, f * 0.6, 0.3, 0.05, d);
      ar('bandpass', 1900, 500, 1.1, 0.5, 0.16);
      return nota('sine', 120, 48, 0.6, 0.22);
    case 'sino':
      for (const [f, p, d] of [[131, 0.5, 1.5], [262, 0.3, 1.2], [317, 0.2, 0.9], [392, 0.14, 0.7], [527, 0.09, 0.45]] as const) nota('sine', f, f * 0.997, p, d);
      return ar('bandpass', 2400, 900, 1.2, 0.24, 0.05);
    case 'fogo': return ar('lowpass', 900 + Math.random() * 500, 420, 0.9, 0.34, 0.2, 0, 0.05);
    case 'uivo':
      for (const k of [1, 1.005, 1.5]) nota('triangle', 290 * k, 470 * k, k === 1.5 ? 0.06 : 0.2, 0.32, 0, 0.12);
      for (const k of [1, 1.005]) nota('triangle', 470 * k, 330 * k, 0.17, 0.6, 0.38, 0.05);
      return;
    case 'mordida':
      ar('lowpass', 1700, 300, 1.4, 0.55, 0.07);
      for (const d of [0, 0.035]) nota('square', 190, 80, 0.13, 0.05, d);
      return;
    case 'agua':
      ar('lowpass', 500, 2600, 0.8, 0.75, 0.3, 0, 0.05);
      ar('highpass', 2400, 1200, 0.6, 0.3, 0.6, 0.14, 0.05);
      return nota('sine', 96, 46, 0.7, 0.34);
    case 'redemoinho':
      ar('bandpass', 260, 620, 2.6, 0.5, 0.7, 0, 0.2);
      return nota('sine', 140, 82, 0.2, 0.6, 0, 0.1);
    case 'gelo':
      for (const [f, d] of [[1760, 0], [2637, 0.03]] as const) nota('sine', f, f * 1.01, 0.11, 0.22, d);
      return ar('highpass', 5200, 7600, 1, 0.13, 0.08);
    case 'vidro':
      for (const [f, d] of [[2093, 0], [3136, 0.02], [2489, 0.05], [3951, 0.075], [1661, 0.1]] as const) nota('triangle', f, f * 0.97, 0.13, 0.16, d);
      ar('highpass', 3000, 6000, 0.8, 0.5, 0.13);
      return nota('sine', 170, 60, 0.45, 0.15);
    case 'sussurro':
      ar('bandpass', 5200, 2300, 1.5, 0.3, 0.55, 0, 0.16);
      return nota('sine', 82, 62, 0.45, 0.7, 0, 0.1);
    case 'estalo':
      nota('sine', 620, 72, 0.8, 0.09);
      return ar('bandpass', 900, 3600, 1.3, 0.5, 0.07, 0.02);
    case 'escudo':
      for (const f of [420, 631, 947]) nota('triangle', f, f * 0.98, 0.16, 0.24);
      return nota('sine', 130, 70, 0.6, 0.18);
  }
}

/** Sons iguais quase juntos viram um só: senão a horda estoura a caixa. Em milissegundos. */
const ENTRE_IGUAIS: Partial<Record<Som, number>> = { carimbo: 55, traco: 60, bico: 70, mordida: 80, fogo: 90, gelo: 90, sino: 300, redemoinho: 500, uivo: 900 };

export interface SomDoJogo {
  /** De 0 a 1. Zero cala. */
  volume(quanto: number): void;
  tocar(som: Som, forca?: number): void;
}

/** O navegador só deixa tocar depois do primeiro clique ou tecla: é aí que ele liga. */
export function criarSom(): SomDoJogo {
  let contexto: AudioContext | undefined;
  let mestre: GainNode | undefined;
  let saida: AudioNode | undefined;
  let quanto = 0;
  const ultimo = new Map<Som, number>();
  const acertar = (): void => void mestre?.gain.setTargetAtTime(quanto * 0.55, contexto!.currentTime, 0.02);
  function ligar(): void {
    if (quanto <= 0) return;
    if (!contexto) {
      try {
        contexto = new AudioContext();
      } catch {
        return;
      }
      const aperta = contexto.createDynamicsCompressor();
      mestre = contexto.createGain();
      mestre.gain.value = 0;
      aperta.connect(mestre).connect(contexto.destination);
      saida = aperta;
      acertar();
    }
    if (contexto.state === 'suspended' && !document.hidden) void contexto.resume();
  }
  for (const gesto of ['pointerdown', 'keydown'] as const) addEventListener(gesto, ligar);
  // Em outra aba, silêncio
  document.addEventListener('visibilitychange', () => void (document.hidden ? contexto?.suspend() : ligar()));
  return {
    volume(novo) {
      quanto = novo;
      if (contexto) acertar();
    },
    tocar(som, forca = 1) {
      if (quanto <= 0 || !contexto || !saida || contexto.state !== 'running') return;
      const agora = performance.now();
      if (agora - (ultimo.get(som) ?? -1e9) < (ENTRE_IGUAIS[som] ?? 130)) return;
      ultimo.set(som, agora);
      tocar(contexto, saida, som, contexto.currentTime, forca);
    },
  };
}
export const SEM_SOM: SomDoJogo = { volume: () => {}, tocar: () => {} };
