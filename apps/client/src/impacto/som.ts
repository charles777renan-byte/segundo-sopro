// Sons feitos na hora, sem arquivo nenhum: batidas, ruído e notas. O jogo ainda não tem som; estes existem
// para a amostra, porque metade do peso de um golpe entra pelo ouvido.

export type Som =
  | 'traco' | 'carimbo' | 'taiko' | 'rasgo'
  | 'rugido' | 'asa' | 'terremoto' | 'baque' | 'coro'
  | 'fio' | 'silencio' | 'aco' | 'abrir';

type Contexto = BaseAudioContext;
const aleatorio = new WeakMap<Contexto, AudioBuffer>();
function ruidoDe(c: Contexto): AudioBuffer {
  const pronto = aleatorio.get(c);
  if (pronto) return pronto;
  const buffer = c.createBuffer(1, c.sampleRate, c.sampleRate);
  const dados = buffer.getChannelData(0);
  for (let i = 0; i < dados.length; i++) dados[i] = Math.random() * 2 - 1;
  aleatorio.set(c, buffer);
  return buffer;
}

/** Toca um som em uma saída. Separado da página para dar para medir sem caixa de som. */
export function tocar(c: Contexto, saida: AudioNode, som: Som, quando: number, forca = 1): void {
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
    // Nanquim: seco, de papel e madeira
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
    // Espírito: grave, de bicho grande
    case 'rugido':
      for (const [f, d] of [[92, 0], [97, 0.01], [139, 0.02]] as const) nota('sawtooth', f * 1.5, f * 0.72, 0.2, 0.75, d, 0.07);
      return ar('bandpass', 420, 190, 2.2, 0.5, 0.7, 0, 0.08);
    case 'asa':
      ar('lowpass', 900, 130, 1.1, 0.6, 0.24, 0, 0.05);
      return nota('sine', 96, 48, 0.4, 0.2, 0.03);
    case 'baque':
      nota('sine', 118, 36, 0.85, 0.34);
      return ar('lowpass', 1200, 130, 0.8, 0.5, 0.2);
    case 'terremoto':
      nota('sine', 74, 26, 1, 1.1);
      nota('sine', 128, 34, 0.6, 0.5);
      ar('lowpass', 760, 90, 0.7, 0.8, 0.95);
      return ar('bandpass', 1900, 500, 0.6, 0.3, 0.3);
    case 'coro':
      for (const [f, d] of [[220, 0], [277.2, 0.03], [329.6, 0.06], [440, 0.1]] as const) nota('triangle', f, f * 1.01, 0.13, 0.9, d, 0.25);
      return;
    // Um só corte: metal fino e silêncio
    case 'fio':
      nota('sine', 3100, 4300, 0.16, 0.16);
      return ar('highpass', 7000, 9000, 1, 0.1, 0.05);
    case 'silencio':
      nota('sine', 180, 58, 0.5, 0.35);
      return ar('lowpass', 2200, 120, 0.6, 0.3, 0.3);
    case 'aco':
      for (const [f, d] of [[2093, 0], [3322, 0.004], [4978, 0.01]] as const) nota('sine', f, f * 0.995, 0.15, 0.55, d);
      return ar('highpass', 3800, 9000, 1, 0.3, 0.09);
    case 'abrir':
      nota('sine', 150, 32, 1, 0.6);
      for (const f of [1568, 2349, 3136]) nota('sine', f, f * 0.98, 0.11, 0.8);
      ar('highpass', 2200, 800, 0.7, 0.45, 0.22);
      return ar('lowpass', 1600, 140, 0.7, 0.5, 0.35);
  }
}

/** Sons iguais quase juntos viram um só, mais forte não: senão a horda estoura a caixa. */
const ENTRE_IGUAIS: Partial<Record<Som, number>> = { carimbo: 45, baque: 55, fio: 40, traco: 50, asa: 90 };

export function criarSom(): { ligar(sim: boolean): void; readonly ligado: boolean; tocar(som: Som, forca?: number): void } {
  let contexto: AudioContext | undefined;
  let saida: AudioNode | undefined;
  let ligado = false;
  const ultimo = new Map<Som, number>();
  return {
    get ligado() { return ligado; },
    ligar(sim) {
      ligado = sim;
      if (!sim) return void contexto?.suspend();
      if (!contexto) {
        contexto = new AudioContext();
        const aperta = contexto.createDynamicsCompressor();
        const mestre = contexto.createGain();
        mestre.gain.value = 0.5;
        aperta.connect(mestre).connect(contexto.destination);
        saida = aperta;
      }
      void contexto.resume();
    },
    tocar(som, forca = 1) {
      if (!ligado || !contexto || !saida || contexto.state !== 'running') return;
      const agora = performance.now();
      if (agora - (ultimo.get(som) ?? -1e9) < (ENTRE_IGUAIS[som] ?? 120)) return;
      ultimo.set(som, agora);
      tocar(contexto, saida, som, contexto.currentTime, forca);
    },
  };
}
