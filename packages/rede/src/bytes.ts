// Escreve e lê números em sequência. Quem lê segue a mesma ordem de quem escreveu.

const CENTIMETROS = 100;
const VOLTA = Math.PI * 2;
/** Ângulos vão de 0 a 65534; este valor quer dizer "sem direção". */
const SEM_DIRECAO = 65535;

export class Escritor {
  #bytes: Uint8Array;
  #vista: DataView;
  #em = 0;

  constructor(tamanho = 1024) {
    this.#bytes = new Uint8Array(tamanho);
    this.#vista = new DataView(this.#bytes.buffer);
  }

  #reservar(quantos: number): number {
    const em = this.#em;
    this.#em += quantos;
    if (this.#em > this.#bytes.length) {
      const maior = new Uint8Array(Math.max(this.#em, this.#bytes.length * 2));
      maior.set(this.#bytes);
      this.#bytes = maior;
      this.#vista = new DataView(maior.buffer);
    }
    return em;
  }

  /** De 0 a 255. O que passa disso para no limite. */
  byte(valor: number): void {
    const em = this.#reservar(1);
    this.#vista.setUint8(em, Math.max(0, Math.min(255, Math.round(valor))));
  }
  u16(valor: number): void {
    const em = this.#reservar(2);
    this.#vista.setUint16(em, valor);
  }
  u32(valor: number): void {
    const em = this.#reservar(4);
    this.#vista.setUint32(em, valor);
  }
  f32(valor: number): void {
    const em = this.#reservar(4);
    this.#vista.setFloat32(em, valor);
  }
  f64(valor: number): void {
    const em = this.#reservar(8);
    this.#vista.setFloat64(em, valor);
  }
  /** Metros, com precisão de um centímetro, até 327 metros do centro. */
  metros(valor: number): void {
    const em = this.#reservar(2);
    this.#vista.setInt16(em, Math.max(-32768, Math.min(32767, Math.round(valor * CENTIMETROS))));
  }
  direcao(x: number, z: number): void {
    if (x === 0 && z === 0) return this.u16(SEM_DIRECAO);
    const angulo = Math.atan2(x, z);
    this.u16(Math.round(((angulo < 0 ? angulo + VOLTA : angulo) / VOLTA) * SEM_DIRECAO) % SEM_DIRECAO);
  }
  juntar(outros: Uint8Array): void {
    const em = this.#reservar(outros.length);
    this.#bytes.set(outros, em);
  }

  pronto(): Uint8Array {
    return this.#bytes.slice(0, this.#em);
  }
}

/** Ler além do fim lança RangeError: mensagem cortada nunca vira dado. */
export class Leitor {
  #vista: DataView;
  #em = 0;

  constructor(bytes: Uint8Array) {
    this.#vista = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  }

  get sobra(): number {
    return this.#vista.byteLength - this.#em;
  }

  #andar(quantos: number): number {
    const em = this.#em;
    this.#em += quantos;
    return em;
  }

  byte(): number {
    return this.#vista.getUint8(this.#andar(1));
  }
  u16(): number {
    return this.#vista.getUint16(this.#andar(2));
  }
  u32(): number {
    return this.#vista.getUint32(this.#andar(4));
  }
  f32(): number {
    return this.#vista.getFloat32(this.#andar(4));
  }
  f64(): number {
    return this.#vista.getFloat64(this.#andar(8));
  }
  metros(): number {
    return this.#vista.getInt16(this.#andar(2)) / CENTIMETROS;
  }
  direcao(): [x: number, z: number] {
    const valor = this.u16();
    if (valor === SEM_DIRECAO) return [0, 0];
    const angulo = (valor / SEM_DIRECAO) * VOLTA;
    return [Math.sin(angulo), Math.cos(angulo)];
  }
}
